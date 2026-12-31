import * as THREE from 'three';
import { Kit, ball, box, cone, cyl, lathe, mix, noise, ring, tube, warp } from './kit';
import * as P from './props';
import { basil, cod, nata } from './pieces';
import { FACE_MOOD, Person } from './people';
import { mood, toyMaterial } from './toy';
import { Place } from './world';
import type { Who } from '../content/story';

const PI = Math.PI;
/** Who sits where, left to right, and which region brings them. Avó has the middle. */
export const SEATS: [Who, number][] = [['jaquim', 4], ['celeste', 3], ['fernanda', 1], ['amilcar', 0], ['avo', -1], ['jean', 2], ['chico', 5], ['gary', 6], ['mimosa', 7], ['rei', 7]];
const seatX = (i: number) => (i - 4.5) * 1.62;

function dish(i: number): THREE.BufferGeometry {
  const k = new Kit(), plate = (r: number) => k.add(lathe([[0, 0.02], [r * 0.7, 0.02], [r, 0.09], [r, 0.12], [r * 0.7, 0.06], [0, 0.06]], 28), (p) => (Math.hypot(p.x, p.z) > r * 0.88 ? '#1746b0' : '#ffffff'), { rough: 0.05 });
  if (i === 0) { plate(0.75); for (let j = 0; j < 7; j++) k.join(nata(), { at: [Math.cos(j) * (j ? 0.4 : 0), 0.22, Math.sin(j) * (j ? 0.4 : 0)], rot: [-PI / 2, 0, 0], scale: 0.42 }); for (let j = 0; j < 3; j++) k.join(nata(), { at: [Math.cos(j * 2.1) * 0.2, 0.4, Math.sin(j * 2.1) * 0.2], rot: [-PI / 2, 0, 0], scale: 0.42 }); }
  else if (i === 1) { plate(0.62); k.add(box(0.75, 0.34, 0.66, 0.07, 2), (p) => mix('#d9601c', '#f7a83c', noise(p.x * 6, p.z * 6)), { at: [0, 0.26, 0], rough: 0.1 }); k.add(ball(0.17, 14), '#ffffff', { at: [0, 0.44, 0], scale: [1.5, 0.3, 1.4], rough: 0.2 }); k.add(ball(0.08, 10), '#ffb81c', { at: [0, 0.48, 0], scale: [1, 0.7, 1], rough: 0.05 }); k.add(cyl(0.48, 0.52, 0.05, 24), '#b8400f', { at: [0, 0.1, 0], rough: 0.03 }); }
  else if (i === 2) { plate(0.7); for (let j = 0; j < 4; j++) k.add(tube([[-0.45, 0.18 + j * 0.05, -0.3 + j * 0.2], [0, 0.22 + j * 0.05, -0.18 + j * 0.2], [0.45, 0.18 + j * 0.05, -0.3 + j * 0.2]], 0.1, 14, 9), (p) => mix('#8a1f14', '#c23a22', noise(p.x * 9, p.y * 9, p.z * 9)), { rough: 0.25 }); }
  else if (i === 3) { k.add(box(2.1, 0.08, 1.0, 0.04), '#c9ccd6', { at: [0, 0.05, 0], metal: 0.7, rough: 0.2 }); k.join(cod(), { at: [0, 0.2, 0], rot: [-PI / 2, 0, 0.15], scale: [2.1, 1.25, 1] }); for (let j = 0; j < 7; j++) k.add(ball(0.12, 9), '#f2d27a', { at: [-0.85 + j * 0.28, 0.16, 0.38], rough: 0.4 }); }
  else if (i === 4) { k.add(cyl(0.55, 0.55, 0.06, 26), '#a87b4a', { at: [0, 0.03, 0] }); k.add(warp(cyl(0.44, 0.44, 0.34, 26), (p) => { const b = 1 + 0.12 * (1 - (p.y / 0.17) ** 2); p.x *= b; p.z *= b; }), '#f0b84a', { at: [0, 0.24, 0], rough: 0.35 }); k.add(cyl(0.3, 0.3, 0.03, 22), '#fff3c4', { at: [0, 0.42, 0], rough: 0.05 }); for (const s of [-1, 1]) k.add(ball(0.05, 8), '#16161c', { at: [s * 0.13, 0.28, 0.49] }); }
  else if (i === 5) { for (const [x, z, s] of [[0, 0, 1], [0.55, 0.25, 0.8], [-0.5, 0.3, 0.8]] as const) k.add(warp(ball(0.4, 20), (p) => { p.y = Math.max(-0.12, p.y * 0.75); }), (p) => mix('#fbeccb', '#b8702c', Math.min(1, Math.max(0, p.y * 3.2 + noise(p.x * 7, p.z * 7) * 0.4))), { at: [x, 0.14, z], scale: s, rough: 0.9 }); k.add(box(0.3, 0.38, 0.02, 0.01, 1), '#fffdf5', { at: [0, 0.6, 0.12], rot: [-0.4, 0, 0.1] }); k.add(ring(0.07, 0.02, 16, 6), '#c8202f', { at: [0.05, 0.55, 0.16], rot: [-0.4, 0, 0] }); }
  else if (i === 6) { k.add(lathe([[0.2, 0], [0.5, 0.2], [0.62, 0.36], [0.58, 0.36], [0.45, 0.2], [0, 0.08]], 26), '#1f8bd0', { rough: 0.05 }); for (let j = 0; j < 9; j++) k.add(ball(0.19, 14), '#ff8a1c', { at: [Math.cos(j * 2.4) * (j < 6 ? 0.3 : 0.12), j < 6 ? 0.36 : 0.58, Math.sin(j * 2.4) * (j < 6 ? 0.3 : 0.12)], rough: 0.35 }); }
  else { k.add(warp(ball(0.32, 18, 14), (p) => { p.y *= 1.35; }), (p) => (Math.sin((p.x + p.y) * 22) * Math.sin((p.x - p.y) * 22) > 0 ? '#d98a1c' : '#f2b83a'), { at: [0.4, 0.46, 0], rough: 0.5 }); for (let j = 0; j < 9; j++) k.add(cone(0.07, 0.5, 5), '#2f8a3a', { at: [0.4 + Math.cos(j * 0.7) * 0.1, 1.02, Math.sin(j * 0.7) * 0.1], rot: [Math.sin(j * 0.7) * 0.6, 0, -Math.cos(j * 0.7) * 0.6] }); k.add(ball(0.32, 18), (p) => (Math.abs(p.y) < 0.07 ? '#1746b0' : '#ffffff'), { at: [-0.4, 0.34, 0], rough: 0.05 }); k.add(tube([[-0.66, 0.3, 0], [-0.86, 0.4, 0], [-0.9, 0.58, 0]], 0.05, 8, 7), '#ffffff', { rough: 0.05 }); k.add(ball(0.06, 8), '#1746b0', { at: [-0.4, 0.68, 0] }); }
  return k.done();
}

