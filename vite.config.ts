import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Writes the service worker with the list of files of this build. */
const offline = (): Plugin => ({
  name: 'offline', apply: 'build',
  generateBundle(_, bundle) {
    const files = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', ...Object.keys(bundle).filter((f) => f.startsWith('assets/')).map((f) => `./${f}`)].sort(), src = readFileSync(new URL('./src/pwa/sw.js', import.meta.url), 'utf8');
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: src.replace('__BUILD__', createHash('sha256').update(src + files.join()).digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(files)) });
  },
});
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1200 }, plugins: [offline()] });
