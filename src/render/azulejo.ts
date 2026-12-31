import * as THREE from 'three';

/** Tile patterns drawn with a pen of four mirrored quarters, the way the real ones repeat. One per region. */
interface Style { bg: string; a: string; b: string; c: string; motif: number }
export const TILE_STYLES: Style[] = [
  { bg: '#f3f6fb', a: '#1746b0', b: '#5f93e6', c: '#f2b51d', motif: 0 }, // Lisboa
  { bg: '#f6f4ec', a: '#173f94', b: '#7ea6e8', c: '#173f94', motif: 1 }, // Porto
  { bg: '#fbf6e6', a: '#c8202f', b: '#1c8a4b', c: '#f2b51d', motif: 2 }, // Minho
  { bg: '#eef7fa', a: '#0c6f9c', b: '#62c0dc', c: '#ef7d32', motif: 3 }, // Nazaré
  { bg: '#f7f1e8', a: '#7a3a1c', b: '#d08a4a', c: '#274a7a', motif: 4 }, // Serra
  { bg: '#fdf8ea', a: '#1f5fc4', b: '#f0b62a', c: '#d5772a', motif: 5 }, // Alentejo
  { bg: '#fbf3e2', a: '#d2602a', b: '#18a0a8', c: '#f2b51d', motif: 6 }, // Algarve
  { bg: '#eef6ef', a: '#2a6b8f', b: '#6fbf73', c: '#b46fc0', motif: 7 }, // Ilhas
];

