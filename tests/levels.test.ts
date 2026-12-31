import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/content/levels';
import { Sim } from '../src/sim/sim';

describe('the campaign', () => {
  it('has eight regions of ten levels, each with words in both languages', () => {
    expect(LEVELS.length).toBe(80);
    for (const l of LEVELS) for (const t of [l.title, l.quip]) { expect(t.pt.length, l.id).toBeGreaterThan(3); expect(t.en.length, l.id).toBeGreaterThan(3); }
  });
  it.each(LEVELS.map((l) => [l.id, l] as const))('%s is well formed', (_id, l) => {
    const { spec } = l, h = spec.map.length, w = spec.map[0]!.length;
    for (const m of [spec.map, spec.tiles, spec.over]) if (m) { expect(m.length).toBe(h); for (const r of m) expect(r.length).toBe(w); }
    const s = new Sim(spec);
    for (const g of s.goals) expect(g.need, `${g.kind} has nothing to count`).toBeGreaterThan(0);
    for (let i = 0; i < s.grid.length; i++) if (!s.playable[i]) { expect(s.tile[i], 'tile under a hole').toBe(0); expect(s.net[i]! + s.fog[i]!, 'cover over a hole').toBe(0); }
    for (let i = 0; i < s.grid.length; i++) if (s.grid[i]?.size === 2) expect(s.tile[i], 'tile under a car or roaster').toBe(0);
    for (let i = 0; i < s.grid.length; i++) if (s.net[i] || s.fog[i]) expect(s.grid[i]?.kind, 'cover without a piece').toBe('gem');
    if (s.goals.some((g) => g.kind === 'cod')) expect(s.goals.find((g) => g.kind === 'cod')!.need).toBeLessThanOrEqual(s.countKind('cod'));
    s.settle();
    expect(s.findMoves(1).length).toBeGreaterThan(0);
  });
});
