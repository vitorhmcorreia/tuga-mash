import type { Lang } from '../content/text';
export type Booster = 'spoon' | 'slipper' | 'shuffle' | 'five';
export interface Save {
  v: 1;
  stars: Record<string, number>;
  score: Record<string, number>;
  fails: Record<string, number>;
  boosters: Record<Booster, number>;
  count: { tram: number; drum: number; gull: number; rooster: number; chain: number } & Record<string, number>;
  stickers: string[];
  seen: string[]; // scenes and lessons already shown
  daily: { last: string; streak: number; best: number; score: number; stars: number };
  tavern: { orders: number; score: number };
  set: { lang: Lang; sound: number; music: number; voice: number; quality: 'auto' | 'low' | 'medium' | 'high'; calm: boolean; buzz: boolean; hints: boolean };
}
const KEY = 'tuga-mash';
export function fresh(lang: Lang, calm = false): Save {
  return {
    v: 1, stars: {}, score: {}, fails: {}, boosters: { spoon: 2, slipper: 1, shuffle: 1, five: 1 }, count: { tram: 0, drum: 0, gull: 0, rooster: 0, chain: 0 }, stickers: [], seen: [],
    daily: { last: '', streak: 0, best: 0, score: 0, stars: 0 }, tavern: { orders: 0, score: 0 },
    set: { lang, sound: 0.8, music: 0.6, voice: 0.9, quality: 'auto', calm, buzz: true, hints: true },
  };
}
/** Copies what is valid from an old value into a fresh one. Anything of the wrong type keeps its default. */
function merge(into: Record<string, unknown>, from: Record<string, unknown>, open = false) {
  for (const [k, b] of Object.entries(from)) {
    if (k === '__proto__') continue;
    if (!(k in into)) { if (open && typeof b === 'number' && Number.isFinite(b)) into[k] = b; continue; }
    const a = into[k];
    if (Array.isArray(a)) { if (Array.isArray(b)) into[k] = b.filter((x) => typeof x === 'string'); }
    else if (a && typeof a === 'object') { if (b && typeof b === 'object' && !Array.isArray(b)) merge(a as Record<string, unknown>, b as Record<string, unknown>, ['stars', 'score', 'fails', 'count'].includes(k)); }
    else if (typeof a === typeof b && (typeof b !== 'number' || Number.isFinite(b))) into[k] = b;
  }
}
/** Reads the save and fills in whatever an older version did not have. Something unreadable is set aside, not thrown away. */
export function load(): Save {
  const nav = typeof navigator === 'undefined' ? 'pt' : (navigator.languages?.[0] ?? navigator.language ?? 'pt');
  const f = fresh(/^pt/i.test(nav) ? 'pt' : 'en', typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches), lang = f.set.lang; let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY); if (!raw) return f;
    const s = JSON.parse(raw) as Record<string, unknown> | null; if (!s || typeof s !== 'object' || s.v !== 1) throw new Error('not a save');
    merge(f as unknown as Record<string, unknown>, s);
    if (f.set.lang !== 'pt' && f.set.lang !== 'en') f.set.lang = lang;
    if (!['auto', 'low', 'medium', 'high'].includes(f.set.quality)) f.set.quality = 'auto';
    for (const k of ['sound', 'music', 'voice'] as const) f.set[k] = Math.min(1, Math.max(0, f.set[k]));
    for (const k of Object.keys(f.stars)) f.stars[k] = Math.min(3, Math.max(0, Math.round(f.stars[k]!)));
  } catch { try { if (raw) localStorage.setItem(`${KEY}-backup`, raw); } catch { /* nowhere to put it */ } }
  return f;
}
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window or full disk: play on without saving */ } }