/** Avó's yard and the long table. `done` says which regions have been finished; `fresh` just arrived. */
export function lunch(done: boolean[], fresh = -1): Place & { people: Map<Who, Person> } {
  const p = new Place(mood('#ffeec4', '#a9ccf0', '#8f8a4a', '#fff6dc', '#d7ecf5', 30, 100, [-0.42, 0.78, 0.55], 1.12), { top: '#3f93e2', mid: '#9ccff4', low: '#e8f4f2', at: [0.3, 0.3] }) as Place & { people: Map<Who, Person> };
  p.people = new Map();
  p.put(P.hills(70, 40, (x, z) => Math.max(0, -z - 9) * 0.22 * (0.6 + noise(x * 0.15, z * 0.15)), (x, z) => (z > -5.5 && Math.abs(x) < 13 ? mix('#d9b98c', '#ecd6b0', noise(x * 2, z * 2)) : mix('#5fae48', '#a9d862', noise(x * 0.5, z * 0.5)))), [0, 0, -6]);
  p.put(P.house({ w: 9, h: 3.4, d: 3, wall: '#fffaf0', roof: '#d9653b', band: '#1f6fd0', rows: 1, cols: 6, seed: 2, chimney: true, door: '#0b6b3a' }), [-4, 0, -6.4]); p.put(P.house({ w: 4, h: 4.6, d: 3, wall: '#ffe2a8', roof: '#d9653b', rows: 2, cols: 2, seed: 5, balcony: true }), [5.4, 0, -6.8]);
  // Vine over the table
  for (const [x, z] of [[-9, -2.9], [-3.24, -2.9], [3.24, -2.9], [9, -2.9], [-9, 2.2], [9, 2.2]] as const) p.ground.add(cyl(0.09, 0.11, 5.0, 8), '#8a5a34', { at: [x, 2.5, z] });
  for (const z of [-2.9, 2.2]) p.ground.add(box(18.8, 0.14, 0.16, 0.03, 1), '#8a5a34', { at: [0, 5.0, z] }); for (let i = 0; i < 13; i++) p.ground.add(box(0.1, 0.1, 5.6, 0.02, 1), '#9c6a3e', { at: [-9 + i * 1.5, 5.12, -0.35] });
  for (let i = 0; i < 120; i++) { const x = -9.3 + noise(i, 1.5) * 18.6 + Math.sin(i * 7) * 1.2, z = -2.8 + ((i * 37) % 53) / 53 * 5; if (i % 5 === 0) for (let j = 0; j < 9; j++) p.ground.add(ball(0.085, 7), '#6a2f9a', { at: [x + Math.cos(j * 2.4) * 0.1 * (1 - j / 10), 4.95 - j * 0.055, z + Math.sin(j * 2.4) * 0.1 * (1 - j / 10)], rough: 0.2 }); else p.ground.add(ball(0.3, 7), mix('#3f8a34', '#9ad24e', noise(i, 4)), { at: [x, 5.16 + noise(i, 9) * 0.16, z], scale: [1.2, 0.3, 1], rough: 0.85, sway: 0.03 }); }
  p.put(P.garland(17, 0.55, 3), [0, 4.85, 2.3]);
  // Table and cloth
  p.ground.add(warp(new THREE.BoxGeometry(17.4, 0.1, 2.4, 116, 1, 16), (q) => { void q; }), (q) => ((Math.floor(q.x / 0.3 + 100) + Math.floor(q.z / 0.3 + 100)) % 2 ? '#ffffff' : '#e23a44'), { at: [0, 1.32, 0.35], rough: 0.8, face: true });
  p.ground.add(warp(new THREE.BoxGeometry(17.4, 0.62, 0.05, 116, 4, 1), (q) => { q.z += Math.sin(q.x * 5) * 0.06 * (0.31 - q.y); }), (q) => ((Math.floor(q.x / 0.3 + 100) + Math.floor(q.y / 0.155 / 2 + 100)) % 2 ? '#ffffff' : '#e23a44'), { at: [0, 1.03, 1.6], rough: 0.8, face: true });
  for (const x of [-7.5, -2.5, 2.5, 7.5]) p.ground.add(box(0.2, 1.2, 0.2, 0.02, 1), '#8a5a34', { at: [x, 0.6, 0.9] });
  const chair = () => { const k = new Kit(); k.add(box(1.0, 0.12, 0.8, 0.04, 1), '#c9752c', { at: [0, 0.8, 0] }); for (const s of [-1, 1]) k.add(box(0.1, 2.0, 0.1, 0.03, 1), '#a85a1c', { at: [s * 0.45, 1.2, -0.36] }); for (const y of [1.45, 1.75, 2.05]) k.add(box(0.9, 0.14, 0.06, 0.03, 1), '#c9752c', { at: [0, y, -0.36] }); return k.done(); };
  const skin = toyMaterial(FACE_MOOD, { shadows: true });
  SEATS.forEach(([who, r], i) => {
    p.put(chair(), [seatX(i), 0, -1.55]);
    const x = seatX(i); p.ground.add(lathe([[0, 0.01], [0.3, 0.02], [0.4, 0.07], [0.3, 0.05], [0, 0.04]], 22), '#ffffff', { at: [x, 1.37, -0.45], rough: 0.05 }); p.ground.add(cyl(0.09, 0.07, 0.22, 12), '#a8d4ee', { at: [x + 0.52, 1.48, -0.5], rough: 0.03 });
    if (r >= 0 && !done[r]) return;
    const q = new Person(who, skin); q.group.scale.setScalar(1); const g = new THREE.Group(); g.add(q.group); g.position.set(x, 1.86, -1.35); g.scale.setScalar(1.08); p.scene.add(g); p.people.set(who, q); q.feel = 'happy'; if (r === fresh) q.hop();
    let n = i; p.every((_t, dt) => { q.update(dt); if ((n -= dt) < 0) { n = 3 + Math.random() * 6; q.feel = (['happy', 'idle', 'happy', 'wow'] as const)[(Math.random() * 4) | 0]!; if (Math.random() < 0.4) q.hop(); } });
  });
  const X = [-1.6, -4.6, 1.7, -7.0, 4.4, 7.2, -3.1, 5.9]; done.forEach((d, i) => { if (!d) return; const g = dish(i), at: [number, number, number] = [X[i]!, 1.37, 0.5 + (i % 2) * 0.35]; if (i === fresh) p.mover(g, (m, _t, dt) => { m.userData.a = (m.userData.a ?? 0) + dt; const e = Math.min(1, m.userData.a / 0.9); m.position.set(at[0], at[1] + (1 - e) ** 2 * 5 + (e === 1 ? 0 : 0), at[2]); m.rotation.y = (1 - e) * 5; m.scale.setScalar(0.4 + 0.6 * e); }); else p.put(g, at); });
  for (const x of [-8.3, 0.2, 8.4]) { p.put(basil(), [x, 1.75, 0.9], 0, 0.8); } const bottle = lathe([[0, 0], [0.13, 0], [0.13, 0.42], [0.05, 0.6], [0.05, 0.78], [0, 0.78]], 14); for (const x of [-5.9, -0.7, 3.2, 8.9]) p.ground.add(bottle.clone(), (q) => (q.y > 0.7 ? '#c8202f' : '#1f5a34'), { at: [x, 1.37, 0.1], rough: 0.03 });
  p.clouds(5, 13, -40, 7); p.birds(3, 8, -6); p.drift(40, '#fff3b0', 0.08, 0.1, 0.25, 1.2);
  p.cam.pos.set(0, 4.3, 12.4); p.cam.look.set(0, 2.55, 0); p.cam.fov = 36;
  p.finish(); return p;
}
