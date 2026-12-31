import { clear, h, icon } from '../ui/dom';
import { t, tx, getLang } from '../content/text';
import { REGIONS } from '../content/story';
import { STICKERS } from '../content/album';
import { LEVELS } from '../content/levels';
import type { Stage } from '../render/stage';
import type { BoardView } from '../render/boardview';
import { PLACES, type Place } from '../render/world';
import { portugal } from '../render/map';
import { lunch } from '../render/lunch';
import { drawTile } from '../render/azulejo';
import { clock } from '../render/toy';
import type { AudioEngine } from '../audio/audio';
import { Cast } from './cast';
import { store, type Booster, type Save } from './save';

/** One full-page state of the game. */
export interface Screen {
  el: HTMLElement;
  update?(dt: number): void;
  resize?(): void;
  leave?(): void;
  key?(e: KeyboardEvent): boolean;
  down?(x: number, y: number, e: PointerEvent): void;
  move?(x: number, y: number, e: PointerEvent): void;
  up?(x: number, y: number, e: PointerEvent): void;
  cancel?(): void;
  wheel?(e: WheelEvent): void;
}
export type PlaceKey = number | 'map' | 'lunch';

export class App {
  cast: Cast;
  screen: Screen | null = null;
  place: Place | null = null;
  placeKey: PlaceKey | null = null;
  private kept = new Map<PlaceKey, Place>();
  private wiping = false;
  live = h('div.sr', { 'aria-live': 'polite' });
  private tile = drawTile(0, 128).toDataURL();

  constructor(readonly stage: Stage, readonly view: BoardView, readonly audio: AudioEngine, readonly save: Save, readonly icons: Record<string, string>, readonly root: HTMLElement) {
    this.cast = new Cast(stage); root.append(this.live); this.applySettings();
  }

  // ---------------------------------------------------------------- places

  setPlace(key: PlaceKey, freshRegion = -1): Place {
    if (this.placeKey === key && key !== 'lunch') return this.place!;
    if (this.place) this.stage.world.remove(this.place.scene);
    let p = this.kept.get(key);
    if (key === 'lunch' && p) { p.dispose(); this.kept.delete(key); p = undefined; }
    if (!p) {
      // Keep the map and the last two places; the rest go, so that a long session does not fill the graphics memory.
      const old = [...this.kept.keys()].filter((k) => k !== 'map'); if (old.length > 1) { this.kept.get(old[0]!)!.dispose(); this.kept.delete(old[0]!); }
      p = key === 'map' ? portugal() : key === 'lunch' ? lunch(REGIONS.map((_, i) => this.regionDone(i)), freshRegion) : PLACES[key]!();
      this.kept.set(key, p);
    }
    this.place = p; this.placeKey = key; this.stage.world.add(p.scene); this.frame(); this.stage.gl.shadowMap.needsUpdate = true;
    return p;
  }
  /** Point the landscape camera so that the middle of the scene fits both a phone held upright and a wide screen. */
  frame() {
    const p = this.place, c = this.stage.worldCam; if (!p || this.placeKey === 'map') return;
    if (this.placeKey === 'lunch' && this.stage.h > this.stage.w) { c.fov = 40; c.position.set(p.cam.pos.x, 3.9, 10.6); c.lookAt(p.cam.look.x, 1.75, 0); c.updateProjectionMatrix(); return; } // close to the guests, not to the sand
    const tall = Math.max(0, 1.25 - this.stage.w / this.stage.h); c.fov = p.cam.fov * (1 + tall * 0.42); c.position.copy(p.cam.pos); c.position.z += tall * 1.5; c.lookAt(p.cam.look); c.updateProjectionMatrix();
  }

  // ---------------------------------------------------------------- moving between screens

