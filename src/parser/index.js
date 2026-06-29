import fs from 'fs-extra';
import path from 'path';
import { glob } from 'glob';
import { parse as parseAST } from '@typescript-eslint/typescript-estree';
import { Symbol, Param, ReturnType, Example, Module } from '../types.js';

interface ParsedFile {
  filePath: string;
  relativePath: string;
  symbols: Symbol[];
}

export function findSourceFiles(sourceDir: string, patterns: string[] = ['**/*.{js,ts,jsx,tsx}']): string[] {
  if (!fs.existsSync(sourceDir)) return [];
  return glob.sync(patterns, { cwd: sourceDir, absolute: true });
}

export function parseSourceFiles(files: string[], sourceDir: string): ParsedFile[] {
  const results: ParsedFile[] = [];
  for (const filePath of files) {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const relativePath = path.relative(sourceDir, filePath);
      const symbols = extractSymbols(content, filePath, relativePath);
      if (symbols.length > 0) {
        results.push({ filePath, relativePath, symbols });
      }
    } catch {
      // skip unparseable files
    }
  }
  return results;
}

function extractSymbols(content: string, filePath: string, relativePath: string): Symbol[] {
  const symbols: Symbol[] = [];
  try {
    const ast = parseAST(content, {
      jsx: true,
      range: true,
      loc: true,
      comment: true,
      tokens: true,
    });
    const comments = ast.comments || [];
    const jsdocMap = buildJSDocMap(comments);

    walkNodes(ast, (node: any, parent?: any) => {
      let symbol: Symbol | null = null;

      if (node.type === 'FunctionDeclaration' && node.id) {
        symbol = buildSymbol(node, 'function', content, relativePath, jsdocMap);
      } else if (node.type === 'ClassDeclaration' && node.id) {
        symbol = buildSymbol(node, 'class', content, relativePath, jsdocMap);
      } else if (node.type === 'TSInterfaceDeclaration' && node.id) {
        symbol = buildSymbol(node, 'interface', content, relativePath, jsdocMap);
      } else if (node.type === 'TSTypeAliasDeclaration' && node.id) {
        symbol = buildSymbol(node, 'type', content, relativePath, jsdocMap);
      } else if (node.type === 'VariableDeclaration' && node.declarations) {
        for (const decl of node.declarations) {
          if (decl.id && (decl.id.type === 'Identifier' || decl.id.type === 'ObjectPattern')) {
            if (decl.id.type === 'Identifier') {
              const kind = isExportedConstFunction(decl) ? 'function' : 'variable';
              symbol = buildSymbol(decl, kind, content, relativePath, jsdocMap, node);
              if (symbol) symbols.push(symbol);
              symbol = null;
            }
          }
        }
      } else if (node.type === 'ExportNamedDeclaration' && node.declaration) {
        if (node.declaration.type === 'FunctionDeclaration' && node.declaration.id) {
          symbol = buildSymbol(node.declaration, 'function', content, relativePath, jsdocMap);
        } else if (node.declaration.type === 'ClassDeclaration' && node.declaration.id) {
          symbol = buildSymbol(node.declaration, 'class', content, relativePath, jsdocMap);
        } else if (node.declaration.type === 'VariableDeclaration' && node.declaration.declarations) {
          for (const decl of node.declaration.declarations) {
            if (decl.id && decl.id.type === 'Identifier') {
              const kind = isExportedConstFunction(decl) ? 'function' : 'variable';
              symbol = buildSymbol(decl, kind, content, relativePath, jsdocMap, node.declaration);
              if (symbol) symbols.push(symbol);
              symbol = null;
            }
          }
        }
      } else if (node.type === 'MethodDefinition' && node.key) {
        const name = node.key.type === 'Identifier' ? node.key.name : '<computed>';
        const jsdoc = findJSDocForNode(node, jsdocMap, content);
        const line = (node.loc?.start?.line ?? 0);
        const sig = extractSignature(node, content);
        symbol = {
          id: `${relativePath}~${name}`,
          name,
          kind: 'method',
          signature: sig,
          description: jsdoc?.description || '',
          jsdoc: {
            params: jsdoc?.params || [],
            returns: jsdoc?.returns || null,
            examples: jsdoc?.examples || [],
            deprecated: jsdoc?.deprecated || false,
            see: jsdoc?.see || '',
          },
          sourceFile: relativePath,
          lineNumber: line,
        };
      }

      if (symbol) {
        symbols.push(symbol);
      }
    });
  } catch {
    // skip files with parse errors
  }
  return symbols;
}

