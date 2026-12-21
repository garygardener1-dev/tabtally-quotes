import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Injects all built Vite assets (JS/CSS including jspdf & html2canvas chunks)
 * into dist/sw.js so the installed PWA works 100% offline on first launch.
 */
function injectSwPrecachePlugin(): Plugin {
  return {
    name: 'tabtally-sw-precache',
    apply: 'build',
    closeBundle() {
      const distDir = resolve(import.meta.dirname, 'dist');
      const swPath = resolve(distDir, 'sw.js');
      const assetsDir = resolve(distDir, 'assets');
      if (!existsSync(swPath) || !existsSync(assetsDir)) return;

      const assetUrls = readdirSync(assetsDir).map((file) => `/assets/${file}`);
      const swContent = readFileSync(swPath, 'utf-8');
      const updated = swContent.replace(
        '/*__PRECACHE_ASSETS__*/',
        assetUrls.map((u) => `  '${u}',`).join('\n')
      );
      writeFileSync(swPath, updated, 'utf-8');
    },
  };
}

export default defineConfig({
  plugins: [react(), injectSwPrecachePlugin()],
});
