import * as THREE from 'three';
import { Kit, ball, box, cone, cyl, mix, noise, tube, warp } from './kit';
import * as P from './props';
import { tram } from './pieces';
import { clock, mood, toyMaterial, type Mood, type ToyMaterial } from './toy';
import { Rng } from '../core/rng';

const PI = Math.PI;
type V3 = [number, number, number];
interface SkyOpt { top: string; mid: string; low: string; sun?: string; at?: [number, number]; size?: number; stars?: number }

/** A place: one merged landscape with baked shadows, plus the few things in it that move. */
export class Place {
  scene = new THREE.Group();
  ground = new Kit();
  mat: ToyMaterial;
  private movers: ((t: number, dt: number) => void)[] = [];
  private light: THREE.DirectionalLight;
  cam = { pos: new THREE.Vector3(0, 4.2, 21), look: new THREE.Vector3(0, 3.6, 0), fov: 34 };
  constructor(readonly mood: Mood, sky: SkyOpt) {
    this.mat = toyMaterial(mood, { shadows: true, side: THREE.DoubleSide });
    this.light = new THREE.DirectionalLight('#fff', 1);
    this.light.position.copy(mood.keyDir).multiplyScalar(40); this.light.castShadow = true;
    const s = this.light.shadow; s.mapSize.set(2048, 2048); s.bias = -0.0006; s.normalBias = 0.05;
    const c = s.camera; c.left = -19; c.right = 19; c.top = 19; c.bottom = -12; c.near = 4; c.far = 90;
    this.scene.add(this.light, this.light.target);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
      uniforms: { a: { value: new THREE.Color(sky.top) }, b: { value: new THREE.Color(sky.mid) }, c: { value: new THREE.Color(sky.low) }, s: { value: new THREE.Color(sky.sun ?? '#fff3d0') }, at: { value: new THREE.Vector2(...(sky.at ?? [0.25, 0.25])) }, z: { value: sky.size ?? 0.05 }, st: { value: sky.stars ?? 0 }, uTime: clock },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; uniform vec3 a, b, c, s; uniform vec2 at; uniform float z, st, uTime; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
        void main(){ vec3 n = normalize(d); float y = n.y; vec3 k = mix(c, b, smoothstep(-0.02, 0.16, y)); k = mix(k, a, smoothstep(0.12, 0.5, y)); vec2 q = vec2(n.x, n.y) / max(-n.z, 0.05) - at; float r = length(q);
          k += s * (smoothstep(z, z * 0.82, r) * 1.1 + 0.42 * exp(-r * 5.5) + 0.16 * exp(-r * 1.8)) * step(n.z, 0.0);
          if (st > 0.0) { vec2 g = floor(n.xy * 95.0), f = fract(n.xy * 95.0) - 0.5; float e = h(g); k += st * step(0.965, e) * smoothstep(0.2, 0.0, length(f)) * (0.6 + 0.4 * sin(uTime * 2.0 + e * 90.0)) * smoothstep(0.05, 0.3, y); }
          gl_FragColor = vec4(k, 1.0); }` }));
    dome.renderOrder = -10; dome.frustumCulled = false; this.scene.add(dome);
  }
  put(g: THREE.BufferGeometry, at: V3, ry = 0, s: number | V3 = 1): this { this.ground.join(g, { at, rot: [0, ry, 0], scale: s }); return this; }
  /** Something that moves by itself, drawn apart from the landscape. */
  mover(g: THREE.BufferGeometry, f: (m: THREE.Mesh, t: number, dt: number) => void): THREE.Mesh { const m = new THREE.Mesh(g, this.mat); this.scene.add(m); this.movers.push((t, dt) => f(m, t, dt)); return m; }
  every(f: (t: number, dt: number) => void) { this.movers.push(f); }
  clouds(n: number, y: number, z: number, seed: number, c?: string, d?: string, speed = 0.12) {
    const r = new Rng(seed);
    for (let i = 0; i < n; i++) { const x0 = r.range(-34, 34), Y = y + r.range(-2.5, 3), Z = z + r.range(-8, 4), s = r.range(0.8, 2.1), v = speed * r.range(0.6, 1.4); this.mover(P.cloud(seed + i, c, d), (m, t) => { m.position.set(((x0 + t * v + 40) % 80) - 40, Y, Z); m.scale.setScalar(s); }); }
  }
  sea(y: number, deep: string, shallow: string, z0 = -60, z1 = 8, foam = 0.5, w = 150): THREE.Mesh {
    const g = new THREE.PlaneGeometry(w, z1 - z0, 1, 1).rotateX(-PI / 2);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: clock, a: { value: new THREE.Color(deep) }, b: { value: new THREE.Color(shallow) }, L: { value: this.mood.keyDir }, k: { value: this.mood.key }, sky: { value: this.mood.fog }, fr: { value: new THREE.Vector2(this.mood.fogNear, this.mood.fogFar) }, fo: { value: foam }, zz: { value: new THREE.Vector2(z0, z1) } },
      vertexShader: 'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `varying vec3 w; uniform vec3 a, b, L, k, sky; uniform vec2 fr, zz; uniform float uTime, fo;
        float wv(vec2 p, float t){ return sin(p.x * 1.3 + t) * 0.5 + sin(p.y * 2.1 - t * 1.2 + p.x * 0.6) * 0.5 + sin(p.x * 3.1 - p.y * 2.3 + t * 1.7) * 0.28; }
        void main(){ float t = uTime * 0.9; vec2 p = w.xz * 0.9; float e = 0.06, h = wv(p, t); vec3 n = normalize(vec3(-(wv(p + vec2(e, 0.0), t) - h) / e * 0.13, 1.0, -(wv(p + vec2(0.0, e), t) - h) / e * 0.13));
          vec3 v = normalize(cameraPosition - w); float f = pow(1.0 - max(dot(n, v), 0.0), 3.0); vec3 c = mix(a, b, smoothstep(-18.0, 6.0, w.z) * 0.8 + h * 0.12); c = mix(c, sky, f * 0.55); vec3 r = reflect(-v, n); c += k * pow(max(dot(r, L), 0.0), 60.0) * 0.8; float mk = sin(p.x * 0.31 + p.y * 0.17 + t * 0.13) * sin(p.y * 0.23 - p.x * 0.11); c += fo * smoothstep(0.86, 1.08, h + mk * 0.3) * 0.3; c = mix(c, sky, smoothstep(fr.x, fr.y, distance(cameraPosition, w))); gl_FragColor = vec4(c, 1.0); }` }));
    m.position.set(0, y, (z0 + z1) / 2); this.scene.add(m); return m;
  }
  /** Snow, dust, petals or sparks drifting through the whole view. */
  drift(n: number, color: string, size: number, fall: number, side: number, glow = 1, seed = 3) {
    const r = new Rng(seed), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([r.range(-16, 16), r.range(0, 16), r.range(-10, 12)], i * 3); s[i] = r.next(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: clock, c: { value: new THREE.Color(color).multiplyScalar(glow) }, z: { value: size }, v: { value: new THREE.Vector2(side, -fall) } },
      vertexShader: 'attribute float s; varying float a; uniform float uTime, z; uniform vec2 v; void main(){ vec3 p = position; float t = uTime * (0.6 + s * 0.8); p.x = mod(p.x + v.x * t + sin(t + s * 20.0) * 0.7 + 16.0, 32.0) - 16.0; p.y = mod(p.y + v.y * t, 16.0); vec4 q = modelViewMatrix * vec4(p, 1.0); a = smoothstep(0.0, 1.5, p.y) * smoothstep(16.0, 13.0, p.y); gl_PointSize = z * (0.5 + s) * 260.0 / -q.z; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'varying float a; uniform vec3 c; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(c, a * smoothstep(1.0, 0.2, r)); }' }));
    m.frustumCulled = false; this.scene.add(m);
  }
  birds(n: number, y: number, z: number, c = '#ffffff') {
    const w = new Kit().add(warp(new THREE.BoxGeometry(1.0, 0.05, 0.34, 8, 1, 1), (p) => { const t = p.x + 0.5; p.z = p.z * (1 - t * 0.75) - t * t * 0.42 + t * 0.3; p.y += Math.sin(t * PI) * 0.12; }), (p) => (p.x > 0.32 ? '#3a3f4d' : c), { at: [0.5, 0, 0], rough: 0.8, glow: 0.18 }).done(), body = new Kit().add(ball(0.13, 10), c, { scale: [0.8, 0.8, 2.4], glow: 0.18 }).add(cone(0.05, 0.16, 6), '#f5a21c', { at: [0, 0, 0.36], rot: [PI / 2, 0, 0] }).done(), r = new Rng(n * 7);
    for (let i = 0; i < n; i++) { const g = new THREE.Group(), a = new THREE.Mesh(w, this.mat), b = new THREE.Mesh(w, this.mat); b.scale.x = -1; g.add(a, b, new THREE.Mesh(body, this.mat)); this.scene.add(g); g.scale.setScalar(0.62); const R = r.range(5, 14), sp = r.range(0.16, 0.34), ph = r.next() * 9, cy = y + r.range(-1.5, 1.5); this.every((t) => { const q = t * sp + ph; g.position.set(Math.cos(q) * R, cy + Math.sin(q * 2.3) * 0.5, z - 9 + Math.sin(q) * R * 0.45); g.rotation.set(0, -q, 0.3); const f = Math.sin(t * 7 + ph) * 0.5 * (0.4 + 0.6 * Math.max(0, Math.sin(t * 0.8 + ph))); a.rotation.z = f; b.rotation.z = -f; }); }
  }
  finish(): this { const m = new THREE.Mesh(this.ground.done(), this.mat); m.castShadow = m.receiveShadow = true; this.scene.add(m); this.ground.parts = []; return this; }
  update(t: number, dt: number) { for (const f of this.movers) f(t, dt); }
  dispose() { this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.light.shadow.dispose(); }
}

const cobble = (a: string, b: string) => (x: number, z: number) => mix(a, b, (noise(x * 2.4, z * 2.4) * 0.6 + noise(x * 0.5, z * 0.5) * 0.4));
const WALLS = ['#fff3dc', '#ffd98a', '#f7b7a3', '#bfe0f2', '#f6a55a', '#fffaf0', '#f2c1cf', '#cfe8c4', '#f7e08a'];

function lisboa(): Place {
  const p = new Place(mood('#ffe2b0', '#9fb9ec', '#b0705a', '#fff0d8', '#ffd9b0', 26, 95, [-0.55, 0.62, 0.56], 1.12), { top: '#3f8be0', mid: '#9cc8f2', low: '#ffd9ae', sun: '#ffe2a8', at: [-0.24, 0.16], size: 0.035 });
  const r = new Rng(5), H = (x: number, z: number) => Math.max(0, (Math.abs(x) - 3.4) * 0.34) + Math.max(0, -z - 2) * 0.17 * (0.5 + Math.min(1, Math.abs(x) / 6) * 0.9);
  p.put(P.hills(46, 26, H, cobble('#d8c4a8', '#f3e6cf'), 50, 26), [0, 0, 0]);
  for (const s of [-1, 1]) for (let row = 0; row < 4; row++) for (let i = 0; i < 5; i++) { const x = s * (4.7 + i * 2.15 + (row % 2) * 0.7), z = 4.6 - row * 3.4; if (row === 0 && i > 3) continue; const h = 2.5 + r.next() * 1.9; p.put(P.house({ w: 1.95, h, d: 1.9, wall: r.pick(WALLS), tiles: r.next() > 0.72 ? '#7fb0e8' : undefined, rows: h > 3.4 ? 3 : 2, balcony: r.next() > 0.45, seed: row * 9 + i + (s > 0 ? 40 : 0) }), [x, H(x, z) - 0.1, z], -s * 0.12); }
  p.put(P.castle(6.5), [2.4, 5.0, -17], -0.1, 1.25); p.put(P.hills(22, 12, (x, z) => 5.2 * Math.exp(-(x * x) / 60 - (z * z) / 30), () => '#7ea35a', 24, 14), [2.4, 0, -17]);
  for (const [x, z] of [[-1.5, -12], [6.6, -13], [0, -13.5], [4.5, -12]] as const) p.put(P.tree('pine', x + 9), [x, 3.0, z], 0, 1.0);
  p.put(P.redBridge(26), [-19, 0.4, -38], 0.3, 1.5); p.sea(0.02, '#2f7fc0', '#7fc4e6', -90, -18, 0.3);
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; p.put(P.laundry(3.2, 11 + i), [s * (5.6 + i * 0.7), 3.3 + i * 0.55, 5.5 - i * 1.6], s * 0.25); }
  p.put(P.garland(8.4, 0.8, 1), [0, 7.4, 1.2]); p.put(P.garland(8.2, 0.7, 3), [0.1, 6.6, 4.4]); p.put(P.lamp(), [-3.1, 0, 4.4]); p.put(P.lamp(), [3.1, 0, 1.4]);
  p.put(P.calcada(-3.5, -0.95, -1.6, 8.6), [0, 0, 0]); p.put(P.calcada(0.95, 3.5, -1.6, 8.6), [0, 0, 0]); for (const x of [-0.95, 0.95]) p.ground.add(box(0.12, 0.05, 10.2, 0.02, 1), '#cfc8b8', { at: [x, 0.03, 3.5] });
  for (const x of [-0.42, 0.42]) p.ground.add(box(0.07, 0.03, 26, 0.01, 1), '#7c8696', { at: [x, 0.03, -1], metal: 0.6 });
  p.mover(tram(), (m, t) => { const q = (t * 0.055) % 1; const z = -13 + q * 27; m.position.set(0, H(0, z) + 1.06, z); m.rotation.set(z < -2 ? 0.09 : 0, -PI / 2, 0); m.scale.setScalar(2.4); m.visible = q < 0.99; }).castShadow = false;
  p.clouds(6, 13, -40, 3, '#ffffff', '#e8cfd0'); p.birds(5, 8.5, 0);
  p.cam.pos.set(0, 4.8, 21); p.cam.look.set(0, 4.3, 0);
  return p.finish();
}

function porto(): Place {
  const p = new Place(mood('#ffd096', '#a9a7e0', '#a8604e', '#ffe6c4', '#ffc798', 24, 100, [0.6, 0.5, 0.62], 1.15), { top: '#5a6fc4', mid: '#f0a58c', low: '#ffdca0', sun: '#ffd27a', at: [0.2, 0.13], size: 0.045 });
  const r = new Rng(8), bank = (x: number, z: number) => { const e = Math.abs(x) - 4.6 - z * 0.06; return e < 0 ? -1.2 : Math.min(9, 0.35 + Math.floor(e / 2.1) * 1.5); };
  p.put(P.hills(60, 34, bank, (x, z, h) => (h < 0 ? '#5a6c88' : mix('#b9a78e', '#8f8270', noise(x * 2, z * 2))), 110, 24), [0, 0, -5]);
  for (const s of [-1, 1]) for (let row = 0; row < 5; row++) for (let i = 0; i < 7; i++) { const x = s * (5.8 + row * 2.1), z = 7 - i * 3.0; if (s > 0 && row === 0) { if (i % 2 === 0) p.put(P.house({ w: 2.7, h: 1.7, d: 2.6, wall: '#fffaf0', roof: '#c8502e', rows: 1, cols: 2, seed: i, chimney: false }), [x + 0.3, bank(x, z), z], -1.2); continue; } const h = 2.4 + r.next() * 1.8; p.put(P.house({ w: 1.7 + r.next() * 0.3, h, d: 1.8, wall: r.pick([...WALLS, '#d8533c', '#4f8fc0', '#e0b040']), tiles: r.next() > 0.6 ? r.pick(['#6f9fdc', '#7fbf9a', '#e8c060']) : undefined, rows: h > 3.2 ? 3 : 2, balcony: r.next() > 0.4, trim: '#e8e0d0', seed: row * 11 + i + (s > 0 ? 70 : 0), lit: r.next() > 0.5 }), [x, bank(x, z) - 0.05, z], -s * 0.7); }
  p.put(P.ironArch(17), [0, 0.8, -14], 0, 1.05); p.sea(-0.12, '#34588c', '#e59a78', -60, 14, 0.25);
  for (const [z, sp, o] of [[4, 0.35, 0], [-4.5, 0.28, 3]] as const) p.mover(P.rabelo(), (m, t) => { m.position.set(Math.sin(t * sp * 0.4 + o) * 1.6, -0.12 + Math.sin(t * 1.3 + o) * 0.06, z); m.rotation.set(Math.sin(t + o) * 0.03, 0.25 + o, Math.sin(t * 1.1) * 0.04); m.scale.setScalar(1.15); });
  p.mover(tram(), (m, t) => { m.position.set(((t * 1.1) % 34) - 17, 8.2, -13.9); m.scale.setScalar(1.25); m.rotation.y = -0.28; });
  p.clouds(6, 14, -45, 9, '#ffe2cc', '#d99aa8'); p.birds(6, 9, -2); p.put(P.laundry(3, 31), [-6.3, 5.4, 5.2], 0.7); p.put(P.laundry(3, 32), [6.6, 5.2, 4.2], -0.7);
  p.cam.pos.set(0, 5.6, 22); p.cam.look.set(0, 4.7, 0);
  return p.finish();
}

function minho(): Place {
  const p = new Place(mood('#fff2cc', '#a4cdf0', '#6f8a4a', '#fffbe6', '#cfe8f7', 30, 110, [-0.4, 0.8, 0.5], 1.12), { top: '#2f86de', mid: '#8cc8f5', low: '#dff2fb', at: [0.3, 0.32], size: 0.04 });
  const r = new Rng(2);
  p.put(P.hills(80, 44, (x, z) => Math.max(0, -z - 5) * 0.2 + Math.max(0, Math.abs(x) - 8) * 0.16 + (z < -4 ? noise(x * 0.17, z * 0.17) * 5.2 : 0), (x, z) => (Math.abs(x) < 8.4 && z > -6 ? cobble('#cfc6b6', '#ece4d4')(x, z) : mix('#4f9a3c', '#a5d455', noise(x * 0.35, z * 0.35, 3) * 0.7 + 0.3 * (Math.sin(z * 3.6) * 0.5 + 0.5))), 70, 40), [0, 0, -6]);
  p.put(P.church(), [0, 0.2, -7.6], 0, 1.35);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) p.put(P.house({ w: 2.3, h: 2.2 + r.next(), d: 2, wall: r.pick(['#fffaf0', '#f1e6d2', '#d8cfc0']), trim: '#a9a49b', band: i % 2 ? '#a9a49b' : undefined, balcony: i % 2 === 0, seed: i + (s > 0 ? 20 : 0) }), [s * (7.4 + (i % 2) * 0.7), 0.1, 4.6 - i * 3.4], -s * 0.75); for (let i = 0; i < 9; i++) p.put(P.tree(i % 3 ? 'round' : 'pine', i + (s > 0 ? 30 : 0)), [s * (11 + r.next() * 11), 1.2 + r.next(), -4 - r.next() * 12], 0, 1.2 + r.next() * 0.6); }
  // Festival arches with bulbs
  for (const z of [5.4, 1.2, -3]) { for (const s of [-1, 1]) p.ground.add(cyl(0.06, 0.08, 5.4, 8), '#ffffff', { at: [s * 4.6, 2.7, z] }); for (let q = 0; q < 3; q++) { const pts: V3[] = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * PI; pts.push([Math.cos(a) * (4.6 - q * 0.42), 5.2 + Math.sin(a) * (1.9 - q * 0.3), z]); } p.ground.add(tube(pts, 0.035, 30, 5), '#e8edf5'); pts.forEach((v, i) => p.ground.add(ball(0.095, 8), ['#ff2e3a', '#ffd21f', '#1fbf5c', '#2f7bff', '#ff7ac0'][(i + q) % 5]!, { at: v, glow: 0.8 })); } }
  p.put(P.garland(9, 0.9, 2), [0, 5.0, 3.4]);
  const giant = (c: string, h: string) => { const k = new Kit(); k.add(warp(cyl(0.3, 0.7, 2.3, 16), () => 0), c, { at: [0, 1.15, 0], rough: 0.7, sway: 0.02 }); k.add(ball(0.55, 20), '#f2b48c', { at: [0, 2.75, 0] }); k.add(ball(0.12, 10), '#e8604a', { at: [0, 2.72, 0.55] }); for (const s of [-1, 1]) { k.add(ball(0.08, 10), '#1b1420', { at: [s * 0.2, 2.86, 0.48] }); k.add(ball(0.1, 8), '#ff6a5a', { at: [s * 0.32, 2.62, 0.42], scale: [1, 0.8, 0.4] }); } k.add(warp(ball(0.6, 16), (q) => { q.y = Math.max(q.y, -0.05); }), h, { at: [0, 2.9, -0.06] }); return k.done(); };
  [[-5.2, 2.4, '#d7263d', '#3a2a1c'], [5.1, 2.8, '#1f5fc4', '#e0a14a'], [6.3, 6.4, '#1b8a4b', '#23262f'], [-6.4, 6.6, '#f5b81c', '#8a4312']].forEach(([x, z, c, h], i) => p.mover(giant(c as string, h as string), (m, t) => { m.position.set((x as number) + Math.sin(t * 0.9 + i) * 0.35, Math.abs(Math.sin(t * 3.2 + i)) * 0.12, z as number); m.rotation.y = Math.sin(t * 1.6 + i) * 0.7; }));
  p.clouds(8, 14, -44, 4); p.drift(60, '#ff8fb8', 0.12, 0.6, 0.35, 1);
  p.cam.pos.set(0, 4.6, 21); p.cam.look.set(0, 4.3, 0);
  return p.finish();
}

function nazare(): Place {
  const p = new Place(mood('#f4f3ea', '#8fc0e2', '#6f7f8a', '#e9fbff', '#b9dcec', 26, 120, [0.5, 0.72, 0.5], 1.08), { top: '#2f7cb8', mid: '#86c0de', low: '#dceff2', at: [0.35, 0.25], size: 0.04 });
  p.put(P.hills(60, 14, (x, z) => 0.1 + Math.max(0, z - 2) * 0.05 + noise(x, z) * 0.12, (x, z) => mix('#e8cf9a', '#fbe9c0', noise(x * 2, z * 2)), 50, 14), [0, 0, 6]);
  p.put(P.cliff(12, 7, 9, 3, '#b98a56', '#e6c48e', '#7fae58'), [-14.5, -0.5, -8]); p.put(P.lighthouse(), [-11.4, 6.6, -5.6], 0.2, 1.05);
  p.sea(0.0, '#0e5f8c', '#4fc0c8', -90, 1.6, 0.9);
  // The wave: a curling sheet that breathes and creeps, never quite falling.
  const w = 30, wave = warp(new THREE.PlaneGeometry(w, 9, 80, 34), (q) => {
    const v = (q.y + 4.5) / 9, e = Math.exp(-(((q.x + 3) / (q.x < -3 ? 9 : 12)) ** 2)), a = -PI / 2 + v * 4.1, R = 3.9 * e; // up the back of a barrel and over the top
    q.z = -Math.cos(a) * R * 0.95 + (a > PI / 2 ? 0.7 * e : 0); q.y = (Math.sin(a) + 1) * R * (a > PI / 2 ? 0.98 : 1) - 0.4;
  });
  const wg = new Kit().add(wave, (q) => { const f = q.y / 7.6, n = noise(q.x * 1.6, q.y * 1.6, q.z); return q.z > 0.25 && f > 0.45 ? mix('#ffffff', '#bfe9ee', n) : f > 0.86 ? mix('#e9fbfb', '#8fd8dc', n) : mix(mix('#0a4f7c', '#22a8b4', f * 1.25).getStyle(), '#c8f4ee', Math.max(0, Math.sin(q.x * 2.6 + q.y * 0.9 + n * 3) * 0.6 - 0.3)); }, { rough: 0.12, sway: 0.07 });
  for (let i = 0; i < 46; i++) { const x = -13 + i * 0.58, e = Math.exp(-(((x + 3) / (x < -3 ? 9 : 12)) ** 2)); wg.add(ball(0.55 + noise(i, 3) * 0.6 * e, 9), mix('#ffffff', '#cfeff2', noise(i, 7)), { at: [x, 0.1, 1.2 + noise(i, 1) * 1.6], rough: 1, sway: 0.1 }); }
  p.mover(wg.done(), (m, t) => { m.position.set(4.6 + Math.sin(t * 0.17) * 0.8, -0.2 + Math.sin(t * 0.55) * 0.2, -13); m.scale.set(0.95, 1.12 + Math.sin(t * 0.55) * 0.05, 1); });
  const surfer = new Kit().add(ball(0.42, 14), '#ffd23a', { scale: [2.1, 0.12, 0.5] }).add(cyl(0.12, 0.16, 0.6, 8), '#16161c', { at: [0, 0.35, 0] }).add(ball(0.15, 10), '#e5ac7c', { at: [0.05, 0.78, 0] }).add(box(0.8, 0.1, 0.1, 0.04), '#16161c', { at: [0, 0.55, 0], rot: [0, 0, 0.2] }).done();
  p.mover(surfer, (m, t) => { const q = Math.sin(t * 0.33); m.position.set(4.6 + q * 4.4, 2.3 + Math.cos(t * 0.66) * 0.8, -14.4); m.rotation.set(0.2, 0, 0.45 * Math.cos(t * 0.33)); });
  [['#1f5fc4', '#ffd23a', -6.3, 3.6, 0.5], ['#d7263d', '#ffffff', 6.7, 3.4, -0.5], ['#1b8a4b', '#ff9a3c', 9.8, 5.2, -0.9], ['#f5b81c', '#d7263d', -9.4, 5.4, 0.8]].forEach(([a, b, x, z, y]) => p.put(P.boat(a as string, b as string, true), [x as number, 0.15, z as number], y as number, 1.5));
  // Racks of drying fish
  for (const s of [-1, 1]) for (let q = 0; q < 2; q++) { const x = s * (5.4 + q * 2.6), z = 7.2 - q * 0.8, k = new Kit(); for (const e of [-0.9, 0.9]) k.add(cyl(0.035, 0.035, 1.1, 6), '#8a5a34', { at: [e, 0.55, 0] }); k.add(box(2.0, 0.05, 0.9, 0.01, 1), '#a87b4a', { at: [0, 1.05, 0], rot: [0.5, 0, 0] }); for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) k.add(ball(0.11, 8), '#cfe0ee', { at: [-0.84 + i * 0.21, 1.02 + j * 0.2, 0.18 - j * 0.38], scale: [0.6, 1.5, 0.3], rot: [0.5, 0, 0.2], metal: 0.3 }); p.put(k.done(), [x, 0.2, z], -s * 0.3); }
  p.put(P.umbrella('#1f5fc4', '#ffffff'), [-3.9, 0.2, 7.4], 0, 1.05); p.put(P.umbrella('#d7263d', '#ffffff'), [11.6, 0.2, 2.8], 0, 1.3); for (let i = 0; i < 6; i++) p.put(P.house({ w: 1.7, h: 1.6, d: 1.6, wall: '#fffdf6', roof: '#d9653b', rows: 1, band: i % 2 ? '#1f6fd0' : '#f0b62a', seed: i }), [-18 + i * 1.75, 6.5 + noise(i, 1) * 0.3, -10 - (i % 2) * 1.5], 0.1, 0.9);
  p.clouds(8, 13, -50, 14, '#f7fbff', '#a9c4d8', 0.3); p.birds(9, 7.5, 0); p.drift(70, '#ffffff', 0.09, 0.2, 1.6, 0.9);
  p.cam.pos.set(0, 4.4, 21); p.cam.look.set(0, 4.1, 0);
  return p.finish();
}

function serra(): Place {
  const p = new Place(mood('#cfd8ff', '#5f78c0', '#59405c', '#cfe0ff', '#7f93cc', 22, 90, [-0.5, 0.7, 0.55], 0.88), { top: '#141c4a', mid: '#3a4f9a', low: '#e39a86', sun: '#f3ecff', at: [0.24, 0.27], size: 0.05, stars: 1.5 });
  const r = new Rng(4), snow = (x: number, z: number, h: number) => (h > 5 + noise(x, z) * 2 && noise(x * 0.9, z * 0.9, 2) > 0.42 ? '#5f6880' : mix('#cfdcf5', '#ffffff', noise(x * 1.4, z * 1.4)));
  p.put(P.hills(90, 50, (x, z) => 0.2 * noise(x, z) + Math.max(0, Math.abs(x) - 6) * 0.17 + (z < -8 ? (-z - 8) * 0.75 * (0.45 + noise(x * 0.16, z * 0.12, 5)) : 0), snow, 90, 50), [0, 0, -8]);
  const S = ['#8f8a86', '#7d7874', '#a39c92'];
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const x = s * (6.2 + (i % 2) * 2.7), z = 4.2 - i * 2.7, y = Math.max(0, Math.abs(x) - 6) * 0.17; p.put(P.house({ w: 2.3, h: 1.9 + r.next() * 0.8, d: 2, wall: r.pick(S), roof: '#eaf1ff', trim: '#5e4632', rows: 1 + (i % 2), seed: i + (s > 0 ? 9 : 0), lit: true, chimney: true }), [x, y, z], -s * 0.6); } for (let i = 0; i < 12; i++) { const x = s * (8 + r.next() * 12), z = -3 - r.next() * 10; p.put(P.tree('fir', i + (s > 0 ? 50 : 0), true), [x, Math.max(0, Math.abs(x) - 6) * 0.17 + (z < -8 ? (-z - 8) * 0.4 : 0), z], 0, 1.1 + r.next() * 0.9); } }
  const fire = new Kit(); for (let i = 0; i < 6; i++) fire.add(cyl(0.09, 0.09, 1.3, 7), '#6b4226', { at: [0, 0.2, 0], rot: [PI / 2 - 0.25, (i / 6) * PI * 2, 0] }); p.put(fire.done(), [-4.4, 0.15, 6.4]);
  for (let i = 0; i < 5; i++) p.mover(new Kit().add(cone(0.28, 1.1, 8), i % 2 ? '#ffb02e' : '#ff6a1c', { at: [0, 0.5, 0], glow: 1.2 }).done(), (m, t) => { m.position.set(-4.4 + Math.sin(i * 2) * 0.22, 0.25, 6.4 + Math.cos(i * 2.4) * 0.18); const q = 0.75 + 0.35 * Math.sin(t * 9 + i * 2); m.scale.set(1, q, 1); m.rotation.z = Math.sin(t * 7 + i) * 0.12; });
  for (let i = 0; i < 7; i++) { const x0 = 3.6 + (i % 4) * 0.95, z0 = 6.8 - ((i * 5) % 7) * 0.45; p.mover(P.sheep(), (m, t) => { m.position.set(x0 + Math.sin(t * 0.13 + i) * 0.5, 0.15 + Math.max(0, Math.sin(t * 2.2 + i * 1.9)) * 0.07, z0); m.rotation.y = Math.sin(t * 0.2 + i * 2) * 0.9; m.scale.setScalar(1.05); }); }
  p.drift(260, '#ffffff', 0.12, 1.1, 0.35, 1.1); p.put(P.garland(9, 0.7, 1, true), [0, 5.6, 2.8]);
  p.cam.pos.set(0, 4.2, 21); p.cam.look.set(0, 4.0, 0);
  return p.finish();
}

function alentejo(): Place {
  const p = new Place(mood('#fff0b8', '#9fc8ea', '#b08a3c', '#fff7d8', '#fbe6b0', 30, 130, [0.35, 0.85, 0.4], 1.18), { top: '#2f8fe0', mid: '#8fcdf2', low: '#fdf0c4', sun: '#fff6cc', at: [0.16, 0.32], size: 0.06 });
  const r = new Rng(6), h = (x: number, z: number) => noise(x * 0.11 + 3, z * 0.11, 1) * 2.6 * Math.min(1, Math.max(0, (Math.hypot(x, z * 0.7) - 6) / 12));
  p.put(P.hills(110, 60, (x, z) => h(x, z - 14), (x, z) => (noise(x * 0.1, z * 0.1, 9) > 0.62 ? mix('#c8d060', '#8fb048', noise(x, z)) : mix('#e8b83c', '#ffe08a', 0.5 + 0.5 * Math.sin(z * 3.1 + noise(x * 0.4, z * 0.4) * 5))), 100, 60), [0, 0, -14]);
  p.put(P.house({ w: 5, h: 2.1, d: 2.6, wall: '#ffffff', roof: '#cf6a3a', band: '#1f6fd0', rows: 1, cols: 4, seed: 1, chimney: true, door: '#1f6fd0' }), [-8.4, 0.15, 1.2], 0.5, 1.1); p.put(P.house({ w: 3.2, h: 1.7, d: 2.2, wall: '#ffffff', roof: '#cf6a3a', band: '#f0b62a', rows: 1, cols: 3, seed: 2 }), [9.4, 0.3, -1.4], -0.5, 1.1);
  const wm = P.windmill(); p.put(wm.body, [8.0, 1.3, -9], -0.2, 1.6); p.mover(wm.sails, (m, t) => { m.position.set(7.75, 1.3 + 3.1, -7.4); m.rotation.set(0, -0.2, t * 0.22); m.scale.setScalar(1.55); });
  for (const [x, z, s] of [[-5.4, 5.4, 1.35], [6.2, 5.6, 1.45], [-13, -6, 1.6], [14, -7, 1.7], [-4, -15, 1.4], [3.4, -18, 1.4], [-18, -14, 1.7], [18, -16, 1.7], [11.5, 3.6, 1.35], [-12.4, 5, 1.4]] as const) p.put(P.tree('cork', Math.abs(x * 3) | 0), [x, h(x, z - 0) * 0.8, z], x, s);
  p.ground.add(cyl(0.09, 0.12, 6.4, 8), '#8d7a66', { at: [-3.6, 3.2, -1.6], rough: 0.9 }); p.ground.add(box(1.7, 0.1, 0.1, 0.02, 1), '#8d7a66', { at: [-3.6, 5.9, -1.6] }); p.mover(P.stork(), (m, t) => { m.position.set(-3.6, 6.4, -1.6); m.rotation.set(0, Math.sin(t * 0.3) * 0.6, Math.sin(t * 9) * 0.03 * Math.max(0, Math.sin(t * 0.7))); m.scale.setScalar(1.35); });
  for (let i = 0; i < 9; i++) p.ground.add(warp(cyl(0.55, 0.55, 0.9, 18), () => 0), (q) => mix('#d9a02c', '#ffe08a', noise(q.x * 9, q.y * 9)), { at: [r.pick([-1, 1]) * (4.4 + r.next() * 8), 0.75, 1 - r.next() * 9], rot: [PI / 2, 0, r.next() * 3], rough: 0.95 });
  const sleeper = new Kit().add(box(1.5, 0.12, 0.55, 0.03), '#8a5a34', { at: [0, 0.5, 0] }).add(ball(0.32, 14), '#2b2b30', { at: [-0.1, 0.78, 0], scale: [1.6, 0.8, 0.9] }).add(ball(0.2, 14), '#cf8f5e', { at: [0.62, 0.82, 0] }).add(cyl(0.38, 0.38, 0.04, 20), '#26262c', { at: [0.7, 0.98, 0], rot: [0, 0, -0.5] }).add(ball(0.18, 12), '#26262c', { at: [0.76, 1.02, 0] }).done();
  p.mover(sleeper, (m, t) => { m.position.set(5.3, 0.2, 7.0); m.rotation.y = -0.3; m.scale.set(1, 1 + Math.sin(t * 1.1) * 0.03, 1); });
  p.clouds(3, 14, -60, 21, '#ffffff', '#e8dcc0', 0.02); p.drift(50, '#ffe9a0', 0.09, -0.12, 0.2, 1.2); p.birds(3, 10, -6, '#33303a');
  p.cam.pos.set(0, 4.4, 21); p.cam.look.set(0, 4.1, 0);
  return p.finish();
}

function algarve(): Place {
  const p = new Place(mood('#fff4d2', '#9fdcf2', '#c98a5a', '#fffbe8', '#d2f2f7', 32, 130, [-0.35, 0.82, 0.5], 1.18), { top: '#1f8fe4', mid: '#7fd0f5', low: '#e6fafa', sun: '#fffbe0', at: [-0.27, 0.34], size: 0.05 });
  p.put(P.hills(60, 13, (x, z) => 0.05 + Math.max(0, z) * 0.05 + noise(x, z) * 0.1, (x, z) => (z < -5.4 ? '#c9a46a' : mix('#f0d49a', '#fff0c8', noise(x * 2, z * 2))), 50, 14), [0, 0, 6.5]);
  p.sea(0.0, '#0a8fb8', '#6fe6d8', -100, 1.6, 0.7); const A = '#c8702c', B = '#f7b865', T = '#8fae4c';
  p.put(P.cliff(9, 8, 10, 1, A, B, T), [-13, -0.4, -5]); p.put(P.cliff(5, 5.4, 6, 5, A, B, T), [-7.4, -0.4, -8]); p.put(P.cliff(10, 9, 9, 8, A, B, T), [14, -0.4, -7]); p.put(P.cliff(2.6, 6, 3, 12, A, B, T), [4.9, -0.5, -11]); p.put(P.cliff(2.4, 6, 3, 14, A, B, T), [9.2, -0.5, -11]); p.put(P.cliff(7.2, 2.2, 3.2, 15, A, B, T), [7.1, 4.4, -11]); p.put(P.cliff(1.8, 3.4, 1.8, 18, A, B, T), [-1.8, -0.4, -16]); p.put(P.cliff(1.4, 4.6, 1.5, 19, A, B, T), [0.6, -0.4, -20]);
  const c = [['#ff3b5c', '#ffffff'], ['#ffd21f', '#ff8a1c'], ['#1f8bff', '#ffffff'], ['#1fbf5c', '#ffffff'], ['#ff7ac0', '#ffe27a']]; [[-5.0, 5.6], [-7.7, 3.4], [-10.6, 5.2], [5.1, 5.0], [8.0, 3.2], [10.9, 5.0], [-4.2, 8.4], [4.3, 8.3]].forEach(([x, z], i) => { p.put(P.umbrella(...(c[i % 5] as [string, string])), [x!, 0.25, z!], i, 1.2); p.ground.add(box(0.8, 0.04, 1.7, 0.01, 1), (q) => (Math.sin(q.z * 14) > 0 ? c[(i + 2) % 5]![0]! : '#ffffff'), { at: [x! + 0.9, 0.34, z! + 0.3], rot: [0, 0.2 - i * 0.1, 0], rough: 0.9 }); });
  p.ground.add(ball(0.34, 14), '#ff6a52', { at: [6.1, 0.55, 5.3], scale: [1.9, 0.75, 0.9] }).add(ball(0.22, 14), '#ff6a52', { at: [6.85, 0.62, 5.3] }).add(cyl(0.3, 0.3, 0.03, 18), '#f7ecd2', { at: [7.0, 0.72, 5.3], rot: [0, 0, -0.7] });
  p.mover(new Kit().add(new THREE.SphereGeometry(0.42, 20, 14), (q) => ['#ff3b5c', '#ffffff', '#1f8bff', '#ffffff', '#ffd21f', '#ffffff'][Math.floor(((Math.atan2(q.z, q.x) + PI) / (2 * PI)) * 5.99)]!, { rough: 0.1, face: true }).done(), (m, t) => { m.position.set(-2.6 + Math.sin(t * 0.7) * 1.2, 0.7 + Math.abs(Math.sin(t * 2.2)) * 1.4, 7.6); m.rotation.set(t * 2, 0, t * 1.4); });
  p.mover(P.boat('#ffffff', '#1f8bff'), (m, t) => { m.position.set(-3.6 + Math.sin(t * 0.12) * 2, 0.05 + Math.sin(t * 1.4) * 0.07, -5.5); m.rotation.set(Math.sin(t) * 0.05, 0.4, Math.sin(t * 1.2) * 0.05); m.scale.setScalar(1.35); });
  for (const [x, y, z] of [[-14, 7.4, -3], [-11, 7.5, -5], [12, 8.4, -5], [15.5, 8.4, -4], [-8, 4.8, -8]] as const) p.put(P.tree(x > 0 ? 'palm' : 'pine', Math.abs(x)), [x, y, z], 0, 1.2); p.put(P.house({ w: 2.8, h: 1.8, d: 2, wall: '#ffffff', roof: '#e07a3c', band: '#18a0a8', rows: 1, cols: 3, seed: 3 }), [13.4, 8.3, -8], -0.3, 1.1);
  p.clouds(4, 15, -60, 31, '#ffffff', '#d5eef5'); p.birds(6, 8, 0);
  p.cam.pos.set(0, 4.8, 21); p.cam.look.set(0, 4.2, 0);
  return p.finish();
}

function ilhas(): Place {
  const p = new Place(mood('#f2f7e6', '#a4c8dc', '#4f7a4a', '#effff4', '#cfe2e6', 18, 84, [0.45, 0.75, 0.55], 1.05), { top: '#5f9fc4', mid: '#a9d0dc', low: '#eef6ee', at: [-0.2, 0.25], size: 0.05 });
  const r = new Rng(12), H = (x: number, z: number) => { const d = Math.hypot(x * 0.75, z + 12); const rim = 5.6 * Math.exp(-(((d - 13) / 4.2) ** 2)) * (z < -6 ? 1 : 0.25); return rim * (0.7 + noise(x * 0.3, z * 0.3) * 0.7) + Math.max(0, Math.abs(x) - 7) * 0.12; };
  p.put(P.hills(90, 50, (x, z) => H(x, z - 8), (x, z, h) => (h < 0.12 && z < -2 ? '#7a8f5a' : mix('#3f9a3c', '#a9dc56', noise(x * 0.4, z * 0.4) * 0.8 + 0.2 * (Math.sin(x * 2.2) * 0.5 + 0.5))), 90, 60), [0, 0, -8]);
  const lake = (x: number, w: number, c1: string, c2: string) => { const g = new THREE.CircleGeometry(1, 32).rotateX(-PI / 2); p.ground.add(g, (q) => mix(c1, c2, Math.hypot(q.x, q.z)), { at: [x, 0.6, -10.5], scale: [w, 1, 4], rough: 0.02 }); }; lake(-3.6, 4.4, '#1f8f7a', '#5fd0a0'); lake(4.4, 4.2, '#1f6fc4', '#7fc4f2'); p.ground.add(box(1.0, 0.25, 8, 0.1, 2), '#8fc85a', { at: [0.5, 0.66, -10.5] });
  for (const [x, z, a, l] of [[-7.6, 3.4, 0.5, 6], [7.8, 3.2, -0.5, 6], [-5.3, 7.2, 0.2, 4], [5.4, 7.2, -0.2, 4], [-11, -1.5, 0.7, 6], [11.4, -1.6, -0.7, 6]] as const) p.put(P.hydrangeas(l, Math.abs(x * 9) | 0), [x, H(x, z) + 0.05, z], a, 1.15);
  for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = s * (5.4 + r.next() * 5), z = 4.6 - i * 1.2; p.mover(P.cow(), (m, t) => { m.position.set(x + Math.sin(t * 0.08 + i) * 0.6, H(x, z) + 0.05, z); m.rotation.set(0, Math.sin(t * 0.11 + i * 2) * 1.2 + (s > 0 ? PI : 0), 0); m.scale.setScalar(1.2); }); }
  p.put(P.house({ w: 2.6, h: 1.9, d: 2, wall: '#ffffff', roof: '#c8502e', trim: '#3a3f46', rows: 1, cols: 3, band: '#3a3f46', seed: 5 }), [-10.6, 0.7, -4.6], 0.6, 1.15); p.put(P.church(), [10.6, 0.8, -6.4], -0.5, 0.72);
  { const k = new Kit(); k.add(new THREE.ConeGeometry(9, 9, 40, 10), (q) => (q.y > 2.6 ? mix('#d8e4e8', '#ffffff', noise(q.x, q.y)) : mix('#3f6f4a', '#7a8f7a', noise(q.x, q.y, q.z) * 0.7 + (q.y + 4) * 0.05)), { rough: 0.95 }); p.put(k.done(), [9, 3.5, -44], 0, 1.25); }
  for (let i = 0; i < 14; i++) p.put(P.tree(i % 4 === 0 ? 'palm' : 'round', i), [(i % 2 ? 1 : -1) * (9 + r.next() * 11), 1 + r.next(), -3 - r.next() * 5], 0, 1.1 + r.next() * 0.5);
  for (let i = 0; i < 7; i++) { const y = 0.9 + (i % 3) * 1.7, z = -7 + i * 1.5; p.mover(P.cloud(i + 60, '#ffffff', '#e3eef2'), (m, t) => { m.position.set(((i * 11 + t * 0.35 * (i % 2 ? 1 : -1) + 400) % 44) - 22, y, z); m.scale.set(1.9, 0.5, 0.8); }); }
  p.clouds(7, 12, -40, 51, '#ffffff', '#c4d8e0', 0.25); p.birds(4, 8, -2); p.drift(60, '#ffffff', 0.08, 0.5, 0.9, 0.9);
  p.cam.pos.set(0, 4.6, 21); p.cam.look.set(0, 4.2, 0);
  return p.finish();
}
export const PLACES = [lisboa, porto, minho, nazare, serra, alentejo, algarve, ilhas];
