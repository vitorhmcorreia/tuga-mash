import * as THREE from 'three';
import type { Feeling, Who } from '../content/story';
import { Kit, ball, box, cone, cyl, lathe, mix, puff, ring, tube, warp } from './kit';
import { clock, mood, toyMaterial, type ToyMaterial } from './toy';
import { coffee } from './pieces';

const PI = Math.PI;
export const FACE_MOOD = mood('#fff0d6', '#b9cdf2', '#a06a5c', '#e6f0ff', '#000', 1e4, 2e4, [-0.5, 0.6, 0.85], 1.05);

interface Def {
  skin: string; blush?: string; body: (k: Kit) => void; head: (k: Kit) => void; sleeve: string; hand?: string; hold?: (k: Kit) => void;
  nose?: number; brow: string; browW?: number; eye?: number; wide?: number; lashes?: boolean; mouthY?: number; cow?: boolean; moust?: string;
}
const PROFILE: [number, number][] = [[0.6, -1.25], [0.68, -1.0], [0.64, -0.62], [0.5, -0.24], [0.3, -0.05], [0.13, 0.02]];
const FLAT = 0.82;
const radius = (y: number) => { for (let i = 1; i < PROFILE.length; i++) { const a = PROFILE[i - 1]!, b = PROFILE[i]!; if (y <= b[1]) { const t = Math.max(0, (y - a[1]) / (b[1] - a[1])), q = t * t * (3 - 2 * t) * 0.35 + t * 0.65; return a[0] + (b[0] - a[0]) * q; } } return 0.13; };
/** Fine enough to paint patterns on, and a little flat from front to back. */
const torso = (w: number) => { const pts: [number, number][] = [[0, -1.25]]; for (let i = 0; i <= 30; i++) { const y = -1.25 + (i / 30) * 1.27; pts.push([radius(y) * w, y]); } pts.push([0, 0.02]); return warp(lathe(pts, 64), (p) => { p.z *= FLAT; }); };
/** Where the chest is, so that buttons and chains sit on it. */
const chest = (w: number, x: number, y: number) => Math.sqrt(Math.max(0, (radius(y) * w) ** 2 - x * x)) * FLAT;
const chain = (w: number, x: number, y: number) => { const p: [number, number, number][] = []; for (let i = 0; i <= 10; i++) { const q = i / 5 - 1, X = q * x, Y = y + (1 - (1 - q * q)) * -y * 0.9; p.push([X, Y, chest(w, X, Y) + 0.02]); } return p; };
const curls = (k: Kit, c: string, list: [number, number, number, number][]) => { for (const [x, y, z, r] of list) k.add(ball(r, 14), (p) => mix(c, '#ffffff', p.y * 0.5), { at: [x, y, z], rough: 0.55 }); };
const cap = (c: string, r = 0.56, cut = 0.52) => ({ g: new THREE.SphereGeometry(r, 26, 14, 0, PI * 2, 0, PI * cut), c });

