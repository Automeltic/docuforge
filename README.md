# DocuForge

**Lightweight NodeJS CLI that turns any JavaScript or TypeScript repository into a polished, interactive documentation site with a single command.**

DocuForge parses source files and JSDoc comments to build a hierarchical navigation tree, embeds live code editors powered by CodeMirror for each snippet, and automatically crafts an API explorer for REST endpoints discovered in the code. Output is a self-contained, searchable static bundle ready to host anywhere.

## Features

- **Zero-config** — Run `docforge build` and get a complete documentation site
- **Source parsing** — Recursively scans your source directory, extracts exports, classes, functions, types, and JSDoc comments
- **Navigation tree** — Hierarchical sidebar built from your file structure
- **Live code editors** — CodeMirror-powered editable examples with a Run button
- **API Explorer** — Auto-discovers REST endpoints (Express, Fastify, etc.) with a try-it-out interface
- **Custom Markdown pages** — Add `.md` files to a `docs/` folder
- **Client-side search** — Lunr-based full-text search across all pages and code comments
- **Theme system** — Light, Dark, and Monokai themes with CSS variable overrides
- **Asset optimization** — JS/CSS minification via esbuild, image compression via Sharp
- **CDN prefetching** — Optional prefetch link generation
- **Deployment hooks** — Run shell commands after build (e.g. git push, netlify deploy)
- **Dev server** — Hot-reload preview with REST API for navigation, search, and symbols

## Installation

```bash
npm install -g docuforge
```

Or use directly with npx:

```bash
npx docuforge init
npx docuforge build
```

## Quick Start

```bash
# Initialize in your project
docforge init

# Build documentation
docforge build

# Start dev server
docforge dev
```

## Commands

| Command | Description |
|---------|-------------|
| `docforge init` | Creates `docforge.yml` and `docs/` directory |
| `docforge build` | Generates the static documentation site |
| `docforge dev` | Starts development server with live preview |

## Configuration

Edit `docforge.yml` in your project root:

```yaml
title: "My Project"
description: "Auto-generated documentation"
version: "1.0.0"
outputDir: "./dist"
sourceDir: "./src"
docsDir: "./docs"

theme:
  base: light          # light, dark, or monokai
  primaryColor: "#3b82f6"
  fontFamily: "Inter, system-ui, sans-serif"
  codeFont: "JetBrains Mono, Fira Code, monospace"
  overrides: {}

customPages: []
deploymentHooks:
  afterBuild: []
cdn:
  enabled: false
  baseUrl: ""
navigation:
  sortBy: name
  showPrivate: false
devServer:
  port: 3000
  host: "localhost"
```

## Output

The generated site is a fully static bundle in the `dist/` directory containing:

- `index.html` — Single-page application
- `styles.css` — All styles
- `app.js` — Application logic
- `search-index.json` — Pre-built Lunr search index
- `project.json` — Full project data

Host it anywhere: GitHub Pages, Netlify, Vercel, S3, or any static file server.

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test

# Build the CLI
npm run build
```

## License

MIT
