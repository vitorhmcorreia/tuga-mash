import * as THREE from 'three';
import { clock } from './toy';

export type Quality = 'low' | 'medium' | 'high';
export interface Rect { x: number; y: number; w: number; h: number }
/** Something drawn on top of the finished picture, inside a rectangle of the page (the people in the HUD). */
export interface Inset { scene: THREE.Scene; camera: THREE.PerspectiveCamera; rect: Rect; visible: boolean }

const fsv = 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (frag: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: fsv, fragmentShader: `varying vec2 vUv;\n${frag}`, uniforms, depthTest: false, depthWrite: false });

const TIERS: Record<Quality, { mp: number; world: number; msaa: number; bloom: boolean; skip: number }> = {
  low: { mp: 0.75, world: 0.5, msaa: 0, bloom: false, skip: 2 },
  medium: { mp: 1.3, world: 0.5, msaa: 4, bloom: true, skip: 1 },
  high: { mp: 3.2, world: 0.75, msaa: 4, bloom: true, skip: 1 },
};

/**
 * Two worlds, one picture. The landscape is drawn at reduced size and blurred while playing, so the board always
 * stands out; the board goes on top in full resolution; bloom, shock waves and the final grade come last.
 */
export class Stage {
  gl: THREE.WebGLRenderer;
  world = new THREE.Scene();
  worldCam = new THREE.PerspectiveCamera(35, 1, 0.5, 400);
  board = new THREE.Scene();
  boardCam = new THREE.PerspectiveCamera(22, 1, 1, 100);
  insets: Inset[] = [];
  w = 1; h = 1; // css pixels
  focus = 0; // 0: the landscape is sharp, 1: it is blurred behind the board
  worldDim = 1;
  flash = 0;
  flashColor = new THREE.Color('#fff');
  waves: { x: number; y: number; t: number; power: number }[] = [];
  boardOn = true;
  worldOn = true;
  quality: Quality = 'medium';
  auto = true;
  frameMs = 16;
  private slow = 0; private fast = 0; private cooled = 0; private n = 0;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private bg: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private rtWorld!: THREE.WebGLRenderTarget;
  private rtBlur!: THREE.WebGLRenderTarget[];
  private rtMain!: THREE.WebGLRenderTarget;
  private rtBloom!: THREE.WebGLRenderTarget[];
  private down = pass(`uniform sampler2D t; uniform vec2 px; uniform float thr;
    vec3 s(vec2 o){ return min(texture2D(t, vUv + o * px).rgb, vec3(6.0)); }
    void main(){ vec3 c = (s(vec2(-1.0,-1.0)) + s(vec2(1.0,-1.0)) + s(vec2(-1.0,1.0)) + s(vec2(1.0,1.0))) * 0.25;
      if (thr > 0.0) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(thr, thr + 0.9, m); }
      gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0 } });
  private up = pass(`uniform sampler2D t; uniform vec2 px; uniform float k;
    void main(){ vec3 c = texture2D(t, vUv).rgb * 4.0;
      c += (texture2D(t, vUv + vec2(px.x, 0.0)).rgb + texture2D(t, vUv - vec2(px.x, 0.0)).rgb + texture2D(t, vUv + vec2(0.0, px.y)).rgb + texture2D(t, vUv - vec2(0.0, px.y)).rgb) * 2.0;
      c += texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv - vec2(px.x, -px.y)).rgb;
      gl_FragColor = vec4(c / 16.0 * k, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
  private final = pass(`uniform sampler2D t, b; uniform float uBloom, uFlash, uAspect, uTime, uVig; uniform vec3 uFlashC; uniform vec4 uW[4];
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = vUv; float lit = 0.0;
      for (int i = 0; i < 4; i++) { vec4 w = uW[i]; if (w.w <= 0.0) continue;
        vec2 d = vUv - w.xy; d.x *= uAspect; float r = length(d), x = (r - w.z) * 14.0;
        float k = exp(-x * x) * w.w; vec2 n = d / max(r, 1e-3); n.x /= uAspect; uv -= n * k * 0.028; lit += k * 0.1; }
      vec3 c = texture2D(t, uv).rgb;
      vec3 g = texture2D(b, uv).rgb * uBloom; c += g / (1.0 + max(g.r, max(g.g, g.b)) * 0.9); // glow adds up only so far
      c *= 1.0 + lit;
      vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * uVig;
      c = mix(c, uFlashC, uFlash);
      // Straight up to 0.72 and a soft shoulder above it: whites keep their shape and colours stay clean.
      vec3 o = max(c - 0.72, 0.0); c = min(c, 0.72) + o / (1.0 + o * 2.6);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (hash(vUv + fract(uTime)) - 0.5) / 255.0;
    }`, { t: { value: null }, b: { value: null }, uBloom: { value: 0.7 }, uFlash: { value: 0 }, uFlashC: { value: this.flashColor }, uAspect: { value: 1 }, uTime: clock, uVig: { value: 0.42 }, uW: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) } });