const DEFS: Record<Who, Def> = {
  avo: {
    skin: '#f3c39b', sleeve: '#5b4a9c', brow: '#b9bcc9', nose: 0.105, wide: 1.06, lashes: true,
    body: (k) => {
      k.add(torso(1.12), (p) => (Math.sin(p.x * 26) * Math.sin(p.y * 24) > 0.7 ? '#ffd2e4' : '#5b4a9c'), { rough: 0.7 });
      k.add(warp(torso(1.12), (p) => { const l = p.y > -0.5 ? 0.24 : 0.52; if (p.z < 0.05) p.z = 0.05; if (Math.abs(p.x) > l) p.x = Math.sign(p.x) * l; p.z += 0.025; }), (p) => (Math.abs(Math.sin(p.x * 14)) < 0.16 || Math.abs(Math.sin(p.y * 14)) < 0.16 ? '#e4576b' : '#fff6e6'), { rough: 0.8, at: [0, -0.02, 0.02] });
      k.add(tube(chain(1.12, 0.26, -0.3), 0.028, 26, 7), '#ffd24a', { metal: 0.8, rough: 0.15 });
      k.add(puff(heart2(), 0.02, 0.03, 3, 8), '#ffd24a', { at: [0, -0.36, chest(1.12, 0, -0.36) + 0.05], scale: 0.32, metal: 0.8, rough: 0.15 });
    },
    head: (k) => {
      const h = cap('#d9dce6', 0.545, 0.5); k.add(h.g, (p) => mix('#b4b9c8', '#f1f3f8', p.y * 1.5 + 0.1), { at: [0, 0.05, -0.05], rot: [-0.32, 0, 0], rough: 0.5 });
      curls(k, '#d3d7e2', [[-0.42, 0.24, 0.18, 0.15], [0.42, 0.24, 0.18, 0.15], [-0.28, 0.42, 0.26, 0.15], [0.28, 0.42, 0.26, 0.15], [0, 0.48, 0.28, 0.16], [-0.5, 0.05, 0.02, 0.14], [0.5, 0.05, 0.02, 0.14], [-0.48, -0.12, -0.1, 0.13], [0.48, -0.12, -0.1, 0.13]]);
      k.add(ball(0.25, 18), (p) => mix('#b4b9c8', '#eef0f6', p.y * 2 + 0.5), { at: [0, 0.68, -0.12], rough: 0.5 });
      k.add(tube([[-0.36, 0.84, -0.02], [0.32, 0.56, 0.1]], 0.02, 6, 6), '#c98a4a'); k.add(ball(0.045, 8), '#e4576b', { at: [-0.37, 0.85, -0.02] });
      for (const s of [-1, 1]) { k.add(ring(0.165, 0.022, 26, 7), '#c8202f', { at: [s * 0.19, 0.03, 0.475], rough: 0.1 }); k.add(tube([[s * 0.35, 0.05, 0.45], [s * 0.5, 0.06, 0.2], [s * 0.54, 0.02, 0.0]], 0.016, 8, 5), '#c8202f'); k.add(ball(0.05, 10), '#ffd24a', { at: [s * 0.53, -0.18, 0.06], metal: 0.8, rough: 0.1 }); }
      k.add(tube([[-0.03, 0.05, 0.49], [0.03, 0.05, 0.49]], 0.018, 3, 5), '#c8202f');
      k.add(ball(0.03, 8), '#8a5a3a', { at: [0.2, -0.27, 0.43] });
    },
  },
  amilcar: {
    skin: '#e5ac7c', sleeve: '#23335c', brow: '#4a3a30', browW: 1.3, moust: '#4a3a30',
    body: (k) => { k.add(torso(1.08), '#23335c', { rough: 0.6 }); k.add(box(0.22, 0.6, 0.06, 0.02), '#ffffff', { at: [0, -0.3, chest(1.08, 0, -0.3) - 0.02], rot: [-0.5, 0, 0] }); k.add(box(0.1, 0.5, 0.05, 0.02), '#c8202f', { at: [0, -0.33, chest(1.08, 0, -0.33) + 0.015], rot: [-0.5, 0, 0] }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(ball(0.035, 8), '#ffd24a', { at: [s * 0.2, -0.45 - i * 0.2, chest(1.08, 0.2, -0.45 - i * 0.2) + 0.01], metal: 0.8, rough: 0.15 }); },
    head: (k) => { curls(k, '#5a463a', [[-0.48, 0.0, -0.08, 0.13], [0.48, 0.0, -0.08, 0.13], [0, 0.0, -0.4, 0.3]]); k.add(cyl(0.53, 0.5, 0.24, 28), '#23335c', { at: [0, 0.38, -0.02], rough: 0.5 }); k.add(warp(ball(0.6, 26), (p) => { p.y *= 0.28; }), '#2c3f70', { at: [0, 0.5, -0.03], rough: 0.5 }); k.add(warp(cyl(0.44, 0.44, 0.05, 24), (p) => { p.z *= 0.75; }), '#14182a', { at: [0, 0.27, 0.36], rot: [0.28, 0, 0], rough: 0.1 }); k.add(box(0.26, 0.13, 0.04, 0.03), '#ffd24a', { at: [0, 0.4, 0.51], metal: 0.7, rough: 0.2 }); },
  },
  fernanda: {
    skin: '#f0b98f', sleeve: '#d7263d', brow: '#5a2f12', lashes: true, wide: 1.02,
    body: (k) => { k.add(torso(1.2), (p) => (Math.hypot(((p.x + 5) % 0.26) - 0.13, ((p.y + 5) % 0.26) - 0.13) < 0.055 ? '#ffffff' : '#d7263d'), { rough: 0.5 }); for (const p of chain(1.2, 0.3, -0.3)) k.add(ball(0.05, 10), '#fbf7ee', { at: p, rough: 0.08 }); },
    head: (k) => { curls(k, '#8a4312', [[0, 0.62, -0.1, 0.36], [-0.34, 0.48, -0.05, 0.3], [0.34, 0.48, -0.05, 0.3], [-0.54, 0.16, -0.1, 0.25], [0.54, 0.16, -0.1, 0.25], [-0.55, -0.14, -0.1, 0.22], [0.55, -0.14, -0.1, 0.22], [0, 0.1, -0.35, 0.42], [-0.2, 0.44, 0.24, 0.2], [0.16, 0.47, 0.24, 0.22]]); for (const s of [-1, 1]) k.add(ring(0.11, 0.025, 20, 7), '#ffd24a', { at: [s * 0.52, -0.3, 0.1], metal: 0.8, rough: 0.12 }); },
  },
  jean: {
    skin: '#dca06f', sleeve: '#1f5fc4', brow: '#2a1c14', browW: 1.2,
    body: (k) => { k.add(torso(1.06), (p) => (Math.abs(p.x) < 0.13 ? '#ffffff' : p.x > 0 ? '#d7263d' : '#1f5fc4'), { rough: 0.5 }); k.add(tube(chain(1.06, 0.28, -0.34), 0.03, 26, 7), '#ffd24a', { metal: 0.85, rough: 0.12 }); k.add(box(0.07, 0.24, 0.04, 0.02), '#ffd24a', { at: [0, -0.48, chest(1.06, 0, -0.48) + 0.03], rot: [-0.3, 0, 0], metal: 0.85, rough: 0.12 }); k.add(box(0.2, 0.07, 0.04, 0.02), '#ffd24a', { at: [0, -0.43, chest(1.06, 0, -0.43) + 0.035], rot: [-0.3, 0, 0], metal: 0.85, rough: 0.12 }); },
    head: (k) => { const h = cap('', 0.55, 0.42); k.add(h.g, '#1d1512', { at: [0, 0.06, -0.06], rot: [-0.3, 0, 0], rough: 0.12 }); for (let i = 0; i < 7; i++) k.add(cone(0.09, 0.3, 8), '#1d1512', { at: [-0.3 + i * 0.1, 0.55 + 0.05 * Math.sin(i * 2), 0.2], rot: [0.5, 0, 0.35 - i * 0.12], rough: 0.12 }); for (const s of [-1, 1]) { k.add(warp(box(0.3, 0.2, 0.06, 0.08, 3), (p) => { p.y -= Math.abs(p.x) * 0.1; }), '#15151c', { at: [s * 0.18, 0.34, 0.47], rot: [-0.4, s * 0.2, 0], rough: 0.02 }); } k.add(box(0.12, 0.03, 0.03, 0.01), '#15151c', { at: [0, 0.36, 0.49] }); k.add(ball(0.035, 8), '#ffffff', { at: [0.52, -0.1, 0.05], rough: 0.02 }); for (let i = 0; i < 14; i++) { const a = PI * 1.12 + (i / 13) * PI * 0.76; k.add(ball(0.07, 8), '#5a4538', { at: [Math.cos(a) * 0.43, Math.sin(a) * 0.45, 0.2], scale: [1, 1, 0.5], rough: 0.9 }); } },
  },
  celeste: {
    skin: '#d99a68', sleeve: '#1b1d28', brow: '#3a2a22', lashes: true, wide: 1.05,
    body: (k) => { k.add(torso(1.15), '#1b1d28', { rough: 0.7 }); k.add(warp(torso(1.2), (p) => { p.y = Math.min(p.y, -0.62); }), (p) => (Math.floor(p.x * 9 + 20) % 2 ? '#d7263d' : '#f5b81c'), { rough: 0.6 }); k.add(warp(ring(0.36, 0.12, 24, 8), (p) => { p.z *= 0.8; }), (p) => (Math.sin(p.x * 30) > 0.5 ? '#ffd24a' : '#1b8a4b'), { at: [0, -0.16, 0.02], rot: [PI / 2 - 0.25, 0, 0], rough: 0.7 }); },
    head: (k) => { const h = cap('', 0.585, 0.6); k.add(h.g, (p) => (Math.sin(p.x * 16) * Math.sin(p.y * 16 + 1) > 0.55 ? '#ffd24a' : '#c8202f'), { at: [0, 0.05, -0.06], rot: [-0.42, 0, 0], rough: 0.55 }); k.add(warp(ball(0.36, 18), (p) => { p.y *= 1.3; }), '#c8202f', { at: [0, -0.3, -0.3], rough: 0.55 }); k.add(warp(cyl(0.62, 0.56, 0.12, 28), () => 0), '#1b1d28', { at: [0, 0.6, -0.12], rot: [-0.1, 0, 0.05], rough: 0.7 }); k.add(warp(ball(0.36, 20), (p) => { p.y *= 0.55; }), '#1b1d28', { at: [0, 0.68, -0.12], rough: 0.7 }); k.add(ball(0.1, 12), '#1b1d28', { at: [0.44, 0.7, 0.12], rough: 0.8 }); for (const s of [-1, 1]) k.add(cone(0.06, 0.2, 10), '#ffd24a', { at: [s * 0.51, -0.24, 0.1], rot: [0, 0, 0], metal: 0.8, rough: 0.15 }); },
  },
  jaquim: {
    skin: '#d99b72', sleeve: '#6b4a2c', brow: '#e9e6de', browW: 1.6, moust: '#e9e6de', nose: 0.13,
    body: (k) => { k.add(torso(1.16), '#6b4a2c', { rough: 0.95 }); for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; k.add(ball(0.12, 8), '#f1ead9', { at: [Math.cos(a) * 0.42, -0.18 + 0.03 * Math.sin(i * 5), Math.sin(a) * 0.36], rough: 1 }); } k.add(cyl(0.03, 0.03, 0.5, 6), '#c8202f', { at: [0, -0.62, chest(1.16, 0, -0.62)], rot: [-0.12, 0, 0] }); },
    head: (k) => { curls(k, '#e9e6de', [[-0.5, 0.0, -0.05, 0.15], [0.5, 0.0, -0.05, 0.15], [0, -0.05, -0.4, 0.3], [-0.3, -0.42, 0.22, 0.17], [0.3, -0.42, 0.22, 0.17], [0, -0.52, 0.26, 0.2], [-0.46, -0.26, 0.1, 0.16], [0.46, -0.26, 0.1, 0.16]]); k.add(warp(ball(0.6, 26), (p) => { p.y *= 0.42; p.z *= 1.08; }), (p) => mix('#4f4a44', '#7d766c', Math.abs(Math.sin(p.x * 22) * Math.sin(p.z * 22))), { at: [0, 0.4, 0.02], rot: [0.1, 0, 0], rough: 0.95 }); k.add(warp(box(0.62, 0.07, 0.34, 0.03, 3), (p) => { p.y -= p.x * p.x * 0.35; }), '#5a544d', { at: [0, 0.29, 0.5], rot: [0.25, 0, 0], rough: 0.95 }); },
  },
  chico: {
    skin: '#cf8f5e', sleeve: '#f1ead9', brow: '#3a322c', browW: 1.2, moust: '#3a322c',
    body: (k) => { k.add(torso(1.14), '#f1ead9', { rough: 0.8 }); for (const s of [-1, 1]) k.add(warp(torso(1.18), (p) => { if (s * p.x < 0.17) p.x = s * 0.17; }), '#2b2b30', { rough: 0.8 }); k.add(warp(torso(1.17), (p) => { p.y = Math.max(-1.3, Math.min(p.y, -0.95)); }), '#c8202f', { rough: 0.7 }); },
    head: (k) => { curls(k, '#4a413a', [[-0.49, 0.02, -0.06, 0.13], [0.49, 0.02, -0.06, 0.13], [0, 0, -0.4, 0.3]]); k.add(warp(cyl(0.95, 0.95, 0.05, 36), (p) => { p.y += (p.x * p.x) * 0.12 - p.z * p.z * 0.05; }), '#26262c', { at: [0, 0.3, 0.02], rot: [0.16, 0, 0], rough: 0.7 }); k.add(cyl(0.48, 0.52, 0.32, 30), '#26262c', { at: [0, 0.46, -0.03], rot: [0.12, 0, 0], rough: 0.7 }); k.add(cyl(0.53, 0.535, 0.09, 30), '#c8202f', { at: [0, 0.36, -0.01], rot: [0.12, 0, 0] }); k.add(tube([[0.14, -0.24, 0.47], [0.3, -0.27, 0.6], [0.44, -0.24, 0.7]], 0.014, 8, 5), '#e2c25a'); },
  },
  gary: {
    skin: '#ff7f66', blush: '#ff4a3a', sleeve: '#18a0a8', brow: '#e8b45a', eye: 1.05,
    body: (k) => { k.add(torso(1.22), (p) => { const n = Math.sin(p.x * 11 + 1) * Math.sin(p.y * 10); return n > 0.55 ? '#ffd23a' : n < -0.6 ? '#ff7ac0' : '#18a0a8'; }, { rough: 0.6 }); k.add(warp(torso(1.22), (p) => { p.y = Math.max(p.y, -0.42); const l = Math.max(0.01, 0.2 * (1 - (0.02 - p.y) / 0.46)); if (p.z < 0) p.z = 0; if (Math.abs(p.x) > l) p.x = Math.sign(p.x) * l; p.z += 0.012; }), '#ff8f78', { rough: 0.4 }); k.add(tube(chain(1.22, 0.3, -0.5), 0.02, 26, 6), '#26262c'); k.add(box(0.36, 0.24, 0.16, 0.05), '#26262c', { at: [0, -0.6, 0.7], rough: 0.3 }); k.add(cyl(0.09, 0.09, 0.12, 16), '#4a5a80', { at: [0, -0.6, 0.82], rot: [PI / 2, 0, 0], rough: 0.05 }); },
    head: (k) => { for (const s of [-1, 1]) curls(k, '#f0c36a', [[s * 0.5, -0.02, -0.08, 0.1], [s * 0.5, 0.12, -0.12, 0.1]]); k.add(warp(cyl(0.78, 0.8, 0.04, 32), (p) => { p.y -= (p.x * p.x + p.z * p.z) * 0.14; }), '#f7ecd2', { at: [0, 0.38, 0], rot: [0.05, 0, 0.06], rough: 0.9 }); k.add(warp(ball(0.5, 24), (p) => { p.y = Math.max(0, p.y) * 0.8; }), '#f7ecd2', { at: [0, 0.38, -0.01], rot: [0.05, 0, 0.06], rough: 0.9 }); k.add(cyl(0.505, 0.51, 0.08, 28), '#18a0a8', { at: [0, 0.43, -0.01], rot: [0.05, 0, 0.06] }); k.add(box(0.24, 0.1, 0.03, 0.03), '#ffffff', { at: [0, -0.03, 0.56], rough: 0.8 }); },
  },
  rei: {
    skin: '#f6cfae', sleeve: '#b9c2d4', brow: '#c98a3a', nose: 0.09,
    body: (k) => { k.add(torso(1.08), (p) => mix('#8d99b3', '#e6ebf5', Math.abs(Math.sin(p.y * 12)) * 0.8 + 0.2), { metal: 0.75, rough: 0.2 }); for (const s of [-1, 1]) k.add(warp(ball(0.3, 16), (p) => { p.y *= 0.8; }), '#ccd4e4', { at: [s * 0.56, -0.24, 0], metal: 0.75, rough: 0.18 }); for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; k.add(warp(ball(0.13, 8), (p) => { p.x *= 0.45; }), '#ffffff', { at: [Math.sin(a) * 0.36, -0.03, Math.cos(a) * 0.34], rot: [0, a, 0], rough: 0.7 }); } k.add(box(0.1, 0.46, 0.04, 0.02), '#c8202f', { at: [0, -0.62, chest(1.08, 0, -0.62) + 0.01], rot: [-0.12, 0, 0] }); k.add(box(0.34, 0.1, 0.04, 0.02), '#c8202f', { at: [0, -0.55, chest(1.08, 0, -0.55) + 0.01], rot: [-0.15, 0, 0] }); },
    head: (k) => { curls(k, '#e0a14a', [[-0.48, 0.1, -0.05, 0.17], [0.48, 0.1, -0.05, 0.17], [-0.3, 0.38, 0.12, 0.2], [0.3, 0.38, 0.12, 0.2], [0, 0.44, 0.1, 0.22], [0, 0.1, -0.35, 0.42], [-0.5, -0.12, -0.1, 0.14], [0.5, -0.12, -0.1, 0.14]]); k.add(cone(0.1, 0.26, 10), '#e0a14a', { at: [0, -0.56, 0.36], rot: [PI + 0.15, 0, 0], rough: 0.6 }); k.add(cyl(0.43, 0.38, 0.17, 26), '#ffd24a', { at: [0, 0.6, 0], metal: 0.8, rough: 0.12 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; k.add(cone(0.085, 0.24, 8), '#ffd24a', { at: [Math.cos(a) * 0.4, 0.78, Math.sin(a) * 0.4], metal: 0.8, rough: 0.12 }); k.add(ball(0.045, 8), i % 2 ? '#ff2e4a' : '#2f7bff', { at: [Math.cos(a) * 0.42, 0.6, Math.sin(a) * 0.42], rough: 0.05 }); } },
  },
  mimosa: {
    skin: '#ffffff', sleeve: '#ffffff', brow: '#1d1d24', cow: true, eye: 1.25, lashes: true, mouthY: -0.12,
    body: (k) => { k.add(torso(1.3), (p) => (Math.sin(p.x * 5 + 1) * Math.sin(p.y * 5) > 0.25 ? '#22222a' : '#ffffff'), { rough: 0.5 }); k.add(ring(0.33, 0.055, 24, 8), '#c8202f', { at: [0, -0.1, 0.05], rot: [PI / 2 - 0.2, 0, 0] }); k.add(lathe([[0.02, 0.16], [0.09, 0.14], [0.12, 0.02], [0.17, -0.12], [0.0, -0.1]], 18), '#ffd24a', { at: [0, -0.36, chest(1.3, 0, -0.36) + 0.08], metal: 0.8, rough: 0.15 }); },
    head: (k) => {
      k.add(warp(ball(0.26, 20), (p) => { p.x *= 1.45; p.y *= 0.95; }), (p) => mix('#f79ab0', '#ffc2cf', p.y * 2 + 0.5), { at: [0, -0.25, 0.36], rough: 0.3 });
      for (const s of [-1, 1]) { k.add(ball(0.045, 10), '#8a3f52', { at: [s * 0.13, -0.17, 0.6], scale: [1, 1.3, 0.5] }); k.add(warp(ball(0.2, 14), (p) => { p.x *= 1.35; p.y *= 0.6; p.z *= 0.5; }), s > 0 ? '#22222a' : '#ffffff', { at: [s * 0.62, 0.2, -0.05], rot: [0, 0, -s * 0.25], rough: 0.5 }); k.add(warp(ball(0.13, 12), (p) => { p.x *= 1.3; p.y *= 0.55; p.z *= 0.4; }), '#f79ab0', { at: [s * 0.62, 0.19, 0.04], rot: [0, 0, -s * 0.25] }); k.add(cone(0.085, 0.3, 12), '#f3e3bd', { at: [s * 0.3, 0.6, -0.02], rot: [0, 0, -s * 0.35], rough: 0.2 }); }
      k.add(warp(ball(0.3, 18), (p) => { p.z *= 0.5; }), '#22222a', { at: [0.26, 0.17, 0.3], rot: [0.1, 0.5, 0], rough: 0.4 });
      for (const [x, y, c] of [[-0.1, 0.52, '#7f8fe0'], [0.08, 0.55, '#a78bea'], [0, 0.47, '#8fa8f5'], [-0.02, 0.6, '#6f7fd8'], [0.14, 0.47, '#8f7fe0'], [-0.16, 0.45, '#a9b8ff']] as const) k.add(ball(0.095, 10), c, { at: [x, y, 0.26], rough: 0.5 });
      k.add(ball(0.09, 8), '#3fae4a', { at: [0.24, 0.43, 0.22], scale: [1.4, 0.5, 0.7] });
    },
  },
};
function heart2() { const h = new THREE.Shape(); h.moveTo(0, -0.45); h.bezierCurveTo(-0.6, 0, -0.45, 0.45, -0.2, 0.42); h.bezierCurveTo(-0.06, 0.4, 0, 0.3, 0, 0.2); h.bezierCurveTo(0, 0.3, 0.06, 0.4, 0.2, 0.42); h.bezierCurveTo(0.45, 0.45, 0.6, 0, 0, -0.45); return h; }

