import { describe, expect, it } from 'vitest';
import { barLengths, chord, parse, SCALE, TUNES } from '../src/audio/tunes';
describe('tunes', () => {
  for (const [name, t] of Object.entries(TUNES)) {
    it(`${name}: bars add up and the tune agrees with its chords`, () => {
      for (const [m, c] of [[t.a, t.ca], [t.b, t.cb]] as const) {
        expect(barLengths(m), m).toEqual(Array(8).fill(t.steps)); expect(c.split(' ')).toHaveLength(8);
        const sc = t.minor ? SCALE.minor : t.mix ? SCALE.mix : SCALE.major, { notes } = parse(m, t.steps), ch = c.split(' ').map(chord); let on = 0, all = 0;
        for (const n of notes) { if (n.at % t.steps) continue; all++; const pc = (t.key + sc[n.deg]! + 120) % 12, k = ch[n.at / t.steps]!; if (k.tones.some((x) => (k.root + x) % 12 === pc)) on++; }
        expect(on / all, `${name}: first notes of bars that belong to the chord`).toBeGreaterThanOrEqual(0.6);
      }
      for (const p of [t.strum, t.bass, ...Object.values(t.drums), ...Object.values(t.busy)]) expect(p.length).toBe(t.steps);
    });
  }
});
