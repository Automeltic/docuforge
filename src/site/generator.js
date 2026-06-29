import fs from 'fs-extra';
import path from 'path';
import { ProjectIR } from '../types.js';

export async function generateSite(ir: ProjectIR, outputDir: string, searchIndexJson: string): Promise<void> {
  const publicDir = path.join(outputDir, 'public');
  fs.ensureDirSync(publicDir);

  const css = generateCSS(ir);
  const js = generateJS(ir, searchIndexJson);
  const html = generateHTML(ir, css, js);

  fs.writeFileSync(path.join(outputDir, 'index.html'), html, 'utf-8');
  fs.writeFileSync(path.join(outputDir, 'styles.css'), css, 'utf-8');
  fs.writeFileSync(path.join(outputDir, 'app.js'), js, 'utf-8');
  fs.writeFileSync(path.join(outputDir, 'search-index.json'), searchIndexJson, 'utf-8');
  fs.writeFileSync(path.join(outputDir, 'project.json'), JSON.stringify(ir, null, 2), 'utf-8');
}

function generateHTML(ir: ProjectIR, css: string, js: string): string {
  const themeOverrides = Object.entries(ir.theme.overrides || {})
    .map(([key, val]) => `${key}: ${val};`)
    .join('\n    ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(ir.name)}</title>
  <meta name="description" content="${escapeHtml(ir.description)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/codemirror.min.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/theme/dracula.min.css">
  <style>
    :root {
      ${themeOverrides}
    }
  </style>
  <style>${css}</style>
</head>
<body>
  <div id="root"></div>
  <script>${js}</script>
</body>
</html>`;
}

function generateCSS(ir: ProjectIR): string {
  return `
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { font-size: 16px; scroll-behavior: smooth; }
body {
  font-family: ${ir.theme.fontFamily || 'Inter, system-ui, sans-serif'};
  background: var(--bg-primary, #ffffff);
  color: var(--text-primary, #0f172a);
  line-height: 1.6;
  min-height: 100vh;
}
a { color: var(--accent, #3b82f6); text-decoration: none; }
a:hover { color: var(--accent-hover, #2563eb); text-decoration: underline; }
code, pre {
  font-family: ${ir.theme.codeFont || 'JetBrains Mono, Fira Code, monospace'};
  font-size: 0.875em;
}
pre {
  background: var(--code-bg, #f8fafc);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: 8px;
  padding: 1rem;
  overflow-x: auto;
  margin: 1rem 0;
}
code { background: var(--code-bg, #f8fafc); padding: 0.125rem 0.375rem; border-radius: 4px; }
pre code { background: none; padding: 0; border-radius: 0; }

.app-layout { display: flex; min-height: 100vh; }
.sidebar {
  width: 280px;
  background: var(--sidebar-bg, #f8fafc);
  border-right: 1px solid var(--border, #e2e8f0);
  overflow-y: auto;
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  z-index: 100;
  transition: transform 0.2s;
}
.sidebar-header {
  padding: 1.25rem;
  border-bottom: 1px solid var(--border, #e2e8f0);
}
.sidebar-header h1 { font-size: 1.125rem; font-weight: 700; }
.sidebar-header .version { font-size: 0.75rem; color: var(--text-muted, #94a3b8); margin-top: 0.25rem; }
.main-content {
  flex: 1;
  margin-left: 280px;
  padding: 2rem;
  max-width: 960px;
}
.search-container { padding: 0.75rem 1rem; position: relative; }
.search-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border, #e2e8f0);
  border-radius: 6px;
  background: var(--bg-primary, #ffffff);
  color: var(--text-primary, #0f172a);
  font-size: 0.875rem;
  outline: none;
  transition: border-color 0.15s;
}
.search-input:focus { border-color: var(--accent, #3b82f6); }
.search-results {
  position: absolute;
  top: 100%;
  left: 1rem;
  right: 1rem;
  background: var(--bg-primary, #ffffff);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  max-height: 300px;
  overflow-y: auto;
  z-index: 200;
  display: none;
}
.search-results.active { display: block; }
.search-result-item {
  padding: 0.5rem 0.75rem;
  cursor: pointer;
  border-bottom: 1px solid var(--border, #e2e8f0);
  font-size: 0.875rem;
}
.search-result-item:hover { background: var(--sidebar-hover, #f1f5f9); }
.search-result-item:last-child { border-bottom: none; }
.search-result-item .result-title { font-weight: 500; }
.search-result-item .result-snippet { font-size: 0.75rem; color: var(--text-muted, #94a3b8); margin-top: 0.125rem; }

.nav-tree { padding: 0.5rem 0; }
.nav-item { }
.nav-item-header {
  display: flex;
  align-items: center;
  padding: 0.375rem 1rem;
  cursor: pointer;
  font-size: 0.875rem;
  color: var(--text-secondary, #475569);
  transition: background 0.1s;
  gap: 0.375rem;
}
.nav-item-header:hover { background: var(--sidebar-hover, #f1f5f9); }
.nav-item-header.active { background: var(--sidebar-active, #e2e8f0); color: var(--accent, #3b82f6); font-weight: 500; }
.nav-item-header .arrow { font-size: 0.625rem; width: 1rem; transition: transform 0.15s; }
.nav-item-header .arrow.expanded { transform: rotate(90deg); }
.nav-item-header .icon { width: 1rem; text-align: center; font-size: 0.75rem; }
.nav-children { padding-left: 1rem; }
.nav-symbol {
  display: block;
  padding: 0.25rem 1rem 0.25rem 2rem;
  font-size: 0.8125rem;
  color: var(--text-secondary, #475569);
  cursor: pointer;
  transition: background 0.1s;
}
.nav-symbol:hover { background: var(--sidebar-hover, #f1f5f9); }
.nav-symbol.active { color: var(--accent, #3b82f6); font-weight: 500; }
.nav-symbol .kind-badge {
  display: inline-block;
  font-size: 0.625rem;
  padding: 0.0625rem 0.375rem;
  border-radius: 3px;
  margin-right: 0.375rem;
  font-weight: 500;
  text-transform: uppercase;
}
.kind-function { background: #dbeafe; color: #1d4ed8; }
.kind-class { background: #fef3c7; color: #b45309; }
.kind-interface { background: #d1fae5; color: #047857; }
.kind-type { background: #e0e7ff; color: #4338ca; }
.kind-variable { background: #fce7f3; color: #be185d; }
.kind-method { background: #ede9fe; color: #6d28d9; }
.kind-enum { background: #ccfbf1; color: #0f766e; }

.page-header { margin-bottom: 2rem; }
.page-header h1 { font-size: 2rem; font-weight: 700; margin-bottom: 0.5rem; }
.page-header .description { font-size: 1.125rem; color: var(--text-secondary, #475569); }
.page-header .meta { font-size: 0.8125rem; color: var(--text-muted, #94a3b8); margin-top: 0.5rem; }

.symbol-card {
  background: var(--bg-secondary, #f8fafc);
  border: 1px solid var(--border, #e2e8f0);
  border-radius: 8px;
  padding: 1.25rem;
  margin-bottom: 1rem;
}
.symbol-card .symbol-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem; }
.symbol-card .symbol-name { font-size: 1.125rem; font-weight: 600; }
.symbol-card .symbol-signature {
  font-family: ${ir.theme.codeFont || 'JetBrains Mono, Fira Code, monospace'};
  font-size: 0.8125rem;
  color: var(--text-secondary, #475569);
  background: var(--code-bg, #f8fafc);
  padding: 0.5rem 0.75rem;
  border-radius: 4px;
  margin-bottom: 0.75rem;
  overflow-x: auto;
}
.symbol-card .symbol-description { font-size: 0.9375rem; margin-bottom: 0.75rem; }
.symbol-card .params-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; margin-bottom: 0.75rem; }
.symbol-card .params-table th, .symbol-card .params-table td {
  padding: 0.375rem 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--border, #e2e8f0);
}
.symbol-card .params-table th { font-weight: 600; color: var(--text-secondary, #475569); font-size: 0.75rem; text-transform: uppercase; }
.symbol-card .deprecated-badge {
  display: inline-block;
  background: #fecaca;
  color: #991b1b;
  font-size: 0.6875rem;
  padding: 0.125rem 0.5rem;
  border-radius: 3px;
  font-weight: 500;
}

.code-editor-container {
  border: 1px solid var(--border, #e2e8f0);
  border-radius: 8px;
  overflow: hidden;
  margin: 1rem 0;
}
.code-editor-container .CodeMirror {
  height: auto;
  min-height: 60px;
  font-family: ${ir.theme.codeFont || 'JetBrains Mono, Fira Code, monospace'};
  font-size: 0.8125rem;
}
.code-editor-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0.75rem;
  background: var(--bg-tertiary, #f1f5f9);
  border-bottom: 1px solid var(--border, #e2e8f0);
  font-size: 0.75rem;
  color: var(--text-muted, #94a3b8);
}
.code-editor-toolbar button {
  background: var(--accent, #3b82f6);
  color: white;
  border: none;
  padding: 0.25rem 0.75rem;
  border-radius: 4px;
  font-size: 0.75rem;
  cursor: pointer;
}
.code-editor-toolbar button:hover { background: var(--accent-hover, #2563eb); }

.api-explorer { }
.api-group {
  border: 1px solid var(--border, #e2e8f0);
  border-radius: 8px;
  margin-bottom: 1rem;
  overflow: hidden;
}
.api-group-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  background: var(--bg-secondary, #f8fafc);
  cursor: pointer;
  font-weight: 500;
  font-size: 0.9375rem;
}
.api-group-header:hover { background: var(--bg-tertiary, #f1f5f9); }
.api-endpoint {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 1rem 0.5rem 2.5rem;
  border-top: 1px solid var(--border, #e2e8f0);
  font-size: 0.875rem;
}
.api-method {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.125rem 0.5rem;
  border-radius: 3px;
  min-width: 4rem;
  text-align: center;
  text-transform: uppercase;
}
.method-GET { background: #d1fae5; color: #047857; }
.method-POST { background: #dbeafe; color: #1d4ed8; }
.method-PUT { background: #fef3c7; color: #b45309; }
.method-DELETE { background: #fecaca; color: #991b1b; }
.method-PATCH { background: #e0e7ff; color: #4338ca; }

.custom-page-content { line-height: 1.8; }
.custom-page-content h1 { font-size: 2rem; font-weight: 700; margin-bottom: 1rem; }
.custom-page-content h2 { font-size: 1.5rem; font-weight: 600; margin-top: 2rem; margin-bottom: 0.75rem; }
.custom-page-content h3 { font-size: 1.25rem; font-weight: 600; margin-top: 1.5rem; margin-bottom: 0.5rem; }
.custom-page-content p { margin-bottom: 1rem; }
.custom-page-content ul, .custom-page-content ol { margin-bottom: 1rem; padding-left: 1.5rem; }
.custom-page-content li { margin-bottom: 0.25rem; }
.custom-page-content blockquote {
  border-left: 3px solid var(--accent, #3b82f6);
  padding-left: 1rem;
  margin: 1rem 0;
  color: var(--text-secondary, #475569);
}
.custom-page-content table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
.custom-page-content th, .custom-page-content td {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--border, #e2e8f0);
  text-align: left;
}
.custom-page-content th { background: var(--bg-secondary, #f8fafc); font-weight: 600; }
.custom-page-content img { max-width: 100%; border-radius: 8px; }

.homepage { text-align: center; padding: 4rem 2rem; }
.homepage h1 { font-size: 2.5rem; font-weight: 800; margin-bottom: 1rem; }
.homepage p { font-size: 1.125rem; color: var(--text-secondary, #475569); max-width: 600px; margin: 0 auto 2rem; }
.homepage .stats { display: flex; justify-content: center; gap: 2rem; margin-top: 2rem; }
.homepage .stat { text-align: center; }
.homepage .stat-value { font-size: 2rem; font-weight: 700; color: var(--accent, #3b82f6); }
.homepage .stat-label { font-size: 0.875rem; color: var(--text-muted, #94a3b8); }

@media (max-width: 768px) {
  .sidebar { transform: translateX(-100%); }
  .sidebar.open { transform: translateX(0); }
  .main-content { margin-left: 0; padding: 1rem; }
  .homepage { padding: 2rem 1rem; }
  .homepage .stats { flex-direction: column; gap: 1rem; }
}
`;
}

function generateJS(ir: ProjectIR, searchIndexJson: string): string {
  const data = JSON.stringify({
    name: ir.name,
    version: ir.version,
    description: ir.description,
    modules: ir.modules,
    routes: ir.routes,
    customPages: ir.customPages,
    theme: ir.theme,
    searchIndex: ir.searchIndex,
  });

  return `
(function() {
  'use strict';

  var DATA = ${data};
  var SEARCH_INDEX = ${searchIndexJson};

  var state = {
    currentRoute: 'home',
    currentParams: {},
    sidebarOpen: false,
    searchQuery: '',
    searchResults: [],
    expandedModules: {}
  };

  function navigate(hash) {
    var route = 'home';
    var params = {};
    if (hash && hash.startsWith('#/')) {
      var parts = hash.slice(2).split('/');
      route = parts[0];
      if (parts.length > 1) params.id = parts.slice(1).join('/');
    }
    state.currentRoute = route;
    state.currentParams = params;
    render();
  }

  window.addEventListener('hashchange', function() { navigate(window.location.hash); });

  function render() {
    var root = document.getElementById('root');
    root.innerHTML = '';
    root.appendChild(createLayout());
  }

  function createLayout() {
    var layout = el('div', { className: 'app-layout' });
    layout.appendChild(createSidebar());
    layout.appendChild(createMainContent());
    return layout;
  }

  function createSidebar() {
    var sidebar = el('div', { className: 'sidebar' + (state.sidebarOpen ? ' open' : '') });
    sidebar.appendChild(el('div', { className: 'sidebar-header' }, [
      el('h1', {}, [txt(DATA.name)]),
      el('div', { className: 'version' }, [txt('v' + DATA.version)])
    ]));
    sidebar.appendChild(createSearch());
    sidebar.appendChild(createNavTree());
    return sidebar;
  }

  function createSearch() {
    var container = el('div', { className: 'search-container' });
    var input = el('input', { className: 'search-input', placeholder: 'Search documentation...', type: 'text' });
    var results = el('div', { className: 'search-results' });
    container.appendChild(input);
    container.appendChild(results);

    var debounceTimer;
    input.addEventListener('input', function() {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(function() {
        var q = input.value.trim().toLowerCase();
        if (!q) { results.classList.remove('active'); return; }
        var hits = [];
        try {
          var idx = lunr.Index.load(SEARCH_INDEX);
          var searchResults = idx.search(q);
          for (var i = 0; i < Math.min(searchResults.length, 10); i++) {
            var ref = searchResults[i].ref;
            var entry = DATA.searchIndex.find(function(e) { return e.id === ref; });
            if (entry) hits.push(entry);
          }
        } catch(e) {
          for (var i = 0; i < DATA.searchIndex.length && hits.length < 10; i++) {
            var entry = DATA.searchIndex[i];
            if (entry.title.toLowerCase().includes(q) || entry.description.toLowerCase().includes(q)) {
              hits.push(entry);
            }
          }
        }
        results.innerHTML = '';
        if (hits.length === 0) {
          results.appendChild(el('div', { className: 'search-result-item' }, [txt('No results found')]));
        } else {
          hits.forEach(function(hit) {
            var item = el('div', { className: 'search-result-item' });
            item.appendChild(el('div', { className: 'result-title' }, [txt(hit.title)]));
            if (hit.description) item.appendChild(el('div', { className: 'result-snippet' }, [txt(hit.description.slice(0, 100))]));
            item.addEventListener('click', function() {
              window.location.hash = hit.url;
              results.classList.remove('active');
              input.value = '';
            });
            results.appendChild(item);
          });
        }
        results.classList.add('active');
      }, 200);
    });
    document.addEventListener('click', function(e) {
      if (!container.contains(e.target)) results.classList.remove('active');
    });
    return container;
  }

  function createNavTree() {
    var nav = el('div', { className: 'nav-tree' });
    nav.appendChild(el('div', { className: 'nav-item' }, [
      createNavItemLink('Home', '#/home')
    ]));
    if (DATA.routes && DATA.routes.length > 0) {
      nav.appendChild(el('div', { className: 'nav-item' }, [
        createNavItemLink('API Explorer', '#/api-explorer')
      ]));
    }
    DATA.modules.forEach(function(mod) { nav.appendChild(createModuleNav(mod, 0)); });
    if (DATA.customPages && DATA.customPages.length > 0) {
      nav.appendChild(el('div', { className: 'nav-item-header', style: 'font-weight:600;font-size:0.75rem;text-transform:uppercase;padding-top:0.75rem;color:var(--text-muted)' }, [txt('Pages')]));
      DATA.customPages.forEach(function(page) {
        nav.appendChild(el('div', { className: 'nav-item' }, [
          createNavItemLink(page.title, '#/page/' + encodeURIComponent(page.id))
        ]));
      });
    }
    return nav;
  }

  function createNavItemLink(text, href) {
    var header = el('div', { className: 'nav-item-header' + (window.location.hash === href ? ' active' : '') });
    header.appendChild(el('span', { className: 'arrow' }, [txt('')]));
    header.appendChild(el('span', {}, [txt(text)]));
    header.addEventListener('click', function() { window.location.hash = href; });
    return header;
  }

  function createModuleNav(mod, depth) {
    var container = el('div', {});
    var hasChildren = mod.children && mod.children.length > 0;
    var hasSymbols = mod.symbols && mod.symbols.length > 0;
    var isExpanded = state.expandedModules[mod.id] !== false;

    var header = el('div', { className: 'nav-item-header' + (window.location.hash === '#/modules/' + encodeURIComponent(mod.id) ? ' active' : '') });
    var arrow = el('span', { className: 'arrow' + (isExpanded ? ' expanded' : '') }, [txt(hasChildren || hasSymbols ? '\\u25b6' : '')]);
    header.appendChild(arrow);
    header.appendChild(el('span', { className: 'icon' }, [txt('\\ud83d\\udcc1')]));
    header.appendChild(el('span', {}, [txt(mod.title)]));
    header.addEventListener('click', function() {
      if (hasChildren || hasSymbols) {
        state.expandedModules[mod.id] = !isExpanded;
        render();
      } else {
        window.location.hash = '#/modules/' + encodeURIComponent(mod.id);
      }
    });
    container.appendChild(header);

    if (isExpanded && (hasChildren || hasSymbols)) {
      var children = el('div', { className: 'nav-children' });
      if (mod.symbols) {
        mod.symbols.forEach(function(sym) {
          var symEl = el('div', { className: 'nav-symbol' + (window.location.hash === '#/symbol/' + encodeURIComponent(sym.id) ? ' active' : '') });
          var badge = el('span', { className: 'kind-badge kind-' + sym.kind }, [txt(sym.kind)]);
          symEl.appendChild(badge);
          symEl.appendChild(txt(sym.name));
          symEl.addEventListener('click', function() { window.location.hash = '#/symbol/' + encodeURIComponent(sym.id); });
          children.appendChild(symEl);
        });
      }
      if (mod.children) {
        mod.children.forEach(function(child) { children.appendChild(createModuleNav(child, depth + 1)); });
      }
      container.appendChild(children);
    }
    return container;
  }

  function createMainContent() {
    var main = el('main', { className: 'main-content' });
    switch (state.currentRoute) {
      case 'home': main.appendChild(createHomePage()); break;
      case 'modules': main.appendChild(createModulePage()); break;
      case 'symbol': main.appendChild(createSymbolPage()); break;
      case 'api-explorer': main.appendChild(createApiExplorer()); break;
      case 'page': main.appendChild(createCustomPage()); break;
      default: main.appendChild(createHomePage());
    }
    return main;
  }

  function createHomePage() {
    var container = el('div', { className: 'homepage' });
    container.appendChild(el('h1', {}, [txt(DATA.name)]));
    container.appendChild(el('p', {}, [txt(DATA.description)]));
    var totalSymbols = 0;
    var totalModules = 0;
    function countMods(mods) {
      mods.forEach(function(m) {
        totalModules++;
        totalSymbols += m.symbols ? m.symbols.length : 0;
        if (m.children) countMods(m.children);
      });
    }
    countMods(DATA.modules);
    var stats = el('div', { className: 'stats' });
    stats.appendChild(el('div', { className: 'stat' }, [
      el('div', { className: 'stat-value' }, [txt(String(totalModules))]),
      el('div', { className: 'stat-label' }, [txt('Modules')])
    ]));
    stats.appendChild(el('div', { className: 'stat' }, [
      el('div', { className: 'stat-value' }, [txt(String(totalSymbols))]),
      el('div', { className: 'stat-label' }, [txt('Symbols')])
    ]));
    if (DATA.routes && DATA.routes.length > 0) {
      var totalEndpoints = 0;
      DATA.routes.forEach(function(g) { totalEndpoints += g.endpoints.length; });
      stats.appendChild(el('div', { className: 'stat' }, [
        el('div', { className: 'stat-value' }, [txt(String(totalEndpoints))]),
        el('div', { className: 'stat-label' }, [txt('Endpoints')])
      ]));
    }
    container.appendChild(stats);
    return container;
  }

  function createModulePage() {
    var id = decodeURIComponent(state.currentParams.id || '');
    var mod = findModule(id);
    if (!mod) return el('div', {}, [txt('Module not found')]);

    var container = el('div', {});
    container.appendChild(el('div', { className: 'page-header' }, [
      el('h1', {}, [txt(mod.title)]),
      mod.description ? el('p', { className: 'description' }, [txt(mod.description)]) : null,
      el('div', { className: 'meta' }, [txt(mod.symbols.length + ' symbols' + (mod.children.length > 0 ? ', ' + mod.children.length + ' submodules' : ''))])
    ]));

    if (mod.children.length > 0) {
      container.appendChild(el('h2', { style: 'font-size:1.25rem;margin-bottom:0.75rem;margin-top:1.5rem' }, [txt('Submodules')]));
      mod.children.forEach(function(child) {
        var card = el('div', { className: 'symbol-card', style: 'cursor:pointer' });
        card.appendChild(el('div', { className: 'symbol-header' }, [
          el('span', { className: 'symbol-name' }, [txt(child.title)])
        ]));
        if (child.description) card.appendChild(el('div', { className: 'symbol-description' }, [txt(child.description)]));
        card.addEventListener('click', function() { window.location.hash = '#/modules/' + encodeURIComponent(child.id); });
        container.appendChild(card);
      });
    }

    if (mod.symbols.length > 0) {
      container.appendChild(el('h2', { style: 'font-size:1.25rem;margin-bottom:0.75rem;margin-top:1.5rem' }, [txt('Symbols')]));
      mod.symbols.forEach(function(sym) {
        container.appendChild(createSymbolCard(sym));
      });
    }
    return container;
  }

  function createSymbolPage() {
    var id = decodeURIComponent(state.currentParams.id || '');
    var sym = findSymbol(id);
    if (!sym) return el('div', {}, [txt('Symbol not found')]);
    var container = el('div', {});
    container.appendChild(el('div', { className: 'page-header' }, [
      el('h1', {}, [txt(sym.name)]),
      el('p', { className: 'description' }, [txt(sym.description)]),
      el('div', { className: 'meta' }, [txt('Defined in ' + sym.sourceFile + ':' + sym.lineNumber)])
    ]));
    container.appendChild(createSymbolCard(sym));
    return container;
  }

  function createSymbolCard(sym) {
    var card = el('div', { className: 'symbol-card' });
    var header = el('div', { className: 'symbol-header' });
    header.appendChild(el('span', { className: 'kind-badge kind-' + sym.kind }, [txt(sym.kind)]));
    header.appendChild(el('span', { className: 'symbol-name' }, [txt(sym.name)]));
    if (sym.jsdoc && sym.jsdoc.deprecated) header.appendChild(el('span', { className: 'deprecated-badge' }, [txt('Deprecated')]));
    card.appendChild(header);

    if (sym.signature) {
      card.appendChild(el('div', { className: 'symbol-signature' }, [txt(sym.signature)]));
    }
    if (sym.description) {
      card.appendChild(el('div', { className: 'symbol-description' }, [txt(sym.description)]));
    }

    if (sym.jsdoc && sym.jsdoc.params && sym.jsdoc.params.length > 0) {
      var table = el('table', { className: 'params-table' });
      var thead = el('thead', {});
      var headerRow = el('tr', {});
      ['Name', 'Type', 'Description'].forEach(function(h) {
        headerRow.appendChild(el('th', {}, [txt(h)]));
      });
      thead.appendChild(headerRow);
      table.appendChild(thead);
      var tbody = el('tbody', {});
      sym.jsdoc.params.forEach(function(p) {
        var row = el('tr', {});
        row.appendChild(el('td', {}, [txt(p.name + (p.optional ? '?' : ''))]));
        row.appendChild(el('td', {}, [txt(p.type)]));
        row.appendChild(el('td', {}, [txt(p.description)]));
        tbody.appendChild(row);
      });
      table.appendChild(tbody);
      card.appendChild(table);
    }

    if (sym.jsdoc && sym.jsdoc.returns) {
      card.appendChild(el('div', { style: 'font-size:0.875rem;margin-bottom:0.5rem' }, [
        el('strong', {}, [txt('Returns: ')]),
        txt(sym.jsdoc.returns.type + (sym.jsdoc.returns.description ? ' - ' + sym.jsdoc.returns.description : ''))
      ]));
    }

    if (sym.jsdoc && sym.jsdoc.examples && sym.jsdoc.examples.length > 0) {
      sym.jsdoc.examples.forEach(function(ex, i) {
        var editorContainer = el('div', { className: 'code-editor-container' });
        var toolbar = el('div', { className: 'code-editor-toolbar' });
        toolbar.appendChild(el('span', {}, [txt(ex.title || 'Example ' + (i + 1))]));
        var runBtn = el('button', {}, [txt('Run')]);
        toolbar.appendChild(runBtn);
        editorContainer.appendChild(toolbar);
        var codeArea = el('textarea', { style: 'display:none' }, [txt(ex.code)]);
        editorContainer.appendChild(codeArea);
        card.appendChild(editorContainer);

        setTimeout(function() {
          try {
            var editor = CodeMirror.fromTextArea(codeArea, {
              lineNumbers: true,
              mode: ex.language === 'typescript' ? 'text/typescript' : 'text/javascript',
              theme: 'dracula',
              readOnly: false,
              viewportMargin: Infinity
            });
            runBtn.addEventListener('click', function() {
              try {
                var result = eval(editor.getValue());
                alert('Result: ' + (result !== undefined ? result : 'undefined'));
              } catch(e) {
                alert('Error: ' + e.message);
              }
            });
          } catch(e) {}
        }, 10);
      });
    }

    card.addEventListener('click', function(e) {
      if (!e.target.closest('button') && !e.target.closest('.CodeMirror')) {
        window.location.hash = '#/symbol/' + encodeURIComponent(sym.id);
      }
    });
    return card;
  }

  function createApiExplorer() {
    var container = el('div', { className: 'api-explorer' });
    container.appendChild(el('div', { className: 'page-header' }, [
      el('h1', {}, [txt('API Explorer')]),
      el('p', { className: 'description' }, [txt('Explore and test the REST endpoints discovered in your codebase.')])
    ]));

    if (!DATA.routes || DATA.routes.length === 0) {
      container.appendChild(el('p', { style: 'color:var(--text-muted)' }, [txt('No REST endpoints were discovered in the source code.')]));
      return container;
    }

    DATA.routes.forEach(function(group) {
      var groupEl = el('div', { className: 'api-group' });
      var header = el('div', { className: 'api-group-header' });
      header.appendChild(el('span', {}, [txt(group.path)]));
      header.appendChild(el('span', { style: 'font-size:0.75rem;color:var(--text-muted)' }, [txt(group.endpoints.length + ' endpoint(s)')]));
      groupEl.appendChild(header);

      group.endpoints.forEach(function(ep) {
        var epEl = el('div', { className: 'api-endpoint' });
        var methodBadge = el('span', { className: 'api-method method-' + ep.method }, [txt(ep.method)]);
        epEl.appendChild(methodBadge);
        epEl.appendChild(el('span', { style: 'font-family:monospace' }, [txt(ep.path)]));
        if (ep.description) epEl.appendChild(el('span', { style: 'font-size:0.8125rem;color:var(--text-muted);margin-left:auto' }, [txt(ep.description)]));
        groupEl.appendChild(epEl);
      });
      container.appendChild(groupEl);
    });

    container.appendChild(el('div', { style: 'margin-top:2rem;padding:1rem;background:var(--bg-secondary);border-radius:8px;border:1px solid var(--border)' }, [
      el('h3', { style: 'margin-bottom:0.5rem' }, [txt('Test Endpoint')]),
      el('div', { style: 'display:flex;gap:0.5rem;margin-bottom:0.5rem' }, [
        el('input', { id: 'api-url', className: 'search-input', style: 'flex:1', placeholder: 'Enter endpoint URL (e.g. /api/users)', type: 'text' })
      ]),
      el('div', { style: 'display:flex;gap:0.5rem' }, [
        el('select', { id: 'api-method', style: 'padding:0.5rem;border:1px solid var(--border);border-radius:6px;background:var(--bg-primary);color:var(--text-primary)' }, [
          el('option', { value: 'GET' }, [txt('GET')]),
          el('option', { value: 'POST' }, [txt('POST')]),
          el('option', { value: 'PUT' }, [txt('PUT')]),
          el('option', { value: 'DELETE' }, [txt('DELETE')]),
          el('option', { value: 'PATCH' }, [txt('PATCH')])
        ]),
        el('button', { style: 'padding:0.5rem 1rem;background:var(--accent);color:white;border:none;border-radius:6px;cursor:pointer', id: 'api-send' }, [txt('Send Request')])
      ]),
      el('pre', { id: 'api-response', style: 'margin-top:0.75rem;display:none' })
    ]));

    setTimeout(function() {
      var sendBtn = document.getElementById('api-send');
      var urlInput = document.getElementById('api-url');
      var methodSelect = document.getElementById('api-method');
      var responsePre = document.getElementById('api-response');
      if (sendBtn && urlInput && methodSelect && responsePre) {
        sendBtn.addEventListener('click', function() {
          var url = urlInput.value.trim();
          var method = methodSelect.value;
          if (!url) { alert('Please enter a URL'); return; }
          responsePre.style.display = 'block';
          responsePre.textContent = 'Sending ' + method + ' ' + url + '...';
          fetch(url, { method: method })
            .then(function(res) { return res.text(); })
            .then(function(text) {
              try { text = JSON.stringify(JSON.parse(text), null, 2); } catch(e) {}
              responsePre.textContent = text;
            })
            .catch(function(err) {
              responsePre.textContent = 'Error: ' + err.message + '\\n\\nNote: CORS may prevent cross-origin requests. Try a relative URL or a CORS proxy.';
            });
        });
      }
    }, 10);

    return container;
  }

  function createCustomPage() {
    var id = decodeURIComponent(state.currentParams.id || '');
    var page = null;
    if (DATA.customPages) {
      for (var i = 0; i < DATA.customPages.length; i++) {
        if (DATA.customPages[i].id === id) { page = DATA.customPages[i]; break; }
      }
    }
    if (!page) return el('div', {}, [txt('Page not found')]);

    var container = el('div', { className: 'custom-page-content' });
    container.innerHTML = renderMarkdown(page.content);
    return container;
  }

  function renderMarkdown(md) {
    var html = md
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^# (.+)$/gm, '<h1>$1</h1>')
      .replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>')
      .replace(/\\*(.+?)\\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/^\\s*[-*]\\s+(.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\\/li>\\n?)+/g, '<ul>$&</ul>')
      .replace(/^\\d+\\.\\s+(.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\\/li>\\n?)+/g, function(m) { return '<ol>' + m + '</ol>'; })
      .replace(/```(\\w*)\\n([\\s\\S]*?)```/g, '<pre><code>$2</code></pre>')
      .replace(/\\[([^\\]]+)\\]\\(([^)]+)\\)/g, '<a href="$2">$1</a>')
      .replace(/\\n\\n/g, '</p><p>')
      .replace(/^(.+)$/gm, function(m) {
        if (m.startsWith('<')) return m;
        return m;
      });
    html = '<p>' + html + '</p>';
    html = html.replace(/<p><\\/p>/g, '');
    return html;
  }

  function findModule(id) {
    function search(mods) {
      for (var i = 0; i < mods.length; i++) {
        if (mods[i].id === id) return mods[i];
        if (mods[i].children) {
          var found = search(mods[i].children);
          if (found) return found;
        }
      }
      return null;
    }
    return search(DATA.modules);
  }

  function findSymbol(id) {
    function search(mods) {
      for (var i = 0; i < mods.length; i++) {
        if (mods[i].symbols) {
          for (var j = 0; j < mods[i].symbols.length; j++) {
            if (mods[i].symbols[j].id === id) return mods[i].symbols[j];
          }
        }
        if (mods[i].children) {
          var found = search(mods[i].children);
          if (found) return found;
        }
      }
      return null;
    }
    return search(DATA.modules);
  }

  function el(tag, attrs, children) {
    var elem = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function(k) {
        if (k === 'className') elem.className = attrs[k];
        else if (k === 'style') elem.style.cssText = attrs[k];
        else if (k.startsWith('on')) elem.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        else elem.setAttribute(k, attrs[k]);
      });
    }
    if (children) {
      children.forEach(function(child) {
        if (typeof child === 'string') elem.appendChild(document.createTextNode(child));
        else if (child) elem.appendChild(child);
      });
    }
    return elem;
  }

  function txt(str) { return document.createTextNode(str || ''); }

  navigate(window.location.hash || '#/home');
})();
`;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
