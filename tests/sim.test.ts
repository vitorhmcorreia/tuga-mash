import { describe, expect, it } from 'vitest';
import { Sim } from '../src/sim/sim';
import { chooseMove, playLevel } from '../src/sim/bot';
import { Rng } from '../src/core/rng';
import type { LevelSpec, SimEvent } from '../src/sim/types';

const base = (map: string[], extra: Partial<LevelSpec> = {}): LevelSpec =>
  ({ id: 't', map, colors: [0, 1, 2, 3, 4], moves: 30, goals: [{ kind: 'color', color: 0, n: 999 }], seed: 7, ...extra });
const open = (w = 8, h = 8) => Array.from({ length: h }, () => '.'.repeat(w));
/** A board with no matches and no neighbours alike, to place pieces in by hand. */
const quiet = (rows: string[]) => base(rows, { colors: [0, 1, 2, 3, 4, 5] });
function check(s: Sim) {
  const seen = new Map<number, number>();
  for (let i = 0; i < s.grid.length; i++) {
    const p = s.grid[i];
    if (!p) continue;
    expect(s.playable[i]).toBe(1);
    seen.set(p.id, (seen.get(p.id) ?? 0) + 1);
    if (p.size === 1) expect(s.idx(p.x, p.y)).toBe(i);
    expect(Math.abs(p.ox)).toBeLessThanOrEqual(8);
  }
  for (const [id, n] of seen) expect(n, `piece ${id}`).toBe(s.grid.find((p) => p?.id === id)!.size === 2 ? 4 : 1);
}
const kinds = (e: SimEvent[]) => e.map((x) => x.k);

describe('the board', () => {
  it('starts full, without matches and with a move to make', () => {
    for (let seed = 0; seed < 60; seed++) {
      const s = new Sim(base(open(9, 9), { seed }));
      expect(s.grid.every(Boolean)).toBe(true);
      s.settle();
      expect(kinds(s.events)).not.toContain('match');
      expect(s.findMoves(1).length).toBeGreaterThan(0);
    }
  });
  it('is the same game for the same seed', () => {
    const a = playLevel(new Sim(base(open(), { seed: 42 })), { skill: 1, look: 0 }, 1);
    const b = playLevel(new Sim(base(open(), { seed: 42 })), { skill: 1, look: 0 }, 1);
    expect(a.score).toBe(b.score);
    expect(a.score).toBeGreaterThan(0);
  });
  it('takes back a swap that matches nothing, for free', () => {
    const s = new Sim(quiet(['NSHM', 'HMUX', 'NSHM', 'HMUX']));
    s.settle();
    const id = s.grid[0]!.id;
    expect(s.swap(0, 1)).toBe(false);
    s.settle();
    expect(s.grid[0]!.id).toBe(id);
    expect(s.moves).toBe(30);
  });
  it('fills under an obstacle from the side', () => {
    const s = new Sim(base(['.....', '.11..', '.....', '.....', '.....']));
    s.settle();
    s.spoon(2 * 5 + 1);
    s.settle();
    expect(s.grid[2 * 5 + 1]).toBeTruthy();
    check(s);
  });
  it('lets the player move elsewhere while pieces fall', () => {
    const s = new Sim(quiet(['NSHMNSHM', 'HMUXHMUX', 'NSHMNSHM', 'HMUXHMUX', 'NSHMNSHM']));
    s.settle();
    s.spoon(4 * 8);
    for (let i = 0; i < 14; i++) s.step();
    expect(s.busy).toBe(true);
    expect(s.canGrab(7)).toBe(true);
  });
});

describe('making specials', () => {
  const make = (rows: string[], a: number, b: number) => {
    const s = new Sim(quiet(rows));
    expect(s.swap(a, b)).toBe(true);
    for (let i = 0; i < 24; i++) s.step();
    return s.events.find((e) => e.k === 'made');
  };
  it('four in a row makes a tram', () => expect(make(['NSHMU', 'HMSXH', 'SSXSM', 'HMUXN'], 1 * 5 + 2, 2 * 5 + 2)).toMatchObject({ special: 'tramV', at: 12 }));
  it('four in a column makes a tram the other way', () => expect(make(['NSH', 'MSU', 'SXH', 'USM', 'NMH'], 6, 7)).toMatchObject({ special: 'tramH', at: 7 }));
  it('five in a row makes a rooster', () => expect(make(['NSHMU', 'HMSXH', 'SSXSS', 'HMUXN'], 7, 12)).toMatchObject({ special: 'rooster', at: 12 }));
  it('a corner makes a drum', () => expect(make(['NSHMU', 'SMUXH', 'XSSNM', 'SMUXN', 'SXMHU'], 5, 10)).toMatchObject({ special: 'drum', at: 10 }));
  it('a square makes a gull', () => expect(make(['NSHMU', 'SXUXH', 'SSHNM', 'XMUXN'], 1, 6)).toMatchObject({ special: 'gull', at: 6 }));
});

