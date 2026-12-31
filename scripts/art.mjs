// Takes the icon and the social picture from the game itself. Usage: node scripts/art.mjs <url>
import { chromium } from 'playwright'; import { writeFileSync } from 'node:fs';
const url = process.argv[2], b = await chromium.launch({ args: ['--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 }, locale: 'pt-PT' });
await p.goto(url); await p.waitForFunction('window.game'); await p.evaluate(() => { window.game.manual(true); window.game.stage.setQuality('high'); window.game.run(75, 1 / 30); }); await p.waitForTimeout(600);
await p.evaluate(() => { document.querySelector('.top').style.visibility = 'hidden'; }); await p.screenshot({ path: 'public/social.jpg', type: 'jpeg', quality: 86 });
const made = await p.evaluate(async () => {
  const { makeIcons } = await import('/src/game/icons.ts'), { nata } = await import('/src/render/pieces.ts'), { drawTile } = await import('/src/render/azulejo.ts'), src = makeIcons(window.game.stage.gl, { nata: nata(), sardine: nata() }, 512).nata, im = new Image(); im.src = src; await im.decode(); const t = drawTile(0, 512), out = {};
  for (const [n, s, mask] of [['icon-512', 512, 0], ['icon-192', 192, 0], ['icon-180', 180, 1], ['icon-mask', 512, 1]]) { const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); if (!mask) { x.beginPath(); x.roundRect(0, 0, s, s, s * 0.2); x.clip(); } x.drawImage(t, 0, 0, s, s); x.fillStyle = '#1546a8b8'; x.fillRect(0, 0, s, s); const k = s * (mask ? 0.72 : 0.88); x.shadowColor = '#0008'; x.shadowBlur = s * 0.05; x.shadowOffsetY = s * 0.025; x.drawImage(im, (s - k) / 2, (s - k) / 2, k, k); out[n] = c.toDataURL('image/png').split(',')[1]; }
  return out; });
for (const [n, d] of Object.entries(made)) writeFileSync(`public/${n}.png`, Buffer.from(d, 'base64')); console.log(Object.keys(made).join(' ')); await b.close();
