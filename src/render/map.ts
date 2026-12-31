import * as THREE from 'three';
import LOGO from '../content/logo.json';
import { Kit, ball, box, cone, cyl, mix, noise, smooth, tube, warp } from './kit';
import * as P from './props';
import { tram } from './pieces';
import { mood } from './toy';
import { Place } from './world';

/** Longitude and latitude along the border, anticlockwise from Caminha, down the coast and back up by Spain. */
const BORDER: [number, number][] = [[-8.87, 41.87], [-8.78, 41.5], [-8.65, 41.15], [-8.75, 40.65], [-8.87, 40.2], [-8.9, 40.0], [-9.07, 39.6], [-9.4, 39.36], [-9.42, 39.0], [-9.5, 38.78], [-9.46, 38.69], [-9.18, 38.69], [-9.0, 38.82], [-9.05, 38.66], [-9.24, 38.62], [-9.22, 38.41], [-8.9, 38.48], [-8.8, 38.36], [-8.87, 37.96], [-8.79, 37.7], [-8.9, 37.3], [-9.0, 37.01], [-8.67, 37.09], [-8.2, 37.08], [-7.9, 36.96], [-7.42, 37.18], [-7.46, 37.55], [-7.28, 37.96], [-7.02, 38.0], [-7.12, 38.18], [-7.32, 38.43], [-7.05, 38.85], [-7.02, 39.1], [-7.32, 39.45], [-7.53, 39.66], [-7.02, 39.67], [-6.87, 40.0], [-7.03, 40.2], [-6.8, 40.35], [-6.82, 40.85], [-6.93, 41.03], [-6.55, 41.25], [-6.19, 41.58], [-6.55, 41.68], [-6.6, 41.94], [-7.18, 41.88], [-7.6, 41.83], [-8.05, 41.82], [-8.2, 42.14], [-8.64, 42.05]];
/** The same with its corners rounded off. */
const COAST: [number, number][] = new THREE.CatmullRomCurve3(BORDER.map(([a, b]) => new THREE.Vector3(a, b, 0)), true, 'centripetal').getSpacedPoints(190).slice(0, -1).map((v) => [v.x, v.y]);
const S = 5.4;
const X = (lon: number) => (lon + 8.0) * 0.77 * S, Z = (lat: number) => (39.6 - lat) * S;
/** Where each region's ten stops are strung. The islands sit in their usual little boxes. */
const ROUTES: [number, number][][] = [
  [[-9.12, 38.5], [-8.72, 38.62], [-8.95, 38.92], [-9.3, 38.85], [-9.2, 39.12], [-8.68, 39.1]],
  [[-8.5, 40.5], [-8.6, 40.85], [-8.42, 41.12], [-7.95, 41.05], [-7.5, 41.15], [-7.72, 40.8]],
  [[-8.52, 41.38], [-8.6, 41.7], [-8.42, 41.95], [-8.1, 41.72], [-7.9, 41.42]],
  [[-8.5, 40.2], [-8.78, 39.98], [-8.35, 39.92], [-8.05, 39.95], [-8.3, 39.62], [-8.72, 39.68], [-9.1, 39.4]],
  [[-7.45, 41.6], [-6.95, 41.75], [-6.6, 41.5], [-7.05, 41.25], [-7.1, 40.75], [-7.55, 40.45], [-7.2, 40.3]],
  [[-7.75, 39.32], [-7.32, 39.05], [-7.85, 38.78], [-7.45, 38.45], [-8.15, 38.4], [-7.7, 38.0]],
  [[-8.55, 38.0], [-8.4, 37.65], [-8.72, 37.3], [-8.3, 37.24], [-8.0, 37.45], [-7.65, 37.28]],
  [[-11.95, 40.35], [-11.45, 40.05], [-11.1, 40.35], [-10.7, 39.95], [-10.35, 40.2]],
];
const MADEIRA: [number, number][] = [[-11.6, 38.6], [-11.1, 38.35], [-10.6, 38.65]];

function along(list: [number, number][], n: number): THREE.Vector3[] {
  const c = new THREE.CatmullRomCurve3(list.map(([a, b]) => new THREE.Vector3(X(a), 0, Z(b))), false, 'centripetal');
  return Array.from({ length: n }, (_, i) => c.getPointAt((i + 0.35) / (n - 0.3)));
}
export const STOPS: THREE.Vector3[] = ROUTES.flatMap((r, i) => (i < 7 ? along(r, 10) : [...along(r, 6), ...along(MADEIRA, 4)]));