  /** Cover the page with tiles, do the slow work behind them, and uncover. */
  async go(make: () => Screen, word = '') {
    if (this.wiping) return; this.wiping = true;
    const W = this.stage.w, H = this.stage.h, n = W > H ? 8 : 5, m = Math.max(3, Math.round((n * H) / W)), w = h('div.wipe', { style: `grid-template:repeat(${m},1fr)/repeat(${n},1fr)` });
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) w.append(h('i', { style: `background-image:url(${this.tile});--d:${(((x + y) / (n + m)) * 0.24).toFixed(3)}s` }));
    if (word) w.append(h('div.sign.word', {}, word));
    this.root.append(w); this.audio.sfx('wipe'); void w.offsetWidth; w.classList.add('in');
    await wait(this.save.set.calm ? 300 : 520);
    try { this.show(make); this.stage.render(0.001); } finally { await wait(word ? 420 : 60); w.classList.remove('in'); this.wiping = false; await wait(520); w.remove(); }
  }
  /** The old screen cleans up before the new one is built, because they share the board and the cast. */
  show(make: () => Screen) {
    this.screen?.leave?.(); this.screen?.el.remove(); this.screen = null; this.root.querySelectorAll('.veil').forEach((e) => e.remove());
    const s = (this.screen = make()); this.root.prepend(s.el); s.resize?.();
  }
  resize() { this.frame(); this.view.fit(); this.screen?.resize?.(); }
  tick(dt: number) {
    clock.value += dt; this.screen?.update?.(dt); this.cast.update(dt); this.place?.update(clock.value, dt); this.audio.tick(dt); this.stage.render(dt);
  }

  // ---------------------------------------------------------------- dialogs

  /** A card over the page. Resolves the focus and Escape for keyboards. */
  card(kids: (HTMLElement | null)[], o: { close?: () => void; wide?: boolean; clear?: boolean; cls?: string; label?: string } = {}) {
    const back = document.activeElement as HTMLElement | null;
    const shut = () => { v.remove(); back?.focus?.({ preventScroll: true }); };
    const done = () => { this.audio.sfx('close'); shut(); o.close?.(); };
    const card = h('div.card', { class: `${o.wide ? 'wide' : ''} ${o.cls ?? ''}`, role: 'dialog', 'aria-modal': true, 'aria-label': o.label }, o.close ? h('button.btn.red.round.x', { 'aria-label': t('close'), on: { click: done } }, icon('close')) : null, h('div.sign.inner', {}, ...kids));
    const v = h('div.veil', { class: o.clear ? 'clear' : '', on: { pointerdown: (e: PointerEvent) => { if (e.target === v && o.close) done(); }, keydown: (e: KeyboardEvent) => {
      if (e.key === 'Escape' && o.close) { e.stopPropagation(); done(); }
      if (e.key === 'Tab') { const f = [...v.querySelectorAll<HTMLElement>('button:not([disabled]),input')]; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { z?.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a?.focus(); e.preventDefault(); } }
    } } }, card);
    this.root.append(v); this.audio.sfx('open');
    (v.querySelector<HTMLElement>('.btn.main') ?? v.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
    return { el: v, shut, body: card.lastElementChild as HTMLElement };
  }
  toast(img: string, title: string, text: string) { const e = h('div.sign.toast', { role: 'status' }, img ? h('img', { src: img, alt: '' }) : null, h('div', {}, h('b', {}, title), text)); const others = this.root.querySelectorAll('.toast').length; setTimeout(() => { this.root.append(e); this.audio.sfx('sticker'); setTimeout(() => e.remove(), 3600); }, others * 1200); }
  btn(label: string, click: () => void, cls = '', ico = '') { return h(`button.btn${cls}`, { on: { click: () => { this.audio.sfx('tap'); click(); } } }, ico ? icon(ico) : null, label); }
  round(ico: string, label: string, click: () => void, cls = '.plain') { return h(`button.btn.round${cls}`, { 'aria-label': label, title: label, on: { click: () => { this.audio.sfx('tap'); click(); } } }, icon(ico)); }
  say(text: string) { clear(this.live); this.live.append(text); }
  num(n: number) { return n.toLocaleString(getLang() === 'pt' ? 'pt-PT' : 'en-GB'); }

  // ---------------------------------------------------------------- progress

  keep() { store(this.save); }
  get next(): number { const i = LEVELS.findIndex((l) => !this.save.stars[l.id]); return i < 0 ? LEVELS.length : i; }
  get stars(): number { return Object.values(this.save.stars).reduce((a, b) => a + b, 0); }
  regionDone(r: number) { return LEVELS.every((l) => l.region !== r || this.save.stars[l.id]); }
  give(b: Booster, n = 1) { this.save.boosters[b] += n; }
  count(k: string, n = 1) { this.save.count[k] = (this.save.count[k] ?? 0) + n; }
  /** Hand out any stickers that have just been earned. */
  stickers() { for (const s of STICKERS) if (!this.save.stickers.includes(s.id) && s.got(this.save)) { this.save.stickers.push(s.id); this.save.seen.push(`new:${s.id}`); this.toast(this.icons[s.art] ?? '', t('new_sticker'), tx(s.title)); } }
  applySettings() {
    const s = this.save.set; this.audio.volumes(s.sound, s.music, s.voice); this.view.calm = s.calm; this.view.fx.amount = s.calm ? 0.5 : 1; this.root.classList.toggle('calm', s.calm); this.stage.setQuality(s.quality);
  }
}
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