function isExportedConstFunction(decl: any): boolean {
  if (!decl.init) return false;
  return decl.init.type === 'ArrowFunctionExpression' || decl.init.type === 'FunctionExpression';
}

function buildSymbol(
  node: any,
  kind: Symbol['kind'],
  content: string,
  relativePath: string,
  jsdocMap: Map<number, ParsedJSDoc>,
  parent?: any
): Symbol | null {
  const name = node.id?.name || '<anonymous>';
  if (name === '<anonymous>') return null;
  const line = (node.loc?.start?.line ?? 0);
  const jsdoc = findJSDocForNode(node, jsdocMap, content, parent);
  const sig = extractSignature(node, content, parent);
  return {
    id: `${relativePath}~${name}`,
    name,
    kind,
    signature: sig,
    description: jsdoc?.description || '',
    jsdoc: {
      params: jsdoc?.params || [],
      returns: jsdoc?.returns || null,
      examples: jsdoc?.examples || [],
      deprecated: jsdoc?.deprecated || false,
      see: jsdoc?.see || '',
    },
    sourceFile: relativePath,
    lineNumber: line,
  };
}

interface ParsedJSDoc {
  description: string;
  params: Param[];
  returns: ReturnType | null;
  examples: Example[];
  deprecated: boolean;
  see: string;
}

function buildJSDocMap(comments: any[]): Map<number, ParsedJSDoc> {
  const map = new Map<number, ParsedJSDoc>();
  for (const comment of comments) {
    if (comment.type !== 'Block' || !comment.value.startsWith('*')) continue;
    const endLine = comment.loc?.end?.line ?? 0;
    const parsed = parseJSDoc(comment.value);
    if (parsed) {
      map.set(endLine, parsed);
    }
  }
  return map;
}

function parseJSDoc(raw: string): ParsedJSDoc | null {
  const lines = raw.replace(/^\*/, '').split('\n');
  const cleanLines = lines.map(l => l.replace(/^\s*\*\s?/, '').replace(/^\s*\*/, ''));
  const descriptionLines: string[] = [];
  const tags: { tag: string; value: string }[] = [];
  let inDescription = true;

  for (const line of cleanLines) {
    const tagMatch = line.match(/^@(\w+)\s*(.*)/);
    if (tagMatch) {
      inDescription = false;
      tags.push({ tag: tagMatch[1], value: tagMatch[2].trim() });
    } else if (inDescription && line.trim()) {
      descriptionLines.push(line.trim());
    }
  }

  if (descriptionLines.length === 0 && tags.length === 0) return null;

  const description = descriptionLines.join(' ');
  const params: Param[] = [];
  let returns: ReturnType | null = null;
  const examples: Example[] = [];
  let deprecated = false;
  let see = '';

  for (const { tag, value } of tags) {
    switch (tag) {
      case 'param': {
        const p = parseParamTag(value);
        if (p) params.push(p);
        break;
      }
      case 'returns':
      case 'return': {
        returns = parseReturnTag(value);
        break;
      }
      case 'example': {
        examples.push({ code: value, language: 'javascript', title: '' });
        break;
      }
      case 'deprecated':
        deprecated = true;
        break;
      case 'see':
        see = value;
        break;
    }
  }

  return { description, params, returns, examples, deprecated, see };
}

