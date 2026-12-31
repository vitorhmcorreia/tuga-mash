// Pictures of the development gallery. Usage: node scripts/shot.mjs http://localhost:5199/gallery.html <out> scripts/gallery.mjs
export default async (page, shot) => { await page.waitForFunction('window.ready', null, { timeout: 12000 }); await shot('gallery'); };
