import * as THREE from 'three';
import type { Piece, SimEvent, Special } from '../sim/types';
import type { Sim } from '../sim/sim';
import { Fx } from './fx';
import { outline, rope, rounded, slab } from './frame';
import * as M from './pieces';
import { hex, ring } from './kit';
import { Kit } from './kit';
import { tileTexture, TILE_STYLES } from './azulejo';
import { BOARD_MOOD, clock, toyMaterial } from './toy';
import type { Rect, Stage } from './stage';

export const COLOR_KEYS = ['nata', 'sardine', 'heart', 'basil', 'grapes', 'coffee'] as const;
export const COLOR_HEX = ['#ffd23a', '#58b6ff', '#ff4a5c', '#5fe85a', '#c77bff', '#fff0d8'];
const CAP = 100;

/** Every model, made once. */
export function makeModels(): Record<string, THREE.BufferGeometry> {
  return {
    nata: M.nata(), sardine: M.sardine(), heart: M.heart(), basil: M.basil(), grapes: M.grapes(), coffee: M.coffee(),
    tram: M.tram(), drum: M.drum(), gull: M.gull(), rooster: M.rooster(), gullBody: M.gullBody().done({ scale: 0.9 }), gullWing: M.gullWing(),
    crate1: M.crate(1), crate2: M.crate(2), crate3: M.crate(3), paper: M.paper(), car: M.car(), roaster: M.roaster(), chestnut: M.chestnut(),
    careto: M.careto(), cod: M.cod(), net: M.net(), fog: M.fogPuff(),
    chevron: (() => { const s = new THREE.Shape(); s.moveTo(-0.05, 0.09); s.lineTo(0.05, 0); s.lineTo(-0.05, -0.09); s.lineTo(-0.0, -0.09); s.lineTo(0.1, 0); s.lineTo(0, 0.09); return new Kit().add(M_puff(s), '#fff3b0', { glow: 0.8 }).done(); })(),
    cursor: new Kit().add(squareRing(), '#ffd84a', { glow: 0.5, metal: 0.3 }).done(),
    slipper: M_slipper(), spoon: M_spoon(),
  };
}
const M_puff = (s: THREE.Shape) => new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 });
function squareRing() {
  const p: THREE.Vector3[] = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r = 0.5 / Math.pow(Math.abs(Math.cos(a)) ** 6 + Math.abs(Math.sin(a)) ** 6, 1 / 6); p.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.02)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 96, 0.034, 6, true);
}
function M_slipper() {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.bezierCurveTo(-0.52, 0.2, -0.2, 0.2, 0.05, 0.19); s.bezierCurveTo(0.3, 0.27, 0.55, 0.2, 0.55, 0); s.bezierCurveTo(0.55, -0.2, 0.3, -0.24, 0.05, -0.17); s.bezierCurveTo(-0.2, -0.18, -0.52, -0.2, -0.5, 0);
  const k = new Kit().add(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), '#c98a4a', { rough: 0.6 });
  k.add(ring(0.235, 0.1, 18, 8, Math.PI), '#e23a7a', { at: [0.2, 0, 0.1], rot: [Math.PI / 2, Math.PI / 2, 0], scale: [1, 1, 1.5], rough: 0.5 });
  k.add(new THREE.SphereGeometry(0.09, 10, 8), '#ffd6e6', { at: [0.2, 0, 0.44], rough: 0.9 });
  return k.done();
}
function M_spoon() {
  const k = new Kit().add(new THREE.CapsuleGeometry(0.05, 0.9, 4, 10), '#c98a4a', { at: [0, -0.35, 0], rough: 0.5 });
  k.add(new THREE.SphereGeometry(0.2, 16, 12), '#d99c5a', { at: [0, 0.28, 0], scale: [1, 1.35, 0.42], rough: 0.45 });
  k.add(new THREE.SphereGeometry(0.15, 14, 10), '#b3783a', { at: [0, 0.28, 0.05], scale: [1, 1.35, 0.3], rough: 0.6 });
  return k.done();
}

class Pool {
  mesh: THREE.InstancedMesh;
  fx: THREE.InstancedBufferAttribute;
  n = 0;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, cap = CAP) {
    const g = geo.clone();
    this.fx = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iFx', this.fx);
    this.mesh = new THREE.InstancedMesh(g, mat, cap);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
  }
}

/** Light ribbons between two points: rooster calls, tram wires, slipper trails. */
class Ribbons {
  mesh: THREE.Mesh; private n = 0; private a: THREE.InstancedBufferAttribute[];
  constructor(private max = 72) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1, 14, 1);
    g.index = p.index; g.attributes.position = p.attributes.position!;
    this.a = [4, 4, 4].map((s) => new THREE.InstancedBufferAttribute(new Float32Array(max * s), s));
    ['iA', 'iB', 'iC'].forEach((k, i) => g.setAttribute(k, this.a[i]!));
    this.a[2]!.array.fill(-1e6);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: clock }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 iA, iB, iC; varying vec2 vP; varying vec3 vC; varying float vK; uniform float uTime;
        // iA: from xy, to xy. iB: rgb, life. iC: birth, width, wiggle, z
        void main(){ float t = uTime - iC.x; vK = t / iB.w; vC = iB.rgb; vP = position.xy + 0.5;
          if (t < 0.0 || vK > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          vec2 d = iA.zw - iA.xy, n = normalize(vec2(-d.y, d.x) + 1e-5); float u = vP.x;
          vec2 p = iA.xy + d * u; float j = sin(u * 3.1416); p += n * (sin(u * 23.0 + uTime * 40.0 + iA.x * 9.0) + sin(u * 41.0 - uTime * 55.0)) * 0.5 * iC.z * j;
          p += n * position.y * iC.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, iC.w, 1.0); }`,
      fragmentShader: `varying vec2 vP; varying vec3 vC; varying float vK; void main(){ float y = abs(vP.y - 0.5) * 2.0; float a = exp(-y * y * 7.0), core = exp(-y * y * 70.0); float f = (1.0 - vK) * smoothstep(0.0, 0.06, vP.x) * smoothstep(1.0, 0.94, vP.x); gl_FragColor = vec4(vC * a * 0.75 + core * 0.55, a * f * 0.8); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 55;
  }
  add(x0: number, y0: number, x1: number, y1: number, c: string, life: number, width: number, wiggle: number, z = 0.8, delay = 0) {
    const i = this.n++ % this.max, k = hex(c);
    this.a[0]!.setXYZW(i, x0, y0, x1, y1); this.a[1]!.setXYZW(i, k.r, k.g, k.b, life); this.a[2]!.setXYZW(i, clock.value + delay, width, wiggle, z);
    for (const a of this.a) a.needsUpdate = true;
  }
}

