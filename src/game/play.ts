import { clear, h, hand, icon } from '../ui/dom';
import { PRAISE, t, tx, getLang, type Key } from '../content/text';
import { BARKS, type BarkKind } from '../content/story';
import { Sim, TPS } from '../sim/sim';
import { chooseMove } from '../sim/bot';
import type { Goal, LevelSpec, SimEvent, Special } from '../sim/types';
import { Rng } from '../core/rng';
import { COLOR_KEYS } from '../render/boardview';
import type { App, Screen } from './app';
import type { Booster } from './save';
import { boosterIcon, goalIcon, goalName } from './panels';

export interface Mode { kind: 'level' | 'daily' | 'tavern'; spec: LevelSpec; region: number; place: number; title: string; teach?: string; tools: Booster[] }
/** Everything the player did and when, enough to play the same game again. */
export interface Replay { seed: number; tick: number; made?: string; log: [tick: number, what: 'swap' | 'tap' | 'spoon' | 'slipper' | 'shuffle' | 'more', a: number, b: number][] }
export interface Result { won: boolean; spare: number; score: number; orders: number; bestChain: number; goals: Goal[]; left: number[] }
export interface PlayScreen extends Screen { sim: Sim; more(n: number): void; readonly lessonOn: boolean; hint(): [number, number] | null; relabel(): void; snap(): Replay }

const LESSON_MAKES: Record<string, (s: Special | null) => boolean> = { tram: (s) => s === 'tramH' || s === 'tramV', gull: (s) => s === 'gull', drum: (s) => s === 'drum', rooster: (s) => s === 'rooster' };
const LESSON_ART: Record<string, string> = { match: 'nata', tram: 'tram', gull: 'gull', drum: 'drum', rooster: 'rooster', crate: 'crate2', tile: 'tile', car: 'car', cod: 'cod', net: 'net', chestnut: 'roaster', careto: 'careto', paper: 'paper', fog: 'fog', spoon: 'spoon', slipper: 'slipper', shuffle: 'shuffle' };
const TOOL_LESSONS = ['spoon', 'slipper', 'shuffle'];
/** What there is on this board that somebody may never have seen. */
function novelties(sim: Sim): string[] {
  const l: string[] = [], has = (f: (p: NonNullable<Sim['grid'][number]>) => boolean) => sim.grid.some((p) => p && f(p));
  if (sim.tile.some((x) => x > 0)) l.push('tile'); for (const b of ['crate', 'car', 'careto', 'paper'] as const) if (has((p) => p.block === b)) l.push(b);
  if (has((p) => p.block === 'roaster')) l.push('chestnut'); if (has((p) => p.kind === 'cod')) l.push('cod'); if (sim.net.some((x) => x > 0)) l.push('net'); if (sim.fog.some((x) => x > 0)) l.push('fog');
  return l;
}

