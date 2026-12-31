import * as THREE from 'three';
import { h, icon } from '../ui/dom';
import { getLang, setLang, t, tx } from '../content/text';
import { LEVELS } from '../content/levels';
import { NAMES, REGIONS } from '../content/story';
import { logo, makeToken, STOPS } from '../render/map';
import { BOARD_MOOD, clock, toyMaterial } from '../render/toy';
import { Sim } from '../sim/sim';
import type { App, Screen } from './app';
import type { Booster } from './save';
import { daysBetween, dailySpec, TAVERN, today } from './daily';
import { album, bigStars, boosterIcon, goalRow, land, settings, starRow } from './panels';
import { play, type Mode, type PlayScreen, type Replay, type Result } from './play';
import { talk } from './story';

const GIFTS: Booster[] = ['spoon', 'five', 'slipper', 'shuffle'];
const TOOLS: Booster[] = ['spoon', 'slipper', 'shuffle'];

/** Everything that decides which screen comes next. */
export class Flow {
  constructor(private app: App) {}
  private logo: THREE.Mesh | null = null;

  // ---------------------------------------------------------------- title

  title(): Screen {
    const { app } = this, { stage, save } = app, started = save.seen.length > 0 || app.stars > 0, r = Math.min(7, LEVELS[Math.min(app.next, LEVELS.length - 1)]!.region);
    app.setPlace(r); app.audio.music('title'); stage.focus = 0; stage.worldDim = 1; app.view.group.visible = false; stage.boardCam.clearViewOffset(); app.cast.cut();
    this.logo ??= new THREE.Mesh(logo(), toyMaterial(BOARD_MOOD)); const lg = this.logo; stage.board.add(lg); let T = 0;
    const d = save.daily.last === today(), open = app.regionDone(0), small = (label: string, img: string, f: () => void, shut = false) => h('button.btn.plain', { class: shut ? 'shut' : '', on: { click: () => { app.audio.sfx(shut ? 'bad' : 'tap'); if (shut) app.toast(app.icons.tram!, t('after_lisbon'), t('after_lisbon_d')); else f(); } } }, h('img', { src: app.icons[img], alt: '' }), h('span', {}, label));
    const langs = h('div.lang', { role: 'group', 'aria-label': t('language') }, ...(['pt', 'en'] as const).map((l) => h('button', { 'aria-pressed': String(getLang() === l), lang: l, title: l === 'pt' ? 'Português' : 'English', on: { click: () => { setLang(l); save.set.lang = l; app.keep(); app.audio.sfx('tap'); app.show(() => this.title()); } } }, l.toUpperCase())));
    const tag = h('p.tag', {}, t('tagline')), menu = h('div.menu', {}, app.btn(started ? t('go_on') : t('play'), () => (started ? this.toMap() : this.begin(0)), '.big.green.pulse.main', 'play'));
    if (started) menu.append(h('div.row', {}, small(t('daily') + (d ? ' ✓' : ''), 'cod', () => this.daily(), !open), small(t('tavern'), 'grapes', () => this.tavern(), !open), small(t('album'), 'rooster', () => album(app)), small(t('lunch'), 'nata', () => this.toLunch())));
    const el = h('div.screen.title', {}, h('div.top', {}, langs, h('div', {}, app.round('gear', t('settings'), () => settings(app, () => app.show(() => this.title()))))), h('div.gap'), tag, menu);
    const place = () => {
      const { w, h: H } = stage, c = stage.boardCam, tall = H > w * 1.02, dist = 20; el.classList.toggle('tall', tall); const unit = (2 * dist * Math.tan((c.fov * Math.PI) / 360)) / H; c.near = 1; c.far = 60; c.position.set(0, 0, dist); c.rotation.set(0, 0, 0); c.updateProjectionMatrix();
      const m = menu.getBoundingClientRect(), top = (el.firstElementChild as HTMLElement).getBoundingClientRect().bottom, S = tall ? Math.min(H * 0.32, w * 0.8) : Math.min(H * 0.78, w * 0.44);
      const free = tall ? m.top - top - S * 0.78 - 30 : m.top - top - 8, lw = Math.min(tall ? w * 0.88 : w * 0.38, free * 1.36), s = (lw * unit) / 4.7; lg.userData.s = s;
      const cx = tall ? w / 2 : Math.max(m.left, w * 0.03) + lw / 2, cy = top + free / 2; lg.position.set((cx - w / 2) * unit, (H / 2 - cy) * unit + 0.1 * s, 0); tag.style.top = `${cy + (lw / 1.36) * 0.5 + (tall ? -2 : 4)}px`; tag.style.textAlign = tall ? '' : 'left'; if (!tall) tag.style.left = `${m.left}px`;
      app.cast.show('avo', tall ? { x: w / 2 - S * 0.6, y: m.top - S * 0.86, w: S * 1.2, h: S } : { x: w * 0.74 - S * 0.6, y: H - S * 0.97, w: S * 1.2, h: S });
    };
    return {
      el, resize: place, leave: () => { stage.board.remove(lg); app.cast.cut(); },
      update(dt) { T += dt; const e = Math.min(1, T / 0.8), b = 1 + Math.exp(-e * 5) * Math.sin(e * 14) * -0.6 * (1 - e); lg.scale.setScalar(lg.userData.s * Math.max(0.01, e < 1 ? e * b + (1 - e) * 0 : 1)); lg.rotation.set(Math.sin(clock.value * 0.9) * 0.05, Math.sin(clock.value * 0.7) * 0.14, 0); if (T > 1.2 && T - dt <= 1.2) app.cast.feel('avo', 'happy', 5, true); if (Math.floor(T / 7) !== Math.floor((T - dt) / 7)) app.cast.feel('avo', Math.random() < 0.5 ? 'happy' : 'wow', 2, true); app.cast.person('avo').look.set(Math.sin(T * 0.5), Math.sin(T * 0.8) * 0.4); },
      key: (e) => { if (e.key === 'Enter' && document.activeElement === document.body) { (menu.querySelector('.main') as HTMLElement).click(); return true; } return false; },
    };
  }
  toTitle() { void this.app.go(() => this.title()); }

