import * as THREE from 'three';
import { BOARD_MOOD, toyMaterial } from '../render/toy';
import { tileTexture } from '../render/azulejo';

/** Photographs every model once and keeps the pictures for the interface. */
export function makeIcons(gl: THREE.WebGLRenderer, models: Record<string, THREE.BufferGeometry>, size = 144): Record<string, string> {
  const out: Record<string, string> = {}, rt = new THREE.WebGLRenderTarget(size, size, { samples: 4, colorSpace: THREE.NoColorSpace }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 50), mat = toyMaterial(BOARD_MOOD), px = new Uint8Array(size * size * 4);
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const cx = cv.getContext('2d')!, im = cx.createImageData(size, size), bg = gl.getClearColor(new THREE.Color()), al = gl.getClearAlpha();
  gl.setClearColor(0x000000, 0);
  const keep: HTMLCanvasElement[] = [];
  const lut = new Uint8Array(256); for (let i = 0; i < 256; i++) { let c = i / 255; const o = Math.max(c - 0.72, 0); c = Math.min(c, 0.72) + o / (1 + o * 2.6); lut[i] = Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)); }
  for (const [k, g] of Object.entries(models)) {
    if (['cursor', 'gullWing', 'gullBody'].includes(k)) continue;
    g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), m = new THREE.Mesh(g, mat), big = Math.max(s.x, s.y);
    m.position.copy(c).negate(); scene.add(m); cam.position.set(0, 0, (big * 0.56) / Math.tan(Math.PI / 18) + s.z / 2); cam.lookAt(0, 0, 0);
    gl.setRenderTarget(rt); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(rt, 0, 0, size, size, px); scene.remove(m);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = (y * size + x) * 4, d = ((size - 1 - y) * size + x) * 4, A = px[a + 3]!, q = A ? 255 / A : 0; for (let j = 0; j < 3; j++) im.data[d + j] = lut[Math.min(255, Math.round(px[a + j]! * q))]!; im.data[d + 3] = A; }
    cx.putImageData(im, 0, 0); out[k] = cv.toDataURL('image/png');
    if (k === 'nata' || k === 'sardine') { const c2 = document.createElement('canvas'); c2.width = c2.height = size; c2.getContext('2d')!.drawImage(cv, 0, 0); keep.push(c2); }
  }
  gl.setRenderTarget(null); gl.setClearColor(bg, al); rt.dispose(); mat.dispose();
  const t = tileTexture(0), src = t.image as CanvasImageSource; cx.clearRect(0, 0, size, size); cx.save(); cx.beginPath(); cx.roundRect(12, 12, size - 24, size - 24, 14); cx.clip(); cx.drawImage(src, 12, 12, size - 24, size - 24); cx.restore(); cx.lineWidth = 5; cx.strokeStyle = '#ffffffcc'; cx.beginPath(); cx.roundRect(14, 14, size - 28, size - 28, 12); cx.stroke(); out.tile = cv.toDataURL('image/png'); t.dispose();
  // The shuffle button: two pieces chasing each other.
  cx.clearRect(0, 0, size, size); const q = size * 0.56; cx.drawImage(keep[0]!, 0, 0, q, q); cx.drawImage(keep[1]!, size - q, size - q, q, q); cx.lineWidth = 11; cx.lineCap = 'round'; cx.lineJoin = 'round';
  for (const s of [0, 1]) { cx.save(); cx.translate(size / 2, size / 2); cx.rotate(s * Math.PI); for (const [c, w] of [['#0d2a66', 17], ['#f7b91c', 9]] as const) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.arc(0, 0, size * 0.36, -1.15, -0.25); cx.stroke(); cx.beginPath(); cx.moveTo(size * 0.24, -size * 0.14); cx.lineTo(size * 0.35, -size * 0.06); cx.lineTo(size * 0.42, -size * 0.18); cx.stroke(); } cx.restore(); }
  out.shuffle = cv.toDataURL('image/png');
  return out;
}