describe('specials at work', () => {
  const row = (n: number): string[] => Array.from({ length: n }, (_, y) => (y % 2 ? 'HMUXHMUX' : 'NSHMNSHM'));
  const withAt = (n: number, y: number, x: number, letters: string) => { const r = row(n); r[y] = r[y]!.slice(0, x) + letters + r[y]!.slice(x + letters.length); return r; };
  const dead = (s: Sim) => new Set(s.events.filter((e) => e.k === 'die').map((e) => ('x' in e ? e.y * s.w + e.x : -1)));
  it('a tram clears its row', () => {
    const s = new Sim(quiet(withAt(6, 3, 2, 'T')));
    s.settle(); s.events = [];
    s.tap(3 * 8 + 2);
    for (let i = 0; i < 20; i++) s.step();
    for (let x = 0; x < 8; x++) expect(dead(s).has(3 * 8 + x)).toBe(true);
  });
  it('a drum clears five by five', () => {
    const s = new Sim(quiet(withAt(7, 3, 3, 'B')));
    s.settle(); s.events = [];
    s.tap(3 * 8 + 3);
    for (let i = 0; i < 12; i++) s.step();
    expect(dead(s).size).toBe(25);
  });
  it('two trams clear a cross and two drums nearly everything', () => {
    let s = new Sim(quiet(withAt(8, 3, 3, 'TT')));
    s.settle(); s.events = [];
    s.swap(3 * 8 + 3, 3 * 8 + 4);
    for (let i = 0; i < 32; i++) s.step();
    for (let k = 0; k < 8; k++) { expect(dead(s).has(3 * 8 + k)).toBe(true); expect(dead(s).has(k * 8 + 4)).toBe(true); }
    s = new Sim(quiet(withAt(8, 3, 3, 'BB')));
    s.settle(); s.events = [];
    s.swap(3 * 8 + 3, 3 * 8 + 4);
    for (let i = 0; i < 32; i++) s.step();
    expect(dead(s).size).toBeGreaterThanOrEqual(60);
  });
  it('a rooster takes the colour it is swapped with', () => {
    const s = new Sim(quiet(withAt(6, 2, 2, 'O')));
    s.settle(); s.events = [];
    const c = s.grid[2 * 8 + 3]!.color, n = s.grid.filter((p) => p?.color === c).length;
    s.swap(2 * 8 + 2, 2 * 8 + 3);
    for (let i = 0; i < 100; i++) s.step();
    expect(s.events.filter((e) => e.k === 'beam').length).toBe(n);
    expect(s.events.filter((e) => e.k === 'die' && e.color === c && e.cause === 'blast').length).toBeGreaterThanOrEqual(n);
  });
  it('every pair of specials ends in a still, full board', () => {
    for (const a of 'TtBGO') for (const b of 'TtBGO') {
      const s = new Sim(quiet(withAt(8, 4, 3, a + b)));
      s.settle();
      s.swap(4 * 8 + 3, 4 * 8 + 4);
      expect(s.settle(), a + b).toBeLessThan(3000);
      expect(s.grid.every(Boolean), a + b).toBe(true);
      check(s);
    }
  });
  it('gulls go for what the goals need', () => {
    const r = row(8); r[7] = 'HMUXHM1X';
    const s = new Sim({ ...quiet(r), goals: [{ kind: 'crate' }] });
    s.settle();
    for (let i = 0; i < 20; i++) expect(s.gullTarget(0)).toBe(7 * 8 + 6);
  });
});

