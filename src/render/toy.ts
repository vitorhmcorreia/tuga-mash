import * as THREE from 'three';

/** Light shared by everything in one scene. Pieces, board, people and landscapes all use the same glaze. */
export interface Mood {
  key: THREE.Color; keyDir: THREE.Vector3; sky: THREE.Color; ground: THREE.Color; rim: THREE.Color;
  fog: THREE.Color; fogNear: number; fogFar: number;
}
export function mood(key: string, sky: string, ground: string, rim: string, fog = '#ffffff', fogNear = 1e4, fogFar = 2e4, dir: [number, number, number] = [-0.45, 0.75, 0.75], power = 1): Mood {
  return { key: new THREE.Color(key).multiplyScalar(power), keyDir: new THREE.Vector3(...dir).normalize(), sky: new THREE.Color(sky), ground: new THREE.Color(ground), rim: new THREE.Color(rim), fog: new THREE.Color(fog), fogNear, fogFar };
}
export const BOARD_MOOD = mood('#fff3dc', '#a9bfe8', '#7a5a6a', '#dbe9ff', '#000', 1e4, 2e4, [-0.4, 0.72, 0.72], 1.12);

const vert = /* glsl */ `
attribute vec3 mat;
attribute vec4 iFx;
varying vec3 vN, vW, vC, vM;
varying vec4 vFx;
uniform float uTime, uSway;
#include <common>
#include <shadowmap_pars_vertex>
void main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
  mat3 nm = mat3(modelMatrix);
  #ifdef USE_INSTANCING
    mat3 im = mat3(instanceMatrix);
    objectNormal /= vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
    objectNormal = im * objectNormal;
    transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
  #endif
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);
  if (mat.z < 0.0) { // cloth, leaves and grass: negative glow means "moves in the wind"
    float w = -mat.z * uSway;
    worldPosition.x += sin(uTime * 1.7 + worldPosition.x * 1.3 + worldPosition.y * 2.1) * w;
    worldPosition.z += cos(uTime * 1.3 + worldPosition.x * 2.3) * w * 0.7;
  }
  vN = normalize(nm * objectNormal);
  vW = worldPosition.xyz;
  vC = color;
  vM = mat;
  vFx = iFx;
  vec3 transformedNormal = normalize(normalMatrix * objectNormal);
  #include <shadowmap_vertex>
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}`;

const frag = /* glsl */ `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 vN, vW, vC, vM;
varying vec4 vFx;
uniform vec3 uKey, uKeyDir, uSky, uGround, uRim, uFog, uTint;
uniform vec2 uFogR;
uniform float uDim, uGloss, uAlpha;
void main() {
  if (vFx.w > 50.0 && vW.y > vFx.w - 100.0) discard; // still behind the frame
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = uKeyDir;
  vec3 alb = vC * uTint;
  float rough = vM.x, metal = vM.y, glow = max(vM.z, 0.0);
  float sh = 1.0;
  #ifdef USE_SHADOWMAP
    sh = getShadowMask();
  #endif
  float nl = dot(N, L);
  float wrap = clamp((nl + 0.38) / 1.38, 0.0, 1.0);
  wrap *= mix(0.28, 1.0, sh);
  // Shade stays colourful instead of going grey, as in glazed ceramic.
  vec3 deep = alb * mix(vec3(1.0), alb / (max(max(alb.r, alb.g), alb.b) + 0.05), 0.55);
  vec3 amb = mix(uGround, uSky, N.y * 0.5 + 0.5);
  vec3 col = alb * uKey * wrap + mix(deep, alb, wrap) * amb * 0.62;
  // A big soft window reflected in the glaze.
  vec3 R = reflect(-V, N);
  float nv = clamp(dot(N, V), 0.0, 1.0);
  float fres = 0.05 + 0.95 * pow(1.0 - nv, 4.0);
  vec3 bx = normalize(cross(vec3(0.0, 1.0, 0.0), L)), by = cross(L, bx);
  vec2 q = vec2(dot(R, bx), dot(R, by));
  float e = mix(0.03, 0.5, rough);
  vec2 b = smoothstep(vec2(0.24 + e, 0.3 + e), vec2(0.24 - e, 0.3 - e), abs(q)) * step(0.0, dot(R, L));
  float win = b.x * b.y * (1.0 - rough) * mix(0.4, 1.0, sh);
  vec3 env = mix(uGround * 0.7, uSky * 1.25, smoothstep(-0.25, 0.55, R.y));
  vec3 F = mix(vec3(fres), mix(alb, vec3(1.0), fres * 0.5), metal);
  col = mix(col, alb * amb * 0.35, metal * 0.85);
  col += env * F * (1.0 - rough * 0.8) * mix(0.75, 1.55, metal);
  col += uKey * win * mix(vec3(0.62), alb * 2.4, metal) * uGloss;
  col += uRim * pow(1.0 - nv, 3.0) * (0.22 + 0.2 * N.y) * (1.0 - metal * 0.5);
  col += alb * glow * 2.2;
  col *= uDim;
  col = mix(col, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * vec3(0.8, 0.86, 1.0), vFx.z);
  col = mix(col, alb * 0.95 + 0.42, clamp(vFx.x, 0.0, 1.0)); // a pale version of its own colour, never plain white
  col += alb * vFx.y * 1.6;
  float f = smoothstep(uFogR.x, uFogR.y, distance(cameraPosition, vW));
  col = mix(col, uFog, f);
  gl_FragColor = vec4(col, uAlpha * clamp(vFx.w, 0.0, 1.0));
  #include <colorspace_fragment>
}`;

export const clock = { value: 0 };
export type ToyMaterial = THREE.ShaderMaterial;
export function toyMaterial(m: Mood, o: { shadows?: boolean; side?: THREE.Side; transparent?: boolean; sway?: number; gloss?: number } = {}): ToyMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),
      uKey: { value: m.key }, uKeyDir: { value: m.keyDir }, uSky: { value: m.sky }, uGround: { value: m.ground }, uRim: { value: m.rim },
      uFog: { value: m.fog }, uFogR: { value: new THREE.Vector2(m.fogNear, m.fogFar) }, uTint: { value: new THREE.Color(1, 1, 1) },
      uDim: { value: 1 }, uGloss: { value: o.gloss ?? 1 }, uAlpha: { value: 1 }, uTime: clock, uSway: { value: o.sway ?? 1 },
    },
    vertexShader: vert, fragmentShader: frag, vertexColors: true, lights: !!o.shadows, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent,
  });
  mat.uniforms.uTime = clock;
  return mat;
}
