// Real frame times while a bot plays, on the real graphics card. Usage: node scripts/perf.mjs <url> [WxH@dpr] [quality] [seconds] [places]
import { chromium } from 'playwright';
const [, , url, size = '1366x768@1', quality = 'auto', sec = '4', places = 'title,0,1,2,3,4,5,6,7,map'] = process.argv, [, w, h, d] = /(\d+)x(\d+)@([\d.]+)/.exec(size).map(Number);
const b = await chromium.launch({ args: ['--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d });
await p.addInitScript((q) => localStorage.setItem('tuga-mash', JSON.stringify({ v: 1, stars: { '1-1': 1 }, seen: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `intro:${i}`).concat('match,tram,gull,drum,rooster,crate,tile,car,cod,net,chestnut,careto,paper,fog'.split(',').map((k) => `teach:${k}`)), set: { quality: q } })), quality);
await p.goto(url); await p.waitForFunction('window.game'); await p.mouse.click(5, h / 2); await p.waitForTimeout(700);
for (const k of places.split(',')) {
  if (k === 'map') await p.evaluate(() => window.game.flow.toMap()); else if (k !== 'title') await p.evaluate((i) => window.game.flow.begin(i * 10 + 5), Number(k)); if (k !== 'title') await p.waitForTimeout(2300);
  const r = await p.evaluate((sec) => new Promise((ok) => { const t = [], g = window.game; const start = performance.now(); let last = start, n = 0; const f = (now) => { t.push(now - last); last = now; const s = g.app.screen; if (s.sim && !s.sim.busy && s.sim.phase === 'play' && n++ % 4 === 0) { const m = s.hint(); if (m) { if (m[0] === m[1]) s.sim.tap(m[0]); else s.sim.swap(m[0], m[1]); } } if (now - start < sec * 1000) requestAnimationFrame(f); else { t.sort((a, b) => a - b); ok({ fps: Math.round((1000 * t.length) / (now - start)), p95: +t[Math.floor(t.length * 0.95)].toFixed(1), max: +t[t.length - 1].toFixed(0), q: g.stage.quality, tri: g.stage.gl.info.render.triangles, calls: g.stage.gl.info.render.calls }); } }; requestAnimationFrame(f); }), Number(sec));
  console.log(k.padEnd(6), JSON.stringify(r));
}
await b.close();
