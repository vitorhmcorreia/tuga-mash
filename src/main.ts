import '@fontsource/lilita-one';
import '@fontsource-variable/baloo-2';
import './ui/style.css';
import { h } from './ui/dom';
import { setLang, t } from './content/text';
import { Stage } from './render/stage';
import { BoardView, makeModels } from './render/boardview';
import { AudioEngine } from './audio/audio';
import { makeIcons } from './game/icons';
import { load } from './game/save';
import { App } from './game/app';
import { Flow } from './game/flow';

const canvas = document.getElementById('c') as HTMLCanvasElement, ui = document.getElementById('ui')!, boot = document.getElementById('boot'), save = load();
setLang(save.set.lang);
const fail = (msg: string) => { boot?.remove(); document.body.append(h('div.nogl', { role: 'alert' }, msg)); };

async function start() {
  let stage: Stage;
  try { stage = new Stage(canvas); } catch { fail(t('no_webgl')); return; }
  stage.auto = save.set.quality === 'auto'; stage.resize(innerWidth, innerHeight, true);
  await Promise.all([document.fonts.load('80px "Lilita One"'), document.fonts.load('600 20px "Baloo 2 Variable"')]).catch(() => {});
  const models = makeModels(), view = new BoardView(stage, models); view.ready(); view.group.visible = false;
  const app = new App(stage, view, new AudioEngine(), save, makeIcons(stage.gl, models), ui), flow = new Flow(app);
  app.show(() => flow.title()); app.resize();
  document.body.classList.add('ready'); setTimeout(() => boot?.remove(), 500);

  // ---- input
  const wake = () => app.audio.unlock();
  for (const n of ['pointerdown', 'keydown', 'touchend'] as const) addEventListener(n, wake, { passive: true });
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; (document.activeElement as HTMLElement | null)?.blur?.(); try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer has already gone */ } app.screen?.down?.(e.clientX, e.clientY, e); });
  canvas.addEventListener('pointermove', (e) => app.screen?.move?.(e.clientX, e.clientY, e));
  for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, (e) => app.screen?.up?.(e.clientX, e.clientY, e));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('wheel', (e) => { if ((e.target as Element).closest?.('.inner')) return; e.preventDefault(); app.screen?.wheel?.(e); }, { passive: false });
  addEventListener('keydown', (e) => { if (ui.querySelector('.veil, .wipe')) return; if ((e.key === 'Enter' || e.key === ' ') && document.activeElement instanceof HTMLButtonElement) return; if (app.screen?.key?.(e)) e.preventDefault(); });
  addEventListener('resize', () => { stage.resize(innerWidth, innerHeight); app.resize(); });
  document.addEventListener('visibilitychange', () => app.audio.sleep(document.hidden));
  addEventListener('pagehide', () => app.keep());
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); app.keep(); app.toast('', t('lost_gl'), ''); setTimeout(() => location.reload(), 1500); });

  // ---- loop
  let last = performance.now(), manual = false;
  const frame = (now: number) => { requestAnimationFrame(frame); if (manual) return; const ms = now - last; last = now; stage.pace(ms); app.tick(Math.min(0.05, ms / 1000)); };
  requestAnimationFrame(frame);
  Object.assign(window, { game: { app, flow, stage, view, save, manual: (b: boolean) => { manual = b; last = performance.now(); }, run: (n: number, dt = 1 / 60) => { for (let i = 0; i < n; i++) app.tick(dt); } } });
  if ('serviceWorker' in navigator && import.meta.env.PROD) keepOffline();
}
/** Once things are quiet, hand the service worker everything the game uses, voices included, so that it also works on the train. */
function keepOffline() {
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then((r) => setTimeout(() => {
    void fetch('./voice/index.json').then((x) => x.json()).catch(() => []).then((ids: string[]) => r.active?.postMessage({ keep: [...new Set([...performance.getEntriesByType('resource').map((e) => e.name), ...ids.map((i) => new URL(`./voice/${i}.mp3`, location.href).href)])] }));
  }, 9000)).catch(() => {});
}
start().catch((e: unknown) => { console.error(e); fail(t('no_webgl')); });
