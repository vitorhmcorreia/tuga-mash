import { expect, it } from 'vitest';
import { LEVELS } from '../../src/content/levels';
import { Rng } from '../../src/core/rng';
import { chooseMove } from '../../src/sim/bot';
import { Sim } from '../../src/sim/sim';
const GAMES = 24;
/** Hard levels get more games: with 24, luck hid a level 10 that was won 57% of the time behind a score of 71%. */
const MANY = 300;
/** Seeds here are ones the tuner never used, so this checks the limits rather than repeating them. */
export function balance(regions: number[]) {
  for (const r of regions) it(`region ${r + 1} is fair`, () => {
    const rate = LEVELS.filter((l) => l.region === r).map((l) => {
      let won = 0; const games = l.hard ? MANY : GAMES;
      for (let g = 0; g < games; g++) {
        const s = new Sim(l.spec, 700_000 + g * 31), rng = new Rng(g + 5000); s.mute = true; s.settle();
        while (s.phase === 'play' && s.moves > 0) { const m = chooseMove(s, { skill: 0.9, look: 0 }, rng); if (!m) break; if (m.a === m.b) s.tap(m.a); else s.swap(m.a, m.b); for (let k = 0; k < 4000 && s.phase === 'play' && (s.busy || k < 1); k++) s.step(); }
        if (s.phase !== 'play' && s.phase !== 'lost') won++;
      }
      return { id: l.id, hard: l.hard, rate: won / games };
    });
    console.log(rate.map((x) => `${x.id} ${Math.round(x.rate * 100)}%${x.hard ? '*' : ''}`).join('  '));
    for (const x of rate) expect(x.rate, `${x.id} is too hard`).toBeGreaterThanOrEqual(x.hard ? 0.15 : 0.4);
    const easy = rate.filter((x) => !x.hard), mean = (l: typeof rate) => l.reduce((a, x) => a + x.rate, 0) / l.length;
    if (r > 2) expect(mean(rate), 'the later regions still ask something of the player').toBeLessThan(0.92);
    // The line the tuner aims for (D28), less a tenth for luck
    for (const x of rate.filter((q) => q.hard)) expect(x.rate, `${x.id} is a wall, not a step (D28)`).toBeGreaterThanOrEqual(0.68 - (r / 7) * 0.36);
    if (r > 1) expect(mean(rate.filter((x) => x.hard)), 'hard levels are harder').toBeLessThan(mean(easy));
  }, 170_000);
}