function quarter(c: CanvasRenderingContext2D, s: Style, S: number) {
  // Drawn in the top-left quarter; the middle of the tile is at (S, S).
  const arc = (x: number, y: number, r: number, w: number, col: string) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
  const dot = (x: number, y: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const leaf = (x: number, y: number, len: number, w: number, an: number, col: string) => { c.save(); c.translate(x, y); c.rotate(an); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * 0.45, -w, len, 0); c.quadraticCurveTo(len * 0.45, w, 0, 0); c.fill(); c.restore(); };
  const D = Math.PI / 4;
  switch (s.motif) {
    case 0: arc(0, 0, S * 0.62, S * 0.09, s.a); arc(0, 0, S * 0.46, S * 0.03, s.b); dot(0, 0, S * 0.26, s.a); dot(0, 0, S * 0.13, s.c); leaf(S, S, S * 0.62, S * 0.17, D * 5, s.a); leaf(S, S, S * 0.5, S * 0.11, D * 4, s.b); leaf(S, S, S * 0.5, S * 0.11, D * 6, s.b); dot(S, S, S * 0.13, s.c); dot(S, S * 0.12, S * 0.07, s.a); dot(S * 0.12, S, S * 0.07, s.a); break;
    case 1: c.fillStyle = s.b; c.beginPath(); c.moveTo(S, 0); c.lineTo(0, S); c.lineTo(0, S * 0.72); c.lineTo(S * 0.72, 0); c.fill(); leaf(S, S, S * 0.8, S * 0.2, D * 5, s.a); leaf(S * 0.5, S * 0.5, S * 0.4, S * 0.12, D * 3.2, s.a); leaf(S * 0.5, S * 0.5, S * 0.4, S * 0.12, D * 6.8, s.a); dot(0, 0, S * 0.2, s.a); dot(0, 0, S * 0.1, s.bg); dot(S, S, S * 0.17, s.b); dot(S, S, S * 0.08, s.a); break;
    case 2: leaf(S, S, S * 0.7, S * 0.26, D * 5, s.a); leaf(S, S, S * 0.62, S * 0.13, D * 4, s.b); leaf(S, S, S * 0.62, S * 0.13, D * 6, s.b); dot(S, S, S * 0.15, s.c); arc(0, 0, S * 0.36, S * 0.05, s.b); dot(0, 0, S * 0.22, s.a); dot(0, 0, S * 0.09, s.c); dot(S * 0.5, S * 0.14, S * 0.055, s.c); dot(S * 0.14, S * 0.5, S * 0.055, s.c); break;
    case 3: for (let i = 0; i < 4; i++) arc(0, 0, S * (0.3 + i * 0.22), S * 0.075, i % 2 ? s.b : s.a); dot(0, 0, S * 0.14, s.c); leaf(S, S, S * 0.36, S * 0.14, D * 5, s.a); dot(S, S, S * 0.13, s.c); break;
    case 4: c.fillStyle = s.b; c.beginPath(); c.moveTo(S, S * 0.1); c.lineTo(S * 0.1, S); c.lineTo(S, S); c.fill(); c.fillStyle = s.bg; c.beginPath(); c.moveTo(S, S * 0.36); c.lineTo(S * 0.36, S); c.lineTo(S, S); c.fill(); for (let i = 1; i < 8; i += 2) leaf(S, S, S * 0.5, S * 0.06, Math.PI + (i / 8) * Math.PI / 2, s.a); dot(S, S, S * 0.1, s.c); c.fillStyle = s.a; c.fillRect(0, 0, S * 0.24, S * 0.24); c.fillStyle = s.c; c.fillRect(0, 0, S * 0.11, S * 0.11); break;
    case 5: leaf(0, 0, S * 1.05, S * 0.2, D, s.a); arc(S, S, S * 0.34, S * 0.08, s.b); dot(S, S, S * 0.16, s.c); arc(0, 0, S * 0.5, S * 0.05, s.b); leaf(0, 0, S * 0.5, S * 0.09, 0.2, s.c); leaf(0, 0, S * 0.5, S * 0.09, Math.PI / 2 - 0.2, s.c); dot(0, 0, S * 0.1, s.a); break;
    case 6: { c.fillStyle = s.b; c.beginPath(); for (let i = 0; i < 9; i++) { const an = Math.PI + (i / 8) * (Math.PI / 2), r = i % 2 ? S * 0.52 : S * 0.86; c.lineTo(S + Math.cos(an) * r, S + Math.sin(an) * r); } c.lineTo(S, S); c.fill(); c.fillStyle = s.a; c.beginPath(); for (let i = 0; i < 9; i++) { const an = Math.PI + (i / 8) * (Math.PI / 2), r = i % 2 ? S * 0.24 : S * 0.5; c.lineTo(S + Math.cos(an) * r, S + Math.sin(an) * r); } c.lineTo(S, S); c.fill(); dot(S, S, S * 0.12, s.c); arc(0, 0, S * 0.24, S * 0.06, s.a); dot(0, 0, S * 0.1, s.c); break; }
    default: for (const [x, y, r] of [[0, 0, 0.26], [S, S, 0.3]] as const) for (let i = 0; i < 10; i++) leaf(x, y, S * r * 1.5, S * 0.08, (i / 10) * Math.PI * 2, i % 2 ? s.c : s.a); dot(0, 0, S * 0.09, s.bg); dot(S, S, S * 0.1, s.bg); leaf(S * 0.5, S * 0.5, S * 0.32, S * 0.1, D * 3, s.b); leaf(S * 0.5, S * 0.5, S * 0.32, S * 0.1, D * 7, s.b);
  }
}

export function drawTile(style: number, size = 256): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d')!, s = TILE_STYLES[style % TILE_STYLES.length]!, h = size / 2;
  c.fillStyle = s.bg; c.fillRect(0, 0, size, size);
  for (let q = 0; q < 4; q++) { c.save(); c.translate(q & 1 ? size : 0, q & 2 ? size : 0); c.scale(q & 1 ? -1 : 1, q & 2 ? -1 : 1); c.beginPath(); c.rect(0, 0, h, h); c.clip(); quarter(c, s, h); c.restore(); }
  // Brush: small uneven patches of thinner glaze.
  c.globalCompositeOperation = 'soft-light';
  for (let i = 0; i < 40; i++) { const x = (i * 97.3) % size, y = (i * 57.7) % size, r = size * (0.06 + ((i * 13) % 7) / 60); const g = c.createRadialGradient(x, y, 0, x, y, r); const l = i % 2 ? '255,255,255' : '30,50,110'; g.addColorStop(0, `rgba(${l},.28)`); g.addColorStop(1, `rgba(${l},0)`); c.fillStyle = g; c.fillRect(0, 0, size, size); }
  return cv;
}
export function tileTexture(style: number): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(drawTile(style));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