describe('obstacles and goals', () => {
  it('paperwork multiplies when ignored', () => {
    const s = new Sim(base([...open(8, 7), 'p.......'], { goals: [{ kind: 'paper' }] }));
    s.settle();
    const far = s.findMoves().find(([a, b]) => a < 24 && b < 24)!;
    s.swap(...far);
    s.settle();
    expect(s.countKind('paper')).toBeGreaterThanOrEqual(1);
    expect(kinds(s.events).includes('spread') || kinds(s.events).includes('blockHit')).toBe(true);
  });
  it('a car takes eight hits, one per match', () => {
    const s = new Sim(base(['........', '...CC...', '...CC...', '........'], { goals: [{ kind: 'car' }] }));
    s.settle();
    for (let n = 0; n < 8; n++) { expect(s.goals[0]!.got).toBe(0); s.spoon(8 + 3); s.settle(); }
    expect(s.phase === 'won' || s.phase === 'party' || s.phase === 'winning').toBe(true);
    check(s);
  });
  it('cod leaves at the bottom and wins the level', () => {
    const s = new Sim(quiet(['NbHM', 'HMUX', 'NSHM', 'HMUX']));
    s.goals = [{ kind: 'cod', need: 1, got: 0 }];
    s.settle();
    for (let y = 0; y < 3; y++) { s.spoon(3 * 4 + 1); s.settle(); }
    expect(s.goals[0]!.got).toBe(1);
  });
  it('fog and nets protect the piece once', () => {
    const s = new Sim(base(open(6, 6), { over: ['......', '..f...', '...N..', '......', '......', '......'] }));
    s.settle();
    const a = s.grid[8]!.id, b = s.grid[15]!.id;
    s.spoon(8); s.spoon(15); s.settle();
    expect(s.grid[8]!.id).toBe(a);
    expect(s.grid[15]!.id).toBe(b);
    expect(s.net[15]).toBe(1);
    expect(s.fog[8]).toBe(0);
  });
  it('runs the leftover-moves party and ends won', () => {
    const s = new Sim(base(open(), { goals: [{ kind: 'color', color: 1, n: 3 }], moves: 20 }));
    playLevel(s, { skill: 1, look: 0 }, 3);
    s.settle(8000);
    for (let i = 0; i < 6000 && s.phase !== 'won'; i++) s.step();
    expect(s.phase).toBe('won');
    expect(s.moves).toBe(0);
  });
  it('loses without moves, and five more bring it back', () => {
    const s = new Sim(base(open(), { moves: 1 }));
    s.settle();
    s.swap(...s.findMoves(1)[0]!);
    s.settle();
    expect(s.phase).toBe('lost');
    s.addMoves(5);
    expect(s.phase).toBe('play');
  });
  it('serves orders in the tavern', () => {
    const s = playLevel(new Sim(base(open(), { orders: true, moves: 25 })), { skill: 1, look: 0 }, 5, 60);
    expect(s.orderIndex).toBeGreaterThan(1);
  });
});

describe('abuse', () => {
  it('survives random play at random moments, with everything on the board', () => {
    const spec = base(['.k..#..b.', '......p..', '.CC...RR.', '.CC...RR.', '..1.2.3..', '....O....', '.T.t.B.G.', '..p...k..', '.........'], {
      over: ['.........', '..n......', '.........', '.........', '.........', 'f.......f', '.........', '.........', '....N....'],
      tiles: Array.from({ length: 9 }, () => '121212121'), codQueue: 3, moves: 9999, goals: [{ kind: 'tile' }, { kind: 'cod' }, { kind: 'paper' }],
    });
    for (let seed = 1; seed <= 12; seed++) {
      const s = new Sim(spec, seed), r = new Rng(seed);
      for (let t = 0; t < 2500; t++) {
        if (r.next() < 0.12) { const a = r.int(81); const n = s.around(a); s.swap(a, r.pick(n)); }
        if (r.next() < 0.02) s.tap(r.int(81));
        if (r.next() < 0.004) s.slipper(r.int(81));
        s.step();
        if (t % 50 === 0) check(s);
      }
      s.settle();
      check(s);
      expect(s.busy).toBe(false);
    }
  }, 30_000);
  it('a clone plays out exactly like the original', () => {
    const s = new Sim(base(open(9, 9), { seed: 11 }));
    s.settle();
    const m = chooseMove(s, { skill: 1, look: 0 }, new Rng(1))!;
    s.swap(m.a, m.b);
    for (let i = 0; i < 15; i++) s.step();
    const c = s.clone();
    s.settle(); c.settle();
    expect(c.grid.map((p) => p?.color)).toEqual(s.grid.map((p) => p?.color));
    expect(c.score).toBe(s.score);
  });
});
