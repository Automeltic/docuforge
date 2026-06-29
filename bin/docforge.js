#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadConfig, writeDefaultConfig } from '../src/config/loader.js';
import { buildIR, writeIR } from '../src/ir/builder.js';
import { buildSearchIndex } from '../src/search/indexer.js';
import { optimizeAssets, generatePrefetchHints } from '../src/optimizer/index.js';
import { startDevServer } from '../src/server/index.js';
import { generateSite } from '../src/site/generator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = fs.readJsonSync(path.join(__dirname, '..', 'package.json'));

const program = new Command();

program
  .name('docforge')
  .description('DocuForge - Turn your code into interactive documentation')
  .version(pkg.version);

program
  .command('init')
  .description('Initialize docforge.yml in the current directory')
  .action(async () => {
    console.log(chalk.cyan('\n  ⚡ DocuForge Init\n'));
    const rootDir = process.cwd();
    writeDefaultConfig(rootDir);
    console.log(chalk.green('  ✓ Created docforge.yml'));
    console.log(chalk.gray('  ✓ Created docs/ directory'));
    fs.ensureDirSync(path.join(rootDir, 'docs'));
    const sampleDoc = `# Welcome to DocuForge

This is a sample documentation page. Add Markdown files to the \`docs/\` directory
and they will automatically be included in your documentation site.

## Getting Started

Edit this file or create new \`.md\` files in the \`docs/\` directory.
`;
    fs.writeFileSync(path.join(rootDir, 'docs', 'getting-started.md'), sampleDoc, 'utf-8');
    console.log(chalk.gray('  ✓ Created docs/getting-started.md'));
    console.log(chalk.gray('\n  Run ') + chalk.cyan('docforge build') + chalk.gray(' to generate your documentation site.\n'));
  });

program
  .command('build')
  .description('Build the documentation site')
  .option('-o, --output <dir>', 'Output directory')
  .option('--no-optimize', 'Skip asset optimization')
  .action(async (options) => {
    console.log(chalk.cyan('\n  ⚡ DocuForge Build\n'));
    const rootDir = process.cwd();
    const config = loadConfig(rootDir);
    const outputDir = options.output ? path.resolve(rootDir, options.output) : path.resolve(rootDir, config.outputDir);

    console.log(chalk.gray('  Parsing source files...'));
    const ir = buildIR(rootDir);

    console.log(chalk.gray('  Building search index...'));
    const { entries, index } = buildSearchIndex(ir);
    ir.searchIndex = entries;

    console.log(chalk.gray('  Generating static site...'));
    fs.ensureDirSync(outputDir);
    writeIR(ir, outputDir);
    await generateSite(ir, outputDir, index);

    if (options.optimize !== false) {
      console.log(chalk.gray('  Optimizing assets...'));
      const stats = await optimizeAssets(outputDir);
      console.log(chalk.gray(`    JS: ${(stats.jsSize / 1024).toFixed(1)} KB`));
      console.log(chalk.gray(`    CSS: ${(stats.cssSize / 1024).toFixed(1)} KB`));
      console.log(chalk.gray(`    Images: ${(stats.imageSize / 1024).toFixed(1)} KB`));
    }

    if (config.cdn.enabled) {
      console.log(chalk.gray('  Generating CDN prefetch hints...'));
      const hints = generatePrefetchHints(outputDir, config.cdn.baseUrl);
      const hintsPath = path.join(outputDir, 'prefetch-hints.html');
      fs.writeFileSync(hintsPath, hints.join('\n'), 'utf-8');
    }

    if (config.deploymentHooks.afterBuild.length > 0) {
      console.log(chalk.gray('  Running deployment hooks...'));
      for (const hook of config.deploymentHooks.afterBuild) {
        try {
          const { execSync } = await import('child_process');
          execSync(hook, { cwd: rootDir, stdio: 'inherit' });
          console.log(chalk.green(`  ✓ Hook executed: ${hook}`));
        } catch (err) {
          console.error(chalk.red(`  ✗ Hook failed: ${hook}`));
          console.error(chalk.red(`    ${err.message}`));
        }
      }
    }

    console.log(chalk.green(`\n  ✓ Documentation generated in ${outputDir}\n`));
  });

program
  .command('dev')
  .description('Start the development server with live preview')
  .option('-p, --port <port>', 'Port number', '3000')
  .option('-h, --host <host>', 'Host address', 'localhost')
  .action((options) => {
    console.log(chalk.cyan('\n  ⚡ DocuForge Dev Server\n'));
    const rootDir = process.cwd();
    const port = parseInt(options.port, 10);
    startDevServer(rootDir, port, options.host);
  });

program.parse(process.argv);
