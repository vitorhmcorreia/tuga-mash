import { describe, expect, it } from 'vitest';
import { LEVELS } from '../src/content/levels';
import { Rng } from '../src/core/rng';
import { chooseMove } from '../src/sim/bot';
import { Sim } from '../src/sim/sim';
import type { Special } from '../src/sim/types';

const level = (id: string) => LEVELS.find((l) => l.id === id)!;
const makes = (s: Sim, want: (x: Special | null) => boolean) => s.findMoves().some(([a, b]) => { const c = s.clone(); c.mute = false; c.events = []; if (!c.swap(a, b)) return false; for (let i = 0; i < 14; i++) { c.step(); if (c.events.some((e) => e.k === 'match' && want(e.made))) return true; } return false; });

describe('lessons', () => {
  for (const [id, want] of [['1-2', (s) => s === 'tramH' || s === 'tramV'], ['1-3', (s) => s === 'gull'], ['1-5', (s) => s === 'drum'], ['1-6', (s) => s === 'rooster']] as [string, (s: Special | null) => boolean][])
    it(`${id} always opens with the move it teaches`, () => { for (let seed = 1; seed <= 120; seed++) { const s = new Sim(level(id).spec, seed); expect(s.busy, `seed ${seed} starts still`).toBe(false); expect(makes(s, want), `seed ${seed}`).toBe(true); } });
  it('a new lesson never repeats a skill, and every special is taught in Lisbon', () => { const t = LEVELS.map((l) => l.teach).filter(Boolean); expect(new Set(t).size).toBe(t.length); for (const k of ['match', 'tram', 'gull', 'drum', 'rooster']) expect(LEVELS.slice(0, 10).some((l) => l.teach === k)).toBe(true); });
});

describe('counters', () => {
  it('the last form torn is reported, even when nothing is left on the board', () => {
    const s = new Sim(level('6-3').spec, 5), left: number[] = []; const g = s.goals.findIndex((x) => x.kind === 'paper');
    for (let i = 0; i < s.grid.length; i++) if (s.grid[i]?.block === 'paper') { s.spoon(i); s.settle(); }
    for (const e of s.events) if (e.k === 'goal' && e.goal === g) left.push(e.left);
    expect(s.goalLeft(s.goals[g]!)).toBe(0); expect(left.at(-1)).toBe(0);
  });
  it('tools refuse a cod and accept a crate', () => { const s = new Sim(level('4-4').spec, 3), at = (f: (p: NonNullable<Sim['grid'][number]>) => boolean) => s.grid.findIndex((p) => p && f(p)); expect(s.canHit(at((p) => p.kind === 'cod'))).toBe(false); expect(s.canHit(at((p) => p.block === 'crate'))).toBe(true); });
});

describe('replay', () => {
  it('the same seed and the same moves at the same ticks give the same game', () => {
    const run = (log: [number, number, number][] | null) => {
      const s = new Sim(level('5-2').spec, 77), rng = new Rng(4), out: [number, number, number][] = [];
      for (let n = 0; n < 1500; n++) {
        if (log) { for (const [t, a, b] of log) if (t === s.tick) { if (a === b) s.tap(a); else s.swap(a, b); } }
        else if (n % 97 === 5 && s.phase === 'play') { const m = chooseMove(s, { skill: 1, look: 0 }, rng); if (m) { out.push([s.tick, m.a, m.b]); if (m.a === m.b) s.tap(m.a); else s.swap(m.a, m.b); } }
        s.step();
      }
      return { out, state: s.grid.map((p) => (p ? `${p.kind}${p.color}${p.special}${p.block}${p.hp}` : '')).join() + s.score + s.moves };
    };
    const a = run(null), b = run(a.out); expect(a.out.length).toBeGreaterThan(5); expect(b.state).toBe(a.state);
  });
});

describe('words', () => {
  it('one move, two moves', async () => { Object.assign(globalThis, { document: { documentElement: {} } }); const { setLang, t } = await import('../src/content/text'); setLang('pt'); expect(t('left', { n: 1 })).toBe('sobrou 1'); expect(t('orders_done', { n: 2 })).toBe('2 pedidos servidos'); setLang('en'); expect(t('orders_done', { n: 1 })).toBe('1 order served'); });
});

describe('saves', () => {
  it('survives nonsense and keeps what is good', async () => {
    const { fresh, load } = await import('../src/game/save'), box = new Map<string, string>();
    Object.assign(globalThis, { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) } });
    box.set('tuga-mash', JSON.stringify({ v: 1, stars: { '1-1': 9, '1-2': 'x' }, seen: ['a', 4], boosters: { spoon: 'many', five: 7 }, set: { lang: 'xx', sound: 40, quality: 'ultra' } }));
    const s = load(); expect(s.stars).toEqual({ '1-1': 3 }); expect(s.seen).toEqual(['a']); expect(s.boosters).toEqual({ ...fresh('pt').boosters, five: 7 }); expect(['pt', 'en']).toContain(s.set.lang); expect(s.set.sound).toBe(1); expect(s.set.quality).toBe('auto');
    box.set('tuga-mash', '{broken'); expect(load().stars).toEqual({}); expect(box.get('tuga-mash-backup')).toBe('{broken');
  });
});
