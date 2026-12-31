import { LEVELS } from '../content/levels';
import { hashString, Rng } from '../core/rng';
import type { LevelSpec } from '../sim/types';

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
/** One of the finished levels, mirrored or not, with today's colours and today's luck. The same for everybody. */
export function dailySpec(day: string): { spec: LevelSpec; region: number; stars: [number, number]; hard: number } {
  const r = new Rng(hashString(`prato-${day}`)), pool = LEVELS.filter((l) => l.region >= 1 && l.spec.moves <= 40), l = r.pick(pool), flip = r.next() < 0.5, s = l.spec;
  // A 2x2 car keeps its shape in a mirror, because all four of its letters are the same.
  const m = (rows?: string[]) => rows?.map((x) => (flip ? [...x].reverse().join('') : x));
  const perm = r.shuffle([0, 1, 2, 3, 4, 5]), color = (c: number) => perm[c]!;
  return { hard: l.hard, region: l.region, stars: l.stars, spec: { ...s, id: `daily-${day}`, map: m(s.map)!, tiles: m(s.tiles), over: m(s.over), colors: s.colors.map(color), goals: s.goals.map((g) => (g.kind === 'color' ? { ...g, color: color(g.color!) } : g)), seed: hashString(day) } };
}
export const TAVERN: LevelSpec = { id: 'tavern', map: ['.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........'], colors: [0, 1, 2, 3, 5], moves: 22, goals: [], orders: true };
