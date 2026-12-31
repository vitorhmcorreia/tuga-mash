// The second half of the tour, with a save that is well under way. Set STEPS to choose: map,card,play,tools,win,lose,album,settings,daily,tavern,lunch,end,title
import { readFileSync } from 'node:fs';
export default async (page, shot) => {
  const tag = process.env.TAG ?? '', steps = (process.env.STEPS ?? 'map,card,play,win,lose,album,settings,daily,tavern,lunch').split(','), done = Number(process.env.DONE ?? 34), lang = process.env.L ?? 'pt', lv = Number(process.env.LV ?? done);
  const ids = []; for (let r = 1; r <= 8; r++) for (let n = 1; n <= 10; n++) ids.push(`${r}-${n}`);
  const save = { v: 1, stars: Object.fromEntries(ids.slice(0, done).map((k, i) => [k, 1 + (i * 7) % 3])), seen: ['intro:0', 'intro:1', 'intro:2', 'intro:3', 'intro:4', 'intro:5', 'intro:6', 'intro:7', ...'match,tram,gull,drum,rooster,crate,tile,car,cod,net,chestnut,careto,paper,fog'.split(',').map((k) => `teach:${k}`)], stickers: ['nata', 'grapes', 'car', 'tram', 'gull', 'sardine'], tavern: { orders: 6, score: 18200 }, daily: { last: '2026-12-30', streak: 3, best: 3, score: 9000, stars: 2 }, set: { lang, quality: 'high' } };
  await page.addInitScript((s) => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('tuga-mash', JSON.stringify(s)); } }, save); await page.reload();
  const run = (n, dt = 1 / 30) => page.evaluate(([n, dt]) => window.game.run(n, dt), [n, dt]), tap = (q) => page.evaluate((q) => document.querySelector(q).click(), q), ev = (f, a) => page.evaluate(f, a), go = async (f, a) => { await ev(f, a); await page.waitForTimeout(1500); await run(50); };
  await page.waitForFunction('window.game'); await ev(() => window.game.manual(true));
  const snap = async (n) => { await page.waitForTimeout(450); await shot(tag + n); };
  for (const s of steps) {
    await ev(() => document.querySelectorAll('.veil,.toast').forEach((e) => e.remove()));
    if (s === 'title') { await run(60); await snap('title'); }
    if (s === 'map') { await go(() => { window.game.flow.toMap(); }); await snap('map'); }
    if (s === 'card') { await ev((lv) => window.game.flow.level(lv), lv); await snap('card'); }
    if (s === 'play' || s === 'win' || s === 'lose' || s === 'tools') {
      await go((lv) => { window.game.flow.begin(lv); }, lv); await run(30);
      if (s === 'play') { for (let k = 0; k < 6; k++) { await ev(() => { const g = window.game, m = g.app.screen.hint(); if (m) m[0] === m[1] ? g.app.screen.sim.tap(m[0]) : g.app.screen.sim.swap(m[0], m[1]); }); await run(k === 5 ? 16 : 70); } await snap('play'); }
      if (s === 'tools') { await tap('.tool'); await run(10); await snap('tools'); }
      if (s === 'win') { await ev(() => { const m = window.game.app.screen.sim; for (const g of m.goals) g.got = g.need; m.grid.forEach((p, i) => { if (p?.block === 'paper') m.spoon(i); }); m.moves = 12; m.still = false; const a = window.game.app.screen.hint(); if (a) m.swap(a[0], a[1]); }); await run(75); await snap('party'); await run(400); await page.waitForTimeout(1500); await run(40); await snap('win'); }
      if (s === 'lose') { await ev(() => { const m = window.game.app.screen.sim; m.moves = 1; const a = window.game.app.screen.hint(); if (a) a[0] === a[1] ? m.tap(a[0]) : m.swap(a[0], a[1]); }); await run(260); await snap('lose'); }
    }
    if (s === 'album' || s === 'settings') { await go(() => { window.game.flow.toTitle(); }); await tap(s === 'album' ? '.row .btn:nth-child(3)' : '.top .round'); await snap(s); }
    if (s === 'daily' || s === 'tavern') { await go(() => { window.game.flow.toTitle(); }); await ev((s) => window.game.flow[s](), s); await snap(s); await tap('.veil .main'); await page.waitForTimeout(1600); await run(60); await snap(s + '2'); }
    if (s === 'lunch') { await go(() => { window.game.flow.toLunch(Number(new URLSearchParams(location.search).get('f') ?? -1)); }); await snap('lunch'); }
    if (s === 'end') { await go(() => { window.game.flow.toLunch(7); }); await run(420); await snap('end'); }
  }
};
