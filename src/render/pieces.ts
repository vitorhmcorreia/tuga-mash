import * as THREE from 'three';
import { Kit, ball, box, cone, cyl, disc, hex, lathe, mix, noise, puff, ring, tube, warp } from './kit';

/** Every model faces +z, fits a cell of size 1 and fills about 86% of it. */
const PI = Math.PI;

function heartShape(s = 1): THREE.Shape {
  const h = new THREE.Shape();
  h.moveTo(0, -0.44 * s);
  h.bezierCurveTo(-0.16 * s, -0.3 * s, -0.46 * s, -0.12 * s, -0.46 * s, 0.14 * s);
  h.bezierCurveTo(-0.46 * s, 0.36 * s, -0.3 * s, 0.43 * s, -0.2 * s, 0.42 * s);
  h.bezierCurveTo(-0.08 * s, 0.41 * s, -0.02 * s, 0.32 * s, 0, 0.24 * s);
  h.bezierCurveTo(0.02 * s, 0.32 * s, 0.08 * s, 0.41 * s, 0.2 * s, 0.42 * s);
  h.bezierCurveTo(0.3 * s, 0.43 * s, 0.46 * s, 0.36 * s, 0.46 * s, 0.14 * s);
  h.bezierCurveTo(0.46 * s, -0.12 * s, 0.16 * s, -0.3 * s, 0, -0.44 * s);
  return h;
}

export function nata() {
  const k = new Kit(), seg = 40;
  const crust = lathe([[0.0, -0.17], [0.27, -0.17], [0.3, -0.13], [0.385, 0.1], [0.415, 0.15], [0.4, 0.185], [0.365, 0.17], [0.34, 0.08]], seg);
  warp(crust, (p) => {
    const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z), up = (p.y + 0.17) / 0.35;
    const m = 1 + 0.035 * up * Math.sin(a * 20) + 0.02 * up * Math.sin(a * 7 + 1);
    p.x *= m; p.z *= m; if (r > 0.33) p.y += 0.014 * Math.sin(a * 11);
  });
  k.add(crust, (p) => mix('#a85a1a', '#ffc061', (p.y + 0.16) * 2.6 + 0.22 * Math.sin(Math.atan2(p.z, p.x) * 20)), { rough: 0.5 });
  const top = warp(new THREE.CircleGeometry(0.36, 36, 0, PI * 2).rotateX(-PI / 2), () => 0);
  void top;
  const cream = new THREE.SphereGeometry(0.36, 36, 22, 0, PI * 2, 0, PI / 2);
  warp(cream, (p) => { p.y *= 0.26; p.y += 0.012 * noise(p.x * 9, p.z * 9, 3); });
  k.add(cream, (p) => {
    const n = noise(p.x * 8 + 4, p.z * 8 + 9, 1) * 0.65 + noise(p.x * 18, p.z * 18, 7) * 0.35;
    const t = Math.min(1, Math.max(0, (n - 0.56) * 6));
    return mix('#ffc91c', '#7a2c06', t * 0.88);
  }, { at: [0, 0.095, 0], rough: 0.06 });
  return k.done({ rot: [PI / 2 - 0.42, 0, 0], at: [0, 0.0, 0], scale: 1.06 });
}

export function sardine() {
  const k = new Kit();
  const body = new THREE.SphereGeometry(0.5, 40, 22);
  const bend = (x: number) => -0.075 * ((x * x) / 0.25 - 0.3);
  warp(body, (p) => {
    const t = p.x / 0.5; // -1 tail .. 1 head
    const thick = 0.42 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), t > 0 ? 2.6 : 1.7)), 0.7) + 0.075;
    const r = Math.sqrt(Math.max(1e-6, 0.25 - p.x * p.x)) || 1e-3;
    p.y = (p.y / r) * thick * 0.5 + bend(p.x); p.z = (p.z / r) * thick * 0.4;
  });
  k.add(body, (p) => {
    const y = p.y - bend(p.x), t = p.x / 0.5;
    const dot = Math.hypot(((p.x + 0.42) % 0.115) - 0.057, (y - 0.035) * 1.1);
    if (t < 0.42 && t > -0.8 && dot < 0.03) return '#0a2f8c';
    if (t > 0.45 && t < 0.52) return '#0d4fc4';
    return y > 0.075 ? mix('#1277f5', '#0a3fae', (y - 0.075) * 9) : mix('#eafaff', '#38a5ff', (y + 0.12) * 5.4);
  }, { rough: 0.09 });
  const tail = new THREE.Shape(); tail.moveTo(0.1, 0.0); tail.quadraticCurveTo(-0.02, 0.05, -0.27, 0.27); tail.quadraticCurveTo(-0.17, 0.08, -0.1, 0); tail.quadraticCurveTo(-0.17, -0.08, -0.27, -0.27); tail.quadraticCurveTo(-0.02, -0.05, 0.1, 0.0);
  k.add(puff(tail, 0.03, 0.025, 2, 6), (p) => mix('#1f86ff', '#0a3a9c', -p.x * 4), { at: [-0.49, -0.055, 0], rough: 0.15 });
  const fin = new THREE.Shape(); fin.moveTo(0.1, 0); fin.quadraticCurveTo(0.02, 0.13, -0.12, 0.13); fin.quadraticCurveTo(-0.07, 0.05, -0.09, 0); fin.lineTo(0.1, 0);
  k.add(puff(fin, 0.02, 0.02, 2, 6), '#0a46bd', { at: [-0.03, 0.21, 0] });
  k.add(puff(fin, 0.02, 0.02, 2, 6), '#1f86ff', { at: [0.02, -0.15, 0.09], rot: [PI, 0, 0], scale: 0.85 });
  k.add(puff(fin, 0.02, 0.02, 2, 6), '#1f86ff', { at: [-0.25, -0.11, 0], rot: [PI, 0, 0], scale: 0.6 });
  k.add(ball(0.098, 16), '#ffffff', { at: [0.325, 0.035, 0.085], scale: [1, 1, 0.6], rough: 0.05 });
  k.add(ball(0.06, 14), '#10131f', { at: [0.34, 0.03, 0.13], scale: [1, 1, 0.6], rough: 0.02 });
  k.add(ball(0.02, 8), '#ffffff', { at: [0.36, 0.06, 0.163], glow: 0.4 });
  k.add(ring(0.045, 0.02, 12, 6), '#ff8f8f', { at: [0.49, -0.07, 0.02], rot: [0, 1.1, 0], rough: 0.2 });
  return k.done({ rot: [0, -0.14, 0.6], scale: 0.98, at: [0.045, 0.02, 0] });
}

