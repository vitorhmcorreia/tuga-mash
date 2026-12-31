import '@fontsource/lilita-one';
import * as THREE from 'three';
import { Stage } from '../render/stage';
import { BoardView, makeModels } from '../render/boardview';
import { Sim } from '../sim/sim';
import { chooseMove } from '../sim/bot';
import { Rng } from '../core/rng';
import { clock } from '../render/toy';
// Development page: a bot plays on one board with everything on it.
const stage = new Stage(document.getElementById('c') as HTMLCanvasElement);
stage.setQuality('high'); stage.resize(innerWidth, innerHeight, true); stage.focus = 1;
stage.world.background = new THREE.Color('#7fb4e6');
await document.fonts.load('80px "Lilita One"');
const view = new BoardView(stage, makeModels()); view.ready();
const maps: Record<string, string[]> = {
  a: ['..k...b..', '.........', '.CC...RR.', '.CC...RR.', '1.2.3.p.p', '....O....', '.T.t.B.G.', '.........', '.........'],
  b: ['#.......#', '.........', '.........', '...###...', '...###...', '.........', '.........', '.........', '#.......#'],
};
const q = new URLSearchParams(location.search), key = q.get('m') ?? 'a';
const sim = new Sim({ id: 'dev', map: maps[key]!, colors: key === 'a' ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4], moves: 999, goals: [{ kind: 'tile', n: 999 }, { kind: 'color', color: 0, n: 400 }],
  tiles: key === 'a' ? ['000000000', '000000000', '000000000', '000000000', '000000000', '000000000', '111111111', '122222221', '111111111'] : undefined, over: key === 'a' ? ['.........', '.........', '.........', '.........', '.........', '.........', '.........', 'nnN...fff', '.........'] : undefined });
view.build(sim, Number(q.get('s') ?? 0)); view.fit({ x: innerWidth * 0.2, y: 20, w: innerWidth * 0.6, h: innerHeight - 40 });
view.goalAt = () => ({ x: 60, y: 60 });
const rng = new Rng(1); let acc = 0, last = performance.now(), auto = q.has('auto');
const w = window as unknown as Record<string, unknown>;
const frame = (dt: number) => { clock.value += dt; acc += dt; while (acc > 1 / 60) { acc -= 1 / 60; sim.step(); if (auto && !sim.busy) { const m = chooseMove(sim, { skill: 1, look: 0 }, rng); if (m) { if (m.a === m.b) sim.tap(m.a); else sim.swap(m.a, m.b); } } } for (const e of sim.events) view.on(e); sim.events = []; view.update(dt, acc * 60); stage.render(dt); };
if (!q.has('step')) { const loop = () => { const n = performance.now(); frame(Math.min(0.05, (n - last) / 1000)); last = n; requestAnimationFrame(loop); }; loop(); }
Object.assign(w, { sim, view, stage, run: (n: number) => { for (let i = 0; i < n; i++) frame(1 / 60); }, auto: (b: boolean) => { auto = b; }, ready: true });
