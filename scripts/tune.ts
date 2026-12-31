// Sets the move limits from play, not by feel. A bot that judges by eye plays each level many times without a limit;
// the limit is where the chosen share of those games would have been won, and the stars come from the quicker ones.
// Usage: bun scripts/tune.ts <regions, e.g. 1,2> [games] [out.json]   (run several regions side by side, then scripts/tune.sh merges)
import { writeFileSync } from 'node:fs';
import { LEVELS } from '../src/content/levels';
import { Sim } from '../src/sim/sim';
import { chooseMove } from '../src/sim/bot';
import { Rng } from '../src/core/rng';

const regions = (process.argv[2] ?? '1').split(',').map((n) => Number(n) - 1), games = Number(process.argv[3] ?? 40), out: Record<string, number[]> = {};
/** Share of the bot's games that should be won: gentle at first, a real challenge at the end. The target of the hard level that closes each
 *  region goes down in a straight line, from 78% in Lisboa to 42% for the Sunday lunch, so that none of them is a wall (D28). */
const target = (region: number, n: number, hard: number) => (hard ? 0.78 - (region / 7) * 0.36 : region === 0 ? 0.94 - n * 0.012 : 0.9 - region * 0.035 - n * 0.006);
for (const l of LEVELS.filter((x) => regions.includes(x.region))) {
  const used: number[] = [], many = l.hard ? Math.max(300, games) : games; // 40 games can miss a target by over 20 points
  for (let g = 0; g < many; g++) {
    const s = new Sim({ ...l.spec, moves: 90 }, 1000 + g), r = new Rng(g);
    s.mute = true; s.settle();
    while (s.phase === 'play' && s.moves > 0) { const m = chooseMove(s, { skill: 0.9, look: 0 }, r); if (!m) break; if (m.a === m.b) s.tap(m.a); else s.swap(m.a, m.b); for (let k = 0; k < 4000 && s.phase === 'play' && (s.busy || k < 1); k++) s.step(); if (s.phase === 'play') s.settle(); }
    used.push((s.phase as string) === 'play' || (s.phase as string) === 'lost' ? 91 : s.movesMade);
  }
  used.sort((a, b) => a - b);
  const q = (p: number) => used[Math.min(used.length - 1, Math.floor(p * used.length))]!;
  const moves = Math.max(8, Math.min(60, q(target(l.region, l.n, l.hard)) + (l.region === 0 && l.n < 3 ? 2 : 1)));
  out[l.id] = [moves, Math.max(1, moves - q(0.55)), Math.max(2, moves - q(0.22))];
  if (out[l.id]![2]! <= out[l.id]![1]!) out[l.id]![2] = out[l.id]![1]! + 1;
  console.log(l.id.padEnd(5), String(moves).padStart(3), 'moves', `stars ${out[l.id]![1]}/${out[l.id]![2]}`.padEnd(13), `fastest ${q(0)} median ${q(0.5)} slowest ${used.at(-1)}`, used.filter((x) => x > 90).length ? `UNFINISHED ${used.filter((x) => x > 90).length}` : '', l.title.en);
}
if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify(out));