export function heart() {
  const k = new Kit();
  const g = puff(heartShape(0.96), 0.06, 0.15, 7, 12);
  k.add(g, (p) => mix('#c3051c', '#ff2436', (p.y + 0.45) * 1.15), { rough: 0.07 });
  const out: [number, number, number][] = heartShape(0.93).getPoints(12).slice(0, -1).map((p) => [p.x * 0.99, p.y * 0.99, 0.0]);
  k.add(tube(out, 0.03, 90, 7, true), '#ffc531', { rough: 0.16, metal: 0.75 });
  // Filigree: a small heart with a crown of dots, set in the middle of the big one.
  const lift = (x: number, y: number) => 0.192 - 0.62 * (x * x + (y - 0.03) * (y - 0.03));
  k.add(tube(heartShape(0.44).getPoints(8).slice(0, -1).map((p) => [p.x, p.y + 0.04, lift(p.x, p.y + 0.04)] as [number, number, number]), 0.02, 60, 6, true), '#ffd24a', { metal: 0.7, rough: 0.14 });
  for (let i = 0; i < 11; i++) { const X = Math.sin((i / 10 - 0.5) * 4.4) * 0.3, Y = 0.05 - Math.cos((i / 10 - 0.5) * 4.4) * 0.3; if (Math.abs(X) < 0.4) k.add(ball(0.024, 8), '#ffd24a', { at: [X, Y, lift(X, Y) - 0.004], metal: 0.7, rough: 0.12 }); }
  k.add(ball(0.045, 10), '#ffd24a', { at: [0, 0.04, 0.19], scale: [1, 1, 0.6], metal: 0.7, rough: 0.1 });
  return k.done({ rot: [-0.08, 0.16, 0] });
}

export function basil() {
  const k = new Kit();
  const pot = lathe([[0, -0.44], [0.17, -0.44], [0.185, -0.42], [0.225, -0.2], [0.262, -0.19], [0.268, -0.12], [0.24, -0.11]], 24);
  k.add(pot, (p) => mix('#b8431a', '#f0793a', (p.y + 0.44) * 3), { rough: 0.35 });
  k.add(ring(0.262, 0.018, 24, 6), '#ffffff', { at: [0, -0.155, 0], rot: [PI / 2, 0, 0] });
  const bush = new THREE.IcosahedronGeometry(0.335, 6);
  warp(bush, (p) => { const n = p.clone().normalize(), b = Math.abs(Math.sin(n.x * 11 + n.y * 3) * Math.sin(n.y * 12 + 1) * Math.sin(n.z * 11 + n.x * 4)); p.multiplyScalar(0.93 + 0.2 * Math.sqrt(b)); });
  k.add(bush, (p) => { const r = p.length() / 0.335; return mix('#04701f', '#45e24a', (r - 0.92) * 5.4 + p.y * 0.9); }, { at: [0, 0.1, 0], rough: 0.3 });
  for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.add(ball(0.045, 8), mix('#ff4f9a', '#ff9cc7', i % 2), { at: [0.17 + Math.cos(a) * 0.05, 0.27 + Math.sin(a) * 0.05, 0.255], rough: 0.4 }); }
  k.add(ball(0.04, 8), '#ff2f86', { at: [0.17, 0.27, 0.285] });
  return k.done({ rot: [0.18, 0, 0], scale: 1.04, at: [0, 0.0, 0] });
}

