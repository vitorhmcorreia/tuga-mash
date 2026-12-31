import type { Sim } from './sim';
import { Rng } from '../core/rng';

export interface BotOptions {
  /** 0 plays any legal move, 1 always plays what it thinks is best. */
  skill: number;
  /** Look at what really happens after each of the best few moves (a strong player), or judge by eye. */
  look: number;
}
export type BotMove = { a: number; b: number }; // a === b is a tap

/** Judges a swap the way a person does: what does it match, what does it make, does it help? */
function byEye(sim: Sim, a: number, b: number): number {
  const p = sim.grid[a]!, q = sim.grid[b]!;
  if (p.special && q.special) return 60 + (p.special === 'rooster' ? 30 : 0) + (q.special === 'rooster' ? 30 : 0);
  if (p.special || q.special) {
    const s = (p.special ?? q.special)!;
    return s === 'rooster' ? 40 : s === 'drum' ? 22 : 15;
  }
  let v = 0;
  const want = new Set(sim.goals.filter((g) => g.kind === 'color' && sim.goalLeft(g) > 0).map((g) => g.color));
  const tiles = sim.goals.some((g) => g.kind === 'tile' && sim.goalLeft(g) > 0);
  for (const [from, to] of [[a, b], [b, a]] as const) {
    const c = sim.grid[from]!.color;
    if (c < 0) continue;
    const x = to % sim.w, y = (to / sim.w) | 0;
    const same = (X: number, Y: number) => {
      if (!sim.inside(X, Y)) return false;
      const i = sim.idx(X, Y);
      return i !== from && !sim.fog[i] && sim.grid[i]?.kind === 'gem' && sim.grid[i]!.color === c;
    };
    let l = 0, r = 0, u = 0, d = 0;
    while (same(x - l - 1, y)) l++;
    while (same(x + r + 1, y)) r++;
    while (same(x, y - u - 1)) u++;
    while (same(x, y + d + 1)) d++;
    const h = l + r + 1, w = u + d + 1;
    const cells = [to];
    if (h >= 3) for (let k = x - l; k <= x + r; k++) if (k !== x) cells.push(sim.idx(k, y));
    if (w >= 3) for (let k = y - u; k <= y + d; k++) if (k !== y) cells.push(sim.idx(x, k));
    let square = false;
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) if (same(x + dx, y) && same(x, y + dy) && same(x + dx, y + dy)) { square = true; if (cells.length === 1) cells.push(sim.idx(x + dx, y), sim.idx(x, y + dy), sim.idx(x + dx, y + dy)); }
    if (cells.length < 3) continue;
    v += 3;
    if (h >= 5 || w >= 5) v += 34; else if (h >= 3 && w >= 3) v += 20; else if (h === 4 || w === 4) v += 13; else if (square) v += 9;
    if (want.has(c)) v += 2.5 * cells.length;
    const near = new Set<number>();
    for (const i of cells) {
      if (tiles && sim.tile[i]) v += 3;
      if (sim.net[i]) v += 3;
      for (const j of sim.around(i)) near.add(j);
    }
    for (const j of near) { const k = sim.grid[j]; if (sim.fog[j]) v += 3; if (k?.kind === 'block') v += 3.5; }
    v += y * 0.15; // low matches stir more
  }
  return v;
}

/** How far along the goals are, in one number (lower is better). */
function distance(sim: Sim): number {
  let v = 0;
  for (const g of sim.goals) v += sim.goalLeft(g) * (g.kind === 'color' ? 1 : g.kind === 'cod' ? 6 : g.kind === 'car' ? 5 : 2);
  for (let i = 0; i < sim.grid.length; i++) {
    const p = sim.grid[i];
    if (p?.special) v -= p.special === 'rooster' ? 7 : p.special === 'drum' ? 4 : 2.5;
    else if (p?.kind === 'cod') v += (sim.h - p.y) * 0.8;
    else if (p?.block === 'crate') v += p.hp * 0.5;
    else if (p?.block === 'car') v += p.hp * 0.9;
  }
  return v;
}

export function chooseMove(sim: Sim, o: BotOptions, rng: Rng): BotMove | null {
  const list = sim.findMoves().map(([a, b]) => ({ a, b, v: byEye(sim, a, b) + rng.next() }));
  for (let i = 0; i < sim.grid.length; i++) if (sim.grid[i]?.special && sim.canGrab(i)) list.push({ a: i, b: i, v: 12 + rng.next() });
  if (!list.length) return null;
  if (rng.next() > o.skill) return rng.pick(list);
  list.sort((p, q) => q.v - p.v);
  if (o.look > 0) {
    let best = list[0]!, bestV = Infinity;
    for (const m of list.slice(0, o.look)) {
      const s = sim.clone();
      s.mute = true;
      s.rng.s = (s.rng.s ^ 0x5bd1e995) >>> 0; // it may not know what will fall in
      if (m.a === m.b) s.tap(m.a); else s.swap(m.a, m.b);
      s.settle(900);
      const v = s.phase === 'party' || s.phase === 'won' || s.phase === 'winning' ? -1000 : distance(s);
      if (v < bestV) { bestV = v; best = m; }
    }
    return best;
  }
  return list[0]!;
}

export function playLevel(sim: Sim, o: BotOptions, seed: number, cap = 400): Sim {
  const rng = new Rng(seed);
  sim.mute = true;
  sim.settle();
  for (let n = 0; n < cap && sim.phase === 'play' && sim.moves > 0; n++) {
    const m = chooseMove(sim, o, rng);
    if (!m) { sim.settle(); if (!sim.findMoves(1).length) break; continue; }
    if (m.a === m.b) sim.tap(m.a); else sim.swap(m.a, m.b);
    sim.settle();
  }
  return sim;
}
