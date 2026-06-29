import fs from 'fs-extra';
import path from 'path';
import * as esbuild from 'esbuild';
import sharp from 'sharp';
import { glob } from 'glob';

export interface OptimizationResult {
  jsSize: number;
  cssSize: number;
  imageSize: number;
  totalSize: number;
}

export async function optimizeAssets(outputDir: string): Promise<OptimizationResult> {
  let jsSize = 0;
  let cssSize = 0;
  let imageSize = 0;

  const jsFiles = glob.sync('**/*.js', { cwd: outputDir, absolute: true });
  for (const file of jsFiles) {
    try {
      const content = await fs.readFile(file, 'utf-8');
      const result = await esbuild.transform(content, {
        minify: true,
        loader: 'js',
        target: 'es2020',
      });
      await fs.writeFile(file, result.code, 'utf-8');
      const stat = await fs.stat(file);
      jsSize += stat.size;
    } catch {
      const stat = await fs.stat(file);
      jsSize += stat.size;
    }
  }

  const cssFiles = glob.sync('**/*.css', { cwd: outputDir, absolute: true });
  for (const file of cssFiles) {
    try {
      const content = await fs.readFile(file, 'utf-8');
      const result = await esbuild.transform(content, {
        minify: true,
        loader: 'css',
      });
      await fs.writeFile(file, result.code, 'utf-8');
      const stat = await fs.stat(file);
      cssSize += stat.size;
    } catch {
      const stat = await fs.stat(file);
      cssSize += stat.size;
    }
  }

  const imageFiles = glob.sync('**/*.{png,jpg,jpeg,webp}', { cwd: outputDir, absolute: true });
  for (const file of imageFiles) {
    try {
      const ext = path.extname(file).toLowerCase();
      const img = sharp(file);
      const metadata = await img.metadata();
      if (metadata.width && metadata.width > 1920) {
        const resized = img.resize(1920);
        if (ext === '.png') {
          await resized.png({ quality: 80 }).toFile(file + '.tmp');
        } else {
          await resized.jpeg({ quality: 80 }).toFile(file + '.tmp');
        }
        await fs.move(file + '.tmp', file, { overwrite: true });
      }
      const stat = await fs.stat(file);
      imageSize += stat.size;
    } catch {
      const stat = await fs.stat(file);
      imageSize += stat.size;
    }
  }

  const totalSize = jsSize + cssSize + imageSize;
  return { jsSize, cssSize, imageSize, totalSize };
}

export function generatePrefetchHints(outputDir: string, cdnBaseUrl: string): string[] {
  const hints: string[] = [];
  const assets = glob.sync('**/*.{js,css,png,jpg,webp,svg,woff2}', { cwd: outputDir });
  for (const asset of assets.slice(0, 10)) {
    const url = cdnBaseUrl ? `${cdnBaseUrl}/${asset}` : `/${asset}`;
    hints.push(`<link rel="prefetch" href="${url}">`);
  }
  return hints;
}