export function grapes() {
  const k = new Kit(), rows: [number, number, number][] = [];
  [[-0.27, 0, 0.27], [-0.29, -0.1, 0.1, 0.29], [-0.18, 0, 0.18], [-0.1, 0.1], [0]].forEach((r, y) => r.forEach((x, j) => rows.push([x * 1.02, 0.17 - y * 0.145, y === 1 && (j === 0 || j === 3) ? -0.02 : 0.05])));
  rows.push([-0.14, 0.1, 0.16], [0.14, 0.1, 0.16], [0, 0.0, 0.2], [-0.09, -0.16, 0.16], [0.09, -0.16, 0.16]);
  rows.forEach(([x, y, z], i) => k.add(ball(0.128, 14, 10), (p) => mix('#5a10a8', '#b04bff', p.y * 4 + 0.45 + (i % 3) * 0.08), { at: [x, y, z], rough: 0.08 }));
  k.add(tube([[0, 0.24, 0.03], [0.02, 0.36, 0.03], [0.1, 0.43, 0.03]], 0.03, 8, 6), '#8a5a2a', { rough: 0.6 });
  const leaf = new THREE.Shape(); const L = 11;
  for (let i = 0; i <= L * 2; i++) { const a = (i / (L * 2)) * PI * 2, r = i % 2 ? 0.15 : 0.2; if (i) leaf.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.82); else leaf.moveTo(r, 0); }
  k.add(puff(leaf, 0.02, 0.03, 2, 3), (p) => mix('#1f9a2c', '#8bea3c', p.x * 2.4 + 0.5), { at: [-0.12, 0.31, 0.13], rot: [-0.35, -0.2, 0.3], rough: 0.25 });
  return k.done({ at: [0, 0.03, -0.02], scale: 1.03 });
}

export function coffee() {
  const k = new Kit();
  k.add(lathe([[0, -0.25], [0.2, -0.25], [0.41, -0.18], [0.43, -0.16], [0.41, -0.145], [0.2, -0.2], [0, -0.2]], 32), (p) => (Math.hypot(p.x, p.z) > 0.37 ? '#1e56d8' : '#f6f1e6'), { rough: 0.06 });
  k.add(lathe([[0, -0.2], [0.15, -0.2], [0.19, -0.17], [0.275, 0.02], [0.3, 0.17], [0.29, 0.187], [0.27, 0.17], [0.255, 0.1]], 32), (p) => (p.y > 0.15 ? '#1e56d8' : p.y > 0.04 && p.y < 0.075 ? '#1e56d8' : mix('#d9cfc0', '#fffdf6', (p.y + 0.2) * 3.4)), { rough: 0.06 });
  k.add(warp(disc(0.268, 28).rotateX(-PI / 2), () => 0), '#4a1c08', { at: [0, 0.135, 0], rough: 0.05 });
  k.add(ring(0.225, 0.034, 28, 6), '#c9843a', { at: [0, 0.134, 0], rot: [PI / 2, 0, 0], scale: [1, 1, 0.3], rough: 0.3 });
  k.add(ring(0.1, 0.022, 20, 6, 4.6), '#c9843a', { at: [-0.03, 0.137, 0.02], rot: [PI / 2, 0, 0.6], scale: [1, 1, 0.3], rough: 0.3 });
  k.add(ring(0.1, 0.034, 18, 8, PI * 1.35), '#fffdf6', { at: [0.29, 0.0, 0.03], rot: [0, 0, -PI * 0.62], rough: 0.06 });
  return k.done({ rot: [0.72, -0.12, 0], scale: 1.14, at: [-0.03, 0.04, 0] });
}

// ---------------------------------------------------------------- specials

export function tram() {
  const k = new Kit(), Y = '#ffc800';
  k.add(box(0.86, 0.26, 0.42, 0.06, 3), (p) => mix('#ef9d00', Y, (p.y + 0.12) * 5), { at: [0, -0.1, 0], rough: 0.1 });
  k.add(box(0.8, 0.3, 0.38, 0.06, 3), '#fff6df', { at: [0, 0.14, 0], rough: 0.1 });
  k.add(box(0.9, 0.09, 0.45, 0.045, 3), '#e8e0cc', { at: [0, 0.31, 0], rough: 0.3 });
  k.add(box(0.5, 0.07, 0.26, 0.03), '#c7bda6', { at: [0, 0.38, 0], rough: 0.4 });
  for (const x of [-0.27, -0.09, 0.09, 0.27]) k.add(box(0.135, 0.17, 0.06, 0.03, 2), mix('#17324f', '#2f6ea8', 0.4), { at: [x, 0.15, 0.175], rough: 0.02 });
  k.add(box(0.84, 0.03, 0.02, 0.01, 1), '#c8102e', { at: [0, -0.02, 0.212] });
  k.add(box(0.2, 0.07, 0.02, 0.02, 1), '#ffffff', { at: [0, -0.115, 0.215] });
  for (const s of [-1, 1]) {
    k.add(ball(0.06, 12), '#fff7c2', { at: [s * 0.42, -0.09, 0.09], glow: 0.7 });
    k.add(cyl(0.085, 0.085, 0.06, 14), '#3a3f4d', { at: [s * 0.24, -0.26, 0.16], rot: [PI / 2, 0, 0], rough: 0.4 });
    k.add(cyl(0.035, 0.035, 0.07, 8), '#c9ced9', { at: [s * 0.24, -0.26, 0.17], rot: [PI / 2, 0, 0], metal: 0.6 });
  }
  k.add(box(0.7, 0.05, 0.36, 0.02, 1), '#2b2f3b', { at: [0, -0.24, 0], rough: 0.6 });
  k.add(tube([[0.05, 0.4, 0], [-0.1, 0.47, 0], [-0.26, 0.5, 0]], 0.014, 6, 5), '#2b2f3b');
  return k.done({ rot: [0.2, 0.28, 0], at: [0, -0.045, 0], scale: 1.02 });
}