  constructor(canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    this.gl.toneMapping = THREE.NoToneMapping;
    this.gl.autoClear = false;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.gl.shadowMap.autoUpdate = false;
    this.gl.info.autoReset = false;
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
    this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pass(`uniform sampler2D a, b; uniform float f, d; uniform vec3 tint;
      void main(){ vec3 c = mix(texture2D(a, vUv).rgb, texture2D(b, vUv).rgb, f); gl_FragColor = vec4(c * d * tint, 1.0); }`, { a: { value: null }, b: { value: null }, f: { value: 0 }, d: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) } }));
    this.bg.frustumCulled = false;
    this.bg.renderOrder = -1000;
    this.board.add(this.bg);
  }

  setQuality(q: Quality | 'auto') {
    this.auto = q === 'auto';
    if (q !== 'auto') this.quality = q;
    this.resize(this.w, this.h, true);
  }

  resize(w: number, h: number, force = false) {
    if (!force && w === this.w && h === this.h) return;
    this.w = Math.max(1, w); this.h = Math.max(1, h);
    const q = TIERS[this.quality];
    const pr = Math.min(window.devicePixelRatio || 1, Math.sqrt((q.mp * 1e6) / (this.w * this.h)), 2);
    this.gl.setPixelRatio(pr);
    this.gl.setSize(this.w, this.h, false);
    const W = Math.max(2, Math.round(this.w * pr)), H = Math.max(2, Math.round(this.h * pr));
    for (const r of [this.rtWorld, this.rtMain, ...(this.rtBlur ?? []), ...(this.rtBloom ?? [])]) r?.dispose();
    const mk = (s: number, samples = 0, depth = false) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W * s)), Math.max(2, Math.round(H * s)), { type: THREE.HalfFloatType, samples, depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.rtWorld = mk(q.world, q.msaa ? 4 : 0, true);
    this.rtMain = mk(1, q.msaa, true);
    this.rtBlur = [mk(q.world / 2), mk(q.world / 4), mk(q.world / 2)];
    this.rtBloom = [mk(1 / 4), mk(1 / 8), mk(1 / 16), mk(1 / 8), mk(1 / 4)];
    this.worldCam.aspect = this.boardCam.aspect = this.w / this.h;
    this.worldCam.updateProjectionMatrix();
    this.boardCam.updateProjectionMatrix();
    this.final.uniforms.uAspect!.value = this.w / this.h;
  }

  /** Keep the pace: go down a step after a run of slow frames, up after a long run of quick ones. */
  pace(ms: number) {
    this.frameMs += (Math.min(ms, 100) - this.frameMs) * 0.05;
    if (!this.auto || document.hidden) return;
    this.cooled += ms;
    if (ms > 24 && ms < 250) this.slow += ms; else this.slow = Math.max(0, this.slow - ms * 0.6);
    if (ms < 17.8) this.fast += ms; else this.fast = 0;
    if (this.slow > 1200 && this.quality !== 'low' && this.cooled > 2500) { this.quality = this.quality === 'high' ? 'medium' : 'low'; this.lastDrop = performance.now(); this.changed(); }
    else if (this.fast > 9000 && this.quality !== 'high' && this.cooled > 9000 && performance.now() - this.lastDrop > 60000) { this.quality = this.quality === 'low' ? 'medium' : 'high'; this.changed(); }
  }
  private lastDrop = -1e9;
  private changed() { this.slow = this.fast = this.cooled = 0; this.resize(this.w, this.h, true); }

  private blit(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) {
    this.quad.material = m;
    this.gl.setRenderTarget(to);
    this.gl.render(this.quadScene, this.quadCam);
  }
  private ds(from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, thr = 0) {
    this.down.uniforms.t!.value = from.texture; this.down.uniforms.px!.value.set(0.5 / to.width, 0.5 / to.height); this.down.uniforms.thr!.value = thr;
    this.blit(this.down, to);
  }
  private us(from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, k = 1) {
    this.up.uniforms.t!.value = from.texture; this.up.uniforms.px!.value.set(1 / from.width, 1 / from.height); this.up.uniforms.k!.value = k;
    this.blit(this.up, to);
  }

  wave(x: number, y: number, power = 1) { this.waves.push({ x, y, t: 0, power }); if (this.waves.length > 4) this.waves.shift(); }

  render(dt: number) {
    const q = TIERS[this.quality], gl = this.gl;
    gl.info.reset();
    this.n++;
    if (this.worldOn && (this.focus < 0.5 || this.n % (q.skip + 1) !== 1 || q.skip === 1 && this.n % 2)) {
      gl.setRenderTarget(this.rtWorld);
      gl.clear();
      gl.render(this.world, this.worldCam);
      if (this.focus > 0.01) { this.ds(this.rtWorld, this.rtBlur[0]!); this.ds(this.rtBlur[0]!, this.rtBlur[1]!); this.us(this.rtBlur[1]!, this.rtBlur[2]!); }
    }
    const u = this.bg.material.uniforms;
    u.a!.value = this.rtWorld.texture; u.b!.value = this.rtBlur[2]!.texture; u.f!.value = this.focus; u.d!.value = this.worldDim;
    gl.setRenderTarget(this.rtMain);
    gl.clear();
    gl.render(this.board, this.boardCam);

    if (q.bloom) {
      const b = this.rtBloom;
      this.ds(this.rtMain, b[0]!, 1.12); this.ds(b[0]!, b[1]!); this.ds(b[1]!, b[2]!);
      this.us(b[2]!, b[3]!, 1);
      this.up.blending = THREE.NoBlending;
      this.us(b[3]!, b[4]!, 1);
    }
    const f = this.final.uniforms;
    f.t!.value = this.rtMain.texture; f.b!.value = this.rtBloom[4]!.texture; f.uBloom!.value = q.bloom ? 0.8 : 0;
    this.flash = Math.max(0, this.flash - dt * 3.2);
    f.uFlash!.value = this.flash;
    this.waves = this.waves.filter((w) => (w.t += dt) < 0.7);
    for (let i = 0; i < 4; i++) { const w = this.waves[i], v = f.uW!.value[i] as THREE.Vector4; if (w) v.set(w.x, w.y, w.t * 1.25, w.power * Math.pow(1 - w.t / 0.7, 1.4)); else v.set(0, 0, 0, 0); }
    this.blit(this.final, null);

    for (const i of this.insets) {
      if (!i.visible || i.rect.w < 2) continue;
      gl.setViewport(i.rect.x, this.h - i.rect.y - i.rect.h, i.rect.w, i.rect.h);
      gl.setScissor(i.rect.x, this.h - i.rect.y - i.rect.h, i.rect.w, i.rect.h);
      gl.setScissorTest(true);
      gl.clearDepth();
      i.camera.aspect = i.rect.w / i.rect.h;
      i.camera.updateProjectionMatrix();
      gl.render(i.scene, i.camera);
      gl.setScissorTest(false);
      gl.setViewport(0, 0, this.w, this.h);
    }
  }
}
