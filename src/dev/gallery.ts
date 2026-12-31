import * as THREE from 'three';
import * as P from '../render/pieces';
import { BOARD_MOOD, toyMaterial } from '../render/toy';
// Development page: every piece at board size and close up.
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
r.toneMapping = THREE.NoToneMapping;
const s = new THREE.Scene(); s.background = new THREE.Color('#2b4a86');
const cam = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, 0.1, 100); cam.position.set(0, -1.2, 17.5); cam.lookAt(0, 0, 0);
const m = toyMaterial(BOARD_MOOD);
const one = [P.nata, P.sardine, P.heart, P.basil, P.grapes, P.coffee, P.tram, P.drum, P.gull, P.rooster, () => P.crate(1), () => P.crate(2), () => P.crate(3), P.paper, P.careto, P.cod, P.chestnut, P.net, P.fogPuff];
let tris = 0;
one.forEach((f, i) => { const g = f(); tris = Math.max(tris, g.attributes.position!.count / 3); console.log(f.name, g.attributes.position!.count / 3); const k = new THREE.Mesh(g, m); k.position.set((i % 7) * 1.6 - 4.8, 2.6 - ((i / 7) | 0) * 1.6, 0); k.scale.setScalar(1.4); s.add(k); });
[P.car, P.roaster].forEach((f, i) => { const g = f(); console.log(f.name, g.attributes.position!.count / 3); const k = new THREE.Mesh(g, m); k.position.set(3.1 + i * 2, -1, 0); k.scale.setScalar(0.95); s.add(k); });
for (let i = 0; i < 18; i++) { const k = new THREE.Mesh(one[i % 10]!(), m); k.position.set(i * 0.6 - 5.1, -2.7, 0); k.scale.setScalar(0.6); s.add(k); }
r.render(s, cam); (window as unknown as { ready: boolean }).ready = true;
