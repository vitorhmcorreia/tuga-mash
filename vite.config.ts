import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Writes the service worker with the list of files of this build, and the licences of what is inside it. */
const offline = (): Plugin => ({
  name: 'offline', apply: 'build',
  generateBundle(_, bundle) {
    const fixed = ['manifest.webmanifest', 'icon.svg', 'icon-192.png', 'voice/index.json'], root = new URL('./', import.meta.url), files = ['./', ...fixed.map((f) => `./${f}`), ...Object.keys(bundle).filter((f) => f.startsWith('assets/')).map((f) => `./${f}`)].sort(), src = readFileSync(new URL('./src/pwa/sw.js', import.meta.url), 'utf8');
    // Names under assets/ change with their contents. These do not, so their contents count towards the version.
    const mark = createHash('sha256').update(src + files.join()); for (const f of fixed) mark.update(readFileSync(new URL(`public/${f}`, root)));
    const libs = ['three', '@fontsource/lilita-one', '@fontsource-variable/baloo-2']; this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: libs.map((l) => `${l}\n\n${readFileSync(new URL(`node_modules/${l}/LICENSE`, root), 'utf8').trim()}\n`).join(`\n${'-'.repeat(80)}\n\n`) });
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: src.replace('__BUILD__', mark.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(files)) });
  },
});
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1200 }, plugins: [offline()] });