function parseParamTag(value: string): Param | null {
  const match = value.match(/\{([^}]+)\}\s+(\w+)\s*(.*)/);
  if (match) {
    return {
      name: match[2],
      type: match[1],
      description: match[3].trim(),
      optional: match[1].endsWith('=') || value.includes('['),
    };
  }
  const simple = value.match(/(\w+)\s*(.*)/);
  if (simple) {
    return { name: simple[1], type: 'any', description: simple[2].trim() };
  }
  return null;
}

function parseReturnTag(value: string): ReturnType | null {
  const match = value.match(/\{([^}]+)\}\s*(.*)/);
  if (match) {
    return { type: match[1], description: match[2].trim() };
  }
  return { type: 'void', description: value };
}

function findJSDocForNode(node: any, jsdocMap: Map<number, ParsedJSDoc>, content: string, parent?: any): ParsedJSDoc | null {
  const line = node.loc?.start?.line ?? 0;
  for (let i = line - 1; i >= Math.max(1, line - 5); i--) {
    const jsdoc = jsdocMap.get(i);
    if (jsdoc) return jsdoc;
  }
  if (parent) {
    const parentLine = parent.loc?.start?.line ?? 0;
    for (let i = parentLine - 1; i >= Math.max(1, parentLine - 5); i--) {
      const jsdoc = jsdocMap.get(i);
      if (jsdoc) return jsdoc;
    }
  }
  return null;
}

function extractSignature(node: any, content: string, parent?: any): string {
  if (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression') {
    const params = (node.params || []).map((p: any) => {
      if (p.type === 'Identifier') return p.name;
      if (p.type === 'AssignmentPattern' && p.left) return `${p.left.name}?`;
      if (p.type === 'RestElement') return `...${p.argument?.name || ''}`;
      return '<param>';
    });
    const returnType = node.returnType ? extractTypeAnnotation(node.returnType) : '';
    const name = node.id?.name || (parent?.id?.name || '');
    return `function ${name}(${params.join(', ')})${returnType ? ': ' + returnType : ''}`;
  }
  if (node.type === 'ClassDeclaration') {
    return `class ${node.id?.name || ''}`;
  }
  if (node.type === 'TSInterfaceDeclaration') {
    return `interface ${node.id?.name || ''}`;
  }
  if (node.type === 'TSTypeAliasDeclaration') {
    return `type ${node.id?.name || ''}`;
  }
  if (node.type === 'VariableDeclarator' && node.init) {
    const name = node.id?.name || '';
    if (node.init.type === 'ArrowFunctionExpression' || node.init.type === 'FunctionExpression') {
      const params = (node.init.params || []).map((p: any) => {
        if (p.type === 'Identifier') return p.name;
        if (p.type === 'AssignmentPattern' && p.left) return `${p.left.name}?`;
        return '<param>';
      });
      return `const ${name} = (${params.join(', ')}) => ...`;
    }
    return `const ${name} = ...`;
  }
  if (node.type === 'MethodDefinition') {
    const name = node.key?.name || '<computed>';
    const params = (node.value?.params || []).map((p: any) => {
      if (p.type === 'Identifier') return p.name;
      return '<param>';
    });
    return `${name}(${params.join(', ')})`;
  }
  return '';
}

function extractTypeAnnotation(annotation: any): string {
  if (annotation.typeAnnotation) {
    return extractTypeString(annotation.typeAnnotation);
  }
  return '';
}

function extractTypeString(typeNode: any): string {
  if (!typeNode) return 'any';
  switch (typeNode.type) {
    case 'TSStringKeyword': return 'string';
    case 'TSNumberKeyword': return 'number';
    case 'TSBooleanKeyword': return 'boolean';
    case 'TSVoidKeyword': return 'void';
    case 'TSAnyKeyword': return 'any';
    case 'TSArrayType': return `${extractTypeString(typeNode.elementType)}[]`;
    case 'TSTypeReference':
      return typeNode.typeName?.name || 'unknown';
    case 'TSUnionType':
      return typeNode.types.map((t: any) => extractTypeString(t)).join(' | ');
    case 'TSIntersectionType':
      return typeNode.types.map((t: any) => extractTypeString(t)).join(' & ');
    case 'TSFunctionType':
      return `(${typeNode.params?.map((p: any) => `${p.name}: ${extractTypeString(p.typeAnnotation)}`).join(', ')}) => ${extractTypeString(typeNode.returnType)}`;
    case 'TSTypeLiteral':
      return '{ ... }';
    default:
      return 'unknown';
  }
}