export function play(app: App, mode: Mode, end: (r: Result) => void, pause: (resume: () => void) => void, replay?: Replay): PlayScreen {
  const { stage, view, audio, save } = app, seed = replay ? replay.seed : mode.kind === 'daily' ? mode.spec.seed : (Math.random() * 2 ** 31) | 0;
  const sim = new Sim({ ...mode.spec, seed }), rng = new Rng((Math.random() * 1e9) | 0), log: Replay['log'] = replay?.log ?? [];
  if (replay) { let n = 0; for (;;) { while (n < log.length && log[n]![0] <= sim.tick) { const [, w, a, b] = log[n++]!; if (w === 'swap') sim.swap(a, b); else if (w === 'tap') sim.tap(a); else if (w === 'spoon') sim.spoon(a); else if (w === 'slipper') sim.slipper(a); else if (w === 'shuffle') sim.shuffleNow(); else sim.addMoves(a); } if (sim.tick >= replay.tick) break; sim.step(); const ended = sim.phase !== 'play' && n >= log.length; sim.events = ended ? sim.events.filter((e) => e.k === 'winning' || e.k === 'lost') : []; if (ended) break; } } // an ending is played again from its first moment
  let mine = false; // the player asked for this shuffle
  const did = (w: Replay['log'][number][1], a = 0, b = 0) => { log.push([sim.tick, w, a, b]); };
  app.setPlace(mode.place); app.cast.cut(); app.cast.light(null); stage.focus = 0.15; view.group.visible = true; view.build(sim, mode.region); audio.music(mode.kind === 'tavern' ? 'tavern' : mode.region);

  // ---------------------------------------------------------------- the frame around the board
  const goalBox = h('div.sign.plate.gl'), goalCap = h('span.cap', {}, t('goal')), movesNo = h('b', {}, String(sim.moves)), movesName = h('small', {}, t('moves')), moves = h('div.sign.plate.mv', {}, movesName, movesNo), scoreBox = h('div.score', { title: t('score') }, '0');
  const avoTap = h('button.touch', { 'aria-label': 'Avó', style: 'position:absolute;border-radius:50%', on: { click: () => { say('poke', true); app.cast.feel('avo', 'wow', 1.6, true); app.count('poke'); } } });
  const pauseBtn = app.round('pause', t('paused'), () => stop()), tools = h('div.tools');
  const el = h('div.screen.hud', { style: 'padding:0' }, avoTap, goalBox, moves, scoreBox, tools);
  let goalEls: { el: HTMLElement; img: HTMLElement; n: HTMLElement }[] = [], shown: number[] = [];
  const drawGoal = (i: number) => { const g = goalEls[i]; if (!g) return; clear(g.n); if (shown[i]! > 0) g.n.append(String(shown[i])); else g.n.append(icon('check')); g.el.classList.toggle('ok', shown[i] === 0); };
  const drawGoals = () => { clear(goalBox); goalBox.className = `sign plate gl n${sim.goals.length}`; goalBox.append(goalCap); shown = sim.goals.map((g) => sim.goalLeft(g)); goalEls = sim.goals.map((g) => { const img = h('img', { src: app.icons[goalIcon(g)], alt: goalName(g) }), n = h('b'), e = h('div.g', { title: goalName(g) }, img, n); goalBox.append(e); return { el: e, img, n }; }); shown.forEach((_, i) => drawGoal(i)); };
  drawGoals();
  view.goalAt = (i) => { const r = goalEls[i]?.img.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; };
  view.onGoal = (i, left) => { if (over || !goalEls[i]) return; shown[i] = sim.goals[i]?.kind === 'paper' ? sim.goalLeft(sim.goals[i]!) : Math.min(shown[i]!, left); drawGoal(i); const e = goalEls[i]!.el; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); audio.sfx(left ? 'goal' : 'goalDone'); if (!left && sim.goals.length > 1 && !sim.goalsDone()) say('goal'); };

  let armed: Booster | null = null, line: HTMLElement | null = null;
  const toolEls = new Map<Booster, { b: HTMLElement; n: HTMLElement }>();
  const drawTools = () => { for (const [b, e] of toolEls) { e.n.textContent = String(save.boosters[b]); e.b.classList.toggle('none', !save.boosters[b]); e.b.classList.toggle('on', armed === b); } };
  for (const b of mode.tools) { const n = h('b'), e = h('button.tool', { 'aria-label': `${t(b)}. ${t(`${b}_d` as Key)}`, title: t(b), on: { click: () => arm(b) } }, h('img', { src: boosterIcon(app, b), alt: '' }), n); toolEls.set(b, { b: e, n }); tools.append(e); }
  tools.append(pauseBtn); drawTools();
  const note = (text: string | null) => { line?.remove(); line = null; if (!text) return; line = h('div.hintline', { role: 'status' }, text); const r = view.rect; line.style.top = `${Math.max(6, r.y + r.h * 0.02)}px`; line.style.left = `${r.x + r.w / 2}px`; el.append(line); };
  /** A short message that goes away by itself. */
  const tell = (text: string, ms = 1500) => { note(text); const l = line; setTimeout(() => { if (line === l) note(armed ? t(`${armed}_d` as Key) : null); }, ms); };
  const nameAt = (i: number) => { const p = sim.grid[i]; return [p ? (p.color >= 0 ? t(`p_${COLOR_KEYS[p.color as 0]}` as Key) : t(`n_${p.special ?? p.block ?? 'cod'}` as Key)) : '', p?.block === 'crate' && p.hp > 1 ? t('n_strong') : '', sim.tile[i] ? t(sim.tile[i]! > 1 ? 'n_tile2' : 'n_tile1') : '', sim.net[i] ? t('n_netted') : '', sim.fog[i] ? t('n_fogged') : ''].filter(Boolean).join(', '); };
  const arm = (b: Booster | null) => {
    if (over || sim.phase !== 'play') return; audio.sfx('tap');
    if (b === armed || !b) { armed = null; note(null); view.aim = -1; drawTools(); return; }
    if (!save.boosters[b]) { armed = null; tell(t('none_left'), 1800); drawTools(); return; }
    if (b === 'shuffle') { armed = null; if (sim.shuffleNow()) { mine = true; log.push([sim.tick, 'shuffle', 0, 0]); if (lesson?.key === 'shuffle') endLesson(); save.boosters.shuffle--; app.count('shuffled'); app.keep(); lastTouch = T; view.hint = null; } drawTools(); return; }
    armed = b; view.sel = -1; note(t(`${b}_d` as Key)); drawTools();
  };

  // ---------------------------------------------------------------- Avó
  let bubble: HTMLElement | null = null, bubbleT = 0, quiet = 0; const used: string[] = [];
  let avoRect = { x: 0, y: 0, w: 1, h: 1 }, wide = false;
  const say = (kind: BarkKind, force = false) => {
    if (!force && (quiet > 0 || Math.random() < 0.25)) return;
    const list = BARKS.filter((b) => b.kind === kind), pool = list.filter((b) => !used.includes(b.id)), b = (pool.length ? pool : list)[(Math.random() * (pool.length || list.length)) | 0]; if (!b) return;
    used.push(b.id); if (used.length > 14) used.shift(); quiet = 7; bubble?.remove(); audio.voice(b.id);
    bubble = h('div.bubble', { class: 'down' }, b[getLang()]); el.append(bubble); bubbleT = 2.4; app.cast.feel('avo', b.feel, 2.4, b.feel === 'wow' || b.feel === 'happy');
    const w = bubble.offsetWidth, hh = bubble.offsetHeight, cx = avoRect.x + avoRect.w / 2, x = Math.max(8, Math.min(stage.w - w - 8, wide ? avoRect.x + avoRect.w * 0.5 - w * 0.5 : cx - w / 2));
    bubble.style.left = `${x}px`; bubble.style.setProperty('--tip', `${Math.max(16, Math.min(w - 16, cx - x))}px`); bubble.style.top = `${avoRect.y + avoRect.h * (wide ? 0.99 : 0.97) - (wide ? hh + 16 : 0)}px`; if (!wide) bubble.style.top = `${scoreBox.offsetTop + scoreBox.offsetHeight + 9}px`;
  };
  const praise = (text: string, cls: string, y = 0.42) => { const r = view.rect, e = h('div.praise', { class: cls, 'aria-hidden': true, style: `left:${r.x + r.w / 2}px;top:${r.y + r.h * y}px` }, text); el.append(e); setTimeout(() => e.remove(), 1700); };

  // ---------------------------------------------------------------- lessons and hints
  let lesson: { key: string; step: 'make' | 'wait' | 'use' | 'free'; box: HTMLElement; text: HTMLElement; hand: Element | null; move: [number, number] | null; t: number } | null = null, rest = 0;
  const lessons = [...new Set([mode.teach, ...novelties(sim)])].filter((k): k is string => !!k && !save.seen.includes(`teach:${k}`));
  const findMaking = (key: string): [number, number] | null => {
    const want = LESSON_MAKES[key]; if (!want) return null;
    for (const [a, b] of sim.findMoves()) { const c = sim.clone(); c.mute = false; c.events = []; if (c.swap(a, b)) for (let i = 0; i < 14; i++) { c.step(); if (c.events.some((e) => e.k === 'match' && want(e.made))) return [a, b]; } }
    return null;
  };
  const best = (): [number, number] | null => { if (sim.busy || sim.phase !== 'play') return null; const m = lesson?.step === 'make' ? findMaking(lesson.key) : null; if (m) return m; const c = chooseMove(sim, { skill: 1, look: 0 }, rng); return c ? [c.a, c.b] : null; };
  const teach = (key: string) => {
    const tool = TOOL_LESSONS.includes(key), text = h('span', {}, t(`teach_${key}` as Key));
    lesson = { key, step: !LESSON_MAKES[key] ? 'free' : replay?.made === key ? 'wait' : 'make', text, box: h('div.sign.lesson', { role: 'status' }, h('img', { src: app.icons[LESSON_ART[key]!], alt: '' }), text), hand: null, move: null, t: 0 }; el.append(lesson.box);
    if (tool) { if (!save.seen.includes(`lent:${key}`)) { save.seen.push(`lent:${key}`); app.give(key as Booster); app.keep(); } drawTools(); toolEls.get(key as Booster)?.b.classList.add('want'); } else tools.classList.add('teach');
    place(); app.cast.feel('avo', 'happy', 3);
  };
  /** The piece has been made: now show what it is for. */
  const teachUse = () => {
    const L = lesson!, i = sim.grid.findIndex((p) => p?.special && LESSON_MAKES[L.key]!(p.special)); if (i < 0) { endLesson(); return; }
    const mate = L.key === 'rooster' ? sim.around(i).find((j) => sim.grid[j]?.kind === 'gem' && sim.canGrab(j)) : i; L.step = 'use'; L.move = [i, mate ?? i]; L.t = 0; L.text.textContent = t(`use_${L.key}` as Key); place(); view.hint = L.move;
  };
  const endLesson = () => { if (!lesson) return; const k = `teach:${lesson.key}`; if (!save.seen.includes(k)) { save.seen.push(k); app.keep(); } lesson.box.remove(); lesson.hand?.remove(); toolEls.get(lesson.key as Booster)?.b.classList.remove('want'); lesson = null; rest = 1.4; view.hint = null; tools.classList.remove('teach'); place(); };

  // ---------------------------------------------------------------- layout
  const place = () => {
    const { w, h: H } = stage, pr = getComputedStyle(probe), st = parseFloat(pr.paddingTop) || 0, sb = parseFloat(pr.paddingBottom) || 0, sl = parseFloat(pr.paddingLeft) || 0, sr = parseFloat(pr.paddingRight) || 0, set = (e: HTMLElement, x: number, y: number, W?: number, HH?: number) => { e.style.left = `${x}px`; e.style.top = `${y}px`; e.style.width = W ? `${W}px` : ''; e.style.height = HH ? `${HH}px` : ''; };
    wide = w > H * 1.02; el.classList.toggle('wide', wide);
    if (wide) {
      const L = Math.max(150, Math.min(w * 0.24, 330, H * 0.52)), R = Math.max(66, Math.min(w * 0.1, 110)), g = Math.max(6, H * 0.014), S = Math.min(L * 1.02, H * 0.42), x = sl + g * 2;
      avoRect = { x: x + (L - S * 1.1) / 2, y: st + g * 0.5, w: S * 1.1, h: S }; const y = avoRect.y + S * 0.985, rest = H - y - sb - g * 3 - 26, mh = Math.min(rest * 0.45, 130), gh = Math.min(rest * 0.55, 190);
      set(goalBox, x, y, L, gh); set(moves, x, y + gh + g * 1.6, L, mh); set(scoreBox, x + L * 0.5, y + gh + mh + g * 1.6 - 6); scoreBox.style.transform = 'translateX(-50%)';
      tools.style.flexDirection = 'column'; set(tools, w - sr - R - g, st, R, H - st - sb);
      view.fit({ x: x + L + g * 2, y: st + g, w: w - sl - sr - L - R - g * 6, h: H - st - sb - g * 2 });
      if (lesson) { set(lesson.box, x + L + g * 3, H - sb - g - lesson.box.offsetHeight); lesson.box.style.maxWidth = `${Math.min(430, w - L - R - g * 8)}px`; lesson.box.style.left = `${view.rect.x + view.rect.w / 2 - lesson.box.offsetWidth / 2}px`; lesson.box.style.top = `${H - sb - g - lesson.box.offsetHeight}px`; const lh = lesson.box.offsetHeight + g; view.fit({ ...view.rect, h: view.rect.h - lh }); }
    } else {
      const cell = Math.min((w - sl - sr - 6) / (sim.w + 0.62), 90), slack = Math.max(0, H - st - sb - H * 0.27 - cell * (sim.h + 0.62)), T0 = Math.max(100, Math.min(H * 0.165 + slack * 0.34, H * 0.235, 230)), B = Math.max(66, Math.min(H * 0.105, 110)), g = 7, A = Math.min(T0 * 1.12, w * 0.34), side = (w - sl - sr - A * 0.86) / 2 - g, ph = T0 * 0.74;
      const mw = Math.max(86, side * 0.76), ax = w - sr - g - mw - A * 0.93, gw = ax + A * 0.08 - sl - g; avoRect = { x: ax, y: st + 2, w: A, h: T0 * 0.96 };
      set(goalBox, sl + g, st + g + (T0 - ph) * 0.35, gw, ph); set(moves, w - sr - g - mw, st + g + (T0 - ph) * 0.35, mw, ph); set(scoreBox, avoRect.x + A / 2, st + T0 * 0.83); scoreBox.style.transform = 'translateX(-50%)';
      tools.style.flexDirection = 'row'; set(tools, sl, H - sb - B, w - sl - sr, B - 4);
      view.fit({ x: sl + 3, y: st + T0 + g * 1.6, w: w - sl - sr - 6, h: H - st - sb - T0 - B - g * 2.6 });
      if (lesson) { const tool = TOOL_LESSONS.includes(lesson.key), lw = tool ? w - 16 : w - 82; lesson.box.style.maxWidth = `${lw}px`; set(lesson.box, 8, 0, lw); lesson.box.style.top = `${H - sb - 6 - lesson.box.offsetHeight - (tool ? B : 0)}px`; }
    }
    set(avoTap, avoRect.x + avoRect.w * 0.2, avoRect.y, avoRect.w * 0.6, avoRect.h * 0.9); app.cast.show('avo', avoRect);
  };

  // ---------------------------------------------------------------- what happened
  let T = 0, acc = 0, lastTouch = 0, over = false, held = false, slow = 0, slowTo = 1, speed = 1, hurry = 0.9, outT = -1, spare = 0, combo = false, result: Result | null = null, focusT = 0, started = false, lowSaid = false;
  const buzz = (n: number | number[]) => { if (save.set.buzz && 'vibrate' in navigator) navigator.vibrate(n); };
  const stopFor = (sec: number, to: number) => { if (save.set.calm) return; slow = sec; slowTo = to; };
  const on = (e: SimEvent) => {
    view.on(e);
    switch (e.k) {
      case 'swap': audio.sfx(e.ok ? 'swap' : 'bad'); if (e.ok) { combo = false; if (lesson) { if (lesson.step === 'make') { lesson.step = 'wait'; lesson.move = view.hint = null; lesson.hand?.remove(); lesson.hand = null; } else endLesson(); } } break;
      case 'match': audio.sfx('match', { chain: e.chain, color: e.color, n: e.cells.length }); app.save.count[`c${e.color}`] = (app.save.count[`c${e.color}`] ?? 0) + e.cells.length; if (e.made) { app.count(e.made.startsWith('tram') ? 'tram' : e.made); audio.sfx('made', { chain: e.chain }); if (e.made === 'rooster') say('great'); } audio.intensity(Math.min(1, e.chain / 6)); if (e.chain > 2) buzz(8 + e.chain * 3); break;
      case 'land': audio.sfx('land', { v: e.v }); break;
      case 'tram': audio.sfx('tram'); buzz(18); break; case 'drum': audio.sfx('drum', { v: e.r }); buzz(e.r > 2 ? [40, 20, 60] : 28); stopFor(e.r > 2 ? 0.12 : 0.045, 0.12); break;
      case 'gull': audio.sfx('gull'); if (Math.random() < 0.12) say('gull'); break; case 'gullHit': audio.sfx('gullHit'); break;
      case 'rooster': audio.sfx('rooster'); break; case 'beam': audio.sfx('beam'); break; case 'nova': audio.sfx('nova'); stopFor(0.35, 0.25); buzz([30, 30, 90]); say('combo', true); break;
      case 'combo': combo = true; audio.sfx('combo'); stopFor(0.1, 0.08); if (e.a !== 'rooster' || e.b !== 'rooster') say('combo'); app.count('combo'); break;
      case 'blockHit': audio.sfx(e.block, { v: e.hp }); if (e.block === 'crate') app.count('crate'); if (e.block === 'roaster') app.count('chestnut'); if (e.block === 'car' && Math.random() < 0.18) say('car'); break;
      case 'tile': audio.sfx(e.left ? 'tile' : 'tileUp'); break; case 'net': audio.sfx('net'); app.count('net'); break; case 'fog': audio.sfx('fog'); break; case 'cod': audio.sfx('cod'); say('cod'); break;
      case 'spread': audio.sfx('spread'); if (Math.random() < 0.3) say('paper'); sim.goals.forEach((g, i) => { if (g.kind === 'paper') { shown[i] = sim.goalLeft(g); drawGoal(i); } }); break;
      case 'hop': audio.sfx('hop'); break; case 'shuffle': audio.sfx('shuffle'); if (!mine) tell(t('no_moves')); mine = false; break;
      case 'moves': movesNo.textContent = String(e.left); moves.classList.toggle('few', e.left <= 5 && sim.phase === 'play'); if (e.delta > 0) { moves.classList.remove('up'); void moves.offsetWidth; moves.classList.add('up'); } if (e.left === 5 && !lowSaid && sim.phase === 'play') { lowSaid = true; say('low', true); audio.sfx('low'); } break;
      case 'settle': {
        audio.intensity(0); const n = e.chain + (combo ? 2 : 0) + (e.cleared > 30 ? 2 : e.cleared > 18 ? 1 : 0);
        app.save.count.chain = Math.max(app.save.count.chain ?? 0, e.chain); if (n >= 3 && sim.phase === 'play') { const k = Math.min(PRAISE.length - 1, n - 3); praise(tx(PRAISE[k]!), k > 3 ? 'l3' : k > 1 ? 'l2' : ''); audio.sfx('praise', { v: k }); say(k > 2 ? 'great' : 'good'); } combo = false;
        if (sim.phase === 'play') app.say(t('status', { n: sim.moves, x: sim.goals.map((g) => `${sim.goalLeft(g)} ${goalName(g)}`).join(', ') })); break;
      }
      case 'order': drawGoals(); tell(t('order_up', { n: e.bonus })); audio.sfx('order'); lowSaid = false; app.cast.feel('avo', 'happy', 2, true); break;
      case 'delivery': audio.sfx('crate', { v: 3 }); tell(t('delivery')); break;
      case 'winning': app.say(t('status_done')); spare = sim.moves; sim.goals.forEach((_, i) => { shown[i] = 0; drawGoal(i); }); endLesson(); arm(null); view.sel = -1; view.hint = null; moves.classList.remove('few'); praise('Tuga Mash!', 'party'); audio.sfx('win'); audio.voice('party'); app.cast.feel('avo', 'wow', 6, true); quiet = 9; if (spare > 0) setTimeout(() => { if (!over && sim.phase === 'party' && speed < 3) tell(t('tap_skip'), 2500); }, 900); break;
      case 'party': audio.sfx('party', { v: e.left }); movesNo.textContent = String(e.left); break;
      case 'won': finish(true); break; case 'lost': finish(false); break;
    }
  };
  const finish = (won: boolean) => { result = { won, spare, score: sim.score, orders: sim.orderIndex, bestChain: sim.bestChain, goals: sim.goals, left: sim.goals.map((g) => sim.goalLeft(g)) }; outT = won ? 0.7 : 0.9; note(null); arm(null); view.hint = null; if (won) view.fx.confetti(0, -1, 90, 9); };

  // ---------------------------------------------------------------- hands
  let press: { i: number; x: number; y: number; id: number; done: boolean } | null = null, wish: { a: number; b: number; until: number } | null = null;
  const live = () => !over && !held && sim.phase === 'play' && outT < 0;
  /** While a lesson shows a move, only that move counts. */
  const allowed = (a: number, b: number) => { const L = lesson; if (!L || (L.step !== 'make' && L.step !== 'use')) return true; L.move ??= best(); if (!L.move) return true; const [p, q] = L.move; return L.step === 'use' ? a === p || b === p : (a === p && b === q) || (a === q && b === p); };
  const act = (a: number, b: number): boolean => { if (!allowed(a, b)) { view.sel = -1; audio.sfx('bad'); const e = lesson!.box; e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); return false; } const can = sim.canGrab(a) && sim.canGrab(b); if (!can) { wish = { a, b, until: T + 0.28 }; return false; } wish = null; view.sel = -1; view.hint = null; lastTouch = T; if (a === b) { did('tap', a); if (sim.tap(a)) endLesson(); } else { did('swap', a, b); sim.swap(a, b); } return true; };
  const toolAt = (i: number) => { const b = armed as 'spoon' | 'slipper'; if (b === 'spoon' ? !sim.canHit(i) : !sim.playable[i]) { audio.sfx('bad'); tell(t('cant_hit')); return; } if (lesson?.key === b) endLesson(); armed = null; note(null); view.aim = -1; save.boosters[b]--; app.count(b); app.keep(); drawTools(); audio.sfx(b); app.cast.feel('avo', 'angry', 1.4, true); view.tool(b, i, () => { audio.sfx('whack'); buzz(30); did(b, i); if (b === 'spoon') sim.spoon(i); else sim.slipper(i); }); lastTouch = T; view.hint = null; };
  const click = (i: number) => {
    if (i < 0) { view.sel = -1; return; } if (armed) { toolAt(i); return; }
    const p = sim.grid[i]; if (!p) return;
    if (view.sel >= 0 && view.sel !== i && sim.around(view.sel).includes(i)) { act(view.sel, i); return; }
    // With another special next door the first tap only picks it up, so that the two can be put together.
    if (p.special) { if (view.sel !== i && sim.canGrab(i) && sim.around(i).some((j) => sim.grid[j]?.special && sim.canGrab(j))) { view.sel = i; audio.sfx('pick'); lastTouch = T; tell(t('tap_again'), 2200); } else act(i, i); return; }
    if (view.sel === i) { view.sel = -1; return; }
    if (sim.canGrab(i)) { view.sel = i; audio.sfx('pick'); lastTouch = T; } else { view.sel = -1; if (p.kind === 'block' || sim.net[i] || sim.fog[i]) audio.sfx('bad'); }
  };
  const stop = () => { if (over || held) return; held = true; view.drag = null; press = null; audio.hush(); bubble?.remove(); bubble = null; pause(() => { held = false; lastTouch = T; }); };
  const probe = h('div', { style: 'position:fixed;visibility:hidden;padding:var(--st) var(--sr) var(--sb) var(--sl)' }); el.append(probe);

  const scr: PlayScreen = {
    el, sim, get lessonOn() { return !!lesson; }, hint: best,
    relabel() { movesName.textContent = t('moves'); goalCap.textContent = t('goal'); drawGoals(); for (const [b, e] of toolEls) { e.b.title = t(b); e.b.setAttribute('aria-label', `${t(b)}. ${t(`${b}_d` as Key)}`); } if (lesson) lesson.text.textContent = t(`${lesson.step === 'use' ? 'use' : 'teach'}_${lesson.key}` as Key); note(null); place(); },
    snap: () => ({ seed: seed!, tick: sim.tick, log, made: lesson && (lesson.step === 'wait' || lesson.step === 'use') ? lesson.key : undefined }),
    cancel() { press = null; view.drag = null; },
    more(n) { did('more', n); over = false; result = null; outT = -1; lowSaid = true; sim.addMoves(n); lastTouch = T; app.cast.feel('avo', 'happy', 2.4, true); },
    resize: place,
    leave() { over = true; view.group.visible = false; view.goalAt = () => null; view.onGoal = () => {}; app.cast.cut(); audio.intensity(0); audio.hush(); bubble?.remove(); stage.focus = 0; stage.worldDim = 1; app.keep(); },
    down(x, y, e) {
      if (sim.phase === 'party' || sim.phase === 'winning') { speed = 3.2; note(null); return; }
      if (!live() || press) return; const i = view.pick(x, y); view.cursor = -1; press = { i, x, y, id: e.pointerId, done: false }; if (armed) { view.aim = i; return; } if (i >= 0 && sim.canGrab(i)) view.drag = { i, dx: 0, dy: 0 };
    },
    move(x, y, e) {
      if (armed) { view.aim = view.pick(x, y); return; }
      if (!press || press.id !== e.pointerId || press.done || press.i < 0 || !live()) return;
      const c = view.rect.w && Math.abs(view.toPage(0).x - view.toPage(1).x), dx = (x - press.x) / c, dy = (y - press.y) / c;
      if (view.drag) { const hor = Math.abs(dx) > Math.abs(dy); view.drag.dx = hor ? Math.max(-0.5, Math.min(0.5, dx)) : 0; view.drag.dy = hor ? 0 : Math.max(-0.5, Math.min(0.5, dy)); }
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 0.42) {
        press.done = true; view.drag = null; const hor = Math.abs(dx) > Math.abs(dy), X = (press.i % sim.w) + (hor ? Math.sign(dx) : 0), Y = ((press.i / sim.w) | 0) + (hor ? 0 : Math.sign(dy));
        if (sim.inside(X, Y) && sim.playable[sim.idx(X, Y)]) act(press.i, sim.idx(X, Y));
      }
    },
    up(x, y, e) { if (!press || press.id !== e.pointerId) return; const p = press; press = null; view.drag = null; if (p.done || !live()) return; const i = view.pick(x, y); if (i === p.i || armed) click(armed ? i : p.i); },
    key(e) {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (armed) arm(null); else stop(); return true; }
      if (sim.phase === 'party' && (e.key === ' ' || e.key === 'Enter')) { speed = 3.2; return true; }
      if (!live()) return false;
      const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, v = d[e.key];
      if (v) {
        if (view.cursor < 0) { view.cursor = Math.max(0, sim.playable.findIndex((q, i) => !!q && i >= sim.grid.length / 2)); } else {
          let X = view.cursor % sim.w, Y = (view.cursor / sim.w) | 0; if (view.sel === view.cursor) { X += v[0]; Y += v[1]; if (sim.inside(X, Y) && act(view.sel, sim.idx(X, Y))) view.cursor = sim.idx(X, Y); return true; }
          do { X += v[0]; Y += v[1]; } while (sim.inside(X, Y) && !sim.playable[sim.idx(X, Y)]); if (sim.inside(X, Y)) view.cursor = sim.idx(X, Y);
        }
        if (armed) view.aim = view.cursor; app.say(t('select_piece', { x: (view.cursor % sim.w) + 1, y: ((view.cursor / sim.w) | 0) + 1, p: nameAt(view.cursor) })); lastTouch = T; return true;
      }
      // Space picks up (again: uses), Enter uses straight away.
      if ((e.key === ' ' || e.key === 'Enter') && view.cursor >= 0) { const i = view.cursor, special = !armed && sim.grid[i]?.special; if (special && e.key === ' ' && view.sel !== i && sim.canGrab(i)) { view.sel = i; audio.sfx('pick'); lastTouch = T; } else if (special) act(i, i); else click(i); return true; }
      const tool = mode.tools[Number(e.key) - 1]; if (tool) { arm(tool); return true; }
      return false;
    },
    update(dt) {
      T += dt; focusT = Math.min(1, focusT + dt * 1.6); stage.focus = 0.15 + 0.85 * focusT; quiet -= dt;
      if (bubble && (bubbleT -= dt) <= 0) { bubble.remove(); bubble = null; }
      app.cast.person('avo').talk = audio.speaking(false);
      let k = 1; if (slow > 0) { slow -= dt; k = slowTo; }
      if (!held) {
        acc += dt * TPS * k * (sim.phase === 'party' || sim.phase === 'winning' ? Math.max(speed, hurry += dt * (hurry > 4 ? 7 : 0.9)) : 1); let n = 0; if (T < 0.5) acc = 0;
        while (acc >= 1 && n++ < 12) { acc -= 1; sim.step(); const ev = sim.events; sim.events = []; for (const e of ev) on(e); } if (n >= 12) acc = 0;
      }
      if (!started && T > 0.7) { started = true; audio.sfx('deal'); if (replay) rest = 0; else if (lessons.length) teach(lessons.shift()!); else say(new Date().getHours() < 5 && Math.random() < 0.5 ? 'late' : 'start', true); }
      if (wish && T > wish.until) wish = null; else if (wish && live()) act(wish.a, wish.b);
      rest -= dt;
      if (live() && !sim.busy) {
        if (lesson?.step === 'wait') teachUse(); else if (!lesson && started && lessons.length && rest < 0 && !armed) teach(lessons.shift()!);
        // Pieces in flight tell the counters as they land. Once everything is quiet, the counters say what the rules say.
        if (!view.flying) sim.goals.forEach((g, i) => { const n = sim.goalLeft(g); if (shown[i] !== n) { shown[i] = n; drawGoal(i); } });
        if (lesson) { lesson.t += dt; if (!view.hint && lesson.t > 0.3 && !TOOL_LESSONS.includes(lesson.key)) { if (lesson.step !== 'use') lesson.move = best(); view.hint = lesson.move; } }
        else if (save.set.hints && T - lastTouch > 6.5 && !view.hint && !armed) { view.hint = best(); if (Math.random() < 0.3 && T - lastTouch > 12) say('idle'); }
        if (view.hint && T - lastTouch > 24 && !lesson) { lastTouch = T - 6; say('idle'); }
      } else if (!lesson) view.hint = null;
      if (lesson && TOOL_LESSONS.includes(lesson.key) && live()) {
        if (armed) { lesson.hand?.remove(); lesson.hand = null; } else { if (!lesson.hand) { lesson.hand = hand(); el.append(lesson.hand); } const r = toolEls.get(lesson.key as Booster)!.b.getBoundingClientRect(), s = lesson.hand as SVGElement; s.style.left = s.style.top = '0'; s.style.transform = `translate(${r.x + r.width / 2}px,${r.y + r.height * 0.7 + Math.abs(Math.sin(T * 4)) * 9}px)`; }
      } else if (lesson?.move && live()) {
        if (!lesson.hand) { lesson.hand = hand(); el.append(lesson.hand); } const [a, b] = lesson.move, p = view.toPage(a), q = view.toPage(b), c = Math.min(1, Math.max(0, ((T * 0.75) % 1.35) / 0.55 - 0.45)), e = c * c * (3 - 2 * c);
        (lesson.hand as SVGElement).style.transform = `translate(${p.x + (q.x - p.x) * e}px,${p.y + (q.y - p.y) * e + (a === b ? Math.abs(Math.sin(T * 4)) * 9 : 0)}px)`; (lesson.hand as SVGElement).style.left = '0'; (lesson.hand as SVGElement).style.top = '0';
      }
      shownScore += (sim.score - shownScore) * Math.min(1, dt * 9); if (sim.score - shownScore < 1) shownScore = sim.score; scoreBox.textContent = app.num(Math.round(shownScore));
      view.update(held ? 0 : dt * Math.max(k, 0.12), Math.min(1, acc));
      if (outT >= 0 && !held && (outT -= dt) < 0 && result) { if (view.flying) outT = 0.05; else { over = true; const r = result; result = null; end(r); } }
    },
  };
  let shownScore = 0;
  return scr;
}