export function drum() {
  const k = new Kit();
  const shell = cyl(0.42, 0.42, 0.36, 36);
  k.add(shell, (p) => (Math.floor(((Math.atan2(p.z, p.x) + PI) / PI) * 9) % 2 ? '#e4162b' : '#fff3df'), { rot: [PI / 2, 0, 0], rough: 0.12 });
  for (const z of [-0.16, 0.18]) k.add(ring(0.42, 0.05, 36, 8), '#0b8a46', { at: [0, 0, z], rough: 0.1 });
  k.add(cyl(0.385, 0.385, 0.03, 36), (p) => mix('#fff8e6', '#ecd2a0', Math.hypot(p.x, p.z) * 1.7), { at: [0, 0, 0.19], rot: [PI / 2, 0, 0], rough: 0.4 });
  k.add(puff(heartShape(0.4), 0.004, 0.014, 2, 8), '#e4162b', { at: [0, 0.0, 0.215], rough: 0.2 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; k.add(ball(0.03, 8), '#ffd24a', { at: [Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.215], metal: 0.7, rough: 0.2 }); }
  k.add(cyl(0.024, 0.03, 0.5, 8), '#b3702d', { at: [0.2, 0.14, 0.33], rot: [0.12, 0, -0.85], rough: 0.4 });
  k.add(ball(0.105, 14), '#fff3df', { at: [0.0, -0.03, 0.35], rough: 0.7 });
  return k.done({ rot: [-0.05, 0.3, 0], scale: 0.96, at: [0, 0, -0.06] });
}

export function gullBody() {
  const k = new Kit();
  const b = warp(ball(0.3, 22), (p) => { p.x *= 1.2; p.y *= 0.92; p.z *= 0.9; if (p.x < 0) { p.y += p.x * p.x * 0.5; } });
  k.add(b, (p) => mix('#ffffff', '#c8d6ea', -p.y * 1.7), { rough: 0.2 });
  k.add(ball(0.2, 18), '#ffffff', { at: [0.22, 0.2, 0.04], rough: 0.2 });
  k.add(warp(cone(0.075, 0.26, 12), (p) => { if (p.y > 0.05) p.x += (p.y - 0.05) * 0.35; }), (p) => (p.y > 0.05 ? '#e8361f' : '#ffb400'), { at: [0.43, 0.15, 0.08], rot: [0, 0.2, -PI / 2 - 0.12], rough: 0.12 });
  for (const s of [-1, 1]) {
    k.add(ball(0.062, 12), '#fff', { at: [0.31, 0.25, 0.04 + s * 0.13], rough: 0.05 });
    k.add(ball(0.038, 10), '#11131c', { at: [0.347, 0.245, 0.04 + s * 0.152], rough: 0.02 });
    k.add(box(0.12, 0.028, 0.04, 0.012, 1), '#5d6b80', { at: [0.315, 0.315, 0.04 + s * 0.13], rot: [0, 0, -0.45] });
    k.add(cyl(0.02, 0.02, 0.14, 6), '#ffa01c', { at: [0.02, -0.32, s * 0.09] });
    k.add(box(0.13, 0.03, 0.09, 0.015, 1), '#ffa01c', { at: [0.05, -0.39, s * 0.09] });
  }
  k.add(warp(cone(0.14, 0.26, 10), (p) => { p.z *= 0.9; p.x *= 0.45; }), '#39465c', { at: [-0.4, 0.1, 0], rot: [0, 0, PI / 2 - 0.35] });
  return k;
}
export function gullWing() {
  const s = new THREE.Shape(); s.moveTo(0.16, 0); s.bezierCurveTo(0.18, 0.2, 0.05, 0.42, -0.2, 0.56); s.bezierCurveTo(-0.17, 0.46, -0.22, 0.42, -0.24, 0.36); s.bezierCurveTo(-0.24, 0.3, -0.25, 0.26, -0.24, 0.2); s.bezierCurveTo(-0.22, 0.1, -0.2, 0.05, -0.16, 0); s.closePath();
  return new Kit().add(puff(s, 0.02, 0.03, 3, 8), (p) => (p.y > 0.42 ? '#2d384c' : mix('#eef4fc', '#93a7c2', p.y * 2.2)), { rough: 0.2 }).done();
}
export function gull() {
  const k = gullBody();
  const w = gullWing();
  k.join(w, { at: [-0.05, 0.06, 0.2], rot: [0.5, 0, 0.42], scale: 0.92 });
  k.join(w, { at: [-0.05, 0.1, -0.2], rot: [-0.45, 0, 0.1], scale: 0.86 });
  return k.done({ rot: [0.1, -0.5, 0], scale: 0.98, at: [0.05, -0.04, 0] });
}

export function rooster() {
  const k = new Kit(), BLK = '#14141c';
  const body = new THREE.Shape();
  body.moveTo(-0.06, -0.24);
  body.bezierCurveTo(-0.26, -0.2, -0.3, 0.0, -0.22, 0.12);
  body.bezierCurveTo(-0.14, 0.06, -0.06, 0.06, 0.0, 0.14);
  body.bezierCurveTo(0.04, 0.22, 0.05, 0.3, 0.1, 0.36);
  body.bezierCurveTo(0.17, 0.42, 0.29, 0.38, 0.3, 0.27);
  body.bezierCurveTo(0.31, 0.14, 0.3, 0.0, 0.24, -0.1);
  body.bezierCurveTo(0.18, -0.22, 0.06, -0.26, -0.06, -0.24);
  k.add(puff(body, 0.1, 0.085, 5, 10), BLK, { rough: 0.08 });
  const tail = new THREE.Shape();
  tail.moveTo(-0.14, -0.12); tail.bezierCurveTo(-0.32, -0.08, -0.46, 0.08, -0.45, 0.24);
  for (let i = 0; i < 4; i++) { const a = [[-0.45, 0.24], [-0.36, 0.34], [-0.24, 0.38], [-0.13, 0.33], [-0.08, 0.22]][i + 1]!, m = [[-0.46, 0.34], [-0.34, 0.45], [-0.17, 0.44], [-0.06, 0.32]][i]!; tail.quadraticCurveTo(m[0]!, m[1]!, a[0]!, a[1]!); }
  tail.bezierCurveTo(-0.1, 0.1, -0.12, 0.0, -0.14, -0.12);
  k.add(puff(tail, 0.05, 0.06, 4, 8), BLK, { at: [0, 0, -0.01], rough: 0.08 });
  const feather = ['#ffcf1f', '#1f8bff', '#ff3b3b', '#2fd05a'];
  [[-0.35, 0.18, 0.5], [-0.27, 0.27, 0.25], [-0.18, 0.27, 0.0], [-0.3, 0.07, 0.75]].forEach(([x, y, r], i) => k.add(ball(0.06, 10), feather[i]!, { at: [x!, y!, 0.075], scale: [0.62, 1.35, 0.35], rot: [0, 0, r!] }));
  const comb = new THREE.Shape(); comb.moveTo(0.05, 0.3); comb.bezierCurveTo(-0.03, 0.42, 0.04, 0.5, 0.09, 0.42); comb.bezierCurveTo(0.1, 0.54, 0.2, 0.54, 0.19, 0.42); comb.bezierCurveTo(0.24, 0.51, 0.33, 0.46, 0.27, 0.35); comb.closePath();
  k.add(puff(comb, 0.05, 0.035, 3, 8), '#f0142b', { rough: 0.08 });
  k.add(ball(0.06, 10), '#f0142b', { at: [0.3, 0.15, 0.03], scale: [0.7, 1.35, 0.8] });
  k.add(cone(0.05, 0.14, 10), '#ffb400', { at: [0.36, 0.265, 0.03], rot: [0, 0, -PI / 2], rough: 0.1 });
  k.add(ball(0.05, 12), '#ffffff', { at: [0.2, 0.285, 0.125], scale: [1, 1, 0.5] });
  k.add(ball(0.026, 10), '#14141c', { at: [0.212, 0.285, 0.148], scale: [1, 1, 0.5], rough: 0.02 });
  k.add(puff(heartShape(0.27), 0.01, 0.025, 3, 8), '#f0142b', { at: [0.05, -0.05, 0.145], rough: 0.08 });
  for (let i = 0; i < 7; i++) { const a = PI * 0.75 + (i / 6) * PI * 1.5; k.add(ball(0.017, 6), i % 2 ? '#ffffff' : '#ffcf1f', { at: [0.05 + Math.cos(a) * 0.17, -0.045 + Math.sin(a) * 0.155, 0.13] }); }
  for (const [x, y, c] of [[0.2, 0.17, '#ffcf1f'], [0.25, 0.1, '#ffffff'], [0.17, 0.11, '#2fd05a'], [0.23, 0.02, '#ffcf1f'], [-0.13, -0.12, '#ffffff'], [-0.17, -0.02, '#ffcf1f']] as const) k.add(ball(0.02, 6), c, { at: [x, y, 0.135] });
  k.add(cyl(0.03, 0.03, 0.12, 8), '#ffcf1f', { at: [-0.03, -0.29, 0.02] });
  k.add(cyl(0.03, 0.03, 0.12, 8), '#ffcf1f', { at: [0.1, -0.29, 0.02] });
  k.add(cyl(0.22, 0.27, 0.11, 24), (p) => (Math.abs(p.y) < 0.02 ? '#ffffff' : '#1e56d8'), { at: [0.03, -0.39, 0], rough: 0.08 });
  return k.done({ rot: [0, 0.12, 0], scale: 0.96, at: [0.04, -0.03, 0] });
}

// ---------------------------------------------------------------- things in the way

export function crate(hp: number) {
  const k = new Kit(), w = ['#d79a52', '#c98a44', '#e0a862'];
  k.add(box(0.8, 0.8, 0.3, 0.03, 1), '#6b3f1b', { rough: 0.8 });
  for (let i = 0; i < 4; i++) k.add(box(0.84, 0.185, 0.08, 0.02, 1), (p) => mix(w[i % 3]!, '#a86a2c', 0.35 * Math.abs(Math.sin(p.x * 16 + i * 2)) + 0.1), { at: [0, -0.315 + i * 0.21, 0.15], rot: [0, 0, hp === 1 ? [0.05, -0.03, 0.04, -0.05][i]! : 0], rough: 0.6 });
  if (hp >= 2) for (const s of [-1, 1]) k.add(box(0.15, 0.92, 0.1, 0.03, 1), '#b06f30', { at: [s * 0.36, 0, 0.19], rough: 0.55 });
  if (hp >= 3) {
    for (const s of [-1, 1]) k.add(box(0.96, 0.13, 0.05, 0.02, 1), '#4d5668', { at: [0, s * 0.3, 0.245], rough: 0.25, metal: 0.6 });
    for (const x of [-1, 1]) for (const y of [-1, 1]) k.add(ball(0.04, 8), '#dfe5f0', { at: [x * 0.4, y * 0.3, 0.27], metal: 0.7, rough: 0.2 });
  }
  if (hp < 3) for (const x of [-1, 1]) for (const y of [-1, 1]) k.add(ball(0.026, 6), '#e8c48a', { at: [x * 0.36, y * 0.315, hp === 2 ? 0.245 : 0.195], metal: 0.4 });
  if (hp === 1) k.add(ball(0.12, 10), '#ff8a1c', { at: [0.03, 0.02, 0.1], rough: 0.3 });
  return k.done({ at: [0, 0, -0.06], scale: 1.02 });
}

export function paper() {
  const k = new Kit();
  [[0.06, -0.3], [-0.05, -0.2], [0.04, -0.1], [-0.03, 0.0], [0.05, 0.1]].forEach(([r, z], i) => k.add(box(0.76, 0.86, 0.075, 0.015, 1), i % 2 ? '#f7f1df' : '#e3dac2', { at: [i % 2 ? 0.02 : -0.02, 0, z!], rot: [0, 0, r!], rough: 0.7 }));
  for (let i = 0; i < 5; i++) k.add(box(i === 4 ? 0.3 : 0.54, 0.035, 0.012, 0.005, 1), '#8b93a8', { at: [i === 4 ? -0.12 : 0, 0.28 - i * 0.1, 0.142], rot: [0, 0, 0.05] });
  k.add(ring(0.16, 0.028, 22, 6), '#d3122f', { at: [0.13, -0.2, 0.15], rough: 0.4 });
  k.add(box(0.36, 0.085, 0.02, 0.01, 1), '#d3122f', { at: [0.13, -0.2, 0.158], rot: [0, 0, 0.32], rough: 0.4 });
  k.add(ring(0.055, 0.014, 14, 5), '#c9ced9', { at: [-0.25, 0.41, 0.15], scale: [0.8, 1.7, 1], metal: 0.8, rough: 0.15 });
  return k.done({ at: [0, 0, 0.02], scale: 1.02 });
}

/** Drawn over two by two cells; origin in the middle. */
export function car() {
  const k = new Kit(), C = '#36b7a8';
  k.add(warp(box(1.66, 0.5, 0.8, 0.18, 5), (p) => { if (p.y > 0.1) p.x *= 0.98; }), (p) => mix('#178679', C, (p.y + 0.25) * 2.8), { at: [0, -0.22, 0], rough: 0.05 });
  k.add(warp(box(1.12, 0.62, 0.7, 0.22, 5), (p) => { if (p.y > 0) p.x *= 1 - p.y * 0.42; }), '#f7f2e4', { at: [-0.02, 0.18, 0], rough: 0.05 });
  for (const x of [-0.25, 0.23]) k.add(warp(box(0.4, 0.34, 0.06, 0.07, 3), (p) => { if (p.y > 0) p.x += p.y * -Math.sign(x) * 0.3; }), '#1b3a58', { at: [x, 0.2, 0.335], rough: 0.01 });
  for (const s of [-1, 1]) {
    k.add(cyl(0.23, 0.23, 0.16, 22), '#23262f', { at: [s * 0.5, -0.47, 0.34], rot: [PI / 2, 0, 0], rough: 0.6 });
    k.add(cyl(0.12, 0.12, 0.18, 16), '#e9edf5', { at: [s * 0.5, -0.47, 0.345], rot: [PI / 2, 0, 0], metal: 0.7, rough: 0.12 });
    k.add(box(0.09, 0.12, 0.09, 0.03), '#ff9a1c', { at: [s * 0.77, -0.13, 0.33], glow: 0.35 });
    k.add(box(0.12, 0.1, 0.8, 0.04), '#dfe5f0', { at: [s * 0.82, -0.4, 0], metal: 0.7, rough: 0.15 });
  }
  k.add(box(1.5, 0.04, 0.02, 0.01, 1), '#f7f2e4', { at: [0, -0.1, 0.405] });
  k.add(box(0.14, 0.035, 0.04, 0.012, 1), '#dfe5f0', { at: [-0.12, -0.17, 0.41], metal: 0.7 });
  k.add(box(0.9, 0.05, 0.6, 0.02, 1), '#6b4b2b', { at: [-0.02, 0.53, 0], rough: 0.7 });
  k.add(box(0.4, 0.2, 0.36, 0.05), '#c8402f', { at: [-0.2, 0.65, 0.05], rough: 0.5 });
  k.add(box(0.3, 0.14, 0.32, 0.04), '#3b6fc4', { at: [0.17, 0.62, 0.02], rough: 0.5 });
  k.add(tube([[-0.44, 0.55, 0.2], [-0.2, 0.78, 0.24], [0.1, 0.72, 0.22], [0.36, 0.55, 0.2]], 0.014, 12, 5), '#f2d9a0');
  return k.done({ rot: [0.12, 0.2, 0], scale: 1.03, at: [0, -0.02, 0] });
}

export function chestnut() {
  const k = new Kit();
  k.add(warp(ball(0.4, 22), (p) => { p.y *= 0.92; p.z *= 0.8; if (p.y > 0) { const t = p.y / 0.37; p.x *= 1 - t * t * 0.42; p.y *= 1 + t * t * 0.28; } }), (p) => (p.y < -0.17 ? mix('#e2bd86', '#c79a5e', noise(p.x * 9, p.y * 9)) : mix('#5a1f08', '#a8480f', p.y + 0.45 + 0.14 * Math.sin(p.x * 26))), { rough: 0.08 });
  k.add(tube([[-0.13, 0.13, 0.27], [0, 0.0, 0.335], [0.13, -0.11, 0.29]], 0.02, 10, 5), '#f5d58e', { rough: 0.5 });
  return k.done({ rot: [0.1, 0, 0.12] });
}

export function roaster() {
  const k = new Kit();
  k.add(lathe([[0, -0.86], [0.36, -0.86], [0.4, -0.8], [0.3, -0.62], [0.34, -0.5], [0.62, -0.2], [0.7, 0.02], [0.74, 0.08], [0.7, 0.13], [0.6, 0.1]], 32), (p) => mix('#8b3417', '#df7038', (p.y + 0.86) * 1.05), { rough: 0.35 });
  k.add(ring(0.71, 0.05, 32, 7), '#ffffff', { at: [0, -0.02, 0], rot: [PI / 2, 0, 0], scale: [1, 1, 0.5] });
  for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; k.add(ball(0.075, 10), '#ffb02e', { at: [Math.sin(a) * 0.52, -0.3, Math.cos(a) * 0.52], scale: [1, 1.3, 0.5], rot: [0, a, 0], glow: 0.9 }); }
  k.add(cyl(0.62, 0.62, 0.06, 28), '#2b1a14', { at: [0, 0.07, 0], rough: 0.8 });
  const c = chestnut();
  [[-0.36, 0.2, 0.22, 0.5], [0.0, 0.2, 0.34, -0.3], [0.36, 0.2, 0.2, 0.2], [-0.2, 0.32, -0.08, -0.6], [0.19, 0.34, -0.05, 0.4], [0.0, 0.46, 0.1, 0.1]].forEach(([x, y, z, r]) => k.join(c, { at: [x!, y!, z!], rot: [0.1, r!, r!], scale: 0.52 }));
  const horn = new THREE.Shape(); horn.moveTo(0, 0); horn.lineTo(0.26, 0.5); horn.quadraticCurveTo(0, 0.62, -0.26, 0.5); horn.closePath();
  k.add(puff(horn, 0.05, 0.03, 2, 6), (p) => (Math.sin(p.y * 40) > 0.2 ? '#d9d2c0' : '#f5efdf'), { at: [0.52, -0.5, 0.52], rot: [0, 0.2, -0.25], rough: 0.7 });
  k.join(c, { at: [0.6, 0.06, 0.55], scale: 0.4 }); k.join(c, { at: [0.72, 0.03, 0.56], rot: [0, 0, 0.7], scale: 0.38 });
  return k.done({ rot: [0.34, 0, 0], at: [-0.03, 0.08, -0.05], scale: 0.98 });
}

