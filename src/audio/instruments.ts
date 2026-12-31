/** Every instrument is computed, not recorded. Plucked strings are Karplus-Strong; reeds, pipes and voices are sums of partials. */
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export type Inst = 'guitarra' | 'viola' | 'baixo' | 'cavaquinho' | 'campanica' | 'concertina' | 'gaita' | 'pifaro' | 'coro' | 'marimba';
const PLUCK: Record<string, { sec: number; damp: number; bright: number; pairs: [number, number][]; body: number }> = {
  // [detune in cents, octave]: the Portuguese guitar has twelve strings in pairs, and the low pairs are an octave apart
  guitarra: { sec: 1.9, damp: 0.9968, bright: 0.93, pairs: [[-4, 0], [5, 0], [2, 1]], body: 0.25 },
  viola: { sec: 1.5, damp: 0.9945, bright: 0.52, pairs: [[0, 0]], body: 0.5 },
  baixo: { sec: 1.4, damp: 0.9962, bright: 0.24, pairs: [[0, 0]], body: 0.7 },
  cavaquinho: { sec: 0.7, damp: 0.986, bright: 0.85, pairs: [[0, 0]], body: 0.2 },
  campanica: { sec: 1.6, damp: 0.995, bright: 0.72, pairs: [[-5, 0], [4, 0], [0, 1]], body: 0.35 },
};
const LOOPED: Partial<Record<Inst, { partials: number[]; detune: number[]; vib: number; formant?: [number, number, number][]; noise?: number }>> = {
  concertina: { partials: [1, 0.72, 0.62, 0.5, 0.36, 0.3, 0.2, 0.16, 0.11, 0.08, 0.05], detune: [-7, 0, 8], vib: 0 },
  gaita: { partials: [0.55, 0.8, 1, 0.85, 0.75, 0.6, 0.5, 0.35, 0.28, 0.2, 0.15, 0.1], detune: [0, 3], vib: 2 },
  pifaro: { partials: [1, 0.22, 0.12, 0.03], detune: [0], vib: 10, noise: 0.05 },
  coro: { partials: Array.from({ length: 26 }, (_, i) => 1 / (i + 1) ** 0.9), detune: [-13, -5, 2, 9, 15], vib: 16, formant: [[640, 90, 1], [1060, 110, 0.55], [2500, 200, 0.14]] },
};
export const isLooped = (i: Inst) => i in LOOPED;

let rs = 1234567; const rnd = () => ((rs = (rs * 16807) % 2147483647) / 2147483647) * 2 - 1;
export function render(sr: number, inst: Inst, midi: number): Float32Array {
  const f = hz(midi), P = PLUCK[inst];
  if (P) {
    const n = Math.floor(sr * P.sec), out = new Float32Array(n);
    for (const [cents, oct] of P.pairs) {
      const F = f * 2 ** (cents / 1200 + oct), period = sr / F, N = Math.max(2, Math.floor(period - 0.5)), frac = period - 0.5 - N, a = (1 - frac) / (1 + frac), buf = new Float32Array(N); let lp = 0, last = 0, ap = 0, m = 0;
      for (let i = 0; i < N; i++) { lp += (rnd() - lp) * P.bright; buf[i] = lp; } const pick = Math.max(1, Math.floor(N * 0.17)), c = buf.slice(); for (let i = 0; i < N; i++) { buf[i] = c[i]! - c[(i + N - pick) % N]! * 0.75; m += buf[i]!; } m /= N; for (let i = 0; i < N; i++) buf[i]! -= m;
      const damp = P.damp ** (220 / F * 0.6 + 0.4), g = (oct ? 0.32 : 1) / P.pairs.length ** 0.6; let k = 0;
      for (let i = 0; i < n; i++) { const x = buf[k]!, y = (x + last) * 0.5 * damp; last = x; const z = a * y + ap; ap = y - a * z; buf[k] = z; k = (k + 1) % N; out[i]! += x * g; }
    }
    // A little wood: two damped resonances driven by the string
    let y1 = 0, y2 = 0, z1 = 0, z2 = 0; const w1 = (2 * Math.PI * 190) / sr, w2 = (2 * Math.PI * 420) / sr, r = 0.994;
    let pk = 1e-6; for (let i = 0; i < n; i++) { const x = out[i]!, a = 2 * r * Math.cos(w1) * y1 - r * r * y2 + x * 0.02, b = 2 * r * Math.cos(w2) * z1 - r * r * z2 + x * 0.02; y2 = y1; y1 = a; z2 = z1; z1 = b; out[i] = (x + (a + b) * P.body) * Math.min(1, i / 40) * Math.min(1, (n - i) / (sr * 0.15)); pk = Math.max(pk, Math.abs(out[i]!)); }
    for (let i = 0; i < n; i++) out[i]! *= 0.8 / pk; return out;
  }
  if (inst === 'marimba') { const n = Math.floor(sr * 0.9), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr; o[i] = (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 6) + 0.35 * Math.sin(2 * Math.PI * f * 3.93 * t) * Math.exp(-t * 17) + 0.12 * Math.sin(2 * Math.PI * f * 9.2 * t) * Math.exp(-t * 40)) * 0.62 * Math.min(1, i / 60); } return o; }
  // A loop of exactly two seconds, so every partial and wobble closes on itself
  const L = LOOPED[inst]!, n = sr * 2, o = new Float32Array(n), q = (x: number) => Math.round(x * 2) / 2;
  L.detune.forEach((cents, v) => { const F = f * 2 ** (cents / 1200), vf = q(4.8 + v * 0.35), dep = (L.vib / 1200) * Math.LN2;
    L.partials.forEach((amp, h) => { const H = (h + 1) * F; if (H > sr * 0.42 || H > 9000) return; let A = amp; if (L.formant) A *= L.formant.reduce((s, [c, w, g]) => s + g * Math.exp(-(((H - c) / (w * 1.6)) ** 2)), 0.035); const w = 2 * Math.PI * q(H), ph = v * 1.7 + h * h * 0.7, k = dep ? (H * dep) / vf : 0; if (A < 0.003) return;
      for (let i = 0; i < n; i++) { const t = i / sr; o[i]! += A * Math.sin(w * t + ph + (k ? k * Math.sin(2 * Math.PI * vf * t + v) : 0)); } }); });
  let pk = 1e-6; for (const x of o) pk = Math.max(pk, Math.abs(x)); for (let i = 0; i < n; i++) o[i] = (o[i]! / pk) * 0.7 + (L.noise ? rnd() * L.noise : 0); return o;
}

