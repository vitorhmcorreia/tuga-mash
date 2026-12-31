// Still pictures of the development board at chosen moments (page opened with ?step).
export default async (page, shot) => {
  await page.waitForFunction('window.ready');
  const go = async (n, name) => { await page.evaluate((k) => run(k), n); if (name) await shot(name); };
  await go(70, 'b0');
  const at = (x, y) => y * 9 + x;
  await page.evaluate((i) => sim.tap(i), at(1, 6)); await go(12, 'b1'); await go(150);
  await page.evaluate(() => { const i = sim.grid.findIndex((p) => p?.special === 'drum'); if (i >= 0) sim.tap(i); else sim.swap(40, 41); }); await go(14, 'b2'); await go(150);
  await page.evaluate(() => { const i = sim.grid.findIndex((p) => p?.special === 'gull'); if (i >= 0) sim.tap(i); }); await go(24, 'b3'); await go(150);
  await page.evaluate(() => { const i = sim.grid.findIndex((p) => p?.special === 'rooster'); if (i >= 0) sim.tap(i); }); await go(38, 'b4');
};