export function careto() {
  const k = new Kit(), fr = ['#ff2e3a', '#ffd21f', '#1fbf5c', '#2f7bff'];
  for (let i = 0; i < 22; i++) { const a = (i / 22) * PI * 2; k.add(warp(box(0.1, 0.24, 0.07, 0.03, 1), () => 0), fr[i % 4]!, { at: [Math.cos(a) * 0.36, Math.sin(a) * 0.36, -0.06 - (i % 2) * 0.05], rot: [0, 0, a - PI / 2 + (i % 3) * 0.12], rough: 0.7 }); }
  const mask = new THREE.Shape(); mask.moveTo(0, -0.36); mask.bezierCurveTo(-0.2, -0.34, -0.3, -0.1, -0.29, 0.1); mask.bezierCurveTo(-0.28, 0.3, -0.12, 0.34, 0, 0.34); mask.bezierCurveTo(0.12, 0.34, 0.28, 0.3, 0.29, 0.1); mask.bezierCurveTo(0.3, -0.1, 0.2, -0.34, 0, -0.36);
  k.add(puff(mask, 0.06, 0.09, 5, 10), (p) => mix('#a30c18', '#f42531', p.y + 0.55), { rough: 0.15 });
  for (const s of [-1, 1]) {
    k.add(ball(0.078, 12), '#17070a', { at: [s * 0.125, 0.09, 0.115], scale: [1.1, 0.85, 0.4], rough: 0.5 });
    k.add(ball(0.03, 8), '#ffe23a', { at: [s * 0.12, 0.085, 0.15], glow: 0.9 });
    k.add(box(0.2, 0.045, 0.04, 0.02, 1), '#17070a', { at: [s * 0.13, 0.2, 0.125], rot: [0, 0, s * 0.4] });
    k.add(cone(0.06, 0.2, 10), '#ffd21f', { at: [s * 0.22, 0.38, 0.0], rot: [0, 0, -s * 0.4], rough: 0.2 });
    k.add(box(0.12, 0.03, 0.02, 0.01, 1), '#ffd21f', { at: [s * 0.2, -0.05, 0.125], rot: [0, 0, s * 0.5] });
  }
  k.add(cone(0.065, 0.28, 12), '#ff6a4a', { at: [0, 0.0, 0.2], rot: [PI / 2 + 0.5, 0, 0], rough: 0.12 });
  k.add(box(0.26, 0.09, 0.03, 0.03, 2), '#17070a', { at: [0, -0.2, 0.12] });
  for (let i = 0; i < 4; i++) k.add(box(0.04, 0.05, 0.02, 0.006, 1), '#fff6df', { at: [-0.085 + i * 0.057, -0.185, 0.14] });
  return k.done({ scale: 0.94, at: [0, -0.01, 0] });
}

