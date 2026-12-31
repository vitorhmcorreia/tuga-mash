import * as THREE from 'three';
import { Kit, ball, box, cone, cyl, hex, lathe, mix, noise, puff, ring, tube, warp } from './kit';
import { Rng } from '../core/rng';

const PI = Math.PI;
type V3 = [number, number, number];
/** Scenery, in metres-ish. Everything stands on y = 0 and faces +z. */
export interface HouseOpt { w?: number; h?: number; d?: number; wall?: string; roof?: string; trim?: string; flat?: boolean; rows?: number; cols?: number; band?: string; tiles?: string; door?: string; balcony?: boolean; chimney?: boolean; lit?: boolean; seed?: number }
export function house(o: HouseOpt = {}): THREE.BufferGeometry {
  const { w = 2, h = 2.6, d = 1.8, wall = '#fff6e6', roof = '#d9653b', trim = '#ffffff', rows = 2, cols = 2, seed = 1 } = o, k = new Kit(), r = new Rng(seed * 977);
  k.add(box(w, h, d, 0.04, 1), o.tiles ? (p) => ((Math.floor(p.x * 6 + 40) + Math.floor(p.y * 6 + 40)) % 2 ? wall : o.tiles!) : (p) => mix(wall, '#c9b8a8', Math.max(0, 0.25 - (p.y + h / 2) * 0.4)), { at: [0, h / 2, 0], rough: o.tiles ? 0.15 : 0.7 });
  if (o.band) { k.add(box(w + 0.03, 0.42, d + 0.03, 0.02, 1), o.band, { at: [0, 0.21, 0], rough: 0.7 }); for (const s of [-1, 1]) k.add(box(0.14, h, 0.05, 0.02, 1), o.band, { at: [s * (w / 2 - 0.06), h / 2, d / 2] }); }
  if (o.flat) k.add(box(w + 0.16, 0.14, d + 0.16, 0.04, 1), trim, { at: [0, h + 0.02, 0] });
  else {
    const g = new THREE.Shape(); const e = 0.16, rh = 0.34 * w; g.moveTo(-w / 2 - e, 0); g.lineTo(0, rh); g.lineTo(w / 2 + e, 0); g.lineTo(w / 2 + e, -0.09); g.lineTo(-w / 2 - e, -0.09); g.closePath();
    const x = new THREE.ExtrudeGeometry(g, { depth: d + 0.26, bevelEnabled: false }); x.translate(0, 0, -(d + 0.26) / 2);
    k.add(x, (p, n) => (n.z > 0.5 ? wall : mix(roof, '#8f3516', 0.32 + 0.32 * Math.sin(p.z * 22))), { at: [0, h, 0], rough: 0.65 });
    if (o.chimney ?? r.next() > 0.4) { k.add(box(0.24, 0.5, 0.24, 0.02, 1), wall, { at: [w * 0.24, h + rh * 0.66, 0.1] }); k.add(box(0.32, 0.08, 0.32, 0.02, 1), roof, { at: [w * 0.24, h + rh * 0.66 + 0.28, 0.1] }); }
  }
  const cw = w / cols, ch = (h - 0.35) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const X = -w / 2 + cw * (i + 0.5), Y = 0.3 + ch * (j + 0.52), door = j === 0 && i === (seed % cols);
    const lit = o.lit && r.next() > 0.35;
    if (door) { k.add(box(0.46, 0.94, 0.06, 0.03, 1), trim, { at: [X, 0.47, d / 2 + 0.01] }); k.add(box(0.36, 0.84, 0.06, 0.03, 1), o.door ?? r.pick(['#1b6b4a', '#b3202c', '#1746b0', '#6b3a1c']), { at: [X, 0.43, d / 2 + 0.035], rough: 0.2 }); continue; }
    const ww = Math.min(0.42, cw * 0.55), wh = Math.min(0.62, ch * 0.62);
    k.add(box(ww + 0.12, wh + 0.12, 0.05, 0.02, 1), trim, { at: [X, Y, d / 2 + 0.005] });
    k.add(box(ww, wh, 0.05, 0.02, 1), lit ? '#ffd98a' : '#33506e', { at: [X, Y, d / 2 + 0.025], rough: 0.05, glow: lit ? 0.7 : 0 });
    k.add(box(0.03, wh, 0.03, 0.01, 1), trim, { at: [X, Y, d / 2 + 0.05] });
    if (o.balcony && j > 0) { k.add(box(ww + 0.3, 0.05, 0.3, 0.02, 1), '#d8d2c6', { at: [X, Y - wh / 2 - 0.06, d / 2 + 0.14] }); for (let q = 0; q < 5; q++) k.add(cyl(0.012, 0.012, 0.28, 5), '#23262f', { at: [X - ww / 2 - 0.1 + (q / 4) * (ww + 0.2), Y - wh / 2 + 0.08, d / 2 + 0.28] }); k.add(box(ww + 0.26, 0.03, 0.03, 0.01, 1), '#23262f', { at: [X, Y - wh / 2 + 0.22, d / 2 + 0.28] }); if (r.next() > 0.5) for (let q = 0; q < 3; q++) k.add(ball(0.08, 7), r.pick(['#ff4a6a', '#ff8fb8', '#e4162b', '#3fae4a']), { at: [X - 0.14 + q * 0.14, Y - wh / 2 + 0.03, d / 2 + 0.3], rough: 0.8 }); }
  }
  return k.done();
}