const inside = (x: number, z: number) => { let c = false; for (let i = 0, j = COAST.length - 1; i < COAST.length; j = i++) { const a = COAST[i]!, b = COAST[j]!, ax = X(a[0]), az = Z(a[1]), bx = X(b[0]), bz = Z(b[1]); if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) c = !c; } return c; };
const edge = (x: number, z: number) => { let d = 1e9; for (let i = 0; i < COAST.length; i++) { const a = COAST[i]!, b = COAST[(i + 1) % COAST.length]!, ax = X(a[0]), az = Z(a[1]), vx = X(b[0]) - ax, vz = Z(b[1]) - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; };
const TOP = 0.7;
export const heightAt = (x: number, z: number) => {
  const lat = 39.6 - z / S, lon = x / (0.77 * S) - 8, e = Math.min(1, edge(x, z) / 1.4);
  const mount = Math.exp(-(((lon + 7.5) / 0.55) ** 2) - ((lat - 40.35) / 0.3) ** 2) * 1.9 + Math.exp(-(((lon + 7.9) / 0.8) ** 2) - ((lat - 41.6) / 0.35) ** 2) * 0.9 + Math.exp(-(((lon + 8.4) / 0.5) ** 2) - ((lat - 37.33) / 0.12) ** 2) * 0.6;
  let near = 1e9; for (const s of STOPS) near = Math.min(near, (s.x - x) ** 2 + (s.z - z) ** 2);
  return TOP + (mount * (0.6 + noise(x * 1.1, z * 1.1) * 0.8) + (lat > 39.6 ? 0.25 : 0.1) * noise(x * 0.8, z * 0.8, 4)) * e * Math.min(1, 0.35 + near / 2.2);
};

/** The country as a toy on a blue table. */
export function portugal(): Place {
  const p = new Place(mood('#fff0cc', '#a9cdf2', '#8f7a5a', '#fffbe8', '#9fd4ee', 40, 95, [-0.45, 0.8, 0.35], 1.12), { top: '#3f9fe6', mid: '#8fd0f2', low: '#c8ecf8', at: [2, 2] });
  const A = new THREE.Color(), B = new THREE.Color(), ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const col = (lon: number, lat: number, h: number, n: number) => {
    const w = (n - 0.5) * 0.35; lon += w; lat += w;
    A.copy(mix('#4fa844', '#a9d862', n)).lerp(B.copy(mix('#3a9440', '#7fcf52', n)), ss(41.0, 41.4, lat) * ss(-7.5, -8.0, lon)).lerp(B.copy(mix('#8fa04a', '#c9c270', n)), ss(-7.75, -7.2, lon) * ss(39.3, 39.7, lat));
    A.lerp(B.copy(mix('#dfae38', '#f7e08e', n)), ss(39.5, 39.15, lat)).lerp(B.copy(mix('#e0a04c', '#f7d79a', n)), ss(37.6, 37.35, lat)); return A.lerp(B.copy(mix('#d5e4f5', '#ffffff', n)), ss(TOP + 0.95, TOP + 1.35, h)).clone();
  };
  // A grid cut to the border, with sides that go down into the water.
  const step = 0.26, pos: number[] = [], g = new THREE.BufferGeometry();
  const seen = new Map<string, [number, number, number]>(); const pt = (x: number, z: number) => { const k = `${Math.round(x * 100)},${Math.round(z * 100)}`; let v = seen.get(k); if (!v) seen.set(k, v = [x, heightAt(x, z), z]); return v; };
  for (let z = Z(42.3); z < Z(36.8); z += step) for (let x = X(-9.7); x < X(-6); x += step) { const c = [[x, z], [x + step, z], [x, z + step], [x + step, z + step]] as const, i = c.map(([a, b]) => inside(a, b)); if (i.every(Boolean)) { pos.push(...pt(x, z), ...pt(x, z + step), ...pt(x + step, z), ...pt(x + step, z), ...pt(x, z + step), ...pt(x + step, z + step)); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  p.ground.add(smooth(g, -1), (q) => { const lon = q.x / (0.77 * S) - 8, lat = 39.6 - q.z / S; return edge(q.x, q.z) < 0.26 && lon < -8.4 ? '#f7e3b0' : col(lon, lat, q.y, noise(q.x * 1.3, q.z * 1.3)); }, { rough: 0.9 });
  const sh = new THREE.Shape(COAST.map(([a, b]) => new THREE.Vector2(X(a), -Z(b)))); const slab = new THREE.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.1, bevelSegments: 3 }); slab.rotateX(-Math.PI / 2); slab.translate(0, -0.82, 0);
  p.ground.add(slab, (q, n) => (n.y > 0.7 ? (q.x < X(-8.3) || q.z > Z(37.3) ? '#f7e3b0' : q.z > Z(39.3) ? '#e6bb50' : '#b0b05c') : mix('#a8703c', '#e8c48a', q.y + 0.6)), { rough: 0.85 });
  p.sea(-0.25, '#1a7ec2', '#5fc4e6', -60, 60, 0.35, 190);
  // Rivers
  const river = (l: [number, number][], w: number) => p.ground.add(warp(tube(l.map(([a, b]) => [X(a), heightAt(X(a), Z(b)) + 0.03, Z(b)]), w, 50, 6), (q) => { void q; }), '#3fa4e0', { scale: [1, 1, 1], rough: 0.05 });
  river([[-8.66, 41.14], [-8.2, 41.08], [-7.7, 41.13], [-7.2, 41.12], [-6.85, 41.05]], 0.12); river([[-9.0, 38.84], [-8.8, 39.02], [-8.4, 39.42], [-7.9, 39.5], [-7.5, 39.6]], 0.13); river([[-7.44, 37.25], [-7.5, 37.6], [-7.65, 37.8], [-7.55, 38.2], [-7.15, 38.7]], 0.09);
  // Landmarks, much too large, as on every tourist map
  const at = (g2: THREE.BufferGeometry, lon: number, lat: number, s: number, ry = 0) => p.put(g2, [X(lon), heightAt(X(lon), Z(lat)) - 0.03, Z(lat)], ry, s);
  at(P.castle(5), -9.08, 38.73, 0.24); at(P.redBridge(12), -9.24, 38.655, 0.13, 1.4); for (let i = 0; i < 5; i++) at(P.house({ wall: ['#ffd98a', '#f7b7a3', '#bfe0f2', '#fff3dc', '#f2c1cf'][i], seed: i }), -9.22 + i * 0.09, 38.76 + (i % 2) * 0.05, 0.27, 0.2 * i);
  at(P.ironArch(9), -8.62, 41.09, 0.13, 1.35); for (let i = 0; i < 5; i++) at(P.house({ wall: ['#d8533c', '#4f8fc0', '#e0b040', '#fffaf0', '#cfe8c4'][i], tiles: i % 2 ? '#7fb0e8' : undefined, seed: i + 5 }), -8.7 + i * 0.075, 41.2 + (i % 2) * 0.05, 0.25, -0.2 * i);
  at(P.church(), -8.32, 41.56, 0.2, 0.2); at(P.lighthouse(), -9.18, 39.57, 0.24, 0.3); at(P.windmill().body, -7.95, 38.55, 0.32); at(P.house({ w: 5, h: 2, d: 2.4, wall: '#fff', band: '#1f6fd0', rows: 1, cols: 4 }), -8.05, 38.15, 0.24, 0.3); at(P.castle(4), -7.35, 39.35, 0.18);
  at(P.umbrella('#ff3b5c', '#fff'), -8.45, 37.12, 0.36); at(P.umbrella('#1f8bff', '#fff'), -8.1, 37.11, 0.34); at(P.umbrella('#ffd21f', '#ff8a1c'), -7.8, 37.08, 0.34);
  const wood = (kind: 'pine' | 'cork' | 'fir' | 'round' | 'olive', l: [number, number][], s: number) => l.forEach(([a, b], i) => { let x = X(a), z = Z(b); for (let k = 0; k < 8; k++) for (const q of STOPS) { const d = Math.hypot(q.x - x, q.z - z); if (d < 0.85) { x += ((x - q.x) / (d || 1)) * (0.86 - d) + 0.01; z += ((z - q.z) / (d || 1)) * (0.86 - d); } } if (edge(x, z) > 0.2 && inside(x, z)) p.put(P.tree(kind, i + 3, kind === 'fir'), [x, heightAt(x, z) - 0.03, z], i, s); });
  wood('pine', [[-8.82, 39.75], [-8.8, 40.05], [-8.68, 40.3], [-8.45, 40.3], [-8.35, 40.65], [-8.25, 40.4], [-8.0, 40.3], [-7.95, 39.85]], 0.36); wood('cork', [[-8.3, 38.85], [-8.05, 39.0], [-7.6, 38.6], [-7.3, 38.65], [-8.3, 38.15], [-7.4, 38.15], [-7.95, 37.75], [-7.5, 37.85], [-8.6, 38.4], [-7.55, 39.2]], 0.34); wood('fir', [[-7.75, 40.3], [-7.35, 40.55], [-7.7, 40.55], [-7.0, 40.5], [-6.85, 41.35], [-7.3, 41.4]], 0.34); wood('round', [[-8.45, 41.55], [-8.2, 41.85], [-7.95, 41.65], [-7.7, 41.35], [-8.7, 41.55]], 0.36); wood('olive', [[-6.75, 41.7], [-7.15, 41.5], [-7.4, 41.75], [-6.7, 41.6]], 0.36);
  at(P.sheep(), -7.4, 40.35, 0.5, 0.4); at(P.sheep(), -7.32, 40.38, 0.46, 2); at(P.stork(), -7.6, 38.3, 0.45);
  // The islands, boxed like in the weather report
  const frame = (x: number, z: number, w: number, d: number) => { for (const [a, b, c, e] of [[0, -d / 2, w, 0.22], [0, d / 2, w, 0.22], [-w / 2, 0, 0.22, d], [w / 2, 0, 0.22, d]] as const) { p.ground.add(box(c + 0.1, 0.5, e + 0.1, 0.1, 2), '#fffaf0', { at: [x + a, -0.05, z + b], rough: 0.3 }); p.ground.add(box(Math.max(0.12, c - 0.1), 0.52, Math.max(0.12, e - 0.1), 0.05, 2), '#1546a8', { at: [x + a, -0.02, z + b], rough: 0.3 }); } };
  const isle = (x: number, z: number, a: number, b: number, h: number, seed: number, peak = 0) => { const g2 = new THREE.SphereGeometry(1, 34, 16, 0, Math.PI * 2, 0, Math.PI / 2); p.ground.add(warp(g2, (q) => { const n = 0.8 + noise(q.x * 2 + seed, q.z * 2) * 0.45; q.x *= a * n; q.z *= b * n; q.y = Math.pow(q.y, 0.7) * h * n; }), (q) => (q.y < 0.18 ? '#4a4a52' : mix('#3f9a3c', '#9fdc56', noise(q.x * 2, q.z * 2) + q.y * 0.1)), { at: [x, -0.28, z], rough: 0.9 }); if (peak) p.ground.add(cone(peak * 0.75, peak, 16), (q) => (q.y > peak * 0.24 ? '#ffffff' : '#5f7f5a'), { at: [x + a * 0.15, h * 0.5 + peak * 0.3, z - b * 0.35], rough: 0.9 }); };
  frame(X(-11.15), Z(40.18), 9.2, 4.6); isle(X(-11.85), Z(40.3), 1.0, 0.8, 0.8, 1); isle(X(-11.25), Z(40.18), 1.3, 0.9, 0.8, 4, 1.5); isle(X(-10.45), Z(40.1), 1.45, 0.85, 0.85, 8);
  frame(X(-11.1), Z(38.5), 6.4, 3.9); isle(X(-11.1), Z(38.5), 2.7, 1.25, 0.85, 11, 0.9); p.put(P.cow(), [X(-10.55), 0.52, Z(39.98)], 0.4, 0.42); p.put(P.hydrangeas(1.6, 3), [X(-11.6), 0.2, Z(40.12)], 0.2, 0.36); p.put(P.tree('palm', 3), [X(-10.75), 0.5, Z(38.38)], 0, 0.42); p.put(P.house({ wall: '#fffaf0', roof: '#d9653b', seed: 2 }), [X(-11.35), 0.62, Z(38.62)], 0.2, 0.28);
  // The road: stitches from stop to stop, except over the sea
  for (let i = 1; i < STOPS.length; i++) { const a = STOPS[i - 1]!, b = STOPS[i]!, d = a.distanceTo(b); if (d > 3.4) continue; const n = Math.max(2, Math.round(d / 0.34)); for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * (k / n), z = a.z + (b.z - a.z) * (k / n), y = i > 69 ? 0.62 : heightAt(x, z) + 0.05; p.ground.add(box(0.2, 0.07, 0.1, 0.03, 1), '#fffaf0', { at: [x, y, z], rot: [0, -Math.atan2(b.z - a.z, b.x - a.x), 0], rough: 0.6 }); } }
  for (const s of STOPS) { const isl = STOPS.indexOf(s) > 69; s.y = isl ? 0.66 : heightAt(s.x, s.z) + 0.05; p.ground.add(cyl(0.36, 0.4, 0.12, 22), '#fffaf0', { at: [s.x, s.y, s.z], rough: 0.3 }); }
  for (const [x0, z0, r, v, c] of [[-13, 4, 2.4, 0.12, '#1f5fc4'], [-10, 14, 3, -0.1, '#d7263d'], [-9.5, -8, 1.6, 0.16, '#1b8a4b']] as const) p.mover(P.boat(c, '#ffd23a', true), (m, t) => { m.position.set(x0 + Math.cos(t * v) * r, -0.2 + Math.sin(t * 1.3 + r) * 0.05, z0 + Math.sin(t * v) * r); m.rotation.y = -t * v - (v > 0 ? Math.PI / 2 : -Math.PI / 2); m.scale.setScalar(0.62); });
  for (let i = 0; i < 5; i++) p.mover(P.cloud(i + 80), (m, t) => { m.position.set(-23 + ((i * 7 + t * 0.12) % 13) + (i % 2 ? 27 : 0), 2.4, -13 + i * 6.8); m.scale.set(0.7, 0.45, 0.6); });
  p.birds(4, 4.2, 8);
  p.finish();
  return p;
}
export const makeToken = () => tram();