export function cod() {
  const k = new Kit();
  const s = new THREE.Shape(); s.moveTo(0, 0.4); s.bezierCurveTo(-0.16, 0.38, -0.36, 0.24, -0.36, 0.06); s.bezierCurveTo(-0.36, -0.1, -0.13, -0.2, -0.07, -0.3); s.lineTo(-0.19, -0.44); s.quadraticCurveTo(0, -0.38, 0.19, -0.44); s.lineTo(0.07, -0.3); s.bezierCurveTo(0.13, -0.2, 0.36, -0.1, 0.36, 0.06); s.bezierCurveTo(0.36, 0.24, 0.16, 0.38, 0, 0.4);
  k.add(puff(s, 0.05, 0.055, 4, 10), (p) => mix('#fbeecb', '#d8b67a', 0.5 * Math.abs(Math.sin(p.x * 22 + p.y * 4)) * (Math.abs(p.x) > 0.04 ? 1 : 0) + (p.y < -0.25 ? 0.5 : 0)), { rough: 0.45 });
  k.add(tube([[0, 0.32, 0.075], [0, 0, 0.09], [0, -0.33, 0.075]], 0.02, 10, 5), '#c79e5f', { rough: 0.5 });
  k.add(ball(0.05, 10), '#fff', { at: [-0.12, 0.23, 0.07] }); k.add(ball(0.028, 8), '#1a1410', { at: [-0.115, 0.225, 0.105] });
  k.add(ball(0.05, 10), '#fff', { at: [0.12, 0.23, 0.07] }); k.add(ball(0.028, 8), '#1a1410', { at: [0.115, 0.225, 0.105] });
  k.add(tube([[0.0, -0.34, 0.08], [0.16, -0.3, 0.12], [0.25, -0.2, 0.12]], 0.012, 8, 5), '#c8402f');
  k.add(box(0.2, 0.13, 0.03, 0.02, 1), '#e4162b', { at: [0.28, -0.17, 0.12], rot: [0, 0, -0.35], rough: 0.4 });
  k.add(ring(0.1, 0.012, 14, 5, PI), '#8a5a2a', { at: [0, 0.4, 0], rough: 0.5 });
  return k.done({ rot: [0.0, 0.18, 0.1], scale: 1.04 });
}

