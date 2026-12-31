// Pictures of all eight landscapes. Usage: node scripts/shot.mjs http://localhost:5199/world.html <out> scripts/worlds.mjs
export default async (page, shot) => {
  const list = (process.env.P ?? '0,1,2,3,4,5,6,7').split(',');
  for (const i of list) { await page.goto(page.url().split('?')[0] + '?p=' + i); await page.waitForFunction('window.ready'); await shot('w' + i); }
};
