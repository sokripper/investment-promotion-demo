import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const OFFLINE_FILENAME = '智招通_招商平台演示版_政务网离线单文件.html';

function inlineSingleHtmlPlugin(): Plugin {
  return {
    name: 'inline-single-html-iife',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      let cssCode = '';
      let jsCode = '';
      const assetKeysToDelete: string[] = [];

      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type === 'asset' && fileName.endsWith('.css')) {
          cssCode += typeof chunk.source === 'string' ? chunk.source : chunk.source.toString();
          assetKeysToDelete.push(fileName);
        } else if (chunk.type === 'chunk' && chunk.isEntry) {
          jsCode += chunk.code;
          assetKeysToDelete.push(fileName);
        }
      }

      const offlineReadabilityCss = `
html { font-size: 110%; }
.text-\\[10px\\] { font-size: 11px !important; }
.text-\\[11px\\] { font-size: 12.5px !important; }
.text-\\[13px\\] { font-size: 14.5px !important; }
.text-\\[14px\\] { font-size: 15.5px !important; }
`;
      const safeJs = jsCode.replace(/<\/script>/gi, '<\\/script>');
      const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>智招通 · 一体化招商项目数字化平台（离线演示版）</title>
    <style>${cssCode}${offlineReadabilityCss}</style>
  </head>
  <body class="bg-slate-50 text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
    <div id="root"></div>
    <script>${safeJs}</script>
  </body>
</html>`;

      for (const key of assetKeysToDelete) {
        delete bundle[key];
      }

      const htmlChunk = bundle['index.html'];
      if (htmlChunk && htmlChunk.type === 'asset') {
        htmlChunk.source = html;
      }

      // Also write a ready-to-share copy directly into the project root
      const outPath = path.resolve(__dirname, OFFLINE_FILENAME);
      fs.writeFileSync(outPath, html, 'utf-8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), inlineSingleHtmlPlugin()],
  build: {
    outDir: 'dist-offline',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    modulePreload: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'app.js',
        assetFileNames: 'app.[ext]',
      },
    },
  },
});
