import * as THREE from 'three';
import { hex, mix } from './kit';

/** The outline of the playable cells as closed loops, outer ones anticlockwise and holes clockwise (y up). */
export function outline(w: number, h: number, on: (x: number, y: number) => boolean): [number, number][][] {
  const next = new Map<string, [number, number][]>();
  const add = (a: [number, number], b: [number, number]) => { const k = `${a}`; const l = next.get(k); if (l) l.push(b); else next.set(k, [b]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y)) continue;
    const X = x - w / 2, Y = h / 2 - y; // top-left corner of the cell
    if (!on(x, y + 1)) add([X, Y - 1], [X + 1, Y - 1]);
    if (!on(x + 1, y)) add([X + 1, Y - 1], [X + 1, Y]);
    if (!on(x, y - 1)) add([X + 1, Y], [X, Y]);
    if (!on(x - 1, y)) add([X, Y], [X, Y - 1]);
  }
  const loops: [number, number][][] = [];
  while (next.size) {
    const start = next.keys().next().value as string;
    let cur = start.split(',').map(Number) as [number, number], dir: [number, number] | null = null;
    const loop: [number, number][] = [];
    for (;;) {
      const k = `${cur}`, l = next.get(k);
      if (!l) break;
      let pick = 0;
      if (l.length > 1 && dir) { const d = dir; pick = l.findIndex((b) => d[0] * (b[1] - cur[1]) - d[1] * (b[0] - cur[0]) > 0); if (pick < 0) pick = 0; }
      const b = l.splice(pick, 1)[0]!; if (!l.length) next.delete(k);
      const nd: [number, number] = [b[0] - cur[0], b[1] - cur[1]];
      if (!dir || nd[0] !== dir[0] || nd[1] !== dir[1]) loop.push(cur);
      dir = nd; cur = b;
    }
    if (loop.length > 2) {
      const a = loop[loop.length - 1]!, b = loop[0]!, c = loop[1]!;
      if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) === 0) loop.shift();
      loops.push(loop);
    }
  }
  return loops;
}

/** Push a loop outwards by `d` and round its corners. */
export function rounded(loop: [number, number][], d: number, r: number, seg = 6): THREE.Vector2[] {
  const n = loop.length, off: THREE.Vector2[] = [], out: THREE.Vector2[] = [];
  const dir = (i: number) => { const a = loop[(i + n) % n]!, b = loop[(i + 1 + n) % n]!; return new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize(); };
  for (let i = 0; i < n; i++) { const p = dir(i - 1), q = dir(i); off.push(new THREE.Vector2(loop[i]![0] + (p.y + q.y) * d, loop[i]![1] - (p.x + q.x) * d)); }
  for (let i = 0; i < n; i++) {
    const p = dir(i - 1), q = dir(i), c = off[i]!;
    const a = c.clone().addScaledVector(p, -r), b = c.clone().addScaledVector(q, r);
    for (let k = 0; k <= seg; k++) { const t = k / seg; out.push(new THREE.Vector2((1 - t) ** 2 * a.x + 2 * t * (1 - t) * c.x + t * t * b.x, (1 - t) ** 2 * a.y + 2 * t * (1 - t) * c.y + t * t * b.y)); }
  }
  return out;
}

/** Manueline rope: a tube whose strands twist along the way. */
export function rope(loop: THREE.Vector2[], r: number, z: number, dark: string, light: string): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [], step = 0.085;
  const m = loop.length;
  for (let i = 0; i < m; i++) { const a = loop[i]!, b = loop[(i + 1) % m]!, l = a.distanceTo(b), k = Math.max(1, Math.round(l / step)); for (let j = 0; j < k; j++) pts.push(a.clone().lerp(b, j / k)); }
  const n = pts.length, S = 9, pos: number[] = [], nor: number[] = [], col: number[] = [], mat: number[] = [], ix: number[] = [];
  let len = 0; for (let i = 0; i < n; i++) len += pts[i]!.distanceTo(pts[(i + 1) % n]!);
  const turns = Math.round(len / 0.52);
  let s = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n]!, b = pts[(i + 1) % n]!, t = b.clone().sub(a).normalize(), nx = t.y, ny = -t.x;
    const tw = (s / len) * turns * Math.PI * 2; s += pts[i]!.distanceTo(pts[(i + 1) % n]!);
    for (let j = 0; j < S; j++) {
      const an = (j / S) * Math.PI * 2, ph = 1.5 * an + tw * 1.5, ridge = Math.abs(Math.sin(ph)), rr = r * (0.74 + 0.36 * Math.sqrt(ridge));
      const slope = Math.cos(ph) * Math.sign(Math.sin(ph)) * 0.55;
      const c = Math.cos(an), si = Math.sin(an);
      pos.push(pts[i]!.x + nx * c * rr, pts[i]!.y + ny * c * rr, z + si * rr);
      const v = new THREE.Vector3(nx * c - t.x * slope, ny * c - t.y * slope, si).normalize();
      nor.push(v.x, v.y, v.z);
      const k = mix(dark, light, ridge * 1.15); col.push(k.r, k.g, k.b); mat.push(0.2, 0.35, 0);
      const i2 = ((i + 1) % n) * S, j2 = (j + 1) % S; ix.push(i * S + j, i2 + j, i2 + j2, i * S + j, i2 + j2, i * S + j2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('mat', new THREE.Float32BufferAttribute(mat, 3)); g.setIndex(ix);
  return g;
}

/** The slab the cells are set in. */
export function slab(loops: [number, number][][], d: number, depth: number, color: string): THREE.BufferGeometry {
  const area = (l: [number, number][]) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  const outer = loops.filter((l) => area(l) > 0), holes = loops.filter((l) => area(l) <= 0);
  const shapes = outer.map((l) => new THREE.Shape(rounded(l, d, 0.32)));
  for (const s of shapes) { const box = new THREE.Box2().setFromPoints(s.getPoints()); for (const h of holes) if (box.containsPoint(new THREE.Vector2(...h[0]!))) s.holes.push(new THREE.Path(rounded(h, d, 0.2))); }
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -depth - 0.2);
  const n = g.attributes.position!.count, c = hex(color), col = new Float32Array(n * 3), mat = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); mat.set([0.3, 0, 0], i * 3); }
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('mat', new THREE.BufferAttribute(mat, 3));
  return g;
}