export function laundry(len: number, seed: number): THREE.BufferGeometry {
  const k = new Kit(), r = new Rng(seed), sag = 0.18;
  k.add(tube([[-len / 2, 0, 0], [0, -sag, 0], [len / 2, 0, 0]], 0.012, 12, 4), '#5a4a40');
  const n = Math.floor(len / 0.42);
  for (let i = 0; i < n; i++) { const x = -len / 2 + 0.25 + i * 0.42, y = -sag * (1 - (2 * x / len) ** 2), hh = 0.34 + r.next() * 0.26, w = 0.24 + r.next() * 0.1; k.add(new THREE.BoxGeometry(w, hh, 0.02, 2, 3, 1), r.pick(['#ffffff', '#ff6a6a', '#6ab0ff', '#ffd23a', '#7ee0a0', '#ffffff', '#ff9cc7']), { at: [x, y - hh / 2, 0], rough: 0.8, sway: 0.05 }); }
  return k.done();
}
export function garland(len: number, sag: number, seed: number, bulbs = false): THREE.BufferGeometry {
  const k = new Kit(), c = ['#ff2e3a', '#ffd21f', '#1fbf5c', '#2f7bff', '#ff7ac0', '#ffffff'], n = Math.floor(len / 0.34);
  k.add(tube([[-len / 2, 0, 0], [-len / 4, -sag * 0.75, 0], [0, -sag, 0], [len / 4, -sag * 0.75, 0], [len / 2, 0, 0]], 0.012, 20, 4), '#5a4a40');
  for (let i = 0; i <= n; i++) { const x = -len / 2 + (i / n) * len, y = -sag * (1 - (2 * x / len) ** 2); if (bulbs) k.add(ball(0.06, 8), c[(i + seed) % 5]!, { at: [x, y - 0.07, 0], glow: 1.1 }); else { const s = new THREE.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(0, -0.3); s.closePath(); k.add(new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false }), c[(i + seed) % 6]!, { at: [x, y, 0], rough: 0.8, sway: 0.04 }); } }
  return k.done();
}
/** Black waves in white stone, the pavement every Portuguese shoe has slipped on. */
export function calcada(x0: number, x1: number, z0: number, z1: number): THREE.BufferGeometry {
  const k = new Kit(), n = Math.round((x1 - x0) / 0.12), step = 0.62, pos: number[] = [];
  k.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0, n, 8).rotateX(-PI / 2), (p) => mix('#efe9dc', '#fffdf6', noise(p.x * 9, p.z * 9)), { at: [(x0 + x1) / 2, 0.012, (z0 + z1) / 2], rough: 0.55 });
  for (let z = z0 + 0.4; z < z1 - 0.35; z += step) for (let i = 0; i < n; i++) { const a = x0 + (i / n) * (x1 - x0), b = x0 + ((i + 1) / n) * (x1 - x0), f = (x: number) => Math.sin(x * 3.1) * 0.24, w = (x: number) => 0.15 + 0.05 * Math.cos(x * 3.1); pos.push(a, 0.024, z + f(a) - w(a), a, 0.024, z + f(a) + w(a), b, 0.024, z + f(b) - w(b), b, 0.024, z + f(b) - w(b), a, 0.024, z + f(a) + w(a), b, 0.024, z + f(b) + w(b)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); k.add(g, (p) => mix('#2b2f3a', '#454a58', noise(p.x * 9, p.z * 9)), { rough: 0.5 });
  return k.done();
}
export function lamp(): THREE.BufferGeometry {
  const k = new Kit(); k.add(cyl(0.035, 0.06, 1.9, 8), '#23332c', { at: [0, 0.95, 0], rough: 0.4 }); k.add(cyl(0.1, 0.14, 0.2, 8), '#23332c', { at: [0, 0.1, 0] }); k.add(box(0.2, 0.28, 0.2, 0.04), '#fff0b8', { at: [0, 2.05, 0], glow: 0.8 }); k.add(cone(0.18, 0.16, 8), '#23332c', { at: [0, 2.26, 0] });
  return k.done();
}
export function tree(kind: 'pine' | 'cypress' | 'olive' | 'cork' | 'palm' | 'fir' | 'round', seed = 1, snow = false): THREE.BufferGeometry {
  const k = new Kit(), r = new Rng(seed * 31);
  const blob = (x: number, y: number, z: number, s: number, a: string, b: string, flat = 0.8) => k.add(warp(new THREE.IcosahedronGeometry(s, 2), (p) => { const n = 1 + 0.16 * (noise(p.x * 5 + seed, p.y * 5, p.z * 5) - 0.5) * 2; p.multiplyScalar(n); p.y *= flat; }), (p) => mix(a, b, p.y / s * 0.6 + 0.5), { at: [x, y, z], rough: 0.85, sway: 0.015 });
  if (kind === 'pine') { k.add(tube([[0, 0, 0], [0.06, 0.9, 0], [0, 1.9, 0]], 0.09, 8, 7), '#7a4a2c', { rough: 0.9 }); for (let i = 0; i < 6; i++) blob(Math.cos(i) * 0.55 * (i ? 1 : 0), 2.05 + r.next() * 0.2, Math.sin(i * 1.1) * 0.5, 0.55 + r.next() * 0.2, '#1c5a2c', '#5fae48', 0.5); }
  else if (kind === 'cypress') { k.add(cyl(0.05, 0.07, 0.4, 6), '#6b4226', { at: [0, 0.2, 0] }); k.add(warp(lathe([[0, 0.2], [0.3, 0.5], [0.34, 1.0], [0.24, 1.9], [0.0, 2.8]], 12), (p) => { const n = 1 + 0.2 * (noise(p.x * 9, p.y * 5, p.z * 9) - 0.5); p.x *= n; p.z *= n; }), (p) => mix('#17482a', '#3f8a44', p.y * 0.3), { rough: 0.9, sway: 0.015 }); }
  else if (kind === 'olive') { k.add(tube([[0, 0, 0], [0.12, 0.35, 0.05], [-0.05, 0.75, 0]], 0.13, 8, 7), '#7d7060', { rough: 0.95 }); for (let i = 0; i < 5; i++) blob(-0.3 + r.next() * 0.7, 0.95 + r.next() * 0.35, -0.2 + r.next() * 0.4, 0.36 + r.next() * 0.14, '#5f7a4c', '#b3c48e', 0.8); }
  else if (kind === 'cork') { k.add(tube([[0, 0, 0], [0.1, 0.6, 0], [0, 1.05, 0]], 0.17, 8, 8), (p) => (p.y < 0.78 ? '#a4472a' : '#8d7a66'), { rough: 0.95 }); k.add(tube([[0, 0.95, 0], [0.4, 1.3, 0.1], [0.7, 1.5, 0]], 0.08, 6, 6), '#8d7a66'); k.add(tube([[0, 0.95, 0], [-0.4, 1.35, 0], [-0.7, 1.5, 0]], 0.08, 6, 6), '#8d7a66'); for (let i = 0; i < 8; i++) blob(Math.cos(i * 0.8) * 0.85, 1.65 + r.next() * 0.3, Math.sin(i * 0.8) * 0.5, 0.48 + r.next() * 0.16, '#3d5c2a', '#86a84c', 0.68); }
  else if (kind === 'palm') { k.add(tube([[0, 0, 0], [0.12, 1.1, 0], [0.02, 2.3, 0]], 0.09, 12, 7), (p) => mix('#7a5a38', '#b08c5c', Math.sin(p.y * 26) * 0.5 + 0.5), { rough: 0.9 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2, s = new THREE.Shape(); s.moveTo(0, -0.03); s.quadraticCurveTo(0.6, 0.18, 1.25, 0); s.quadraticCurveTo(0.6, -0.18, 0, 0.03); const g = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false, curveSegments: 7 }); g.rotateX(-PI / 2); k.add(warp(g, (p) => { p.y -= p.x * p.x * 0.55 - p.x * 0.35; }), (p) => mix('#2f7d32', '#8fd04e', p.x * 0.7), { at: [0.02, 2.3, 0], rot: [0, a, 0], rough: 0.6, sway: 0.03 }); } }
  else if (kind === 'fir') { k.add(cyl(0.07, 0.09, 0.4, 7), '#5e3d26', { at: [0, 0.2, 0] }); for (let i = 0; i < 4; i++) k.add(cone(0.72 - i * 0.15, 0.8, 11), snow ? (p, n) => (n.y > 0.2 && p.y < 0.2 ? mix('#dbe8fa', '#ffffff', p.y + 0.5) : '#2c5f48') : (p) => mix('#1c4a34', '#3f8a5a', p.y + 0.5), { at: [0, 0.65 + i * 0.45, 0], rot: [0, i, 0], rough: 0.8, sway: 0.01 }); }
  else { k.add(cyl(0.06, 0.09, 0.8, 7), '#7a5232', { at: [0, 0.4, 0] }); for (let i = 0; i < 4; i++) blob(-0.2 + r.next() * 0.4, 1.05 + r.next() * 0.35, -0.2 + r.next() * 0.4, 0.42, '#2b7a34', '#8fd04e'); }
  return k.done();
}
export function cloud(seed: number, c = '#ffffff', d = '#cfdcf0'): THREE.BufferGeometry {
  const k = new Kit(), r = new Rng(seed * 17); const n = 5 + r.int(3);
  for (let i = 0; i < n; i++) { const x = (i - n / 2) * 0.72 + r.next() * 0.3, s = 0.5 + 0.5 * Math.sin(((i + 0.5) / n) * PI) + r.next() * 0.2; k.add(ball(s, 14, 10), (p) => mix(d, c, p.y / s * 0.7 + 0.55), { at: [x, s * 0.5, r.next() * 0.5], scale: [1, 0.82, 0.8], rough: 1, glow: 0.3 }); }
  return k.done();
}
export function boat(c = '#1f5fc4', c2 = '#ffd23a', prow = false): THREE.BufferGeometry {
  const k = new Kit(), hull = warp(new THREE.BoxGeometry(2, 0.5, 0.76, 16, 5, 6), (p) => { const t = p.x, e = 1 - Math.min(1, Math.abs(t)) ** 2.6; const low = (0.25 - p.y) / 0.5; p.z *= (0.18 + 0.82 * e) * (1 - low * 0.4); p.y += Math.abs(t) ** 2.4 * (prow && t > 0 ? 0.62 : 0.24) * (1 - low * 0.4); });
  k.add(hull, (p, n) => (n.y > 0.6 ? '#8a5a34' : p.y > 0.12 + Math.abs(p.x) ** 2.4 * (prow && p.x > 0 ? 0.5 : 0.18) ? c2 : p.y > -0.04 ? c : '#ffffff'), { at: [0, 0.2, 0], rough: 0.15 });
  for (const x of [-0.4, 0.2]) k.add(box(0.14, 0.04, 0.6, 0.01, 1), '#c98a4a', { at: [x, 0.46, 0] });
  k.add(ball(0.06, 10), '#ffffff', { at: [0.72, 0.42, 0.21] }); k.add(ball(0.03, 8), '#16161c', { at: [0.735, 0.42, 0.262] });
  return k.done();
}
export function rabelo(): THREE.BufferGeometry {
  const k = new Kit(); k.join(boat('#5b3820', '#7a4a2a'), { scale: [1.9, 1.05, 1.5] });
  for (let i = 0; i < 6; i++) k.add(warp(cyl(0.2, 0.2, 0.52, 14), (p) => { const b = 1 + 0.2 * (1 - (p.y / 0.26) ** 2); p.x *= b; p.z *= b; }), (p) => (Math.abs(Math.abs(p.y) - 0.15) < 0.035 ? '#3a3f4d' : '#a8642e'), { at: [-0.75 + (i % 3) * 0.55, 0.66 + (i > 2 ? 0.32 : 0), 0], rot: [PI / 2, 0, 0], rough: 0.5 });
  k.add(cyl(0.04, 0.05, 2.7, 7), '#6b4226', { at: [0.62, 1.7, 0] });
  k.add(warp(new THREE.BoxGeometry(1.5, 1.45, 0.02, 6, 6, 1), (p) => { p.z += 0.26 * Math.cos(p.x * 1.9) * Math.cos(p.y * 1.6); }), (p) => (Math.abs(p.y) < 0.13 && Math.abs(p.x) < 0.5 ? '#b3202c' : '#fbf3df'), { at: [0.62, 2.1, 0.06], rough: 0.8, sway: 0.02 });
  k.add(tube([[-1.4, 1.0, 0], [-2.1, 0.7, 0], [-2.8, 0.1, 0]], 0.045, 8, 6), '#6b4226');
  return k.done();
}
export function sheep(): THREE.BufferGeometry { const k = new Kit(); for (let i = 0; i < 11; i++) k.add(ball(0.15, 9), i % 2 ? '#fdfaf0' : '#efe8d6', { at: [-0.22 + (i % 4) * 0.14, 0.4 + ((i * 7) % 3) * 0.08, -0.12 + ((i * 5) % 3) * 0.12], rough: 1 }); k.add(ball(0.12, 12), '#2b2730', { at: [0.34, 0.5, 0.04], scale: [1.15, 0.9, 0.8] }); for (const x of [-0.18, 0.16]) for (const z of [-0.09, 0.1]) k.add(cyl(0.03, 0.03, 0.28, 6), '#2b2730', { at: [x, 0.14, z] }); return k.done(); }
export function cow(): THREE.BufferGeometry { const k = new Kit(), spot = (p: THREE.Vector3) => (Math.sin(p.x * 6 + 1) * Math.sin(p.y * 7 + p.z * 4) > 0.12 ? '#23232b' : '#ffffff'); k.add(warp(box(1.0, 0.56, 0.5, 0.22, 5), () => 0), spot, { at: [0, 0.72, 0], rough: 0.5 }); k.add(box(0.36, 0.32, 0.32, 0.12, 3), '#ffffff', { at: [0.62, 0.9, 0] }); k.add(box(0.16, 0.2, 0.28, 0.08, 3), '#ffb0c0', { at: [0.82, 0.83, 0] }); for (const s of [-1, 1]) { k.add(ball(0.03, 8), '#16161c', { at: [0.72, 0.97, s * 0.16] }); k.add(ball(0.08, 8), '#23232b', { at: [0.54, 1.02, s * 0.2], scale: [0.6, 0.6, 1.3] }); } for (const x of [-0.36, 0.36]) for (const z of [-0.16, 0.16]) k.add(cyl(0.06, 0.055, 0.5, 8), '#ffffff', { at: [x, 0.25, z] }); k.add(ball(0.1, 8), '#ffb0c0', { at: [-0.2, 0.46, 0] }); return k.done(); }
export function stork(): THREE.BufferGeometry { const k = new Kit(); for (let i = 0; i < 26; i++) { const a = i * 2.4; k.add(box(0.7, 0.035, 0.035, 0.01, 1), i % 2 ? '#7a5a38' : '#5e4428', { at: [Math.cos(a) * 0.2, (i % 5) * 0.05, Math.sin(a) * 0.2], rot: [0.1, a * 1.3, 0.1] }); } k.add(warp(ball(0.24, 14), (p) => { p.x *= 1.45; }), (p) => (p.x < -0.15 ? '#1d1d24' : '#ffffff'), { at: [0, 0.78, 0] }); k.add(tube([[0.24, 0.84, 0], [0.4, 1.05, 0], [0.4, 1.28, 0]], 0.05, 8, 7), '#ffffff'); k.add(ball(0.09, 10), '#ffffff', { at: [0.42, 1.32, 0] }); k.add(cone(0.035, 0.4, 7), '#e8462a', { at: [0.66, 1.27, 0], rot: [0, 0, -PI / 2 - 0.12] }); k.add(ball(0.018, 6), '#16161c', { at: [0.46, 1.35, 0.075] }); for (const s of [-1, 1]) k.add(cyl(0.018, 0.018, 0.5, 5), '#e8462a', { at: [0.02, 0.42, s * 0.07] }); return k.done(); }
export function umbrella(a: string, b: string): THREE.BufferGeometry { const k = new Kit(); k.add(cyl(0.025, 0.025, 1.9, 6), '#ffffff', { at: [0, 0.95, 0] }); const g = new THREE.SphereGeometry(1, 24, 6, 0, PI * 2, 0, PI * 0.36); g.scale(1, 0.72, 1); k.add(g, (p) => (Math.floor(((Math.atan2(p.z, p.x) + PI) / PI) * 6) % 2 ? a : b), { at: [0, 1.2, 0], rough: 0.6, face: true }); k.add(ball(0.05, 8), '#ffffff', { at: [0, 1.94, 0] }); return k.done(); }
export function church(): THREE.BufferGeometry {
  const k = new Kit(), W = '#fffaf0', G = '#a9a49b';
  k.add(box(3, 3.4, 3.4, 0.03, 1), W, { at: [0, 1.7, -0.4], rough: 0.7 });
  const f = new THREE.Shape(); f.moveTo(-1.6, 0); f.lineTo(-1.6, 3.4); f.bezierCurveTo(-1.1, 3.4, -1.0, 3.9, -0.6, 4.1); f.bezierCurveTo(-0.3, 4.25, -0.2, 4.6, 0, 4.7); f.bezierCurveTo(0.2, 4.6, 0.3, 4.25, 0.6, 4.1); f.bezierCurveTo(1.0, 3.9, 1.1, 3.4, 1.6, 3.4); f.lineTo(1.6, 0); f.closePath();
  k.add(new THREE.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: false }), W, { at: [0, 0, 1.2], rough: 0.7 }); k.add(tube(f.getPoints(14).slice(1, -2).map((p) => [p.x, p.y, 1.42] as V3), 0.08, 60, 6), G);
  for (const s of [-1, 1]) { k.add(box(1.05, 4.4, 1.05, 0.03, 1), W, { at: [s * 2.0, 2.2, 1.0], rough: 0.7 }); for (const e of [-1, 1]) k.add(box(0.14, 4.4, 0.1, 0.02, 1), G, { at: [s * 2.0 + e * 0.48, 2.2, 1.52] }); k.add(box(1.25, 0.16, 1.25, 0.03, 1), G, { at: [s * 2.0, 4.45, 1.0] }); k.add(box(0.8, 0.85, 0.8, 0.03, 1), W, { at: [s * 2.0, 4.9, 1.0] }); k.add(box(0.36, 0.6, 0.84, 0.1, 2), '#2c3a4e', { at: [s * 2.0, 4.92, 1.0] }); k.add(ball(0.17, 10), '#d9a42c', { at: [s * 2.0, 4.9, 1.36], metal: 0.8 }); k.add(lathe([[0.62, 0], [0.5, 0.35], [0.16, 0.7], [0.09, 1.1], [0, 1.2]], 12), G, { at: [s * 2.0, 5.3, 1.0] }); k.add(box(0.4, 0.76, 0.06, 0.1, 2), '#33506e', { at: [s * 0.95, 2.4, 1.42], rough: 0.05 }); k.add(ring(0.24, 0.05, 20, 6), G, { at: [s * 2.0, 3.5, 1.54] }); }
  k.add(box(1.0, 1.7, 0.1, 0.12, 2), G, { at: [0, 0.85, 1.42] }); k.add(box(0.8, 1.52, 0.1, 0.1, 2), '#8a2f1c', { at: [0, 0.76, 1.46], rough: 0.3 }); k.add(ring(0.38, 0.07, 26, 7), G, { at: [0, 3.3, 1.42] }); k.add(cyl(0.36, 0.36, 0.05, 26), '#2f7bb0', { at: [0, 3.3, 1.42], rot: [PI / 2, 0, 0], rough: 0.05 }); k.add(box(0.07, 0.6, 0.07, 0.02, 1), G, { at: [0, 5.05, 1.3] }); k.add(box(0.34, 0.07, 0.07, 0.02, 1), G, { at: [0, 5.12, 1.3] });
  k.add(box(1.9, 0.5, 0.03, 0.02, 1), (p) => (Math.sin(p.x * 16) * Math.sin(p.y * 16) > 0 ? '#1746b0' : '#e8effb'), { at: [0, 2.05, 1.42], scale: [0.9, 0.8, 1], rough: 0.1 });
  return k.done();
}
export function castle(w = 6): THREE.BufferGeometry { const k = new Kit(), S = (p: THREE.Vector3) => mix('#b89a72', '#dcc49a', noise(p.x * 3, p.y * 4, p.z * 3)); const wall = (x: number, y: number, z: number, W: number, H: number, D: number) => { k.add(new THREE.BoxGeometry(W, H, D, 6, 4, 2), S, { at: [x, y + H / 2, z], rough: 0.9 }); const n = Math.max(2, Math.round(W / 0.4)); for (let i = 0; i < n; i++) k.add(box(0.2, 0.24, D + 0.04, 0.02, 1), S, { at: [x - W / 2 + ((i + 0.5) / n) * W, y + H + 0.12, z], rough: 0.9 }); }; wall(0, 0, 0, w, 1.1, 0.5); wall(-w / 2, 0, 0, 1, 1.9, 1); wall(w / 2, 0, 0, 1, 1.7, 1); wall(-0.6, 0, -0.4, 1.2, 2.3, 1.1); wall(1.2, 0, -0.2, 0.9, 1.7, 0.9); k.add(cyl(0.03, 0.03, 1.2, 5), '#6b4226', { at: [-0.6, 3.0, -0.4] }); k.add(box(0.7, 0.42, 0.02, 0.01, 1), (p) => (p.x < -0.07 ? '#0b6b3a' : '#d7162b'), { at: [-0.24, 3.36, -0.4], sway: 0.05 }); k.add(ball(0.07, 8), '#ffd21f', { at: [-0.31, 3.36, -0.38] }); return k.done(); }
export function hills(w: number, d: number, f: (x: number, z: number) => number, paint: (x: number, z: number, h: number) => THREE.Color | string, sx = 60, sz = 24): THREE.BufferGeometry { const g = new THREE.PlaneGeometry(w, d, sx, sz).rotateX(-PI / 2); warp(g, (p) => { p.y = f(p.x, p.z); }); return new Kit().add(g, (p) => paint(p.x, p.z, p.y), { rough: 0.95 }).done(); }
export function cliff(w: number, h: number, d: number, seed: number, a: string, b: string, top: string): THREE.BufferGeometry { const g = new THREE.BoxGeometry(w, h, d, 14, 14, 8); const k = new Kit(); k.add(warp(g, (p) => { const y = p.y / h + 0.5, n = noise(p.x * 0.8 + seed, p.y * 1.1, p.z * 0.8) - 0.5; p.x += n * 1.1 * (1 - y * 0.3) + Math.sign(p.x) * 0.18 * Math.sin(p.y * 4); p.z += (noise(p.x * 0.9, p.y * 0.9 + seed, 4) - 0.5) * 1.2; if (y > 0.98) p.y += (noise(p.x, p.z, seed) - 0.5) * 0.4; }), (p, n) => (n.y > 0.75 && p.y > h * 0.4 ? top : mix(a, b, 0.5 + 0.5 * Math.sin(p.y * 4.2 + noise(p.x, p.z) * 2.5))), { at: [0, h / 2, 0], rough: 0.9 }); return k.done(); }
export function lighthouse(): THREE.BufferGeometry { const k = new Kit(); k.add(box(3.4, 1.5, 2.2, 0.06, 1), (p) => mix('#d8c6a2', '#f3e6c8', noise(p.x * 4, p.y * 4)), { at: [0, 0.75, 0], rough: 0.9 }); for (let i = 0; i < 7; i++) k.add(box(0.26, 0.24, 2.24, 0.02, 1), '#e8d8b4', { at: [-1.5 + i * 0.5, 1.6, 0] }); k.add(cyl(0.42, 0.52, 1.5, 18), '#d7263d', { at: [0.3, 2.2, 0], rough: 0.2 }); k.add(cyl(0.6, 0.6, 0.08, 18), '#ffffff', { at: [0.3, 3.0, 0] }); k.add(cyl(0.3, 0.3, 0.5, 14), '#fff3b0', { at: [0.3, 3.28, 0], glow: 1 }); k.add(ball(0.36, 14), '#d7263d', { at: [0.3, 3.56, 0], scale: [1, 0.7, 1], rough: 0.2 }); return k.done(); }
export function windmill(): { body: THREE.BufferGeometry; sails: THREE.BufferGeometry } { const k = new Kit(); k.add(cyl(0.72, 0.9, 1.9, 22), '#ffffff', { at: [0, 0.95, 0], rough: 0.8 }); k.add(cyl(0.93, 0.93, 0.3, 22), '#1f6fd0', { at: [0, 0.15, 0] }); k.add(cone(0.86, 0.85, 22), '#7a4a2c', { at: [0, 2.3, 0], rough: 0.9 }); k.add(box(0.4, 0.8, 0.08, 0.03), '#1f6fd0', { at: [0, 0.45, 0.86] }); const s = new Kit(); for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2; s.add(cyl(0.025, 0.025, 3.2, 5), '#6b4226', { rot: [0, 0, a + PI / 8] }); const t = new THREE.Shape(); t.moveTo(0, 0.2); t.lineTo(0.62, 1.45); t.lineTo(0, 1.5); t.closePath(); s.add(new THREE.ExtrudeGeometry(t, { depth: 0.02, bevelEnabled: false }), '#fffaf0', { rot: [0, 0, a], rough: 0.8 }); } return { body: k.done(), sails: s.done() }; }
export function ironArch(span: number): THREE.BufferGeometry {
  const k = new Kit(), c = '#5f7896', bar = (a: V3, b: V3, r = 0.07) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = A.clone().add(B).multiplyScalar(0.5), l = A.distanceTo(B), g = new THREE.BoxGeometry(r * 2, l, r * 2); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize())); k.add(g, c, { at: [m.x, m.y, m.z], rough: 0.4, metal: 0.2 }); };
  const H = span * 0.36, n = 16, Y = (x: number, t: number) => H * (1 - (2 * x / span) ** 2) * (1 - t * 0.14) - t * 0.62 + t * 0.6 * Math.abs(2 * x / span);
  for (const z of [-0.45, 0.45]) for (let i = 0; i < n; i++) { const a = -span / 2 + (i / n) * span, b = -span / 2 + ((i + 1) / n) * span; bar([a, Y(a, 0), z], [b, Y(b, 0), z]); bar([a, Y(a, 1), z], [b, Y(b, 1), z]); bar([a, Y(a, 0), z], [b, Y(b, 1), z], 0.035); bar([a, Y(a, 1), z], [b, Y(b, 0), z], 0.035); if (Math.abs(a) > span * 0.18 && i % 2 === 0) { bar([a, Y(a, 0), z], [a, H + 0.42, z], 0.05); } }
  k.add(box(span * 1.7, 0.22, 1.3, 0.03, 1), '#6f88a6', { at: [0, H + 0.5, 0], rough: 0.4 }); k.add(box(span * 1.02, 0.16, 1.2, 0.03, 1), '#6f88a6', { at: [0, 0.35, 0], rough: 0.4 });
  for (let i = 0; i <= 44; i++) k.add(box(0.03, 0.3, 0.03, 0.005, 1), c, { at: [-span * 0.85 + (i / 44) * span * 1.7, H + 0.76, 0.62] }); k.add(box(span * 1.7, 0.04, 0.04, 0.01, 1), c, { at: [0, H + 0.92, 0.62] });
  for (const s of [-1, 1]) k.add(box(0.8, H + 0.5, 1.4, 0.04, 1), '#b7ab98', { at: [s * span * 0.56, (H + 0.5) / 2 - 0.2, 0], rough: 0.9 });
  return k.done();
}
export function redBridge(len: number): THREE.BufferGeometry { const k = new Kit(), c = '#d2432e'; k.add(box(len, 0.12, 0.5, 0.02, 1), c, { at: [0, 1.6, 0] }); for (const s of [-1, 1]) { for (const z of [-0.22, 0.22]) k.add(box(0.14, 4.4, 0.1, 0.02, 1), c, { at: [s * len * 0.27, 2.1, z] }); for (const y of [2.6, 3.4, 4.2]) k.add(box(0.12, 0.1, 0.5, 0.02, 1), c, { at: [s * len * 0.27, y, 0] }); } for (const z of [-0.22, 0.22]) { const p: V3[] = []; for (let i = 0; i <= 24; i++) { const x = -len / 2 + (i / 24) * len, a = Math.abs(x) / (len * 0.27); p.push([x, a < 1 ? 1.9 + 2.3 * a * a : 4.2 - 2.4 * Math.min(1, (a - 1) / 0.85), z]); } k.add(tube(p, 0.03, 60, 4), c); for (let i = 1; i < 24; i++) { const q = p[i]!; k.add(box(0.015, Math.max(0.05, q[1] - 1.6), 0.015, 0.005, 1), c, { at: [q[0], 1.6 + (q[1] - 1.6) / 2, z] }); } } return k.done(); }
export function hydrangeas(len: number, seed: number): THREE.BufferGeometry { const k = new Kit(), r = new Rng(seed); for (let i = 0; i < len * 7; i++) { const x = (r.next() - 0.5) * len, y = 0.2 + r.next() * 0.6, z = (r.next() - 0.5) * 0.6; k.add(ball(0.19, 7), i % 4 ? r.pick(['#5f7fe8', '#7f9cff', '#8f7be8', '#6f8ff0', '#b79cff']) : '#3f9a48', { at: [x, y, z], rough: 0.85 }); } return k.done(); }
export { hex, puff };
