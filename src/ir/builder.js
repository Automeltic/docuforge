import fs from 'fs-extra';
import path from 'path';
import { ProjectIR, Module, CustomPage, DocuforgeConfig } from '../types.js';
import { parseSourceFiles, findSourceFiles, buildModuleTree, detectRoutes } from '../parser/index.js';
import { loadConfig } from '../config/loader.js';
import { THEMES } from '../config/defaults.js';

export function buildIR(rootDir: string): ProjectIR {
  const config = loadConfig(rootDir);
  const sourceDir = path.resolve(rootDir, config.sourceDir);
  const docsDir = path.resolve(rootDir, config.docsDir);

  const files = findSourceFiles(sourceDir);
  const parsedFiles = parseSourceFiles(files, sourceDir);
  const modules = buildModuleTree(parsedFiles, sourceDir);
  const routes = detectRoutes(parsedFiles);
  const customPages = loadCustomPages(docsDir, config);

  const theme = { ...THEMES[config.theme.base] || THEMES.light, ...config.theme } as any;

  const ir: ProjectIR = {
    name: config.title,
    version: config.version,
    description: config.description,
    modules,
    routes,
    customPages,
    theme,
    searchIndex: [],
    config,
  };

  return ir;
}

function loadCustomPages(docsDir: string, config: DocuforgeConfig): CustomPage[] {
  const pages: CustomPage[] = [];
  if (fs.existsSync(docsDir)) {
    const mdFiles = fs.readdirSync(docsDir).filter(f => f.endsWith('.md'));
    for (const file of mdFiles) {
      const content = fs.readFileSync(path.join(docsDir, file), 'utf-8');
      const id = file.replace(/\.md$/, '');
      const titleMatch = content.match(/^#\s+(.+)/m);
      const title = titleMatch ? titleMatch[1] : id;
      pages.push({ id, title, content, order: 0 });
    }
  }
  for (const cp of config.customPages) {
    const filePath = path.resolve(docsDir, cp.file);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      pages.push({ id: cp.file.replace(/\.md$/, ''), title: cp.title, content, order: cp.order });
    }
  }
  pages.sort((a, b) => a.order - b.order);
  return pages;
}

export function writeIR(ir: ProjectIR, outputDir: string): void {
  const irDir = path.join(outputDir, '__ir__');
  fs.ensureDirSync(irDir);
  fs.writeJsonSync(path.join(irDir, 'project.json'), ir, { spaces: 2 });
  fs.writeJsonSync(path.join(irDir, 'modules.json'), ir.modules, { spaces: 2 });
  fs.writeJsonSync(path.join(irDir, 'routes.json'), ir.routes, { spaces: 2 });
  fs.writeJsonSync(path.join(irDir, 'customPages.json'), ir.customPages, { spaces: 2 });
  fs.writeJsonSync(path.join(irDir, 'theme.json'), ir.theme, { spaces: 2 });
  fs.writeJsonSync(path.join(irDir, 'config.json'), ir.config, { spaces: 2 });
}
