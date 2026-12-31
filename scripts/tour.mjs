// Walks through the main screens and photographs them. Usage: node scripts/shot.mjs http://localhost:5199/ <out> scripts/tour.mjs [WxH]
export default async (page, shot) => {
  const tag = process.env.TAG ?? '', run = (n, dt = 1 / 30) => page.evaluate(([n, dt]) => window.game.run(n, dt), [n, dt]);
  const tap = (q) => page.evaluate((q) => document.querySelector(q).click(), q);
  await page.waitForFunction('window.game'); await page.evaluate(() => window.game.manual(true)); await page.waitForTimeout(500);
  const step = async (name) => { if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) return; await page.waitForTimeout(120); await shot(tag + name); };
  await run(60); await step('1title');
  await tap('.main'); await page.waitForTimeout(1600); await run(60); await step('2intro');
  await run(90); await page.keyboard.press('Enter'); await run(5); await page.keyboard.press('Enter'); await run(120); await step('3talk');
  await tap('.skip'); await page.waitForTimeout(1700); await run(60); await step('4play');
};
