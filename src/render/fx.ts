import * as THREE from 'three';
import { box, hex } from './kit';
import { BOARD_MOOD, clock } from './toy';

/** Particles that move by formula on the graphics card. The processor only writes each one once, when it is born. */
const R = Math.random;
export interface SparkOpt { x: number; y: number; z?: number; vx?: number; vy?: number; vz?: number; g?: number; drag?: number; life?: number; size?: number; grow?: number; color: THREE.Color; shape?: number; spin?: number; delay?: number; glow?: number }

/** Flat glowing sprites. Shapes: 0 soft dot, 1 star, 2 ring, 3 smoke, 4 feather/petal, 5 streak along its path, 6 heart. */
export class Sparks {
  mesh: THREE.Mesh;
  private geo = new THREE.InstancedBufferGeometry();
  private a: THREE.InstancedBufferAttribute[];
  private n = 0;
  constructor(private max: number, additive: boolean) {
    const p = new THREE.PlaneGeometry(1, 1);
    this.geo.index = p.index; this.geo.attributes.position = p.attributes.position!;
    this.a = [4, 4, 4, 4].map((s) => new THREE.InstancedBufferAttribute(new Float32Array(max * s), s).setUsage(THREE.DynamicDrawUsage));
    ['iPos', 'iVel', 'iCol', 'iOpt'].forEach((k, i) => this.geo.setAttribute(k, this.a[i]!));
    this.a[0]!.array.fill(-1e6);
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: clock }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec4 iPos, iVel, iCol, iOpt; varying vec2 vP; varying vec4 vC; varying float vS, vA; uniform float uTime;
        // iPos: xyz, birth. iVel: xyz, gravity. iCol: rgb, life. iOpt: size, grow, shape + drag/10, spin
        void main(){ float t = uTime - iPos.w, k = t / iCol.w; vS = floor(iOpt.z + 0.001); float drag = fract(iOpt.z + 0.001) * 10.0; vC = iCol; vA = k;
          if (t < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          float q = drag > 0.02 ? (1.0 - exp(-drag * t)) / drag : t;
          vec3 c = iPos.xyz + iVel.xyz * q; c.y -= 0.5 * iVel.w * t * t;
          vec2 p = position.xy; float s = iOpt.x * mix(1.0, iOpt.y, k); vP = p * 2.0;
          float an = iOpt.w * t + iOpt.w * 3.0; 
          if (vS > 4.5 && vS < 5.5) { vec2 v = iVel.xy * (drag > 0.02 ? exp(-drag * t) : 1.0) - vec2(0.0, iVel.w * t); an = atan(v.y, v.x); p.x *= 1.0 + length(v) * 0.35; p.y *= 0.45; }
          p = mat2(cos(an), sin(an), -sin(an), cos(an)) * p;
          vec4 mv = modelViewMatrix * vec4(c, 1.0); mv.xy += p * s; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vP; varying vec4 vC; varying float vS, vA;
        void main(){ float r = length(vP), a = 0.0; float fade = 1.0 - smoothstep(0.45, 1.0, vA);
          if (vS < 0.5) a = exp(-r * r * 4.5) * 0.5;
          else if (vS < 1.5) { vec2 q = abs(vP); a = exp(-r * r * 9.0) + 0.9 * smoothstep(0.1, 0.0, q.x * q.y * 5.0 + r * 0.095) * (1.0 - r); }
          else if (vS < 2.5) a = smoothstep(0.24, 0.0, abs(r - 0.78)) * (1.0 - vA);
          else if (vS < 3.5) a = smoothstep(1.0, 0.1, r) * 0.55 * smoothstep(0.0, 0.15, vA);
          else if (vS < 4.5) { vec2 q = vP; q.x *= 2.3; a = smoothstep(1.0, 0.85, length(q)); }
          else if (vS < 5.5) a = exp(-r * r * 5.0);
          else { vec2 q = vP * 1.15; q.y = q.y + 0.25 - sqrt(abs(q.x)) * 0.62; a = smoothstep(0.62, 0.52, length(q)); }
          a *= fade; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, a); }`,
    });
    this.mesh = new THREE.Mesh(this.geo, m);
    this.mesh.frustumCulled = false;
  }
  private heat = 0; private at = 0;
  add(o: SparkOpt) {
    // Many soft lights at once share a budget, so that a big blast stays readable instead of turning white.
    let k = 1 + (o.glow ?? 0);
    if ((o.shape ?? 0) !== 3 && (o.size ?? 0.2) > 0.5) { this.heat *= Math.exp(-(clock.value - this.at) * 5); this.at = clock.value; k /= 1 + this.heat * 0.16; this.heat += Math.min(4, (o.size ?? 0.2) * 0.6); }
    const i = this.n++ % this.max;
    this.a[0]!.setXYZW(i, o.x, o.y, o.z ?? 0.6, clock.value + (o.delay ?? 0));
    this.a[1]!.setXYZW(i, o.vx ?? 0, o.vy ?? 0, o.vz ?? 0, o.g ?? 0);
    this.a[2]!.setXYZW(i, o.color.r * k, o.color.g * k, o.color.b * k, o.life ?? 0.6);
    this.a[3]!.setXYZW(i, o.size ?? 0.2, o.grow ?? 0, (o.shape ?? 0) + Math.min(0.95, (o.drag ?? 0) / 10), o.spin ?? 0);
    for (const a of this.a) a.needsUpdate = true;
  }
}

/** Solid crumbs, splinters and confetti, lit like the pieces. */
export class Bits {
  mesh: THREE.Mesh;
  private geo = new THREE.InstancedBufferGeometry();
  private a: THREE.InstancedBufferAttribute[];
  private n = 0;
  constructor(private max: number) {
    const p = box(1, 1, 1, 0.28, 1);
    if (p.index) this.geo.index = p.index;
    this.geo.attributes.position = p.attributes.position!; this.geo.attributes.normal = p.attributes.normal!;
    this.a = [4, 4, 4, 4].map((s) => new THREE.InstancedBufferAttribute(new Float32Array(max * s), s).setUsage(THREE.DynamicDrawUsage));
    ['iPos', 'iVel', 'iCol', 'iOpt'].forEach((k, i) => this.geo.setAttribute(k, this.a[i]!));
    this.a[0]!.array.fill(-1e6);
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: clock, L: { value: BOARD_MOOD.keyDir }, K: { value: BOARD_MOOD.key } },
      vertexShader: `attribute vec4 iPos, iVel, iCol, iOpt; varying vec3 vN, vC; uniform float uTime;
        mat3 rot(vec3 a, float t){ float c = cos(t), s = sin(t), o = 1.0 - c; return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c); }
        void main(){ float t = uTime - iPos.w, k = t / iCol.w; vC = iCol.rgb;
          if (t < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          mat3 m = rot(normalize(iVel.zxy + vec3(0.3, 0.5, 0.1)), t * iOpt.w + iOpt.w);
          vec3 s = iOpt.xyz * (1.0 - smoothstep(0.65, 1.0, k)); float q = (1.0 - exp(-1.2 * t)) / 1.2;
          vec3 c = iPos.xyz + iVel.xyz * q; c.y -= 0.5 * iVel.w * t * t; vN = m * normal;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(c + m * (position * s), 1.0); }`,
      fragmentShader: `varying vec3 vN, vC; uniform vec3 L, K; void main(){ float d = clamp((dot(normalize(vN), L) + 0.4) / 1.4, 0.0, 1.0); gl_FragColor = vec4(vC * (K * d + 0.42), 1.0); }`,
    });
    this.mesh = new THREE.Mesh(this.geo, m);
    this.mesh.frustumCulled = false;
  }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: THREE.Color, s: [number, number, number], life = 0.9, g = 14, spin = 9, delay = 0) {
    const i = this.n++ % this.max;
    this.a[0]!.setXYZW(i, x, y, z, clock.value + delay); this.a[1]!.setXYZW(i, vx, vy, vz, g);
    this.a[2]!.setXYZW(i, c.r, c.g, c.b, life); this.a[3]!.setXYZW(i, s[0], s[1], s[2], spin);
    for (const a of this.a) a.needsUpdate = true;
  }
}

/** What each piece leaves behind when it goes. */
const LEFT: { bits: string[]; size: [number, number, number]; glow: string; petal?: string }[] = [
  { bits: ['#ffc061', '#d98a2c', '#ffd23a', '#a85a1a'], size: [0.13, 0.05, 0.11], glow: '#ffd23a' },
  { bits: ['#bfe6ff', '#4fa8ff', '#0b46b4', '#e4f6ff'], size: [0.1, 0.1, 0.02], glow: '#6fc0ff' },
  { bits: ['#ff2436', '#c3051c', '#ffc531', '#ff6a78'], size: [0.11, 0.11, 0.06], glow: '#ff5060', petal: '#ff4458' },
  { bits: ['#45e24a', '#1fa52c', '#0e7a22', '#f0793a'], size: [0.12, 0.07, 0.03], glow: '#7dff6a', petal: '#4fd84a' },
  { bits: ['#b04bff', '#7a22d0', '#d28aff', '#5a10a8'], size: [0.12, 0.12, 0.12], glow: '#c77bff' },
  { bits: ['#fffdf6', '#1e56d8', '#f6f1e6', '#6b2c0c'], size: [0.13, 0.1, 0.03], glow: '#ffe9c9' },
];

export class Fx {
  sparks = new Sparks(1400, true);
  soft = new Sparks(500, false);
  bits = new Bits(900);
  amount = 1;
  group = new THREE.Group();
  constructor() {
    this.sparks.mesh.renderOrder = 60; this.soft.mesh.renderOrder = 50; this.bits.mesh.renderOrder = 5;
    this.group.add(this.bits.mesh, this.soft.mesh, this.sparks.mesh);
  }
  private count(n: number) { return Math.max(1, Math.round(n * this.amount)); }

  pop(color: number, x: number, y: number, power = 1, delay = 0) {
    const l = LEFT[color]; if (!l) return;
    for (let i = 0; i < this.count(7 * power); i++) {
      const a = R() * 6.28, s = (1.6 + R() * 3) * (0.8 + power * 0.35), z = 0.7 + R() * 0.6;
      this.bits.add(x + Math.cos(a) * 0.15, y + Math.sin(a) * 0.15, 0.3, Math.cos(a) * s, Math.sin(a) * s + 1.6, R() * 3, hex(l.bits[i % l.bits.length]!), [l.size[0] * z, l.size[1] * z, l.size[2] * z], 0.55 + R() * 0.4, 13, 6 + R() * 10, delay);
    }
    this.sparks.add({ x, y, color: hex(l.glow), size: 1.35, grow: 1.35, life: 0.22, delay, glow: 0.1 });
    this.sparks.add({ x, y, color: hex(l.glow), size: 0.6, grow: 2.5, life: 0.32, shape: 2, delay });
    for (let i = 0; i < this.count(4); i++) { const a = R() * 6.28, s = 2 + R() * 2.5; this.sparks.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 4, g: 2, color: hex(l.glow), size: 0.24 + R() * 0.14, life: 0.4 + R() * 0.3, shape: 1, spin: R() * 4 - 2, delay, glow: 0.7 }); }
    if (l.petal) for (let i = 0; i < 2; i++) this.soft.add({ x, y, vx: R() * 2 - 1, vy: 1 + R(), g: 1.6, drag: 1, color: hex(l.petal), size: 0.17, grow: 0.8, life: 1.1, shape: color === 2 ? 6 : 4, spin: R() * 5 - 2.5, delay });
  }
  burst(x: number, y: number, colors: string[], n: number, speed: number, size: [number, number, number], g = 13, life = 1) {
    for (let i = 0; i < this.count(n); i++) { const a = R() * 6.28, s = speed * (0.35 + R() * 0.8), z = 0.6 + R() * 0.8; this.bits.add(x + (R() - 0.5) * 0.5, y + (R() - 0.5) * 0.5, 0.35, Math.cos(a) * s, Math.sin(a) * s + speed * 0.4, R() * speed * 0.8, hex(colors[i % colors.length]!), [size[0] * z, size[1] * z, size[2] * z], life * (0.6 + R() * 0.6), g, 4 + R() * 12); }
  }
  stars(x: number, y: number, color: string, n: number, speed: number, size = 0.3, life = 0.7, glow = 0.9) {
    for (let i = 0; i < this.count(n); i++) { const a = R() * 6.28, s = speed * (0.4 + R()); this.sparks.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 3, g: 1.5, color: hex(color), size: size * (0.6 + R() * 0.8), life: life * (0.6 + R() * 0.7), shape: 1, spin: R() * 6 - 3, glow }); }
  }
  ring(x: number, y: number, color: string, size: number, life = 0.45, delay = 0, glow = 0.5) { this.sparks.add({ x, y, color: hex(color), size: size * 0.25, grow: 4, life, shape: 2, delay, glow }); }
  glow(x: number, y: number, color: string, size: number, life = 0.3, glow = 0.3) { this.sparks.add({ x, y, color: hex(color), size, grow: 1.3, life, glow }); }
  smoke(x: number, y: number, color: string, n: number, speed = 1, size = 0.6, life = 0.9) {
    for (let i = 0; i < this.count(n); i++) { const a = R() * 6.28, s = speed * (0.3 + R()); this.soft.add({ x: x + (R() - 0.5) * 0.4, y: y + (R() - 0.5) * 0.4, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 0.5, drag: 2.5, g: -0.4, color: hex(color), size: size * (0.7 + R() * 0.6), grow: 1.9, life: life * (0.7 + R() * 0.6), shape: 3, spin: R() * 2 - 1 }); }
  }
  feathers(x: number, y: number, n: number, color = '#ffffff') {
    for (let i = 0; i < this.count(n); i++) this.soft.add({ x, y, vx: (R() - 0.5) * 4, vy: 0.5 + R() * 2.5, g: 1.5, drag: 1.6, color: hex(color), size: 0.22 + R() * 0.12, grow: 1, life: 1.2 + R() * 0.6, shape: 4, spin: R() * 6 - 3 });
  }
  confetti(x: number, y: number, n: number, spread = 7) {
    const c = ['#ff2e3a', '#ffd21f', '#1fbf5c', '#2f7bff', '#ffffff', '#ff7ac0'];
    for (let i = 0; i < this.count(n); i++) this.bits.add(x, y, 1, (R() - 0.5) * spread, 4 + R() * spread, R() * 2, hex(c[i % 6]!), [0.14, 0.09, 0.015], 1.6 + R(), 6, 5 + R() * 9, R() * 0.12);
  }
}
