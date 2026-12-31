import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Rng } from '../core/rng';

/** A modelling kit: put coloured primitives together and get one mesh out. No files are ever loaded. */
export type Paint = string | THREE.Color | ((p: THREE.Vector3, n: THREE.Vector3) => THREE.Color | string);
export interface Put {
  at?: [number, number, number]; rot?: [number, number, number]; scale?: number | [number, number, number];
  rough?: number; metal?: number; glow?: number; sway?: number;
  /** Paint each triangle in one colour, for stripes and checks with clean edges. */
  face?: boolean;
}
const cache = new Map<string, THREE.Color>();
export function hex(c: string): THREE.Color { let k = cache.get(c); if (!k) { k = new THREE.Color(c); cache.set(c, k); } return k; }
export const mix = (a: string, b: string, t: number) => hex(a).clone().lerp(hex(b), Math.min(1, Math.max(0, t)));

const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3();

const C1 = new THREE.Vector3(), C2 = new THREE.Vector3();
function centre(p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) { const a = i - (i % 3); return V.fromBufferAttribute(p, a).add(C1.fromBufferAttribute(p, a + 1)).add(C2.fromBufferAttribute(p, a + 2)).multiplyScalar(1 / 3); }

export class Kit {
  parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, paint: Paint, o: Put = {}): this {
    let geo = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    const n = geo.attributes.position!.count;
    const col = new Float32Array(n * 3), mat = new Float32Array(n * 3);
    const pos = geo.attributes.position!, nor = geo.attributes.normal!;
    const fixed = typeof paint === 'string' ? hex(paint) : paint instanceof THREE.Color ? paint : null;
    for (let i = 0; i < n; i++) {
      let c = fixed;
      if (!c) { const r = (paint as (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color | string)(o.face ? centre(pos, i) : V.fromBufferAttribute(pos, i), N.fromBufferAttribute(nor, i)); c = typeof r === 'string' ? hex(r) : r; }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      mat[i * 3] = o.rough ?? 0.25; mat[i * 3 + 1] = o.metal ?? 0; mat[i * 3 + 2] = o.sway ? -o.sway : (o.glow ?? 0);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('mat', new THREE.BufferAttribute(mat, 3));
    const s = o.scale ?? 1;
    geo.applyMatrix4(new THREE.Matrix4().compose(P.set(...(o.at ?? [0, 0, 0])), Q.setFromEuler(E.set(...(o.rot ?? [0, 0, 0]))), typeof s === 'number' ? S.setScalar(s) : S.set(...s)));
    if (typeof s !== 'number' && s[0] * s[1] * s[2] < 0) geo = flip(geo);
    this.parts.push(geo);
    return this;
  }
  /** Add another finished kit as a part. */
  join(g: THREE.BufferGeometry, o: Put = {}): this {
    let c = g.index ? g.toNonIndexed() : g.clone();
    const s = o.scale ?? 1;
    c.applyMatrix4(new THREE.Matrix4().compose(P.set(...(o.at ?? [0, 0, 0])), Q.setFromEuler(E.set(...(o.rot ?? [0, 0, 0]))), typeof s === 'number' ? S.setScalar(s) : S.set(...s)));
    if (typeof s !== 'number' && s[0] * s[1] * s[2] < 0) c = flip(c);
    this.parts.push(c);
    return this;
  }
  done(o: Put = {}): THREE.BufferGeometry {
    const g = mergeGeometries(this.parts)!;
    const s = o.scale ?? 1;
    g.applyMatrix4(new THREE.Matrix4().compose(P.set(...(o.at ?? [0, 0, 0])), Q.setFromEuler(E.set(...(o.rot ?? [0, 0, 0]))), typeof s === 'number' ? S.setScalar(s) : S.set(...s)));
    g.computeBoundingSphere();
    return g;
  }
}
function flip(g: THREE.BufferGeometry) {
  for (const k of Object.keys(g.attributes)) {
    const a = g.attributes[k]!, n = a.itemSize, r = a.array as Float32Array;
    for (let t = 0; t < a.count; t += 3) for (let c = 0; c < n; c++) { const i = (t + 1) * n + c, j = (t + 2) * n + c, v = r[i]!; r[i] = r[j]!; r[j] = v; }
  }
  return g;
}

export const ball = (r = 1, seg = 16, h = Math.max(6, (seg * 0.7) | 0)) => new THREE.SphereGeometry(r, seg, h);
export const box = (x: number, y: number, z: number, r = 0.04, seg = 2) => new RoundedBoxGeometry(x, y, z, seg, Math.min(r, x / 2, y / 2, z / 2) * 0.999);
export const cyl = (a: number, b: number, h: number, seg = 16) => new THREE.CylinderGeometry(a, b, h, seg);
export const cone = (r: number, h: number, seg = 16) => new THREE.ConeGeometry(r, h, seg);
export const ring = (r: number, t: number, seg = 24, tube = 8, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, tube, seg, arc);
export const lathe = (pts: [number, number][], seg = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
export const disc = (r: number, seg = 24) => new THREE.CircleGeometry(r, seg);

/** A soft pillow-like shape from an outline. */
export function puff(shape: THREE.Shape, depth: number, bevel: number, seg = 5, curve = 10): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: curve });
  g.translate(0, 0, -depth / 2);
  return smooth(g);
}
/** Smooth normals across an extrusion, which otherwise shows every bevel step. */
export function smooth(g: THREE.BufferGeometry, limit = 0.45): THREE.BufferGeometry {
  if (g.index) g = g.toNonIndexed();
  const pos = g.attributes.position!, n = pos.count, fn: THREE.Vector3[] = [], map = new Map<string, number[]>();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    fn.push(b.clone().sub(a).cross(c.clone().sub(a)));
    for (let k = 0; k < 3; k++) {
      const key = `${Math.round(pos.getX(i + k) * 2e3)},${Math.round(pos.getY(i + k) * 2e3)},${Math.round(pos.getZ(i + k) * 2e3)}`;
      const l = map.get(key); if (l) l.push(i / 3); else map.set(key, [i / 3]);
    }
  }
  const out = new Float32Array(n * 3), s = new THREE.Vector3(), u = fn.map((f) => f.clone().normalize());
  for (let i = 0; i < n; i++) {
    const f = (i / 3) | 0;
    const l = map.get(`${Math.round(pos.getX(i) * 2e3)},${Math.round(pos.getY(i) * 2e3)},${Math.round(pos.getZ(i) * 2e3)}`)!;
    s.set(0, 0, 0);
    for (const j of l) if (u[j]!.dot(u[f]!) > limit) s.add(fn[j]!);
    s.normalize();
    out.set([s.x, s.y, s.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}
export function tube(pts: [number, number, number][], r: number, seg = 24, sides = 6, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, sides, closed);
}
/** Push each point of a geometry around and rebuild its normals. */
export function warp(g: THREE.BufferGeometry, f: (p: THREE.Vector3) => void): THREE.BufferGeometry {
  const pos = g.attributes.position!;
  for (let i = 0; i < pos.count; i++) { V.fromBufferAttribute(pos, i); f(V); pos.setXYZ(i, V.x, V.y, V.z); }
  if (g.index) { g.computeVertexNormals(); return g; }
  return smooth(g, -1);
}
/** Cheap value noise, for painted variation. */
export function noise(x: number, y: number, z = 0): number {
  const h = (a: number, b: number, c: number) => { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = (t: number) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(l(h(X, Y, Z), h(X + 1, Y, Z), u), l(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), l(l(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), l(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w);
}
export const kitRng = (s: number) => new Rng(s);