export type Drum = 'bombo' | 'caixa' | 'adufe' | 'adufe2' | 'ferrinhos' | 'pandeireta' | 'castanhola' | 'chocalho' | 'palmas' | 'brinquinho' | 'grilo';
export function drum(sr: number, d: Drum): Float32Array {
  const sec = { bombo: 0.6, caixa: 0.22, adufe: 0.35, adufe2: 0.2, ferrinhos: 1.1, pandeireta: 0.22, castanhola: 0.07, chocalho: 0.7, palmas: 0.18, brinquinho: 0.3, grilo: 0.5 }[d], n = Math.floor(sr * sec), o = new Float32Array(n); let lp = 0, ph = 0, l2 = 0;
  const S = (f: number, t: number) => Math.sin(2 * Math.PI * f * t);
  for (let i = 0; i < n; i++) {
    const t = i / sr, w = rnd(); lp += (w - lp) * 0.35; const hp = w - lp; l2 += (hp - l2) * 0.5; let x = 0;
    if (d === 'bombo') { ph += (2 * Math.PI * (52 + 75 * Math.exp(-t * 28))) / sr; x = Math.sin(ph) * Math.exp(-t * 7.5) + lp * 0.5 * Math.exp(-t * 70); }
    else if (d === 'caixa') x = (hp * 0.55 + lp * 0.2) * Math.exp(-t * 22) + S(195, t) * 0.35 * Math.exp(-t * 34);
    else if (d === 'adufe') { ph += (2 * Math.PI * (98 + 40 * Math.exp(-t * 40))) / sr; x = Math.sin(ph) * 0.8 * Math.exp(-t * 13) + hp * 0.09 * Math.exp(-t * 14); }
    else if (d === 'adufe2') x = S(260 + 60 * Math.exp(-t * 60), t) * 0.45 * Math.exp(-t * 30) + hp * 0.22 * Math.exp(-t * 30);
    else if (d === 'ferrinhos') x = (S(3150, t) + 0.8 * S(4470, t) + 0.6 * S(6630, t) + 0.4 * S(8310, t)) * 0.22 * Math.exp(-t * 5);
    else if (d === 'pandeireta') x = (l2 * 0.5 + (S(6100, t) + S(7900, t)) * 0.12) * Math.exp(-t * 20) * (1 + 0.5 * S(38, t));
    else if (d === 'castanhola') x = (S(1450, t) + 0.7 * S(2310, t)) * 0.5 * Math.exp(-t * 85) + hp * 0.3 * Math.exp(-t * 200);
    else if (d === 'chocalho') x = (S(610, t) + 0.8 * S(917, t) + 0.6 * S(1480, t) + 0.35 * S(2210, t)) * 0.26 * Math.exp(-t * 8);
    else if (d === 'palmas') x = l2 * 0.8 * (Math.exp(-t * 40) + (t > 0.012 ? Math.exp(-(t - 0.012) * 45) : 0) + (t > 0.026 ? Math.exp(-(t - 0.026) * 30) : 0)) * 0.6;
    else if (d === 'brinquinho') x = ((S(2900, t) + S(4100, t)) * 0.14 + l2 * 0.25) * Math.exp(-t * 14) * (0.5 + 0.5 * Math.sign(S(26, t)));
    else x = S(4300, t) * 0.12 * Math.max(0, S(30, t)) * Math.min(1, t * 20) * Math.min(1, (sec - t) * 12);
    o[i] = x * Math.min(1, (n - i) / (sr * 0.02));
  }
  return o;
}
