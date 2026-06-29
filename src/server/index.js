import express from 'express';
import cors from 'cors';
import fs from 'fs-extra';
import path from 'path';
import { ProjectIR } from '../types.js';
import { buildIR } from '../ir/builder.js';
import { loadConfig } from '../config/loader.js';

export function startDevServer(rootDir: string, port: number = 3000, host: string = 'localhost'): void {
  const app = express();
  app.use(cors());
  app.use(express.json());

  let ir: ProjectIR | null = null;

  function reloadIR() {
    try {
      ir = buildIR(rootDir);
      console.log(`[DocuForge] IR rebuilt at ${new Date().toISOString()}`);
    } catch (err) {
      console.error('[DocuForge] Error rebuilding IR:', err);
    }
  }

  reloadIR();

  app.get('/api/navigation', (_req, res) => {
    if (!ir) return res.status(500).json({ error: 'IR not built' });
    res.json(ir.modules);
  });

  app.get('/api/search', (req, res) => {
    if (!ir) return res.status(500).json({ error: 'IR not built' });
    const q = (req.query.q as string || '').toLowerCase();
    const results: any[] = [];
    for (const mod of flattenModules(ir.modules)) {
      if (mod.title.toLowerCase().includes(q) || mod.description.toLowerCase().includes(q)) {
        results.push({ id: `module:${mod.id}`, title: mod.title, snippet: mod.description, url: `#/modules/${encodeURIComponent(mod.id)}` });
      }
      for (const sym of mod.symbols) {
        if (sym.name.toLowerCase().includes(q) || sym.description.toLowerCase().includes(q)) {
          results.push({ id: sym.id, title: sym.name, snippet: sym.description, url: `#/symbol/${encodeURIComponent(sym.id)}` });
        }
      }
    }
    res.json(results);
  });

  app.get('/api/symbol/:id', (req, res) => {
    if (!ir) return res.status(500).json({ error: 'IR not built' });
    const id = decodeURIComponent(req.params.id);
    for (const mod of flattenModules(ir.modules)) {
      const sym = mod.symbols.find(s => s.id === id);
      if (sym) return res.json(sym);
    }
    res.status(404).json({ error: 'Symbol not found' });
  });

  app.get('/api/endpoints', (_req, res) => {
    if (!ir) return res.status(500).json({ error: 'IR not built' });
    res.json(ir.routes);
  });

  app.get('/api/config', (_req, res) => {
    if (!ir) return res.status(500).json({ error: 'IR not built' });
    res.json(ir.config);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.listen(port, host, () => {
    console.log(`\n  DocuForge Dev Server running at http://${host}:${port}`);
    console.log(`  API: http://${host}:${port}/api/health\n`);
  });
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