const FEEL: Record<Feeling, { brow: number; tilt: number; eye: number; mouth: 'smile' | 'open' | 'o' | 'flat' | 'frown'; lean: number; arms: number }> = {
  idle: { brow: 0, tilt: 0, eye: 1, mouth: 'smile', lean: 0, arms: 0 },
  happy: { brow: 0.05, tilt: 0.12, eye: 0.35, mouth: 'open', lean: 0.03, arms: 0.75 },
  wow: { brow: 0.11, tilt: 0.05, eye: 1.28, mouth: 'o', lean: -0.05, arms: 1.25 },
  worry: { brow: 0.05, tilt: 0.42, eye: 1.05, mouth: 'flat', lean: 0.05, arms: 0.35 },
  sad: { brow: 0.02, tilt: 0.5, eye: 0.72, mouth: 'frown', lean: 0.12, arms: 0 },
  angry: { brow: -0.05, tilt: -0.48, eye: 0.85, mouth: 'frown', lean: 0.06, arms: 1.0 },
  sleepy: { brow: -0.02, tilt: 0.12, eye: 0.08, mouth: 'flat', lean: 0.14, arms: 0 },
};

/** A vinyl-toy person from the waist up. Faces mix two sliders (brows, eyes) with five mouths. */
export class Person {
  group = new THREE.Group();
  head = new THREE.Group();
  feel: Feeling = 'idle';
  talk = 0; // 0..1, how wide the mouth is right now
  look = new THREE.Vector2();
  private arms: THREE.Group[] = [];
  private eyes: THREE.Mesh[] = [];
  private brows: THREE.Mesh[] = [];
  private mouths: Record<string, THREE.Mesh> = {};
  private s = { brow: 0, tilt: 0, eye: 1, lean: 0, arms: 0 };
  private blink = 2;
  private jump = 0;
  private seed = Math.random() * 9;
  constructor(readonly who: Who, mat: ToyMaterial = toyMaterial(FACE_MOOD), hold = false) {
    const d = DEFS[who], m = (g: THREE.BufferGeometry) => new THREE.Mesh(g, mat);
    const body = new Kit(); d.body(body);
    if (!d.cow) body.add(cyl(0.14, 0.17, 0.2, 14), d.skin, { at: [0, 0.03, 0] });
    this.group.add(m(body.done()));
    const h = new Kit(), wide = d.wide ?? 1;
    const spots = (p: THREE.Vector3) => { const b = Math.hypot(Math.abs(p.x) - 0.3, p.y + 0.12); return b < 0.17 && p.z > 0.2 ? mix(d.blush ?? '#ff8f7a', d.skin, Math.min(1, b / 0.17) ** 1.5 * 0.55 + 0.45) : mix(d.skin, d.skin, 0); };
    h.add(warp(ball(0.5, 32, 24), (p) => { p.x *= wide * (p.y < 0 ? 1.03 : 0.99); p.y *= 1.02; }), d.cow ? (d.skin) : spots, { rough: 0.42 });
    if (!d.cow) { h.add(ball(d.nose ?? 0.095, 14), mix(d.skin, d.blush ?? '#e8604a', 0.28), { at: [0, -0.07, 0.52], scale: [1, 0.9, 0.9], rough: 0.35 }); for (const s of [-1, 1]) h.add(ball(0.11, 12), mix(d.skin, '#d8705a', 0.15), { at: [s * 0.5 * wide, -0.02, 0.0], scale: [0.55, 1, 0.8], rough: 0.4 }); }
    if (d.moust) for (const s of [-1, 1]) h.add(warp(ball(0.15, 14), (p) => { p.x *= 1.35; p.y = p.y * 0.55 - Math.abs(p.x) * 0.2 * (s * p.x > 0 ? 1 : 0); p.z *= 0.6; }), d.moust, { at: [s * 0.12, -0.17, 0.48], rot: [0, s * 0.2, s * -0.12], rough: 0.7 });
    d.head(h);
    this.head.add(m(h.done()));
    this.head.position.y = 0.52;
    this.group.add(this.head);
    const es = d.eye ?? 1;
    for (const s of [-1, 1]) {
      const e = new Kit().add(ball(0.075 * es, 16), '#1b1420', { scale: [0.86, 1.15, 0.55], rough: 0.03 }).add(ball(0.026 * es, 8), '#ffffff', { at: [0.022, 0.034, 0.036], glow: 0.5 });
      if (d.lashes) for (let i = 0; i < 3; i++) e.add(tube([[s * 0.035, 0.055, 0.0], [s * (0.09 + i * 0.012), 0.085 - i * 0.035, 0.01]], 0.01, 3, 4), '#1b1420');
      const eye = m(e.done()); eye.position.set(s * 0.19, 0.04, 0.445); this.head.add(eye); this.eyes.push(eye);
      const b = m(new Kit().add(warp(box(0.2 * (d.browW ?? 1), 0.05 * (d.browW ?? 1), 0.05, 0.02, 3), (p) => { p.y -= p.x * p.x * 1.6; }), d.brow, { rough: 0.8 }).done()); b.position.set(s * 0.19, 0.22, 0.475); b.userData.s = s; this.head.add(b); this.brows.push(b);
      const arm = new THREE.Group(), a = new Kit();
      a.add(new THREE.CapsuleGeometry(0.135, 0.42, 5, 12), d.sleeve, { at: [0, -0.26, 0], rough: 0.65 }); a.add(ball(0.135, 14), d.hand ?? (d.cow ? '#3a3038' : d.skin), { at: [0, -0.6, 0.02], rough: 0.4 });
      if (hold && s === 1) a.join(coffee(), { at: [0, -0.62, 0.22], scale: 0.5 });
      arm.add(m(a.done())); arm.position.set(s * 0.56, -0.24, 0.06); arm.userData.s = s; this.group.add(arm); this.arms.push(arm);
    }
    const y = d.mouthY ?? 0, my = -0.25 + y, mz = d.cow ? 0.6 : 0.445, arc = (a: number, r: number) => { const p: [number, number, number][] = []; for (let i = 0; i <= 8; i++) { const q = ((i / 8) * 2 - 1); p.push([q * r, a * (1 - q * q), -0.06 * q * q]); } return tube(p, 0.02, 14, 6); };
    const add = (n: string, k: Kit) => { const x = m(k.done()); x.position.set(0, my, mz); this.head.add(x); this.mouths[n] = x; };
    add('smile', new Kit().add(arc(-0.06, 0.12), '#8a2f2a')); add('frown', new Kit().add(arc(0.05, 0.1), '#8a2f2a', { at: [0, -0.04, 0] })); add('flat', new Kit().add(arc(0.012, 0.08), '#8a2f2a', { at: [0, -0.02, 0] }));
    const lip = new THREE.Shape(); lip.moveTo(-0.15, 0.03); lip.quadraticCurveTo(0, -0.01, 0.15, 0.03); lip.quadraticCurveTo(0.12, -0.17, 0, -0.17); lip.quadraticCurveTo(-0.12, -0.17, -0.15, 0.03);
    add('open', new Kit().add(puff(lip, 0.01, 0.012, 1, 8), '#5a1418', { rough: 0.3 }).add(warp(ball(0.075, 12), (p) => { p.y *= 0.55; p.z *= 0.3; }), '#ff7a7a', { at: [0, -0.12, 0.018] }).add(box(0.2, 0.035, 0.02, 0.012), '#ffffff', { at: [0, 0.0, 0.018] }));
    add('o', new Kit().add(warp(ball(0.075, 16), (p) => { p.y *= 1.25; p.z *= 0.35; }), '#5a1418', { at: [0, -0.05, 0] }));
  }
  hop() { this.jump = 1; }
  update(dt: number) {
    const t = clock.value + this.seed, f = FEEL[this.feel], s = this.s, k = Math.min(1, dt * 11);
    s.brow += (f.brow - s.brow) * k; s.tilt += (f.tilt - s.tilt) * k; s.eye += (f.eye - s.eye) * k; s.lean += (f.lean - s.lean) * k * 0.6; s.arms += (f.arms - s.arms) * k * 0.6;
    this.jump = Math.max(0, this.jump - dt * 2.4);
    if ((this.blink -= dt) < -0.13) this.blink = 1.5 + Math.random() * 3.5;
    const lid = this.blink < 0 ? 0.06 : 1;
    for (const e of this.eyes) { e.scale.y = Math.max(0.06, s.eye * lid); e.scale.x = 0.94 + s.eye * 0.06; e.position.x = Math.sign(e.position.x) * 0.19 + this.look.x * 0.035; e.position.y = 0.04 + this.look.y * 0.03; }
    for (const b of this.brows) { b.position.y = 0.225 + s.brow + Math.sin(t * 1.3) * 0.004; b.rotation.z = -(b.userData.s as number) * s.tilt; }
    const talking = this.talk > 0.05, name = talking ? 'open' : f.mouth;
    for (const n in this.mouths) this.mouths[n]!.visible = n === name;
    this.mouths.open!.scale.set(talking ? 0.75 + this.talk * 0.2 : 1, talking ? 0.25 + this.talk * 0.95 : 0.85, 1);
    const j = Math.sin((1 - this.jump) * PI) * (this.jump > 0 ? 0.24 : 0), br = Math.sin(t * 2.1) * 0.012;
    this.group.position.y = j; this.group.scale.set(1 - br * 0.4, 1 + br, 1);
    this.head.rotation.set(s.lean + Math.sin(t * 1.1) * 0.025 - this.talk * 0.05 - this.look.y * 0.12, Math.sin(t * 0.7) * 0.07 + this.look.x * 0.32, Math.sin(t * 0.9 + 1) * 0.035 + (this.feel === 'happy' ? Math.sin(t * 6) * 0.05 : 0));
    this.head.position.y = 0.52 + br * 0.5;
    for (const a of this.arms) { const q = a.userData.s as number; a.rotation.set(-s.arms * 0.95 - 0.12 + Math.sin(t * 2 + q) * 0.03, 0, q * (0.2 + s.arms * 0.55) + (s.arms > 0.6 ? Math.sin(t * 9 + q) * 0.13 : 0)); }
  }
}