export function net() {
  const k = new Kit(), c = '#d8f1e4';
  for (const s of [1, -1]) for (const o of [-0.52, -0.26, 0, 0.26, 0.52]) {
    const x0 = Math.max(-0.43, o - 0.43), x1 = Math.min(0.43, o + 0.43), pts: [number, number, number][] = [];
    for (let i = 0; i <= 6; i++) { const x = x0 + ((x1 - x0) * i) / 6, y = s * (x - o); pts.push([x, y, 0.36 - 0.42 * (x * x + y * y)]); }
    k.add(tube(pts, 0.022, 10, 5), c, { rough: 0.5 });
  }
  const e: [number, number, number][] = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2, r = 0.46 / Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, 0.2); e.push([Math.cos(a) * r, Math.sin(a) * r, 0.17]); }
  k.add(tube(e, 0.032, 60, 6, true), '#2f9c86', { rough: 0.4 });
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) k.add(ball(0.075, 10), '#ff7a1f', { at: [x * 0.39, y * 0.39, 0.2], rough: 0.25 });
  return k.done();
}

export function fogPuff() {
  const k = new Kit();
  for (const [x, y, z, r] of [[-0.2, -0.12, 0.3, 0.27], [0.22, -0.1, 0.28, 0.28], [0, 0.13, 0.26, 0.31], [-0.27, 0.18, 0.2, 0.2], [0.28, 0.2, 0.2, 0.2], [0.02, -0.25, 0.24, 0.22]] as const) k.add(ball(r, 14), (p) => mix('#a9bcd6', '#ffffff', p.y * 2 + 0.6), { at: [x, y, z], rough: 0.95 });
  return k.done({ scale: 0.98 });
}

export const heartOutline = heartShape;
export const white = () => hex('#ffffff');
