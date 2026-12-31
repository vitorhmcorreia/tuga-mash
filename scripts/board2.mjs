// One special at a time on fresh boards.
export default async (page, shot) => {
  await page.waitForFunction('window.ready');
  await page.evaluate(() => run(70)); await shot('c0');
  for (const [i, x, n] of [[1, 5, 16], [2, 6, 26], [3, 4, 44]]) {
    await page.reload(); await page.waitForFunction('window.ready');
    await page.evaluate(([x, n]) => { run(70); const k = sim.grid.findIndex((p) => p?.special === { 5: 'drum', 6: 'gull', 4: 'rooster' }[x]); sim.tap(k); run(n); }, [x, n]);
    await shot('c' + i);
  }
};
