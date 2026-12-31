import { drum, hz, isLooped, partials, render, voices, type Drum, type Inst } from './instruments';
import { chord, parse, SCALE, TUNES, type Tune } from './tunes';
import type { Who } from '../content/story';

type Key = number | 'title' | 'tavern';
interface Opt { chain?: number; color?: number; n?: number; v?: number }
/** How each person mumbles when there is no recording: pitch, speed and how open the vowels are. */
const MUMBLE: Record<Who, [number, number, number]> = { avo: [330, 9, 1.1], amilcar: [120, 7, 0.9], fernanda: [360, 10.5, 1.25], jean: [165, 9.5, 1.1], celeste: [270, 8, 1], jaquim: [105, 6, 0.85], chico: [115, 4, 0.8], gary: [150, 8, 1.05], mimosa: [120, 1, 1], rei: [190, 7, 1.15] };

/** Plays one tune bar by bar into any audio context, live or offline. */
/** Rendered notes, shared by every tune. */
export type Notes = Map<string, AudioBuffer>;
export class Band {
  private waves = new Map<string, PeriodicWave>(); private want: Set<string> | null = null;
  base: GainNode; lead: GainNode; busy: GainNode;
  private tune: Tune | null = null; private t0 = 0; private bar = 0; private a!: ReturnType<typeof parse>; private b!: ReturnType<typeof parse>;
  constructor(private ctx: BaseAudioContext, out: AudioNode, private air?: AudioNode, private notes: Notes = new Map()) { const g = (v: number) => { const x = ctx.createGain(); x.gain.value = v; x.connect(out); return x; }; this.base = g(1); this.lead = g(1); this.busy = g(0.15); }
  private buf(key: string, make: () => Float32Array): AudioBuffer { let b = this.notes.get(key); if (!b) { const d = make(); b = this.ctx.createBuffer(1, d.length, this.ctx.sampleRate); b.copyToChannel(d as Float32Array<ArrayBuffer>, 0); this.notes.set(key, b); } return b; }
  note(inst: Inst, midi: number, at: number, len: number, vol: number, out: AudioNode, pan = 0) {
    const { ctx } = this; if (this.want) { if (!isLooped(inst)) this.want.add(`${inst}:${midi}`); return; }
    at = Math.max(at, ctx.currentTime);
    const g = ctx.createGain(); let end: AudioNode = g; if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); end = p; } end.connect(out);
    if (isLooped(inst)) {
      const V = voices(inst), key = `${inst}${midi}`; let w = this.waves.get(key); if (!w) { const a = partials(inst, midi); w = ctx.createPeriodicWave(a, new Float32Array(a.length)); this.waves.set(key, w); }
      const a = inst === 'coro' ? 0.11 : inst === 'pifaro' ? 0.03 : 0.018, r = inst === 'coro' ? 0.22 : 0.05, v = (vol * 0.62) / V.detune.length ** 0.7; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.setValueAtTime(v, Math.max(at + a, at + len - r * 0.4)); g.gain.linearRampToValueAtTime(0, at + len + r);
      let lfo: GainNode | null = null; if (V.vib) { const o = ctx.createOscillator(); lfo = ctx.createGain(); lfo.gain.setValueAtTime(0, at); lfo.gain.linearRampToValueAtTime(V.vib, at + 0.35); o.frequency.value = 5.2; o.connect(lfo); o.start(at); o.stop(at + len + r + 0.02); }
      for (const d of V.detune) { const o = ctx.createOscillator(); o.setPeriodicWave(w); o.frequency.value = hz(midi); o.detune.value = d; lfo?.connect(o.detune); o.connect(g); o.start(at + (d & 3) * 0.002); o.stop(at + len + r + 0.02); }
    } else { const s = ctx.createBufferSource(); s.buffer = this.buf(`${inst}:${midi}`, () => render(ctx.sampleRate, inst, midi)); s.connect(g); g.gain.setValueAtTime(vol, at); const cut = at + Math.max(len * 1.35, inst === 'baixo' ? 0.2 : 0.16); g.gain.setValueAtTime(vol, cut); g.gain.setTargetAtTime(0, cut, 0.09); s.start(at); s.stop(cut + 0.6); }
  }
  hit(d: Drum, at: number, vol: number, out: AudioNode, pan = 0) { if (this.want) { this.want.add(d); return; } at = Math.max(at, this.ctx.currentTime); const { ctx } = this, s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = this.buf(d, () => drum(ctx.sampleRate, d)); g.gain.value = vol; p.pan.value = pan; s.connect(g); g.connect(p); p.connect(out); s.start(at); }
  /** Which strings and drums a tune needs, found by playing it through without a sound. */
  needs(tune: Tune): string[] { this.want = new Set(); this.start(tune, this.ctx.currentTime); this.fill(this.ctx.currentTime + this.step * tune.steps * 98); const l = [...this.want]; this.want = null; this.tune = null; return l; }
  start(tune: Tune, at: number) { this.tune = tune; this.t0 = at; this.bar = 0; this.a = parse(tune.a, tune.steps); this.b = parse(tune.b, tune.steps); }
  stop() { this.tune = null; }
  get step() { const t = this.tune!; return 60 / t.bpm / (t.beat === 2 ? 2 : t.beat === 3 ? 3 : 4) * (t.beat === 4 ? 2 : t.beat === 3 ? 1.5 : 1); }
  /** Write everything that starts before `until`. */
  fill(until: number) {
    const t = this.tune; if (!t) return; const step = this.step, bl = step * t.steps;
    while (this.t0 + this.bar * bl < until) {
      const at = this.t0 + this.bar * bl; if (at < this.ctx.currentTime - 0.05) { this.t0 += Math.ceil((this.ctx.currentTime - at) / bl) * bl; continue; }
      // Form: intro of two bars, then A A B B' A-without-melody, over and over, each time dressed differently
      const intro = 2, k = this.bar - intro, part = k < 0 ? -1 : Math.floor(k / 8) % 6, inBar = k < 0 ? this.bar : k % 8, second = part === 2 || part === 3 || part === 5, src = second ? this.b : this.a, ch = chord((second ? t.cb : t.ca).split(' ')[k < 0 ? (this.bar ? 7 : 0) : inBar]!), round = k < 0 ? 0 : Math.floor(k / 48) % 2;
      const sc = t.minor ? SCALE.minor : t.mix ? SCALE.mix : SCALE.major, hum = () => (Math.random() - 0.5) * 0.008;
      // low notes
      const low = 36 + ((ch.root - 4 + 12) % 12) + 4; [...t.bass].forEach((c, s) => { if (c === '1' || c === '5') this.note('baixo', low + (c === '5' ? (low > 43 ? -5 : 7) : 0), at + s * step, step * 2.4, 0.5, this.base); });
      // chords, strummed
      [...t.strum].forEach((c, s) => { if (c !== 'x') return; const up = s % 2; ch.tones.concat(12).slice(0, 4).forEach((x, i) => { let m = (t.comp === 'cavaquinho' ? 67 : 55) + ((ch.root + x - 7 + 24) % 12); if (x === 12) m += 12; this.note(t.comp, m, at + s * step + (up ? 3 - i : i) * 0.011 + hum(), step * (t.steps === 8 && t.bpm < 80 ? 2.2 : 0.9), (t.comp === 'cavaquinho' ? 0.11 : 0.15) * (s % t.beat ? 1 : 1.15), this.base, 0.28); }); });
      if (t.drone) for (const m of [t.key - 24, t.key - 12, t.key - 5]) this.note('gaita', m, at, bl, m === t.key - 5 ? 0.02 : 0.045, this.base, -0.2);
      for (const [d, p] of Object.entries(t.drums)) [...p].forEach((c, s) => { if (c === 'x' && (this.bar > 0 || t.bpm < 80)) this.hit(d as Drum, at + s * step + hum(), (d === 'bombo' ? 0.4 : d === 'ferrinhos' ? 0.16 : 0.26) * (s ? 0.85 : 1), this.base, d === 'bombo' ? 0 : -0.25); });
      for (const [d, p] of Object.entries(t.busy)) [...p].forEach((c, s) => { if (c === 'x' && this.bar > 1) this.hit(d as Drum, at + s * step + hum(), (d === 'bombo' ? 0.4 : 0.3) * (s % t.beat ? 0.7 : 1), this.busy, 0.3); });
      // the tune
      if (part >= 0 && part !== 4) {
        const inst = t.lead[part === 1 || part === 3 ? 1 : 0]!, third = part === 1 || part === 3 || part === 5, slow = inst === 'coro', vol = ({ guitarra: 0.42, campanica: 0.42, concertina: 0.17, gaita: 0.16, pifaro: 0.16, coro: 0.3 } as Record<string, number>)[inst] ?? 0.3;
        for (const n of src.notes) { if (Math.floor(n.at / t.steps) !== inBar) continue; const s = n.at - inBar * t.steps; let base = t.key; if (inst === 'pifaro') base += 12; if (slow) base -= 5; if (inst === 'gaita') base -= 0; const midi = (d: number) => base + sc[((d % 7) + 7) % 7]! + 12 * (n.oct + Math.floor(d / 7)), T = at + s * step + hum() + (slow ? 0.02 : 0), L = n.len * step * (slow ? 0.98 : 0.92);
          const trem = inst === 'guitarra' && n.len >= 4 && !slow; if (trem) { const q = step / 2; for (let i = 0; i < n.len * 2 - 1; i++) this.note(inst, midi(n.deg), T + i * q, q, vol * (i ? 0.52 + 0.2 * (i / (n.len * 2)) : 1), this.lead, -0.12); } else this.note(inst, midi(n.deg), T, L, vol * (s % t.beat ? 0.85 : 1), this.lead, -0.12);
          if (inst === 'concertina' && round && n.len === 2 && s % t.beat === 0) this.note(inst, midi(n.deg + 1), T - step * 0.22, step * 0.2, vol * 0.7, this.lead, -0.12);
          if (third && n.len > 1) this.note(slow ? 'coro' : inst === 'pifaro' ? 'concertina' : inst, midi(n.deg - 2) - (inst === 'pifaro' ? 12 : 0), T, L, vol * 0.55, this.lead, 0.16); }
      } else if (part === 4 && !t.minor) { const arp = [0, 1, 2, 1]; for (let s = 0; s < t.steps; s += t.steps === 8 ? 1 : 2) this.note('marimba', 67 + ((ch.root + ch.tones[arp[(s / (t.steps === 8 ? 1 : 2)) % 4]!]! - 7 + 24) % 12), at + s * step, step, 0.13, this.lead, 0.2); }
      if (this.air && t.air === 'grilos' && this.bar % 2 === 0) for (let i = 0; i < 5; i++) this.hit('grilo', at + i * bl / 2.6, 0.1, this.air, i % 2 ? 0.7 : -0.7);
      this.bar++;
    }
  }
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  private vol = { s: 0.8, m: 0.6, v: 0.9 };
  private sfxBus!: GainNode; private musicBus!: GainNode; private voiceBus!: GainNode; private wet!: ConvolverNode; private duck!: GainNode; private tone!: BiquadFilterNode; private meter!: AnalyserNode;
  private band: Band | null = null; private key: Key | null = null; private want: Key | null = null; private white!: AudioBuffer; private hot = 0; private hotTo = 0;
  private last: Record<string, number> = {}; private clips = new Map<string, AudioBuffer | null>(); private voiceSrc: AudioBufferSourceNode | null = null; private voiceEnd = 0; private mum: { who: Who; until: number; next: number } | null = null; private have: Map<string, string> | null = null; private sea: { g: GainNode; stop: () => void } | null = null; private samples = new Uint8Array(256); private said = 0;

  /** Browsers only let sound start from a touch or a key. */
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume(); return; }
    try { this.ctx = new AudioContext({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.ctx, g = (v: number, to: AudioNode) => { const x = c.createGain(); x.gain.value = v; x.connect(to); return x; }, lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.16; lim.connect(c.destination);
    this.sfxBus = g(0, lim); this.voiceBus = g(0, lim); this.duck = g(1, lim); this.musicBus = g(0, this.duck); this.tone = c.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 9000; this.tone.connect(this.musicBus);
    this.wet = c.createConvolver(); this.wet.buffer = room(c, 1.5); const wg = g(0.22, lim); this.wet.connect(wg); const send = g(0.5, this.wet); this.musicBus.connect(send); const s2 = g(0.55, this.wet); this.sfxBus.connect(s2); const s3 = g(0.12, this.wet); this.voiceBus.connect(s3);
    this.meter = c.createAnalyser(); this.meter.fftSize = 256; this.meter.connect(this.voiceBus);
    this.white = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.white.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.volumes(this.vol.s, this.vol.m, this.vol.v); void c.resume(); if (this.want !== null) { const k = this.want; this.want = null; this.music(k); }
    fetch('./voice/index.json').then((r) => r.json()).then((l: Record<string, string>) => { this.have = new Map(Object.entries(l)); for (const id of Object.keys(l)) if (!id.startsWith('s')) void this.clip(id); }).catch(() => { this.have = new Map(); });
  }
  volumes(s: number, m: number, v: number) { this.vol = { s, m, v }; if (!this.ctx) return; const t = this.ctx.currentTime; this.sfxBus.gain.setTargetAtTime(s * s * 0.9, t, 0.03); this.musicBus.gain.setTargetAtTime(m * m * 0.95, t, 0.05); this.voiceBus.gain.setTargetAtTime(v * v * 1.25, t, 0.03); }
  sleep(hidden: boolean) { if (!this.ctx) return; if (hidden) void this.ctx.suspend(); else void this.ctx.resume(); }

  // ---------------------------------------------------------------- music

  music(k: Key) {
    if (!this.ctx) { this.want = k; return; } if (this.key === k) return; this.key = k; const c = this.ctx, t = c.currentTime, old = this.band;
    if (old) { for (const g of [old.base, old.lead, old.busy]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.22); } old.stop(); setTimeout(() => { for (const g of [old.base, old.lead, old.busy]) g.disconnect(); }, 2500); }
    const tune = TUNES[String(k)]!, b = new Band(c, this.tone, this.sfxBus, this.notes); b.base.gain.value = b.lead.gain.value = tune.gain ?? 1; b.busy.gain.value = 0; this.band = b; this.airs(tune.air);
    const fx: string[] = ['bombo', 'caixa', 'ferrinhos', 'palmas', 'chocalho', 'adufe']; for (let n = 3; n < 23; n++) fx.push(`marimba:${this.penta(n)}`); for (let n = 3; n < 18; n++) fx.push(`guitarra:${this.penta(n)}`); for (let n = 3; n < 15; n++) fx.push(`cavaquinho:${this.penta(n) + 12}`); fx.push(`cavaquinho:${this.penta(8)}`);
    const all = [...fx, ...b.needs(tune)], keep = new Set([...all, ...this.lastNotes]); this.lastNotes = all; for (const n of this.notes.keys()) if (!keep.has(n)) this.notes.delete(n); // this tune and the one before
    this.prepare(all, () => { if (this.band === b) b.start(tune, c.currentTime + 0.15); });
  }
  private lastNotes: string[] = []; private notes: Notes = new Map(); private worker: Worker | null = null; private waiting: (() => void)[] = [];
  /** Have notes worked out in the background, then carry on. */
  private prepare(keys: string[], then: () => void) {
    const need = keys.filter((k) => !this.notes.has(k)); if (!need.length) { then(); return; }
    if (!this.worker) { try { this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }); } catch { then(); return; } this.worker.onmessage = (e: MessageEvent<{ k: string; d: Float32Array<ArrayBuffer>; done?: boolean }>) => { if (e.data.done) { this.waiting.shift()?.(); return; } const { k, d } = e.data, b = this.ctx!.createBuffer(1, d.length, this.ctx!.sampleRate); b.copyToChannel(d, 0); this.notes.set(k, b); }; this.worker.onerror = () => { for (const f of this.waiting.splice(0)) f(); }; }
    this.waiting.push(then); this.worker.postMessage({ sr: this.ctx!.sampleRate, keys: [...new Set(need)] });
  }
  private airs(k?: string) {
    const c = this.ctx!, t = c.currentTime; if (this.sea) { this.sea.g.gain.setTargetAtTime(0, t, 0.4); const o = this.sea; setTimeout(() => { o.stop(); o.g.disconnect(); }, 2500); this.sea = null; } if (k !== 'mar' && k !== 'vento') return;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = this.white; s.loop = true; f.type = 'bandpass'; f.frequency.value = k === 'mar' ? 520 : 380; f.Q.value = k === 'mar' ? 0.5 : 2.2; l.frequency.value = k === 'mar' ? 0.13 : 0.09; lg.gain.value = k === 'mar' ? 0.022 : 0.02; l.connect(lg); lg.connect(g.gain); g.gain.value = 0.026; s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start(); l.start(); this.sea = { g, stop: () => { s.stop(); l.stop(); } };
  }
  /** 0 while thinking, 1 in the middle of a big cascade: the drums come up with it. */
  intensity(x: number) { this.hotTo = Math.max(x, x ? this.hotTo : 0); if (!x) this.hotTo = 0; }
  tick(dt: number) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime;
    this.band?.fill(t + 0.35); this.hot += (this.hotTo - this.hot) * Math.min(1, dt * (this.hotTo > this.hot ? 6 : 0.8)); if (this.band) this.band.busy.gain.setTargetAtTime(0.12 + this.hot * 0.88, t, 0.05);
    this.duck.gain.setTargetAtTime(t < this.voiceEnd ? 0.42 : 1, t, t < this.voiceEnd ? 0.05 : 0.35);
    const m = this.mum; if (m) { if (t > m.until) this.mum = null; else if (t > m.next - 0.05) this.syllable(m); }
  }

  // ---------------------------------------------------------------- voices

  private async clip(id: string): Promise<AudioBuffer | null> {
    if (this.clips.has(id)) return this.clips.get(id)!; if (!this.ctx || !this.have?.has(id)) return null;
    try { const r = await fetch(`./voice/${id}.mp3?${this.have?.get(id) ?? ''}`), b = await this.ctx.decodeAudioData(await r.arrayBuffer()); this.clips.set(id, b); return b; } catch { this.clips.set(id, null); return null; }
  }
  /** Play a recorded line. False when there is none, so that the caller can mumble. */
  async voice(id: string): Promise<boolean> {
    if (!this.ctx || this.vol.v < 0.01) return true; const turn = ++this.said, b = await this.clip(id); if (turn !== this.said) return true; if (!b) return false;
    this.hush(false); const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.meter); s.start(); this.voiceSrc = s; this.voiceEnd = this.ctx.currentTime + b.duration; return true;
  }
  /** A line of the story: the recording, or a mumble in the right pitch while the words appear. */
  talk(who: Who, text: string, id?: string) {
    this.hush(); if (!this.ctx) return; if (who === 'mimosa') { if (/m[uo]/i.test(text)) this.moo(/\?/.test(text)); return; }
    const mumble = () => { if (this.ctx && /[a-z]/i.test(text)) this.mum = { who, until: this.ctx.currentTime + Math.min(4, text.length / 46), next: this.ctx.currentTime }; };
    if (!id) { mumble(); return; } const n = this.said + 1; void this.voice(id).then((ok) => { if (!ok && this.said === n) mumble(); });
  }
  hush(all = true) { if (all) this.said++; this.mum = null; try { this.voiceSrc?.stop(); } catch { /* already over */ } this.voiceSrc = null; this.voiceEnd = 0; }
  /** How wide the mouth is, 0 to 1. With the sound off it follows the text instead. */
  speaking(typing: boolean): number {
    const c = this.ctx; if (c && (c.currentTime < this.voiceEnd || this.mum) && this.vol.v > 0.01) { this.meter.getByteTimeDomainData(this.samples); let m = 0; for (const v of this.samples) m = Math.max(m, Math.abs(v - 128)); return Math.min(1, m / 52); }
    return typing && (!c || this.vol.v < 0.01) ? 0.5 + 0.5 * Math.sin(performance.now() / 45) : 0;
  }
  private syllable(m: { who: Who; next: number }) {
    const c = this.ctx!, [f0, rate, open] = MUMBLE[m.who], t = Math.max(m.next, c.currentTime), len = (1 / rate) * (0.75 + Math.random() * 0.5), V = [[730, 1090], [530, 1840], [390, 1990], [570, 840], [440, 1020]][(Math.random() * 5) | 0]!, o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; const p = f0 * (0.88 + Math.random() * 0.3); o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * (0.9 + Math.random() * 0.15), t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.34, t + 0.018); g.gain.setValueAtTime(0.34, t + len * 0.6); g.gain.linearRampToValueAtTime(0, t + len * 0.95); V.forEach((f, i) => { const b = c.createBiquadFilter(), q = c.createGain(); b.type = 'bandpass'; b.frequency.value = f * open * (f0 > 220 ? 1.15 : 1); b.Q.value = 6; q.gain.value = i ? 0.7 : 1.3; o.connect(b); b.connect(q); q.connect(g); }); g.connect(this.meter); o.start(t); o.stop(t + len); m.next = t + len + (Math.random() < 0.18 ? 0.09 : 0);
  }
  private moo(q: boolean) { const c = this.ctx!, t = c.currentTime, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(), f2 = c.createBiquadFilter(), m = c.createGain(); o.type = 'sawtooth'; o2.type = 'triangle'; for (const [x, k] of [[o, 1], [o2, 0.5]] as const) { x.frequency.setValueAtTime(120 * k, t); x.frequency.linearRampToValueAtTime(152 * k, t + 0.3); x.frequency.linearRampToValueAtTime((q ? 205 : 104) * k, t + 1.35); } f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(820, t + 0.45); f.frequency.linearRampToValueAtTime(420, t + 1.3); f2.type = 'peaking'; f2.frequency.value = 330; f2.gain.value = 9; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.4, t + 0.12); g.gain.setValueAtTime(0.4, t + 1); g.gain.linearRampToValueAtTime(0, t + 1.4); m.gain.value = 0.8; o.connect(f); o2.connect(m); m.connect(f); f.connect(f2); f2.connect(g); g.connect(this.meter); for (const x of [o, o2]) { x.start(t); x.stop(t + 1.45); } this.voiceEnd = t + 1.4; }

  // ---------------------------------------------------------------- effects

  private tn(f: number, t: number, dur: number, vol: number, type: OscillatorType = 'sine', to = f, attack = 0.004) { const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + dur + 0.02); }
  private ns(t: number, dur: number, vol: number, f: number, q = 1, type: BiquadFilterType = 'bandpass', to = f, attack = 0.002) { const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.white; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b); b.connect(g); g.connect(this.sfxBus); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02); }
  private pl(inst: Inst, midi: number, t: number, vol: number, len = 0.3) { this.band?.note(inst, midi, t, len, vol, this.sfxBus); }
  private dr(d: Drum, t: number, vol: number) { this.band?.hit(d, t, vol, this.sfxBus); }
  /** The n-th note of a five-note scale in the key of the music, so that effects never clash with it. */
  private penta(n: number): number { const t = TUNES[String(this.key ?? 'title')]!, s = t.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]; return 60 + (((t.key % 12) + 12) % 12) - (t.key % 12 > 7 ? 12 : 0) + s[((n % 5) + 5) % 5]! + 12 * Math.floor(n / 5); }

  sfx(name: string, o: Opt = {}) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.vol.s < 0.01) return; const t = c.currentTime + 0.001, gap = name === 'land' ? 0.05 : name === 'beam' ? 0.045 : 0.028; if (t - (this.last[name] ?? -1) < gap) return; this.last[name] = t; const v = o.v ?? 1;
    switch (name) {
      case 'tap': this.tn(620, t, 0.07, 0.2, 'triangle', 880); this.ns(t, 0.03, 0.1, 3000); break;
      case 'pick': this.pl('cavaquinho', this.penta(8), t, 0.16, 0.12); break;
      case 'open': this.ns(t, 0.16, 0.12, 700, 0.8, 'bandpass', 2400); this.pl('guitarra', this.penta(7), t + 0.04, 0.16); this.pl('guitarra', this.penta(9), t + 0.09, 0.16); break;
      case 'close': this.ns(t, 0.12, 0.1, 2200, 0.8, 'bandpass', 600); this.tn(500, t, 0.09, 0.14, 'triangle', 320); break;
      case 'page': this.ns(t, 0.1, 0.13, 2600, 0.6, 'bandpass', 4200, 0.02); break;
      case 'wipe': for (let i = 0; i < 9; i++) { this.ns(t + i * 0.036, 0.035, 0.1, 2300 + i * 190, 4); this.tn(900 + i * 60, t + i * 0.036, 0.04, 0.06, 'triangle'); } break;
      case 'deal': for (let i = 0; i < 5; i++) this.pl('guitarra', this.penta(5 + i), t + i * 0.055, 0.2); break;
      case 'swap': this.ns(t, 0.11, 0.13, 900, 1.2, 'bandpass', 2300, 0.02); break;
      case 'bad': this.tn(190, t, 0.13, 0.22, 'triangle', 130); this.tn(150, t + 0.09, 0.14, 0.2, 'triangle', 105); break;
      case 'match': { const n = Math.min(14, (o.chain ?? 1) * 1 + 3), k = this.penta(n), big = (o.n ?? 3) > 3; this.pl('marimba', k, t, 0.42); this.pl('marimba', this.penta(n + 2), t + 0.055, 0.34); if (big) this.pl('marimba', this.penta(n + 4), t + 0.11, 0.3); this.pl('cavaquinho', k + 12, t, 0.1, 0.1); this.ns(t, 0.09, 0.16, 1100 + (o.color ?? 0) * 330, 1.6, 'bandpass', 500); break; }
      case 'made': for (let i = 0; i < 4; i++) this.pl('guitarra', this.penta(7 + i * 2 + Math.min(4, o.chain ?? 0)), t + 0.05 + i * 0.045, 0.24); break;
      case 'land': this.tn(210 + Math.random() * 60, t, 0.05, Math.min(0.09, 0.02 + v * 0.16), 'sine', 120); break;
      case 'tram': this.tn(2093, t, 0.5, 0.13); this.tn(2637, t, 0.4, 0.07); this.tn(2093, t + 0.13, 0.6, 0.14); this.tn(5300, t + 0.13, 0.25, 0.03); this.ns(t, 0.5, 0.26, 260, 0.9, 'bandpass', 900, 0.05); this.ns(t, 0.42, 0.1, 3600, 5, 'bandpass', 5200, 0.1); break;
      case 'drum': this.dr('bombo', t, v > 2 ? 1.1 : 0.85); this.dr('caixa', t, 0.4); this.ns(t, v > 2 ? 0.7 : 0.4, 0.3, 700, 0.5, 'lowpass', 90); if (v > 2) this.dr('bombo', t + 0.09, 0.8); break;
      case 'gull': for (let i = 0; i < 3; i++) { const q = t + i * 0.13; this.tn(1250 - i * 60, q, 0.12, 0.09, 'sawtooth', 780, 0.02); this.tn(1880 - i * 80, q, 0.11, 0.04, 'triangle', 1150, 0.02); } this.ns(t, 0.4, 0.08, 500, 1, 'bandpass', 1400, 0.1); break;
      case 'gullHit': this.ns(t, 0.12, 0.3, 1500, 0.9, 'bandpass', 400); this.tn(330, t, 0.14, 0.24, 'triangle', 140); break;
      case 'rooster': { const q = [[420, 660, 0.09], [700, 720, 0.1], [620, 980, 0.12], [1010, 560, 0.5]]; let u = t; for (const [a, b, d] of q as [number, number, number][]) { this.tn(a, u, d + 0.03, 0.15, 'sawtooth', b, 0.012); this.tn(a * 2, u, d + 0.02, 0.05, 'square', b * 2, 0.012); u += d + 0.015; } break; }
      case 'beam': this.beams = (this.beams + 1) % 12; this.pl('marimba', this.penta(8 + this.beams), t, 0.22); this.tn(1500 + this.beams * 90, t, 0.12, 0.05, 'triangle', 2600); break;
      case 'nova': this.dr('bombo', t, 1.2); this.ns(t, 1.5, 0.42, 3000, 0.4, 'lowpass', 90); for (let i = 0; i < 12; i++) this.pl('guitarra', this.penta(i + 3), t + i * 0.05, 0.3); this.dr('ferrinhos', t + 0.1, 0.4); break;
      case 'combo': for (let i = 0; i < 3; i++) this.pl('guitarra', this.penta(5 + i * 2), t, 0.34, 0.6); this.dr('palmas', t, 0.5); this.ns(t, 0.3, 0.16, 400, 1, 'bandpass', 3400, 0.18); break;
      case 'crate': this.ns(t, 0.13, 0.42, 480, 1.4, 'bandpass', 220); this.tn(170, t, 0.12, 0.3, 'triangle', 85); if (v < 1) for (let i = 0; i < 4; i++) this.ns(t + 0.04 + i * 0.03, 0.05, 0.18, 900 + Math.random() * 900, 4); break;
      case 'paper': this.ns(t, 0.18, 0.3, 3800, 0.7, 'bandpass', 1700); this.ns(t + 0.05, 0.12, 0.2, 5200, 0.8); break;
      case 'spread': this.tn(95, t, 0.1, 0.4, 'triangle', 60); this.ns(t, 0.06, 0.3, 1200, 1); this.ns(t + 0.1, 0.12, 0.12, 4000, 0.8); break;
      case 'car': { const d = v > 0 ? 0.17 : 0.42; for (const f of [349, 440]) this.tn(f, t, d, 0.1, 'sawtooth', f, 0.01); this.ns(t, 0.07, 0.26, 650, 2); if (v <= 0) { this.tn(70, t + 0.3, 0.9, 0.24, 'sawtooth', 165, 0.1); this.ns(t + 0.35, 0.5, 0.16, 2400, 6, 'bandpass', 1500, 0.05); } break; }
      case 'roaster': this.tn(520, t, 0.06, 0.26, 'triangle', 1050); this.ns(t, 0.05, 0.25, 2200, 2); this.ns(t, 0.5, 0.06, 6500, 0.7, 'highpass', 6500, 0.06); break;
      case 'careto': this.dr('chocalho', t, 0.5); this.dr('chocalho', t + 0.09, 0.36); this.ns(t, 0.09, 0.28, 700, 1.4); break;
      case 'hop': this.tn(230, t, 0.13, 0.13, 'triangle', 470); this.dr('chocalho', t + 0.1, 0.16); break;
      case 'tile': this.ns(t, 0.1, 0.32, 1500, 1.1, 'bandpass', 700); this.tn(300, t, 0.05, 0.14, 'square', 180); break;
      case 'tileUp': this.tn(this.f(9), t + 0.03, 0.4, 0.13); this.tn(this.f(12), t + 0.08, 0.45, 0.1); this.ns(t, 0.08, 0.24, 2600, 2); break;
      case 'net': for (let i = 0; i < 3; i++) this.tn(330 + i * 130, t + i * 0.035, 0.07, 0.17, 'triangle', 220 + i * 110); this.ns(t, 0.1, 0.16, 1800, 1.4); break;
      case 'fog': this.ns(t, 0.5, 0.22, 900, 0.5, 'bandpass', 350, 0.08); this.tn(this.f(5), t, 0.5, 0.06, 'sine', this.f(8), 0.1); break;
      case 'cod': this.ns(t, 0.1, 0.4, 420, 1); this.tn(120, t, 0.16, 0.4, 'sine', 65); for (let i = 0; i < 4; i++) this.pl('guitarra', this.penta(6 + i * 2), t + 0.1 + i * 0.06, 0.28); break;
      case 'goal': this.tn(this.f(10), t, 0.13, 0.12, 'triangle'); this.tn(this.f(10) * 2, t, 0.09, 0.05); break;
      case 'goalDone': [10, 12, 15].forEach((n, i) => this.tn(this.f(n), t + i * 0.07, 0.45, 0.15, 'triangle')); this.dr('ferrinhos', t + 0.14, 0.3); break;
      case 'shuffle': for (let i = 0; i < 12; i++) this.ns(t + i * 0.03, 0.04, 0.14, 1400 + Math.random() * 2400, 3); break;
      case 'spoon': this.ns(t, 0.28, 0.16, 500, 1, 'bandpass', 1500, 0.2); break;
      case 'slipper': for (let i = 0; i < 4; i++) this.ns(t + i * 0.1, 0.1, 0.17, 700 + i * 220, 1.5, 'bandpass', 1500 + i * 220, 0.05); break;
      case 'whack': this.ns(t, 0.1, 0.55, 1500, 0.8, 'bandpass', 500); this.tn(230, t, 0.13, 0.5, 'triangle', 80); break;
      case 'low': this.dr('adufe', t, 0.6); this.dr('adufe', t + 0.19, 0.5); break;
      case 'praise': for (let i = 0; i <= Math.min(5, v + 2); i++) this.pl('concertina', this.penta(8 + i * 2 - (i % 2)), t + i * 0.055, 0.1, 0.3); this.dr('palmas', t, 0.3); break;
      case 'order': this.tn(1568, t, 0.9, 0.2); this.tn(3136 * 1.01, t, 0.5, 0.06); this.tn(1568, t + 0.16, 1, 0.18); for (let i = 0; i < 3; i++) this.ns(t + 0.36 + i * 0.05, 0.05, 0.12, 5200, 7); break;
      case 'party': this.pl('guitarra', this.penta(6 + (12 - Math.min(12, v))), t, 0.3); this.ns(t, 0.2, 0.12, 600, 1, 'bandpass', 3000, 0.15); break;
      case 'star': { const n = 8 + v * 2; for (let i = 0; i < 4; i++) this.pl('guitarra', this.penta(n + i), t + i * 0.035, 0.34, 0.5); this.dr('bombo', t, 0.5 + v * 0.18); this.dr('ferrinhos', t, 0.32); break; }
      case 'win': { const m = [5, 7, 8, 10, 8, 10, 12, 15]; m.forEach((n, i) => { this.pl('concertina', this.penta(n), t + i * 0.1, 0.16, i > 6 ? 0.8 : 0.12); this.pl('guitarra', this.penta(n), t + i * 0.1, 0.25); }); [0, 0.2, 0.4, 0.7].forEach((x) => { this.dr('bombo', t + x, 0.8); this.dr('caixa', t + x, 0.35); }); this.dr('ferrinhos', t + 0.7, 0.5); break; }
      case 'lose': [7, 6, 5, 3].forEach((n, i) => { this.pl('concertina', this.penta(n), t + i * 0.24, 0.14, i > 2 ? 0.9 : 0.2); }); this.tn(196, t + 0.96, 0.9, 0.12, 'triangle', 131, 0.05); break;
      case 'sticker': this.ns(t, 0.07, 0.3, 1900, 1.5); for (let i = 0; i < 5; i++) this.pl('marimba', this.penta(10 + i), t + 0.05 + i * 0.05, 0.26); break;
    }
  }
  private beams = 0;
  private f(n: number) { return hz(this.penta(n)); }
}
/** The echo of a tiled room, made of fading noise. */
export function room(c: BaseAudioContext, sec: number): AudioBuffer { const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { const e = (1 - i / n) ** 3.2; lp += ((Math.random() * 2 - 1) - lp) * (0.25 + 0.6 * e); d[i] = lp * e * 0.6; } } return b; }
