import { describe, expect, it } from 'vitest';
import { drum, hz, partials, render, type Drum, type Inst } from '../src/audio/instruments';
/** How far a rendered note is from its pitch, in cents: the best match among many slightly different sines. */
function offTune(d: Float32Array, sr: number, f: number): number {
  let best = 0, at = 0; const a = Math.floor(sr * 0.12), n = Math.floor(sr * 0.45);
  for (let c = -40; c <= 40; c += 2) { const w = (2 * Math.PI * f * 2 ** (c / 1200)) / sr; let re = 0, im = 0; for (let i = 0; i < n; i++) { const h = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), x = d[a + i]! * h; re += x * Math.cos(w * i); im += x * Math.sin(w * i); } const p = re * re + im * im; if (p > best) { best = p; at = c; } }
  return at;
}
describe('instruments', () => {
  for (const [inst, notes] of [['guitarra', [62, 69, 76, 83]], ['viola', [55, 62, 67]], ['baixo', [36, 41, 47]], ['cavaquinho', [67, 74, 79]], ['campanica', [57, 64, 74]], ['marimba', [64, 72, 81]]] as [Inst, number[]][])
    it(`${inst} is in tune and does not clip`, () => { for (const m of notes) { const d = render(44100, inst, m); expect(Math.max(...Array.from(d, Math.abs))).toBeLessThan(1); expect(d.every(Number.isFinite)).toBe(true); expect(Math.abs(offTune(d, 44100, hz(m))), `${inst} ${m}`).toBeLessThanOrEqual(8); } });
  it('drums are finite and end quietly', () => { for (const k of ['bombo', 'caixa', 'adufe', 'adufe2', 'ferrinhos', 'pandeireta', 'castanhola', 'chocalho', 'palmas', 'brinquinho', 'grilo'] as Drum[]) { const d = drum(44100, k); expect(d.every(Number.isFinite)).toBe(true); expect(Math.abs(d[d.length - 1]!)).toBeLessThan(0.02); expect(Math.max(...Array.from(d, Math.abs))).toBeGreaterThan(0.08); } });
  it('voices keep their fundamental or a strong overtone', () => { for (const i of ['coro', 'concertina', 'gaita', 'pifaro'] as Inst[]) expect(Math.max(...partials(i, 64))).toBeGreaterThan(0.2); });
});