/** The name of the game in thick letters. */
export function logo(): THREE.BufferGeometry {
  const L = LOGO as unknown as Record<string, { w: number; d: [string, ...number[]][] }>, k = new Kit();
  const line = (word: string, y: number, size: number, front: (q: THREE.Vector3) => THREE.Color | string, side: string) => {
    const W = [...word].reduce((a, c) => a + L[c]!.w + 0.035, -0.035); let x = (-W / 2) * size;
    [...word].forEach((c, i) => {
      const sp = new THREE.ShapePath(); for (const [t, ...v] of L[c]!.d) { if (t === 'M') sp.moveTo(v[0]!, v[1]!); else if (t === 'L') sp.lineTo(v[0]!, v[1]!); else if (t === 'Q') sp.quadraticCurveTo(v[0]!, v[1]!, v[2]!, v[3]!); else if (t === 'C') sp.bezierCurveTo(v[0]!, v[1]!, v[2]!, v[3]!, v[4]!, v[5]!); }
      const shapes = sp.toShapes(); const mk = (depth: number, b: number) => smooth(new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 7 }), 0.6);
      const tilt = ((i - (word.length - 1) / 2) / word.length) * -0.16, dy = -Math.abs(i - (word.length - 1) / 2) * 0.07 * size * 0.4;
      k.add(mk(0.12, 0.062), '#ffffff', { at: [x, y + dy, -0.16 * size], rot: [0, 0, tilt], scale: size, rough: 0.12 });
      k.add(mk(0.1, 0.088), side, { at: [x, y + dy, -0.36 * size], rot: [0, 0, tilt], scale: size, rough: 0.15 });
      k.add(mk(0.14, 0.018), (q, n) => (n.z > 0.4 ? front(q) : side), { at: [x, y + dy, -0.02 * size], rot: [0, 0, tilt], scale: size, rough: 0.06 });
      x += (L[c]!.w + 0.035) * size;
    });
  };
  line('TUGA', 0.12, 1.5, (q) => mix('#0b8a46', '#45d66a', q.y * 1.5), '#0a5a34');
  line('MASH', -1.22, 1.5, (q) => mix('#d1122a', '#ff5a4a', q.y * 1.5), '#7a0d1e');
  k.add(ball(0.17, 14), '#ffd21f', { at: [1.72, 0.0, 0.25], rough: 0.05 });
  return k.done();
}