  // ---------------------------------------------------------------- the map

  toMap(from = -1, open = false) { void this.app.go(() => this.map(from, open)); }
  /** `from` is where the tram sets off; `open` shows the card of the next level when it arrives. */
  map(from = -1, open = false): Screen {
    const { app } = this, { stage, save } = app, place = app.setPlace('map'), next = Math.min(app.next, LEVELS.length - 1), all = app.next >= LEVELS.length;
    app.audio.music('title'); stage.focus = 0; stage.worldDim = 1; app.view.group.visible = false; app.cast.cut();
    // Numbers on the stops: one drawing, one mesh
    const C = 128, cv = document.createElement('canvas'); cv.width = C * 10; cv.height = C * 8; const cx = cv.getContext('2d')!; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    const starP = (x: number, y: number, r: number) => { cx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r; cx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } cx.closePath(); };
    LEVELS.forEach((l, i) => {
      const x = (i % 10) * C + C / 2, y = ((i / 10) | 0) * C + C / 2, st = save.stars[l.id] ?? 0, open = i <= next; cx.beginPath(); cx.arc(x, y, 50, 0, 7); cx.fillStyle = st ? '#1546a8' : open ? '#d1122a' : '#e9e4d6'; cx.fill(); cx.lineWidth = 7; cx.strokeStyle = l.hard ? (open ? '#ffb81c' : '#d9a86a') : st || open ? '#ffffff' : '#c9c2b0'; cx.stroke();
      cx.fillStyle = st || open ? '#fff' : '#a39a86'; cx.font = '52px "Lilita One"'; cx.fillText(String(l.n + 1), x, y + (st ? -10 : 3));
      if (st) for (let k = 0; k < 3; k++) { starP(x + (k - 1) * 25, y + 27 - (k === 1 ? -4 : 0), 13); cx.fillStyle = k < st ? '#ffc91c' : '#0c2c70'; cx.fill(); }
    });
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const pos: number[] = [], uv: number[] = []; STOPS.forEach((s, i) => { const R = 0.47, u = (i % 10) / 10, v = 1 - ((i / 10) | 0) / 8; for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]] as const) { pos.push(s.x + a * R, s.y + 0.075, s.z + b * R); uv.push(u + ((a + 1) / 2) / 10, v - ((b + 1) / 2) / 8); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const nodes = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })), token = new THREE.Mesh(makeToken(), place.mat), halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, depthWrite: false })); place.scene.add(nodes, token, halo);
    const regionAt = (x: number, z: number) => { let b = 0, bd = 1e9; STOPS.forEach((s, i) => { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; b = Math.floor(i / 10); } }); return b; };
    const centre = (r: number) => { const v = new THREE.Vector3(); for (let i = r * 10; i < r * 10 + 10; i++) v.add(STOPS[i]!); return v.multiplyScalar(0.1); };
    const start = from >= 0 ? STOPS[from]! : STOPS[next]!, goal = STOPS[next]!, at = new THREE.Vector3().copy(start), to = new THREE.Vector3().copy(from >= 0 ? goal : start), vel = new THREE.Vector2(); let trip = from >= 0 && from !== next ? 0 : 1, zoom = 1, shown = -1;
    const name = h('h2'), sub = h('p'), stars = h('p.small'), sign = h('div.sign.blue', {}, name, sub, stars), hop = (d: number) => { const r = Math.max(0, Math.min(7, shown + d)); to.copy(centre(r)); trip = 1; free = false; };
    const el = h('div.screen.mapscreen', {}, h('div.top', {}, h('div', {}, app.round('home', t('back'), () => this.toTitle()), h('span.chip', { 'aria-label': t('stars', { n: app.stars }) }, icon('star'), `${app.stars}/240`)), h('div', {}, app.round('gear', t('settings'), () => settings(app, () => app.show(() => this.map()))))),
      h('div.where', {}, app.round('left', t('prev_region'), () => hop(-1)), sign, app.round('right', t('next_region'), () => hop(1))),
      h('div.foot', {}, app.btn(all ? t('lunch') : t('level', { n: next + 1 }), () => (all ? this.toLunch() : this.level(next)), '.big.green.pulse.main', 'play')));
    let grab: { x: number; y: number; X: number; Y: number; moved: boolean } | null = null, free = true, cur = next;
    const point = (i: number) => { cur = Math.max(0, Math.min(LEVELS.length - 1, i)); to.copy(STOPS[cur]!); trip = 1; free = false; app.audio.sfx('pick'); const l = LEVELS[cur]!; app.say(`${t('level', { n: cur + 1 })}, ${tx(l.title)}. ${cur > app.next ? t('locked') : t('stars', { n: save.stars[l.id] ?? 0 })}`); };
    const cam = stage.worldCam, look = () => { const d = Math.max(15, Math.min(34, 11.5 / (0.768 * cam.aspect))) * zoom; cam.fov = 42; cam.near = 1; cam.far = 260; cam.position.set(at.x, at.y + d * 0.79, at.z + d * 0.62); cam.lookAt(at.x, 0, at.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
    const perPx = () => (2 * cam.position.distanceTo(at) * Math.tan((21 * Math.PI) / 180)) / stage.h;
    const v3 = new THREE.Vector3(), hit = (x: number, y: number) => { let b = -1, bd = 34 ** 2; STOPS.forEach((s, i) => { v3.copy(s).project(cam); const d = ((v3.x * 0.5 + 0.5) * stage.w - x) ** 2 + ((0.5 - v3.y * 0.5) * stage.h - y) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };
    return {
      el, resize: look, leave: () => { place.scene.remove(nodes, token, halo); g.dispose(); tex.dispose(); nodes.material.dispose(); halo.geometry.dispose(); halo.material.dispose(); token.geometry.dispose(); cam.near = 0.5; cam.far = 400; },
      down: (x, y) => { grab = { x, y, X: x, Y: y, moved: false }; vel.set(0, 0); },
      move: (x, y) => { if (!grab) return; if (Math.hypot(x - grab.X, y - grab.Y) > 9) grab.moved = true; if (grab.moved) { const p = perPx(), dx = -(x - grab.x) * p, dz = -(y - grab.y) * p * 1.25; to.x += dx; to.z += dz; at.x += dx; at.z += dz; vel.set(dx, dz); free = true; trip = 1; } grab.x = x; grab.y = y; },
      up: (x, y) => { const q = grab; grab = null; if (!q || q.moved) { to.x += vel.x * 9; to.z += vel.y * 9; return; } const i = hit(x, y); if (i < 0) return; if (i <= app.next && i < LEVELS.length) this.level(i); else { app.audio.sfx('bad'); app.toast(app.icons.coffee!, t('locked'), tx(REGIONS[Math.floor(i / 10)]!.name)); } },
      wheel: (e) => { if (e.ctrlKey) zoom = Math.max(0.6, Math.min(1.7, zoom * (1 + e.deltaY * 0.004))); else { to.z += e.deltaY * 0.014; to.x += e.deltaX * 0.014; free = true; } },
      key: (e) => { const d: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }; if (d[e.key]) { point(cur + d[e.key]!); return true; } if (e.key === 'PageUp' || e.key === 'PageDown') { hop(e.key === 'PageUp' ? -1 : 1); cur = Math.max(0, Math.min(79, (Math.floor(cur / 10) + (e.key === 'PageUp' ? -1 : 1)) * 10)); return true; } if (e.key === 'Escape') { this.toTitle(); return true; } if (e.key === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) { if (cur === next || cur > app.next) (el.querySelector('.main') as HTMLElement).click(); else this.level(cur); return true; } return false; },
      cancel: () => { grab = null; },
      update: (dt) => {
        if (open && trip >= 1 && !app.root.querySelector('.wipe, .veil')) { open = false; if (!grab && !all) this.level(next); }
        to.x = Math.max(-20, Math.min(9, to.x)); to.z = Math.max(-13.5, Math.min(14.5, to.z)); at.lerp(to, Math.min(1, dt * (free ? 7 : 3.4))); at.y = 0; look();
        const T = clock.value; if (trip < 1) trip = Math.min(1, trip + dt * 0.8); const e = trip * trip * (3 - 2 * trip), p = v3.copy(start).lerp(goal, e), hopY = Math.abs(Math.sin(trip < 1 ? trip * Math.PI * 4 : T * 2.6)) * (trip < 1 ? 0.5 : 0.16);
        token.position.set(p.x, p.y + 0.62 + hopY, p.z - 0.18); token.scale.setScalar(0.92); token.rotation.set(-0.35, Math.sin(T * 0.9) * 0.35, 0); const on = STOPS[cur]!; halo.position.set(on.x, on.y + 0.09, on.z); const q = (T * 0.9) % 1; halo.scale.setScalar(1 + q * 0.7); halo.material.opacity = 1 - q;
        const r = regionAt(at.x, at.z); if (r !== shown) { shown = r; const R = REGIONS[r]!; name.textContent = tx(R.name); sub.textContent = tx(R.sub); const n = LEVELS.filter((l) => l.region === r).reduce((a, l) => a + (save.stars[l.id] ?? 0), 0); stars.textContent = `★ ${n}/30`; }
      },
    };
  }

  // ---------------------------------------------------------------- levels

  private mode(i: number): Mode { const l = LEVELS[i]!; return { kind: 'level', spec: l.spec, region: l.region, place: l.region, title: tx(l.title), teach: l.teach ?? (['spoon', 'slipper', 'shuffle'] as const)[i - 6], tools: TOOLS.slice(0, Math.max(0, i - 5)) }; }
  /** The card before a level: what is asked, and what stars take. */
  level(i: number) {
    const { app } = this, l = LEVELS[i]!, s = new Sim(l.spec), fails = app.save.fails[l.id] ?? 0; let gift: Booster | null = null;
    if (fails >= 2 && fails % 2 === 0 && !app.save.stars[l.id] && !app.save.seen.includes(`gift:${l.id}:${fails}`)) { gift = GIFTS[(fails / 2 + i) % 4]!; app.save.seen.push(`gift:${l.id}:${fails}`); app.give(gift); app.keep(); }
    const c = app.card([h('div', {}, h('span.kick', { class: l.hard ? `h${l.hard}` : '' }, `${t('level', { n: i + 1 })}${l.hard ? ` · ${t(l.hard > 1 ? 'hard2' : 'hard1')}` : ''}`)), h('h2', {}, tx(l.title)), h('p.quip', {}, tx(l.quip)), h('div.cloth', {}, goalRow(app, s.goals, (g) => s.goalLeft(g))),
      app.save.stars[l.id] ? h('div', { style: 'font-size:1.5em' }, starRow(app.save.stars[l.id]!)) : null, h('p.small', {}, t('star_hint', { a: l.stars[0], b: l.stars[1] })), gift ? this.prize(gift) : null, h('div.acts', {}, app.btn(t('start'), () => { c.shut(); this.begin(i); }, '.big.green.main', 'play'))], { close: () => {}, label: tx(l.title) });
  }
  private prize(b: Booster) { return h('div.prize', {}, h('img', { src: boosterIcon(this.app, b), alt: '' }), h('div', {}, h('b', {}, t(b)), t('got', { x: t(b).toLowerCase() }))); }
  /** Start a level, after the region's story if it has not been told. */
  begin(i: number) {
    const { app } = this, l = LEVELS[i]!, key = `intro:${l.region}`;
    if (l.n === 0 && !app.save.seen.includes(key)) void app.go(() => talk(app, l.region, REGIONS[l.region]!.intro, () => { app.save.seen.push(key); app.keep(); this.start(i); }));
    else this.start(i);
  }
  private start(i: number, replay?: Replay) { const { app } = this, m = this.mode(i), l = LEVELS[i]!; this.now = { kind: 'level', i }; void app.go(() => play(app, m, (r) => (r.won ? this.won(i, r) : this.lost(l.id, r, () => this.start(i))), (res) => this.pause(res, () => this.start(i), () => this.toMap()), replay), m.title); }
  /** What is being played, so that it can be picked up again if the graphics go down. */
  private now: { kind: 'level' | 'daily' | 'tavern'; i: number; day?: string } | null = null;
  remember() { const s = this.app.screen as PlayScreen | null; if (this.now && s?.snap && !(s.sim.phase === 'won' && document.querySelector('.result'))) try { sessionStorage.setItem('tuga-mash-resume', JSON.stringify({ ...this.now, replay: s.snap() })); } catch { /* start over instead */ } }
  resume(): boolean {
    try { const s = sessionStorage.getItem('tuga-mash-resume'); sessionStorage.removeItem('tuga-mash-resume'); if (!s) return false; const q = JSON.parse(s) as { kind: string; i: number; day?: string; replay: Replay }; if (q.kind === 'level') this.start(q.i, q.replay); else if (q.kind === 'daily') this.playDaily(q.replay, q.day); else this.playTavern(q.replay); return true; } catch { return false; }
  }

  private pause(resume: () => void, again: () => void, quit: () => void) {
    const { app } = this, c = app.card([h('h2', {}, t('paused')), h('img', { src: app.icons.coffee, alt: '', class: 'deco', style: 'width:6em;height:6em' }), h('div.acts.col', {}, app.btn(t('resume'), () => { c.shut(); resume(); }, '.green.main', 'play'), app.btn(t('restart'), () => { c.shut(); again(); }, '', 'again'), app.btn(t('settings'), () => settings(app, () => { (app.screen as PlayScreen).relabel?.(); if (c.el.isConnected) { c.el.remove(); this.pause(resume, again, quit); } }), '.plain', 'gear'), app.btn(t('quit'), () => { c.shut(); quit(); }, '.plain', 'back'))], { close: resume, label: t('paused') });
  }
  private results(kids: (HTMLElement | null)[], happy: boolean, stars = 0) {
    const { app } = this, c = app.card(kids, { clear: true, cls: 'result' }); c.el.classList.add('res'); app.screen?.el.classList.add('over');
    const place = () => { const { w, h: H } = app.stage, tall = H >= w, top = tall ? H - 16 - (c.el.querySelector('.card') as HTMLElement).offsetHeight : 0, S = tall ? Math.min(w * 0.8, Math.max(110, top * 0.95), H * 0.4) : Math.min(H * 0.8, w * 0.34); app.cast.show('avo', tall ? { x: w / 2 - S * 0.55, y: Math.max(4, top - S * 0.97), w: S * 1.1, h: S } : { x: w * 0.18 - S * 0.5, y: H - S, w: S * 1.1, h: S }); };
    const turn = () => { if (c.el.isConnected) place(); else removeEventListener('resize', turn); }; addEventListener('resize', turn);
    place(); app.cast.feel('avo', happy ? 'happy' : 'sad', 1e6, happy);
    const row = c.el.querySelector('.bigstars'); if (row) for (let i = 0; i < stars; i++) setTimeout(() => { land(row, i); app.audio.sfx('star', { v: i }); app.cast.feel('avo', i > 1 ? 'wow' : 'happy', 1e6, true); if (i > 1) app.view.fx.confetti(0, 1, 60, 8); }, 420 + i * 430);
    return c;
  }
  private won(i: number, r: Result) {
    const { app } = this, l = LEVELS[i]!, sv = app.save, was = sv.stars[l.id] ?? 0, n = r.spare >= l.stars[1] ? 3 : r.spare >= l.stars[0] ? 2 : 1, first = !was, newBest = r.score > (sv.score[l.id] ?? 0); let gift: Booster | null = null;
    sv.stars[l.id] = Math.max(was, n); sv.score[l.id] = Math.max(sv.score[l.id] ?? 0, r.score); sv.fails[l.id] = 0; if (n === 3 && was < 3) { gift = GIFTS[i % 4]!; app.give(gift); }
    const lastOfRegion = first && app.regionDone(l.region); if (lastOfRegion) for (const b of GIFTS) app.give(b); app.keep();
    const go = () => { c.shut(); if (lastOfRegion) void app.go(() => talk(app, l.region, REGIONS[l.region]!.outro, () => this.toLunch(l.region), false)); else if (first && i + 1 < LEVELS.length) this.toMap(i, true); else this.toMap(); };
    const row = bigStars(n);
    const c = this.results([row, h('h2', {}, t(n === 3 ? 'won3' : 'won')), this.tally([[t('score'), app.num(r.score)], [t('moves'), t('left', { n: r.spare })]]), newBest && was ? h('p.small', {}, t('new_best')) : null, gift ? this.prize(gift) : null, h('div.acts', {}, app.round('again', t('again'), () => { c.shut(); this.start(i); }), app.btn(t('next'), go, '.big.green.main', 'play'))], true, n);
    app.audio.voice(`win${1 + (i % 3)}`); app.stickers(); app.keep();
  }
  private tally(rows: [string, string][]) { const e = h('div.tally'); for (const [a, b] of rows) e.append(h('span', {}, a), h('b', {}, b)); return e; }
  private lost(id: string, r: Result, again: () => void, quit = () => this.toMap()) {
    const { app } = this, sv = app.save, scr = app.screen as unknown as { more(n: number): void; resize(): void }, five = sv.boosters.five;
    const quitWith = (f: () => void) => () => { sv.fails[id] = (sv.fails[id] ?? 0) + 1; app.keep(); c.shut(); f(); };
    const c = this.results([h('h2', {}, t('lost')), h('p.quip', {}, t(r.left.reduce((a, b) => a + b, 0) > 6 ? 'lost_far' : 'lost_sub')), h('div.cloth', {}, goalRow(app, r.goals.filter((_, i) => r.left[i]! > 0), (g) => r.left[r.goals.indexOf(g)]!)),
      five > 0 ? app.btn(`${t('five')} (${five})`, () => { sv.boosters.five--; app.keep(); c.shut(); app.screen?.el.classList.remove('over'); scr.resize(); scr.more(5); }, '.main') : null, five > 0 ? h('p.small', { style: 'margin-top:.5em' }, t('five_sub')) : null,
      h('div.acts', {}, app.btn(t('map'), quitWith(quit), '.plain', 'back'), app.btn(t('again'), quitWith(again), five > 0 ? '.blue' : '.green.main', 'again'))], false);
    app.audio.sfx('lose'); app.audio.voice(`lose${1 + ((Math.random() * 3) | 0)}`);
  }

  // ---------------------------------------------------------------- dish of the day and tavern

  daily() {
    const { app } = this, d = app.save.daily, day = today(), gap = d.last ? daysBetween(d.last, day) : 99, done = gap === 0, q = dailySpec(day), s = new Sim(q.spec), date = new Date().toLocaleDateString(getLang() === 'pt' ? 'pt-PT' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const c = app.card([h('span.kick', { class: q.hard ? `h${q.hard}` : '' }, `${date}${q.hard ? ` · ${t(q.hard > 1 ? 'hard2' : 'hard1')}` : ''}`), h('h2', {}, t('daily')), h('p.quip', {}, done ? t('daily_done') : t('daily_sub')), done ? h('div', { style: 'font-size:2em' }, starRow(d.stars)) : h('div.cloth', {}, goalRow(app, s.goals, (g) => s.goalLeft(g))), gap <= 1 && d.streak > 0 ? h('p', {}, d.streak > 1 ? t('streak', { n: d.streak }) : t('streak1')) : null,
      h('div.acts', {}, done ? app.btn(t('share'), () => this.share(), '.blue', 'share') : null, app.btn(done ? t('again') : t('start'), () => { c.shut(); this.playDaily(); }, done ? '.plain' : '.big.green.main', 'play'))], { close: () => {}, label: t('daily') });
  }
  private playDaily(replay?: Replay, day = today()) {
    const { app } = this, d = app.save.daily, gap = d.last ? daysBetween(d.last, day) : 99, done = gap === 0, q = dailySpec(day), start = () => this.playDaily(); this.now = { kind: 'daily', i: 0, day };
    void app.go(() => play(app, { kind: 'daily', spec: q.spec, region: q.region, place: q.region, title: t('daily'), tools: TOOLS }, (r) => {
      if (!r.won) { this.lost('daily', r, start, () => this.toTitle()); return; }
      const n = r.spare >= q.stars[1] ? 3 : r.spare >= q.stars[0] ? 2 : 1; let gift: Booster | null = null;
      if (!done && d.last !== day) { d.streak = gap === 1 ? d.streak + 1 : 1; d.best = Math.max(d.best, d.streak); d.last = day; d.stars = n; d.score = r.score; gift = GIFTS[d.streak % 4]!; app.give(gift); } else { d.stars = Math.max(d.stars, n); d.score = Math.max(d.score, r.score); } app.keep();
      const c2 = this.results([bigStars(n), h('h2', {}, t(n === 3 ? 'won3' : 'won')), this.tally([[t('score'), app.num(r.score)], [t('moves'), t('left', { n: r.spare })]]), h('p', {}, d.streak > 1 ? t('streak', { n: d.streak }) : t('streak1')), gift ? this.prize(gift) : null, h('div.acts', {}, app.btn(t('share'), () => this.share(), '.blue', 'share'), app.btn(t('close'), () => { c2.shut(); this.toTitle(); }, '.green.main'))], true, n); app.audio.voice('win2'); app.stickers(); app.keep();
    }, (res) => this.pause(res, start, () => this.toTitle()), replay), t('daily'));
  }
  private share() {
    const { app } = this, d = app.save.daily, text = `${t('daily_share', { d: d.last, s: '★'.repeat(d.stars) + '☆'.repeat(3 - d.stars) })} (${app.num(d.score)})\n${location.href.split(/[?#]/)[0]}`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ text }).catch(() => {}); else navigator.clipboard?.writeText(text).then(() => app.toast(app.icons.coffee!, t('copied'), ''), () => {});
  }
  tavern() {
    const { app } = this, b = app.save.tavern, c = app.card([h('h2', {}, t('tavern')), h('p.quip', {}, t('tavern_sub')), h('img', { src: app.icons.grapes, alt: '', style: 'width:6em;height:6em' }), b.orders ? this.tally([[t('best'), t('orders_done', { n: b.orders })], [t('score'), app.num(b.score)]]) : null, h('div.acts', {}, app.btn(t('start'), () => { c.shut(); this.playTavern(); }, '.big.green.main', 'play'))], { close: () => {}, label: t('tavern') });
  }
  private playTavern(replay?: Replay) {
    const { app } = this, b = app.save.tavern, start = () => this.playTavern(); this.now = { kind: 'tavern', i: 0 };
    void app.go(() => play(app, { kind: 'tavern', spec: TAVERN, region: 1, place: 1, title: t('tavern'), tools: TOOLS }, (r) => {
      const nb = r.orders > b.orders || (r.orders === b.orders && r.score > b.score); if (nb) { b.orders = r.orders; b.score = r.score; } app.keep();
      const c2 = this.results([h('h2', {}, t('tavern_end')), this.tally([[t('orders_done', { n: r.orders }), ''], [t('score'), app.num(r.score)], [t('best'), String(b.orders)]]), nb && r.orders ? h('p', {}, t('new_best')) : null, h('div.acts', {}, app.btn(t('back'), () => { c2.shut(); this.toTitle(); }, '.plain', 'back'), app.btn(t('again'), () => { c2.shut(); start(); }, '.green.main', 'again'))], r.orders > 0); app.audio.sfx(nb ? 'win' : 'lose'); app.stickers(); app.keep();
    }, (res) => this.pause(res, start, () => this.toTitle()), replay), t('tavern'));
  }

  // ---------------------------------------------------------------- lunch

  toLunch(freshRegion = -1) { void this.app.go(() => this.lunch(freshRegion)); }
  lunch(freshRegion = -1): Screen {
    const { app } = this, { stage } = app, n = REGIONS.filter((_, i) => app.regionDone(i)).length, all = n === 8; app.setPlace('lunch', freshRegion); stage.focus = 0; stage.worldDim = 1; app.view.group.visible = false; app.cast.cut(); app.audio.music('title');
    const ending = all && freshRegion === 7, gift = freshRegion >= 0 ? REGIONS[freshRegion]! : null; let T = 0, pan = 0, to = 0, grab = -1;
    const foot = h('div.foot', {}, app.btn(gift ? t('next') : t('back'), () => (gift ? this.toMap(freshRegion < 7 ? freshRegion * 10 + 9 : -1) : this.toTitle()), '.big.green.main', gift ? 'play' : 'back'));
    const box = h('div.sign.blue', { style: 'margin-top:.4em;max-width:88vw' }, h('h2', {}, gift ? tx(gift.name) : t('lunch')), h('p', {}, gift ? `${t('gift')} ${tx(gift.gift)}` : all ? t('lunch_done') : t('lunch_wait', { n }))); const el = h('div.screen.mapscreen', {}, box, foot);
    const span = () => Math.max(0, 8.2 - (stage.worldCam.position.z - 0) * Math.tan((stage.worldCam.fov * Math.PI) / 360) * stage.worldCam.aspect);
    if (ending) { foot.style.display = 'none'; box.style.display = 'none'; }
    const lines = ['end_1', 'end_2', 'end_3'] as const; let step = -1;
    return {
      el, leave: () => app.cast.cut(), down: (x) => { grab = x; }, up: () => { grab = -1; }, cancel: () => { grab = -1; }, move: (x) => { if (grab >= 0) { to = Math.max(-span(), Math.min(span(), to - (x - grab) * 0.03)); grab = x; } },
      key: (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && document.activeElement === document.body)) { (foot.querySelector('.main') as HTMLElement).click(); return true; } if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { to = Math.max(-span(), Math.min(span(), to + (e.key === 'ArrowLeft' ? -2 : 2))); return true; } return false; },
      update: (dt) => {
        T += dt; if (grab < 0 && freshRegion < 0) to = Math.sin(T * 0.16) * span(); else if (T < 0.1 && freshRegion >= 0) { const p = app.place as unknown as { people: Map<string, unknown> }; void p; to = pan = Math.max(-span(), Math.min(span(), [-1.6, -4.6, 1.7, -6, 4.4, 6, -3.1, 5.9][freshRegion]!)); if (freshRegion >= 0) app.audio.sfx('order'); }
        pan += (to - pan) * Math.min(1, dt * 3); app.frame(); stage.worldCam.position.x += pan; stage.worldCam.updateMatrixWorld();
        if (ending) { const k = Math.floor((T - 1.5) / 4.2); if (k !== step && k >= 0) { step = k; const old = el.querySelector('.fin'); old?.remove(); if (k < 3) el.prepend(h('div.fin', { style: 'position:absolute;left:4vw;right:4vw;top:12%;font-size:1.5em' }, t(lines[k]!))); else if (k === 3) { el.prepend(h('div.fin', { style: 'position:absolute;left:4vw;right:4vw;top:9%' }, h('h1', {}, t('the_end')), h('p', {}, Object.values(NAMES).map((x) => tx(x).split(',')[0]).join(' · ')))); foot.style.display = ''; app.audio.sfx('win'); app.audio.voice('party'); } } }
      },
    };
  }
}
