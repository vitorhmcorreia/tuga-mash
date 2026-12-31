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
/** Reads the save and fills in whatever an older version did not have. Anything unreadable starts fresh. */
export function load(): Save {
  const nav = typeof navigator === 'undefined' ? 'pt' : (navigator.languages?.[0] ?? navigator.language ?? 'pt');
  const f = fresh(/^pt/i.test(nav) ? 'pt' : 'en', typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Save> | null;
    if (!s || typeof s !== 'object' || s.v !== 1) return f;
    const r = f as unknown as Record<string, unknown>, o = s as Record<string, unknown>;
    for (const k of Object.keys(f)) {
      const a = r[k], b = o[k];
      if (b === undefined || typeof b !== typeof a || Array.isArray(a) !== Array.isArray(b) || b === null) continue;
      r[k] = Array.isArray(a) || typeof a !== 'object' ? b : { ...(a as object), ...(b as object) };
    }
    return f;
  } catch { return f; }
}
export function store(s: Save) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private window or full disk: play on without saving */ } }
