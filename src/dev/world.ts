import { Stage } from '../render/stage';
import { PLACES } from '../render/world';
import { clock } from '../render/toy';
// Development page: ?p=0..7 shows one landscape.
const stage = new Stage(document.getElementById('c') as HTMLCanvasElement); stage.setQuality('high'); stage.resize(innerWidth, innerHeight, true);
const q = new URLSearchParams(location.search), t0 = performance.now(), p = PLACES[Number(q.get('p') ?? 0)]!();
stage.world.add(p.scene); stage.worldCam.position.copy(p.cam.pos); stage.worldCam.lookAt(p.cam.look); stage.worldCam.fov = p.cam.fov; stage.worldCam.updateProjectionMatrix(); stage.gl.shadowMap.needsUpdate = true;
stage.focus = Number(q.get('f') ?? 0);
for (let i = 0; i < 4; i++) { clock.value += 2; p.update(clock.value, 0.016); stage.render(0.016); }
console.log('built in', Math.round(performance.now() - t0), 'ms', stage.gl.info.render.triangles, 'triangles', stage.gl.info.render.calls, 'calls');
(window as unknown as { ready: boolean }).ready = true;
