import lunr from 'lunr';
import { ProjectIR, SearchEntry } from '../types.js';

export function buildSearchIndex(ir: ProjectIR): { entries: SearchEntry[]; index: string } {
  const entries: SearchEntry[] = [];

  for (const mod of flattenModules(ir.modules)) {
    entries.push({
      id: `module:${mod.id}`,
      title: mod.title,
      description: mod.description,
      content: mod.description + ' ' + mod.symbols.map(s => s.name + ' ' + s.description).join(' '),
      url: `#/modules/${encodeURIComponent(mod.id)}`,
    });
    for (const sym of mod.symbols) {
      entries.push({
        id: sym.id,
        title: sym.name,
        description: sym.description,
        content: sym.description + ' ' + sym.signature + ' ' + sym.jsdoc.params.map(p => p.name + ' ' + p.description).join(' '),
        url: `#/symbol/${encodeURIComponent(sym.id)}`,
      });
    }
  }

  for (const route of ir.routes) {
    for (const ep of route.endpoints) {
      entries.push({
        id: `route:${ep.method}:${ep.path}`,
        title: `${ep.method} ${ep.path}`,
        description: ep.description,
        content: ep.description + ' ' + ep.parameters.map(p => p.name).join(' '),
        url: `#/api-explorer`,
      });
    }
  }

  for (const page of ir.customPages) {
    entries.push({
      id: `page:${page.id}`,
      title: page.title,
      description: page.title,
      content: page.content.replace(/<[^>]*>/g, '').substring(0, 500),
      url: `#/page/${encodeURIComponent(page.id)}`,
    });
  }

  const idx = lunr(function (this: lunr.Builder) {
    this.ref('id');
    this.field('title', { boost: 10 });
    this.field('description', { boost: 5 });
    this.field('content');
    for (const entry of entries) {
      this.add(entry);
    }
  });

  return { entries, index: JSON.stringify(idx) };
}

function flattenModules(modules: import('../types.js').Module[]): import('../types.js').Module[] {
  const result: import('../types.js').Module[] = [];
  function walk(mods: import('../types.js').Module[]) {
    for (const m of mods) {
      result.push(m);
      walk(m.children);
    }
  }
  walk(modules);
  return result;
}