function walkNodes(node: any, callback: (node: any, parent?: any) => void, parent?: any): void {
  if (!node || typeof node !== 'object') return;
  callback(node, parent);
  for (const key of Object.keys(node)) {
    if (key === 'parent') continue;
    const child = node[key];
    if (Array.isArray(child)) {
      for (const item of child) {
        if (item && typeof item === 'object' && item.type) {
          walkNodes(item, callback, node);
        }
      }
    } else if (child && typeof child === 'object' && child.type) {
      walkNodes(child, callback, node);
    }
  }
}

export function buildModuleTree(parsedFiles: ParsedFile[], sourceDir: string): Module[] {
  const moduleMap = new Map<string, Module>();

  for (const pf of parsedFiles) {
    const parts = pf.relativePath.replace(/\\/g, '/').split('/');
    const moduleId = parts.slice(0, -1).join('/') || '__root__';
    const fileName = parts[parts.length - 1];

    if (!moduleMap.has(moduleId)) {
      moduleMap.set(moduleId, {
        id: moduleId,
        title: moduleId === '__root__' ? 'Root' : moduleId.split('/').pop() || moduleId,
        description: '',
        children: [],
        symbols: [],
      });
    }

    const mod = moduleMap.get(moduleId)!;
    for (const sym of pf.symbols) {
      mod.symbols.push(sym);
    }
  }

  const rootModules: Module[] = [];
  const moduleById = new Map<string, Module>();

  for (const [id, mod] of moduleMap) {
    moduleById.set(id, mod);
  }

  for (const [id, mod] of moduleMap) {
    if (id === '__root__') {
      rootModules.push(mod);
    } else {
      const parentId = id.split('/').slice(0, -1).join('/') || '__root__';
      const parent = moduleById.get(parentId);
      if (parent) {
        parent.children.push(mod);
      } else {
        rootModules.push(mod);
      }
    }
  }

  return rootModules;
}

export function detectRoutes(parsedFiles: ParsedFile[]): import('../types.js').RouteGroup[] {
  const routeGroups: import('../types.js').RouteGroup[] = [];
  const routePatterns = [
    /(?:app|router|route)\.(get|post|put|delete|patch|options|head)\(\s*['"]([^'"]+)['"]/gi,
    /@(?:Get|Post|Put|Delete|Patch|Options|Head)\s*\(\s*['"]([^'"]+)['"]\)/gi,
    /\.route\(\s*['"]([^'"]+)['"]\s*\)/gi,
  ];

  const methodMap: Record<string, string> = {
    get: 'GET', post: 'POST', put: 'PUT', delete: 'DELETE', patch: 'PATCH', options: 'OPTIONS', head: 'HEAD',
  };

  for (const pf of parsedFiles) {
    const content = fs.readFileSync(pf.filePath, 'utf-8');
    for (const pattern of routePatterns) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(content)) !== null) {
        let method: string;
        let path: string;
        if (match[1] && match[2]) {
          method = methodMap[match[1].toLowerCase()] || match[1].toUpperCase();
          path = match[2];
        } else if (match[1]) {
          path = match[1];
          method = 'GET';
        } else {
          continue;
        }

        let group = routeGroups.find(g => g.path === path);
        if (!group) {
          group = { path, endpoints: [] };
          routeGroups.push(group);
        }
        if (!group.endpoints.find(e => e.method === method && e.path === path)) {
          group.endpoints.push({
            method: method as any,
            path,
            description: `Route defined in ${pf.relativePath}`,
            parameters: [],
            responses: { '200': { description: 'Success' } },
          });
        }
      }
    }
  }

  return routeGroups;
}