/** Scores that rise from the board, from one small sheet of digits. */
class Numbers {
  mesh: THREE.Mesh; private n = 0; private a: THREE.InstancedBufferAttribute[]; private wid: number[] = [];
  static CH = '0123456789+×';
  constructor(private max = 240) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const c = cv.getContext('2d')!;
    c.font = '84px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    [...Numbers.CH].forEach((ch, i) => { const x = (i + 0.5) * (1024 / 12); c.lineWidth = 18; c.strokeStyle = '#000'; c.strokeText(ch, x, 68); c.fillStyle = '#fff'; c.fillText(ch, x, 68); this.wid.push((c.measureText(ch).width + 5) / 85); });
    const tex = new THREE.CanvasTexture(cv);
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1.5);
    g.index = p.index; g.attributes.position = p.attributes.position!; g.attributes.uv = p.attributes.uv!;
    this.a = [4, 4].map((s) => new THREE.InstancedBufferAttribute(new Float32Array(max * s), s)); g.setAttribute('iA', this.a[0]!); g.setAttribute('iB', this.a[1]!); this.a[0]!.array.fill(-1e6);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, uTime: clock }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: `attribute vec4 iA, iB; varying vec2 vU; varying vec3 vC; varying float vA; uniform float uTime;
        void main(){ float t = uTime - iA.w; vC = iB.rgb; vU = vec2((floor(iB.w) + uv.x) / 12.0, uv.y); vA = 1.0 - smoothstep(0.6, 0.95, t);
          if (t < 0.0 || t > 0.95) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          float size = fract(iB.w) * 2.0, pop = t < 0.12 ? t / 0.12 * 1.3 : 1.3 - 0.3 * smoothstep(0.12, 0.22, t);
          vec3 p = vec3(iA.x, iA.y + 0.9 * (1.0 - exp(-t * 2.6)), 1.4); vec4 mv = modelViewMatrix * vec4(p, 1.0); mv.x += (iA.z + position.x) * size * pop; mv.y += position.y * size * pop; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'uniform sampler2D t; varying vec2 vU; varying vec3 vC; varying float vA; void main(){ vec4 k = texture2D(t, vU); if (k.a < 0.02) discard; gl_FragColor = vec4(mix(vC * 0.1 + vec3(0.02, 0.02, 0.07), vC, k.r), k.a * vA); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 70;
  }
  add(x: number, y: number, v: number, color: string, size: number) {
    const s = String(v), ids = [...s].map((c) => Numbers.CH.indexOf(c)), W = ids.reduce((q, i) => q + this.wid[i]!, 0), c = hex(color); let o = -W / 2;
    for (const id of ids) { const i = this.n++ % this.max, w = this.wid[id]!; this.a[0]!.setXYZW(i, x, y, o + w / 2, clock.value); this.a[1]!.setXYZW(i, c.r * 1.15, c.g * 1.15, c.b * 1.15, id + Math.min(0.49, size / 2)); o += w; }
    this.a[0]!.needsUpdate = this.a[1]!.needsUpdate = true;
  }
}

interface Look { s: number; v: number; r: number; rv: number; age: number; shake: number }
interface Actor { t: number; life: number; draw: (t: number, k: number) => void; end?: () => void }

const ease = (t: number) => t * t * (3 - 2 * t);
const back = (t: number) => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

/** Draws one game: the frame, the cells, the pieces, and everything that flies, rolls or bursts. */
export class BoardView {
  group = new THREE.Group();
  fx = new Fx();
  nums!: Numbers;
  ribbons = new Ribbons();
  sel = -1;
  cursor = -1;
  hint: [number, number] | null = null;
  drag: { i: number; dx: number; dy: number } | null = null;
  aim = -1; // booster target
  trauma = 0;
  calm = false; // reduced motion
  /** Where goal pieces fly to, in page coordinates. Set by the interface. */
  goalAt: (goal: number) => { x: number; y: number } | null = () => null;
  onGoal: (goal: number, left: number) => void = () => {};
  rect: Rect = { x: 0, y: 0, w: 100, h: 100 };
  dim = 1;
  private dimTo = 1;
  private sim!: Sim;
  private mat = toyMaterial(BOARD_MOOD);
  private ghost = toyMaterial(BOARD_MOOD, { transparent: true });
  private pools: Record<string, Pool> = {};
  private looks = new Map<number, Look>();
  private actors: Actor[] = [];
  private frameGroup = new THREE.Group();
  private cells!: THREE.InstancedMesh;
  private cellMat: THREE.ShaderMaterial;
  private cellState!: THREE.InstancedBufferAttribute;
  private shown: Float32Array = new Float32Array();
  private shadows: THREE.InstancedMesh;
  private nShadow = 0;
  private intro = 0;
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private p = new THREE.Vector3(); private s = new THREE.Vector3();
  private sprayT = 0;

  constructor(private stage: Stage, readonly models: Record<string, THREE.BufferGeometry>) {
    for (const [k, g] of Object.entries(models)) {
      const pool = new Pool(g, k === 'fog' ? this.ghost : this.mat);
      if (k === 'fog') pool.mesh.renderOrder = 8;
      this.pools[k] = pool; this.group.add(pool.mesh);
    }
    this.cellMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: null }, uDim: { value: 1 }, uTime: clock, uMix: { value: 0.2 }, uDeep: { value: new THREE.Color('#1d3f86') }, L: { value: BOARD_MOOD.keyDir } },
      vertexShader: `attribute vec4 iS; varying vec2 vP; varying vec4 vS; varying float vR; void main(){ vP = position.xy; vS = iS;
        float f = clamp(iS.y, 0.0, 1.0), an = f * 3.14159; vec3 p = position; float lift = sin(an); vR = cos(an); p.x *= max(0.06, abs(cos(an))); p *= 1.0 + 0.12 * lift; p.z += 0.4 * lift;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D t; uniform float uDim, uMix, uTime; uniform vec3 uDeep, L; varying vec2 vP; varying vec4 vS; varying float vR;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        // iS: layers left, flip 0..1, seed, highlight
        void main(){ vec2 q = abs(vP) - 0.395; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.08; if (d > 0.0) discard;
          float bev = smoothstep(-0.055, 0.0, d); vec2 g = normalize(vP + 1e-4) * step(-0.055, d); if (max(q.x, q.y) > -0.02) g = q.x > q.y ? vec2(sign(vP.x), 0.0) : vec2(0.0, sign(vP.y));
          float layer = vR > 0.0 ? vS.x : vS.x - 1.0; vec3 az = texture2D(t, vP + 0.5).rgb; vec3 c; float up = 1.0;
          if (uMix < 0.5) { c = mix(uDeep, uDeep * (0.62 + az * 0.75), 0.5); up = -0.75; }
          else if (layer < 0.5) { c = mix(az, vec3(0.34, 0.5, 0.82), 0.34) * 0.98; }
          else { float k = n(vP * 5.0 + vS.z * 17.0) * 0.6 + n(vP * 14.0 + vS.z * 5.0) * 0.4;
            c = mix(vec3(0.27, 0.13, 0.075), vec3(0.43, 0.235, 0.145), k);
            float cr = abs(n(vP * 3.2 + vS.z * 31.0) - 0.5); c *= mix(0.42, 1.0, smoothstep(0.0, 0.035, cr));
            if (layer > 1.5) { float gr = n(vP * 7.0 + 9.0 + vS.z * 13.0); c = mix(vec3(0.17, 0.18, 0.2) * (0.75 + k * 0.6), c * 0.6, smoothstep(0.62, 0.66, gr) * 0.6); c = mix(c, vec3(0.1, 0.2, 0.06) * (0.7 + k), smoothstep(0.66, 0.7, n(vP * 4.0 + vS.z * 7.0)) ); } }
          if (uMix > 0.5 && layer > 1.5) c = mix(c, vec3(0.78, 0.74, 0.66), smoothstep(-0.13, -0.09, d) * 0.85);
          float li = dot(normalize(vec3(g * bev * up, 1.0)), L); c *= 0.62 + 0.62 * li; c += pow(max(li, 0.0), 24.0) * bev * 0.4 * step(0.0, up);
          c += vec3(0.5, 0.42, 0.2) * vS.w; gl_FragColor = vec4(c * uDim, 1.0); }`,
    });
    const sh = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; varying float a; attribute float iA; void main(){ v = position.xy * 2.0; a = iA; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; varying float a; void main(){ float r = dot(v, v); gl_FragColor = vec4(0.01, 0.02, 0.09, a * smoothstep(1.0, 0.1, r)); }' });
    const sg = new THREE.PlaneGeometry(1, 1); sg.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(160), 1).setUsage(THREE.DynamicDrawUsage));
    this.shadows = new THREE.InstancedMesh(sg, sh, 160); this.shadows.frustumCulled = false; this.shadows.renderOrder = 1;
    this.group.add(this.shadows, this.fx.group, this.ribbons.mesh, this.frameGroup);
    stage.board.add(this.group);
  }
  ready() { this.nums = new Numbers(); this.group.add(this.nums.mesh); }

  // ---------------------------------------------------------------- building

  build(sim: Sim, style: number) {
    this.sim = sim; this.looks.clear(); this.actors = []; this.sel = this.cursor = this.aim = -1; this.hint = this.drag = null; this.intro = 0; this.trauma = 0; this.dimTo = 1;
    for (const c of this.frameGroup.children) (c as THREE.Mesh).geometry.dispose();
    this.frameGroup.clear();
    if (this.cells) { this.group.remove(this.cells); this.cells.geometry.dispose(); }
    const loops = outline(sim.w, sim.h, (x, y) => sim.inside(x, y) && !!sim.playable[sim.idx(x, y)]);
    const base = new THREE.Mesh(slab(loops, 0.1, 0.3, '#16316e'), this.mat); this.frameGroup.add(base);
    for (const l of loops) this.frameGroup.add(new THREE.Mesh(rope(rounded(l, 0.115, 0.34), 0.105, 0.02, '#a4640c', '#ffd766'), this.mat));
    const n = sim.playable.reduce((a, b) => a + b, 0);
    const g = new THREE.PlaneGeometry(1, 1);
    this.cellState = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iS', this.cellState);
    this.cells = new THREE.InstancedMesh(g, this.cellMat, n); this.cells.frustumCulled = false;
    const tiled = this.tiled = sim.goals.some((q) => q.kind === 'tile') || sim.tile.some((t) => t > 0);
    this.cellMat.uniforms.t!.value?.dispose?.();
    this.cellMat.uniforms.t!.value = tileTexture(style);
    this.cellMat.uniforms.uMix!.value = tiled ? 1 : 0;
    this.cellMat.uniforms.uDeep!.value.set(TILE_STYLES[style % 8]!.motif === 4 ? '#26437c' : '#1f4590');
    this.shown = new Float32Array(sim.grid.length * 2);
    let k = 0;
    for (let i = 0; i < sim.grid.length; i++) { this.shown[i * 2] = sim.tile[i]!; if (!sim.playable[i]) continue; this.cells.setMatrixAt(k++, this.m4.makeTranslation(this.X(i % sim.w), this.Y((i / sim.w) | 0), -0.1)); }
    this.group.add(this.cells);
    this.fit();
  }

  X(x: number) { return x - (this.sim.w - 1) / 2; }
  Y(y: number) { return (this.sim.h - 1) / 2 - y; }
  private cx(i: number) { return this.X(i % this.sim.w); }
  private cy(i: number) { return this.Y((i / this.sim.w) | 0); }

  /** Put the board inside its rectangle of the page. */
  fit(rect = this.rect) {
    this.rect = rect;
    if (!this.sim) return;
    const { stage } = this, cam = stage.boardCam, W = this.sim.w + 0.62, H = this.sim.h + 0.62;
    const perPx = Math.max(W / rect.w, H / rect.h); // world units per pixel
    const dist = (perPx * stage.h) / (2 * Math.tan((cam.fov * Math.PI) / 360));
    this.camPos.set(0, -dist * 0.055, dist);
    const cx = rect.x + rect.w / 2 - stage.w / 2, cy = rect.y + rect.h / 2 - stage.h / 2;
    cam.setViewOffset(stage.w, stage.h, -cx, -cy, stage.w, stage.h);
    cam.near = dist * 0.4; cam.far = dist * 1.6; cam.updateProjectionMatrix();
  }
  private camPos = new THREE.Vector3(0, 0, 20);

  /** Page position to cell, or -1. */
  pick(px: number, py: number): number {
    const v = this.unproject(px, py, 0.1), x = Math.round(v.x + (this.sim.w - 1) / 2), y = Math.round((this.sim.h - 1) / 2 - v.y);
    return this.sim.inside(x, y) && this.sim.playable[this.sim.idx(x, y)] ? this.sim.idx(x, y) : -1;
  }
  unproject(px: number, py: number, z: number): THREE.Vector3 {
    const c = this.stage.boardCam, v = new THREE.Vector3((px / this.stage.w) * 2 - 1, 1 - (py / this.stage.h) * 2, 0.5).unproject(c).sub(c.position);
    return v.multiplyScalar((z - c.position.z) / v.z).add(c.position);
  }
  /** Cell to page position. */
  toPage(i: number): { x: number; y: number } {
    const v = new THREE.Vector3(this.cx(i), this.cy(i), 0.2).project(this.stage.boardCam);
    return { x: (v.x * 0.5 + 0.5) * this.stage.w, y: (0.5 - v.y * 0.5) * this.stage.h };
  }
  private wave(i: number, power: number) { if (this.calm) return; const p = this.toPage(i); this.stage.wave(p.x / this.stage.w, 1 - p.y / this.stage.h, power); }
  shake(n: number) { if (!this.calm) this.trauma = Math.min(1, this.trauma + n); }

  // ---------------------------------------------------------------- what happened

  on(e: SimEvent) {
    const { fx } = this;
    switch (e.k) {
      case 'match': {
        let x = 0, y = 0; for (const i of e.cells) { x += this.cx(i); y += this.cy(i); }
        x /= e.cells.length; y /= e.cells.length;
        this.nums.add(x, y, e.score, COLOR_HEX[e.color]!, Math.min(0.92, 0.42 + e.chain * 0.05 + e.cells.length * 0.03));
        if (e.made) { fx.glow(this.cx(e.at), this.cy(e.at), COLOR_HEX[e.color]!, 2.4, 0.35); }
        if (e.chain > 2) this.shake(0.04 * e.chain);
        break;
      }
      case 'die': this.dying.set(e.id, e.to); if (e.color >= 0 && e.to < 0) fx.pop(e.color, this.X(e.x), this.Y(e.y), e.cause === 'match' ? 1 : 0.75, e.cause === 'match' ? 0.05 : 0); break;
      case 'made': { const x = this.cx(e.at), y = this.cy(e.at); fx.ring(x, y, '#fff2b0', 1.8, 0.4, 0.1); fx.stars(x, y, '#ffe27a', 9, 4, 0.34); break; }
      case 'land': { const l = this.looks.get(e.id); if (l) { l.v = -Math.min(9, 2 + e.v * 24); l.rv += (Math.random() - 0.5) * 2; } if (e.v > 0.2 && Math.random() < 0.3) fx.smoke(this.X(e.x), this.Y(e.y) - 0.42, '#c9d8ff', 1, 0.7, 0.24, 0.35); break; }
      case 'swap': for (const i of [e.a, e.b]) { const p = this.sim.grid[i]; const l = p && this.looks.get(p.id); if (l && !e.ok) l.rv += 7; } break;
      case 'tram': this.tramRun(e.at, e.dir, e.wide); break;
      case 'drum': {
        const x = this.cx(e.at), y = this.cy(e.at), big = e.r > 2;
        fx.ring(x, y, '#ffb347', e.r * 2.6, 0.5); fx.ring(x, y, '#ffffff', e.r * 2, 0.38, 0.04); fx.glow(x, y, '#ff9a3a', e.r * 3.4, 0.35, 0.8);
        fx.burst(x, y, ['#e4162b', '#fff3df', '#0b8a46', '#ffd24a'], big ? 60 : 26, big ? 11 : 8, [0.22, 0.1, 0.05]); fx.stars(x, y, '#ffcf6a', big ? 40 : 18, big ? 12 : 8, 0.45); fx.smoke(x, y, '#ffe3bd', big ? 14 : 7, 4, 1.1);
        this.shake(big ? 0.95 : 0.5); this.wave(e.at, big ? 2 : 1.1); if (big) this.punch(0.16, '#ffe9c4'); this.duck(0.5, big ? 0.7 : 0.35);
        break;
      }
      case 'gull': this.gullFly(e.from, e.to, e.ticks / 60, e.carry); break;
      case 'gullHit': { const x = this.cx(e.at), y = this.cy(e.at); fx.feathers(x, y, 7); fx.ring(x, y, '#ffffff', 1.6, 0.3); this.shake(0.12); break; }
      case 'rooster': { const x = this.cx(e.at), y = this.cy(e.at); fx.glow(x, y, '#ffd84a', 5, e.ticks / 60, 0.2); fx.ring(x, y, '#ffd84a', 4, 0.5); this.duck(0.42, e.ticks / 60 + 0.1); this.shake(0.2); break; }
      case 'beam': {
        const x = this.cx(e.from), y = this.cy(e.from), X = this.cx(e.at), Y = this.cy(e.at);
        this.ribbons.add(x, y + 0.3, X, Y, ['#ffd84a', '#ff5a6a', '#7dff8a', '#6ac0ff'][e.id % 4]!, 0.5, 0.42, 0.22); fx.glow(X, Y, '#ffe27a', 1.5, 0.3, 0.6); fx.stars(X, Y, '#fff0b0', 4, 2.5, 0.28, 0.5); break;
      }
      case 'nova': this.punch(0.5, '#fff3cf'); this.shake(1); this.wave(e.at, 2.4); fx.ring(this.cx(e.at), this.cy(e.at), '#ffd84a', 16, 0.9, 0.25); fx.ring(this.cx(e.at), this.cy(e.at), '#ff5a6a', 13, 0.9, 0.4); this.duck(0.35, 1.2); fx.confetti(0, -2, 50, 11); break;
      case 'combo': fx.stars(this.cx(e.at), this.cy(e.at), '#ffffff', 16, 6, 0.45); this.punch(0.12, '#fff6d8'); break;
      case 'blockHit': this.blockHit(e); break;
      case 'tile': { const x = this.cx(e.at), y = this.cy(e.at); this.shown[e.at * 2 + 1] = 1e-3; fx.burst(x, y, ['#a5583a', '#c77a52', '#7a3f28'], 5, 3.5, [0.13, 0.11, 0.03]); if (!e.left) fx.stars(x, y, '#cfe4ff', 4, 2.6, 0.3); break; }
      case 'net': { const x = this.cx(e.at), y = this.cy(e.at); fx.burst(x, y, ['#d8f1e4', '#2f9c86', '#ff7a1f'], 10, 5, [0.2, 0.03, 0.03]); break; }
      case 'fog': { const x = this.cx(e.at), y = this.cy(e.at); fx.smoke(x, y, '#ffffff', 9, 2.6, 0.9, 1.1); break; }
      case 'cod': { const x = this.cx(e.at), y = this.cy(e.at); fx.ring(x, y, '#ffe9a8', 2.4, 0.45); fx.stars(x, y, '#ffe9a8', 14, 5, 0.4); break; }
      case 'goal': this.goalFly(e.goal, e.at, e.left, e.kind === 'color' ? COLOR_KEYS[e.color as 0]! : ({ crate: 'crate2', chestnut: 'chestnut', cod: 'cod', paper: 'paper', car: 'car', careto: 'careto', net: 'net', fog: 'fog', tile: '' } as Record<string, string>)[e.kind]!); break;
      case 'spread': { const x = this.cx(e.to), y = this.cy(e.to); fx.smoke(x, y, '#fff6e0', 5, 1.5, 0.5); fx.ring(x, y, '#ff6a6a', 1.6, 0.4); this.ribbons.add(this.cx(e.from), this.cy(e.from), x, y, '#ff8a7a', 0.35, 0.4, 0); break; }
      case 'hop': break;
      case 'delivery': for (const i of e.cells) { fx.smoke(this.cx(i), this.cy(i), '#e8c89a', 5, 2, 0.6); } this.shake(0.4); break;
      case 'party': { const x = this.cx(e.at), y = this.cy(e.at); this.ribbons.add(this.cx(e.at), 7, x, y, '#ffd84a', 0.4, 0.5, 0.05); fx.stars(x, y, '#ffe27a', 10, 5, 0.36); fx.ring(x, y, '#ffe27a', 2, 0.35); break; }
      case 'shuffle': for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.28; fx.sparks.add({ x: Math.cos(a) * 3, y: Math.sin(a) * 3, vx: -Math.sin(a) * 7, vy: Math.cos(a) * 7, drag: 2, color: hex('#bfe0ff'), size: 0.5, life: 0.7, shape: 5, glow: 0.6 }); } break;
    }
  }
  private punch(f: number, c: string) { if (this.calm) return; this.stage.flash = Math.max(this.stage.flash, f); this.stage.flashColor.set(c); }
  private duckT = 0;
  /** Lower the lights so that the bright things are the only thing to look at. */
  duck(to: number, sec: number) { this.dimTo = Math.min(this.dimTo, to); this.duckT = Math.max(this.duckT, sec); }

  private blockHit(e: Extract<SimEvent, { k: 'blockHit' }>) {
    const { fx } = this, o = e.size === 2 ? 0.5 : 0, x = this.cx(e.at) + o, y = this.cy(e.at) - o, l = this.looks.get(e.id);
    if (l) { l.shake = 1; l.v -= 4; }
    if (e.block === 'crate') { fx.burst(x, y, ['#d79a52', '#a86a2c', '#e0a862', '#6b3f1b'], e.hp ? 8 : 18, e.hp ? 4.5 : 7, [0.3, 0.08, 0.05]); if (!e.hp) fx.smoke(x, y, '#e8c89a', 4, 1.6, 0.6); }
    else if (e.block === 'paper') { for (let i = 0; i < 9; i++) fx.bits.add(x, y, 0.4, (Math.random() - 0.5) * 7, 2 + Math.random() * 4, Math.random() * 3, hex(i % 3 ? '#fbf5e2' : '#ffffff'), [0.26, 0.34, 0.012], 1.5, 3.5, 5 + Math.random() * 5); }
    else if (e.block === 'car') { fx.stars(x, y + 0.2, '#ffb02e', 8, 5, 0.4); if (!e.hp) this.carLeaves(x, y); else fx.smoke(x - 0.8, y - 0.5, '#dfe5f0', 3, 1, 0.5); }
    else if (e.block === 'roaster') { fx.smoke(x, y + 0.5, '#f2ede6', 5, 1.4, 0.8, 1.3); fx.stars(x, y - 0.2, '#ff9a3a', 9, 4.5, 0.3); }
    else if (e.block === 'careto') { fx.burst(x, y, ['#ff2e3a', '#ffd21f', '#1fbf5c', '#2f7bff'], 22, 7, [0.26, 0.07, 0.05]); fx.stars(x, y, '#ffe23a', 8, 5); }
  }

  // ---------------------------------------------------------------- things that travel

  private tramRun(at: number, dir: 'h' | 'v', wide: boolean) {
    const x = this.cx(at), y = this.cy(at), sc = wide ? 2.7 : 1.16, S = 30;
    const len = dir === 'h' ? this.sim.w : this.sim.h, c = dir === 'h' ? '#ffd84a' : '#ffb03a';
    if (dir === 'h') this.ribbons.add(this.X(-0.6), y, this.X(len - 0.4), y, c, 0.5, wide ? 5.5 : 1.7, 0.02, 0.1); else this.ribbons.add(x, this.Y(-0.6), x, this.Y(len - 0.4), c, 0.5, wide ? 5.5 : 1.7, 0.02, 0.1);
    this.shake(wide ? 0.6 : 0.26); this.duck(wide ? 0.55 : 0.75, 0.3);
    for (const s of [-1, 1]) {
      let last = 0;
      this.actors.push({ t: 0, life: (len + 9) / S, draw: (t) => {
        const d = Math.max(0, t - 0.015) * S * s, X = dir === 'h' ? x + d : x, Y = dir === 'v' ? y - d : y, b = Math.sin(t * 60) * 0.03;
        this.put('tram', X, Y + (dir === 'h' ? b : 0), 1.1, sc, sc, dir === 'h' ? 0 : -s * Math.PI / 2, 0, 0, 0.12, 0, 1);
        if (t - last > 0.016) { last = t; const n = wide ? 3 : 1; for (let k = 0; k < n; k++) { const o = (Math.random() - 0.5) * (wide ? 2.6 : 0.7); this.fx.sparks.add({ x: X - (dir === 'h' ? s * 0.4 : o), y: Y + (dir === 'v' ? s * 0.4 : o), vx: (Math.random() - 0.5) * 2 - (dir === 'h' ? s * 4 : 0), vy: (Math.random() - 0.5) * 2 + (dir === 'v' ? s * 4 : 0), drag: 3, color: hex(k % 2 ? '#fff2b0' : c), size: 0.35 + Math.random() * 0.25, life: 0.4, shape: 1, spin: 2, glow: 0.7 }); } }
      } });
    }
  }

  private gullFly(from: number, to: number, sec: number, carry: Special | null) {
    const x0 = this.cx(from), y0 = this.cy(from), x1 = this.cx(to), y1 = this.cy(to), side = Math.random() < 0.5 ? -1 : 1;
    const mx = (x0 + x1) / 2 + side * (1.6 + Math.random()), my = Math.max(y0, y1) + 2 + Math.random();
    let stolen = -1;
    const model = carry === 'drum' ? 'drum' : carry ? 'tram' : null;
    const bird = (x: number, y: number, z: number, vx: number, t: number, sc: number, tilt: number) => {
      const f = vx < 0 ? -1 : 1, fl = Math.sin(t * 34) * 0.85;
      this.put('gullBody', x, y, z, sc, sc, tilt * f, f < 0 ? Math.PI + 0.4 : -0.4);
      for (const s of [1, -1]) this.put('gullWing', x - f * 0.03, y + 0.08, z + s * 0.17 * sc * 0.9, sc * 0.95, sc * 0.95 * (0.45 + 0.75 * Math.abs(Math.cos(t * 17))), tilt * f + f * 0.35, f < 0 ? Math.PI + 0.4 : -0.4, s * (0.5 + fl));
    };
    this.actors.push({ t: 0, life: sec + 0.95, draw: (t) => {
      if (t < sec) {
        const k = t / sec, e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, q = 1 - e;
        const x = q * q * x0 + 2 * q * e * mx + e * e * x1, y = q * q * y0 + 2 * q * e * my + e * e * y1, up = Math.sin(k * Math.PI);
        const vx = 2 * q * (mx - x0) + 2 * e * (x1 - mx), vy = 2 * q * (my - y0) + 2 * e * (y1 - my);
        this.shadow(x + 0.3 * up, y - 0.9 * up, 1.1, 0.35);
        if (model) this.put(model, x, y - 0.75, 1.4 + up, 0.8, 0.8, Math.sin(t * 9) * 0.2);
        bird(x, y, 1.5 + up, vx, t, 1.15 + up * 0.55, Math.max(-0.7, Math.min(0.7, vy * 0.12)));
        const p = this.sim.grid[to]; if (p?.kind === 'gem') stolen = p.color;
      } else {
        const k = (t - sec) / 0.95, f = x1 > 0 ? 1 : -1, x = x1 + f * k * k * 9, y = y1 + k * 8 + k * k * 4;
        if (stolen >= 0) this.put(COLOR_KEYS[stolen as 0]!, x + f * 0.5, y - 0.25, 2.2, 0.55, 0.55, k * 3);
        bird(x, y, 2, f, t, 1.5, 0.5);
      }
    } });
  }

  private carLeaves(x: number, y: number) {
    this.actors.push({ t: 0, life: 1.1, draw: (t) => {
      const k = t < 0.18 ? -0.5 * Math.sin((t / 0.18) * Math.PI) : (t - 0.18) ** 2 * 16;
      const X = x + k, hop = Math.abs(Math.sin(t * 16)) * 0.09;
      this.put('car', X, y + hop, 1.6, 1.06, 1.06, t < 0.18 ? 0.06 : -0.05);
      if (Math.random() < 0.6) this.fx.smoke(X - 0.9, y - 0.5, '#e9eef8', 1, 1, 0.5);
    } });
  }

  private goalFly(goal: number, at: number, left: number, model: string) {
    const order = this.sim.orderIndex, tell = () => { if (this.sim.orderIndex === order) this.onGoal(goal, left); }; // a piece may land after the tavern has moved on to the next order
    const to = this.goalAt(goal), x0 = this.cx(at), y0 = this.cy(at);
    if (!to || !model) { tell(); return; }
    const big = model === 'car' || model === 'roaster', life = 0.62 + Math.random() * 0.14, a = Math.random() * 6.28;
    const end = this.unproject(to.x, to.y, 3), sx = x0 + Math.cos(a) * 0.7, sy = y0 + Math.sin(a) * 0.7 + 0.4;
    this.actors.push({ t: 0, life, draw: (_t, k) => {
      const p = Math.min(1, k / 0.32), e = Math.max(0, (k - 0.22) / 0.78) ** 2.1, bx = x0 + (sx - x0) * back(p), by = y0 + (sy - y0) * back(p);
      const x = bx + (end.x - bx) * e, y = by + (end.y - by) * e, sc = (1.12 - 0.62 * e) * (big ? 0.5 : 1);
      this.put(model, x, y, 1.6 + 1.4 * e, sc, sc, Math.sin(k * 5 + a) * 0.35, 0, 0, 0.1, 0.12);
      if (Math.random() < 0.35) this.fx.sparks.add({ x, y, z: 2, color: hex('#fff0b8'), size: 0.24, life: 0.35, shape: 1, glow: 0.5 });
    }, end: () => { tell(); this.fx.sparks.add({ x: end.x, y: end.y, z: 3, color: hex('#ffe9a0'), size: 0.9, grow: 1.6, life: 0.25, glow: 0.5 }); } });
  }

  /** Avó's tools: the spoon comes down, the slipper comes in from the side. Calls back at the moment of impact. */
  tool(kind: 'spoon' | 'slipper', i: number, hit: () => void) {
    const x = this.cx(i), y = this.cy(i);
    if (kind === 'spoon') this.actors.push({ t: 0, life: 0.3, draw: (_t, k) => { const e = k * k * k; this.put('spoon', x + 0.75, y - 0.5 + (1 - e) * 0.3, 2, 1.6, 1.6, 0.75 - 1.5 * (1 - e) + 0.35); }, end: () => { this.shake(0.35); this.wave(i, 0.6); this.fx.ring(x, y, '#ffe9b0', 2.2, 0.3); this.fx.stars(x, y, '#ffe9b0', 10, 6); hit(); } });
    else this.actors.push({ t: 0, life: 0.42, draw: (_t, k) => { const X = 9 + (x - 9) * k, Y = y - 3 * (1 - k) + Math.sin(k * Math.PI) * 3.4; this.put('slipper', X, Y, 2.4, 1.7, 1.7, k * 19); if (Math.random() < 0.8) this.fx.sparks.add({ x: X, y: Y, color: hex('#ff9cc7'), size: 0.5, life: 0.35, glow: 0.4 }); }, end: () => { this.shake(0.6); this.wave(i, 1); this.fx.stars(x, y, '#ff9cc7', 20, 8); this.ribbons.add(this.X(-0.6), y, this.X(this.sim.w - 0.4), y, '#ff9cc7', 0.4, 1.6, 0.03); this.ribbons.add(x, this.Y(-0.6), x, this.Y(this.sim.h - 0.4), '#ff9cc7', 0.4, 1.6, 0.03); hit(); } });
  }
  get flying() { return this.actors.length; }

  // ---------------------------------------------------------------- one picture

  private put(name: string, x: number, y: number, z: number, sx: number, sy: number, rz = 0, ry = 0, rx = 0, glow = 0, flash = 0, alpha = 1, gray = 0) {
    const p = this.pools[name]!; if (p.n >= CAP) return;
    this.m4.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(rx, ry, rz, 'ZYX')), this.s.set(sx, sy, (sx + sy) / 2));
    p.mesh.setMatrixAt(p.n, this.m4); p.fx.setXYZW(p.n, flash, glow, gray, alpha); p.n++;
  }
  private shadow(x: number, y: number, s: number, a: number) {
    if (this.nShadow >= 160) return;
    this.shadows.setMatrixAt(this.nShadow, this.m4.makeScale(s, s * 0.9, 1).setPosition(x, y, 0.0));
    (this.shadows.geometry.attributes.iA as THREE.InstancedBufferAttribute).setX(this.nShadow++, a);
  }

  update(dt: number, alpha: number) {
    const { sim, stage } = this; if (!sim) return;
    this.intro += dt;
    for (const k in this.pools) this.pools[k]!.n = 0;
    this.nShadow = 0;
    if ((this.duckT -= dt) <= 0) this.dimTo = 1;
    this.dim += (this.dimTo - this.dim) * Math.min(1, dt * (this.dimTo < this.dim ? 16 : 5));
    this.mat.uniforms.uDim!.value = 0.35 + 0.65 * this.dim; this.cellMat.uniforms.uDim!.value = this.dim; stage.worldDim = this.dim;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const sh = this.trauma ** 2, T = clock.value;
    const cam = stage.boardCam; cam.position.copy(this.camPos); cam.rotation.set(0, 0, 0);
    cam.lookAt(0, 0, 0);
    cam.position.x += Math.sin(T * 61) * 0.26 * sh; cam.position.y += Math.sin(T * 73 + 1) * 0.26 * sh; cam.rotation.z += Math.sin(T * 47) * 0.012 * sh;

    // pieces
    const seen = new Set<number>();
    for (let i = 0; i < sim.grid.length; i++) {
      const p = sim.grid[i];
      if (p && !seen.has(p.id)) { seen.add(p.id); this.piece(p, i, dt, alpha, T); }
      if (sim.net[i]) { this.put('net', this.cx(i), this.cy(i), 0.12, 1, 1, 0, 0, 0, 0, 0, 1); if (sim.net[i]! > 1) this.put('net', this.cx(i), this.cy(i), 0.22, 0.93, 0.93, Math.PI / 2); }
      if (sim.fog[i]) this.put('fog', this.cx(i) + Math.sin(T * 0.8 + i) * 0.04, this.cy(i) + Math.cos(T * 0.7 + i * 2) * 0.03, 0.2, 1.06 + Math.sin(T + i) * 0.03, 1.04, 0, 0, 0, 0, 0, 0.93);
    }
    for (const id of this.looks.keys()) if (!seen.has(id)) { this.looks.delete(id); this.dying.delete(id); }

    for (const i of [this.sel, this.cursor, this.aim]) if (i >= 0) { const s = 1.0 + Math.sin(T * 7) * 0.025; this.put('cursor', this.cx(i), this.cy(i), 0.45, s, s, 0, 0, 0, i === this.aim ? 0.8 : 0.3); }

    // cells
    const st = this.cellState; let k = 0;
    for (let i = 0; i < sim.grid.length; i++) {
      if (!sim.playable[i]) continue;
      let f = this.shown[i * 2 + 1]!;
      if (f > 0) { f += dt * 2.6; if (f >= 1) { this.shown[i * 2] = sim.tile[i]!; f = 0; } this.shown[i * 2 + 1] = f; }
      const lit = this.sel === i ? 0.35 : 0, exit = sim.exit[i] && sim.goals.some((g) => g.kind === 'cod') ? 0.16 + 0.12 * Math.sin(T * 4 + i) : 0;
      st.setXYZW(k++, this.shown[i * 2]!, f, ((i * 7919) % 97) / 97, lit + exit);
    }
    st.needsUpdate = true;

    for (const a of [...this.actors]) { a.t += dt; if (a.t >= a.life) { a.end?.(); this.actors.splice(this.actors.indexOf(a), 1); } else a.draw(a.t, a.t / a.life); }

    this.sprayT -= dt;
    if (this.sprayT < 0) { this.sprayT = 0.12; const sp = sim.grid.filter((p) => p?.special && p.state === 'idle'); const p = sp[(Math.random() * sp.length) | 0]; if (p) this.fx.sparks.add({ x: this.X(p.x) + (Math.random() - 0.5) * 0.8, y: this.Y(p.y) + (Math.random() - 0.5) * 0.8, vy: 0.5, color: hex('#ffeeb0'), size: 0.28, life: 0.6, shape: 1, spin: 2, glow: 0.4 }); }

    for (const key in this.pools) { const p = this.pools[key]!; p.mesh.count = p.n; p.mesh.visible = p.n > 0; if (p.n) { p.mesh.instanceMatrix.needsUpdate = true; p.fx.needsUpdate = true; } }
    this.shadows.count = this.nShadow; this.shadows.instanceMatrix.needsUpdate = true; this.shadows.geometry.attributes.iA!.needsUpdate = true;
  }

  private piece(p: Piece, i: number, dt: number, alpha: number, T: number) {
    let l = this.looks.get(p.id);
    if (!l) { l = { s: 0, v: 0, r: 0, rv: 0, age: 0, shake: 0 }; this.looks.set(p.id, l); }
    l.age += dt;
    // A stiff spring for squash and another for sway.
    const h = Math.min(dt, 0.033);
    l.v += (-420 * l.s - 19 * l.v) * h; l.s += l.v * h;
    l.rv += (-260 * l.r - 13 * l.rv) * h; l.r += l.rv * h;
    l.shake = Math.max(0, l.shake - dt * 3.2);
    let gx = p.lx + (p.x + p.ox - p.lx) * alpha, gy = p.ly + (p.y + p.oy - p.ly) * alpha;
    if (this.drag && this.drag.i === i && p.state === 'idle') { gx += this.drag.dx; gy += this.drag.dy; }
    if (this.hint && p.state === 'idle' && (i === this.hint[0] || i === this.hint[1])) { const o = this.hint[0] === i ? this.hint[1] : this.hint[0], w = Math.max(0, Math.sin(T * 5)) * 0.13; if (o !== i) { gx += ((o % this.sim.w) - p.x) * w; gy += (((o / this.sim.w) | 0) - p.y) * w; } l.r = Math.sin(T * 10) * 0.08; }
    const big = p.size === 2, o = big ? 0.5 : 0;
    let x = this.X(gx) + o, y = this.Y(gy) - o, z = 0.1, sx = (1 - l.s * 0.5) * 1.05, sy = (1 + l.s) * 1.05, rz = l.r, ry = 0, glow = 0, flash = 0, fade = 1;
    const speed = p.state === 'fall' ? p.vel : 0;
    sx -= speed * 0.22; sy += speed * 0.32;
    if (this.intro < 0.9) { const k = Math.min(1, Math.max(0, (this.intro - (p.x + p.y) * 0.022) / 0.42)); const b = k <= 0 ? 0 : back(k); sx *= b; sy *= b; }
    if (this.sel === i) { const w = 1.08 + Math.sin(T * 9) * 0.03; sx *= w; sy *= w; z = 0.4; ry = Math.sin(T * 4) * 0.35; }
    if (l.shake > 0) { x += Math.sin(T * 70) * 0.07 * l.shake; rz += Math.sin(T * 55) * 0.09 * l.shake; }
    if (p.held) { x += Math.sin(T * 60 + p.id) * 0.03; glow = 0.45 + 0.3 * Math.sin(T * 25); const w = 1.08; sx *= w; sy *= w; z = 0.3; }
    let name = '';
    if (p.kind === 'gem') name = COLOR_KEYS[p.color as 0]!;
    else if (p.kind === 'cod') { name = 'cod'; rz += Math.sin(T * 2 + p.id) * 0.07; }
    else if (p.special) {
      const pulse = 0.5 + 0.5 * Math.sin(T * 4.5 + p.id);
      glow = Math.max(glow, 0.06 + pulse * 0.16);
      name = p.special === 'tramH' || p.special === 'tramV' ? 'tram' : p.special;
      sx *= 1.02 + pulse * 0.03; sy *= 1.02 + pulse * 0.03;
      if (p.special === 'rooster') { rz += Math.sin(T * 3 + p.id) * 0.09; }
      if (p.special === 'gull') { y += Math.abs(Math.sin(T * 3.2 + p.id)) * 0.05; }
      if (p.special === 'tramV') { rz += Math.PI / 2; [sx, sy] = [sy * 0.9, sx * 0.9]; } else if (name === 'tram') { sx *= 0.9; sy *= 0.9; }
      if (name === 'tram' && p.state !== 'die') for (const s of [-1, 1]) { const d = 0.44 + pulse * 0.05, v = p.special === 'tramV'; this.put('chevron', x + (v ? 0 : s * d), y + (v ? s * d : 0), 0.62, 1.1, 1.1, v ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI, 0, 0, pulse * 0.7); }
      if (p.state === 'born') { const k = 1 - p.t / 12, b = back(Math.min(1, k)); sx *= b; sy *= b; flash = 1 - k; z = 0.5; rz += (1 - k) * 2; }
    } else if (p.block) {
      name = p.block === 'crate' ? `crate${Math.max(1, Math.min(3, p.hp))}` : p.block;
      if (p.block === 'car') { glow = 0; if (Math.sin(T * 7) > 0) { this.fx.sparks.add({ x: x - 0.76, y: y - 0.12, z: 0.7, color: hex('#ff9a1c'), size: 0.55, grow: 1, life: 0.03 }); this.fx.sparks.add({ x: x + 0.8, y: y - 0.12, z: 0.7, color: hex('#ff9a1c'), size: 0.55, grow: 1, life: 0.03 }); } y += Math.sin(T * 30) * 0.006; }
      if (p.block === 'careto') { rz += Math.sin(T * 4 + p.id) * 0.13; if (p.state === 'slide') { const k = Math.sin((p.t / p.dur) * Math.PI); y += k * 0.5; z = 0.6; sx *= 1 + k * 0.25; sy *= 1 + k * 0.25; } }
      if (p.block === 'roaster' && Math.random() < dt * 3) this.fx.smoke(x + (Math.random() - 0.5) * 0.8, y + 0.5, '#efe9e2', 1, 0.5, 0.5, 1.6);
      if (p.block === 'paper') rz += Math.sin(T * 1.7 + p.id * 3) * 0.02;
    }
    if (p.state === 'die') {
      const k = 1 - p.t / p.dur; // 0 to 1
      const to = this.dying.get(p.id);
      if (p.special === 'rooster') { const b = Math.min(1, k * 6); const w = 1 + b * 0.75 + Math.sin(T * 40) * 0.05; sx *= w; sy *= w; z = 1.6; glow = 0.4; rz = Math.sin(T * 30) * 0.12; ry = T * 5 * (k > 0.85 ? 1 : 0); if (k > 0.92) { const f = (1 - k) / 0.08; sx *= f; sy *= f; } }
      else if (p.block === 'car') return;
      else if (p.kind === 'special' && p.special !== 'drum') return;
      else if (p.special === 'drum') { const w = 1 + k * 0.7; sx *= w; sy *= w; flash = k; z = 0.8; }
      else if (to !== undefined && to >= 0) { const e = ease(k); x += (this.cx(to) - x) * e; y += (this.cy(to) - y) * e; const w = 1 + 0.15 * Math.sin(k * 3.14) - 0.35 * k; sx *= w; sy *= w; flash = k * 0.8; z = 0.35; }
      else { const w = k < 0.3 ? 1 + k * 0.7 : 1.21 * (1 - ((k - 0.3) / 0.7) ** 1.5); sx *= w; sy *= w; flash = Math.min(1, k * 2.2) * 0.75; z = 0.3; rz += k * 0.6 * (p.id % 2 ? 1 : -1); }
    }
    const top = this.colTop(p); // pieces come in from behind the frame
    if (p.oy < -0.02 && p.y + p.oy < top) fade = 100 + this.Y(top - 0.5) + 0.02;
    if (y > this.Y(top) + 1.1) return;
    if (sx <= 0.01) return;
    if (this.tiled && !big && p.kind !== 'block') { sx *= 0.9; sy *= 0.9; }
    this.shadow(x + 0.05 * (big ? 2 : 1), y - 0.1 - z * 0.25, (big ? 2.05 : 1.02) * Math.min(1.1, sx), fade > 1 ? 0 : 0.5);
    this.put(name, x, y, z, sx, sy, rz, ry, 0, glow, flash, fade);
  }
  dying = new Map<number, number>();
  private tiled = false;
  private colTop(p: Piece): number { let y = p.y; while (y > 0 && this.sim.playable[this.sim.idx(p.x, y - 1)]) y--; return y; }
}
