import * as THREE from 'three';
import { Stage } from '../render/stage';
import { logo, portugal } from '../render/map';
import { BOARD_MOOD, clock, toyMaterial } from '../render/toy';
const stage = new Stage(document.getElementById('c') as HTMLCanvasElement); stage.setQuality('high'); stage.resize(innerWidth, innerHeight, true);
const t0 = performance.now(), p = portugal(), z = Number(new URLSearchParams(location.search).get('z') ?? 0);
stage.world.add(p.scene); stage.worldCam.position.set(-1.5, 19, 17 + z); stage.worldCam.lookAt(-1.5, 0, z - 1); stage.worldCam.fov = 42; stage.worldCam.updateProjectionMatrix(); stage.gl.shadowMap.needsUpdate = true;
const l = new THREE.Mesh(logo(), toyMaterial(BOARD_MOOD)); l.position.set(5.5, 2.4, 0); stage.board.add(l); stage.boardCam.position.z = 22;
for (let i = 0; i < 4; i++) { clock.value += 2; p.update(clock.value, 0.016); stage.render(0.016); }
console.log('built in', Math.round(performance.now() - t0), 'ms', stage.gl.info.render.triangles);
(window as unknown as { ready: boolean }).ready = true;
