import fs from 'fs-extra';
import path from 'path';
import yaml from 'js-yaml';
import { DocuforgeConfig } from '../types.js';
import { DEFAULT_CONFIG } from './defaults.js';

export function loadConfig(rootDir: string): DocuforgeConfig {
  const configPath = path.join(rootDir, 'docforge.yml');
  if (!fs.existsSync(configPath)) {
    return { ...DEFAULT_CONFIG };
  }
  const raw = fs.readFileSync(configPath, 'utf-8');
  const parsed = yaml.load(raw) as Record<string, any>;
  if (!parsed || typeof parsed !== 'object') {
    return { ...DEFAULT_CONFIG };
  }
  return mergeConfig(DEFAULT_CONFIG, parsed);
}

function mergeConfig(base: DocuforgeConfig, override: Record<string, any>): DocuforgeConfig {
  const result = { ...base };
  if (override.title) result.title = String(override.title);
  if (override.description) result.description = String(override.description);
  if (override.version) result.version = String(override.version);
  if (override.outputDir) result.outputDir = String(override.outputDir);
  if (override.sourceDir) result.sourceDir = String(override.sourceDir);
  if (override.docsDir) result.docsDir = String(override.docsDir);
  if (override.theme) {
    result.theme = { ...result.theme, ...override.theme };
    if (override.theme.overrides) {
      result.theme.overrides = { ...result.theme.overrides, ...override.theme.overrides };
    }
  }
  if (override.customPages) result.customPages = override.customPages;
  if (override.deploymentHooks) {
    result.deploymentHooks = { ...result.deploymentHooks, ...override.deploymentHooks };
  }
  if (override.cdn) {
    result.cdn = { ...result.cdn, ...override.cdn };
  }
  if (override.navigation) {
    result.navigation = { ...result.navigation, ...override.navigation };
  }
  if (override.devServer) {
    result.devServer = { ...result.devServer, ...override.devServer };
  }
  return result;
}

export function writeDefaultConfig(rootDir: string): void {
  const configPath = path.join(rootDir, 'docforge.yml');
  if (fs.existsSync(configPath)) {
    return;
  }
  const yamlContent = `# DocuForge Configuration
title: "My Project Documentation"
description: "Auto-generated documentation for my project"
version: "1.0.0"
outputDir: "./dist"
sourceDir: "./src"
docsDir: "./docs"

theme:
  base: light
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
`;
  fs.writeFileSync(configPath, yamlContent, 'utf-8');
}
