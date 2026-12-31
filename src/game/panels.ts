import { clear, h, icon } from '../ui/dom';
import { getLang, setLang, t, tx, type Key } from '../content/text';
import { STICKERS } from '../content/album';
import type { App } from './app';
import { fresh, type Booster } from './save';
import type { Goal } from '../sim/types';
import { COLOR_KEYS } from '../render/boardview';

export const goalIcon = (g: Pick<Goal, 'kind' | 'color'>) => (g.kind === 'color' ? COLOR_KEYS[g.color!]! : ({ tile: 'tile', crate: 'crate2', paper: 'paper', car: 'car', careto: 'careto', chestnut: 'chestnut', cod: 'cod', net: 'net', fog: 'fog' } as Record<string, string>)[g.kind]!);
export const goalName = (g: Pick<Goal, 'kind' | 'color'>) => t((g.kind === 'color' ? `p_${COLOR_KEYS[g.color!]}` : `k_${g.kind}`) as Key);
export const goalRow = (app: App, goals: Goal[], left: (g: Goal) => number) => h('div.goals', {}, ...goals.map((g) => h('div.g', { title: goalName(g) }, h('img', { src: app.icons[goalIcon(g)], alt: goalName(g) }), String(left(g)))));
export const starRow = (n: number, cls = 'stars') => { const e = h(`span.${cls}`, { role: 'img', 'aria-label': t('stars', { n }) }); for (let i = 0; i < 3; i++) e.append(icon('star', i < n ? 'on' : '')); return e; };
/** Three empty slots; `land` drops a gold star into one of them. */
export const bigStars = (n: number) => h('span.bigstars', { role: 'img', 'aria-label': t('stars', { n }) }, ...[0, 1, 2].map(() => h('span.slot', {}, icon('star'))));
export const land = (row: Element, i: number) => row.children[i]?.append(icon('star', 'on'));
export const BOOSTERS: Booster[] = ['spoon', 'slipper', 'shuffle', 'five'];
export const boosterIcon = (app: App, b: Booster) => app.icons[b === 'shuffle' ? 'shuffle' : b === 'five' ? 'coffee' : b]!;

export function settings(app: App, after: () => void) {
  const s = app.save.set, draw = () => {
    const slider = (k: 'sound' | 'music' | 'voice') => { const i = h('input', { type: 'range', min: 0, max: 100, value: Math.round(s[k] * 100), 'aria-label': t(k), style: `--v:${s[k] * 100}%` }) as HTMLInputElement; i.addEventListener('input', () => { s[k] = Number(i.value) / 100; i.style.setProperty('--v', `${i.value}%`); app.audio.volumes(s.sound, s.music, s.voice); }); i.addEventListener('change', () => { app.audio.sfx('match', { chain: 2, color: 0 }); if (k === 'voice') app.audio.voice('good1'); app.keep(); }); return i; };
    const toggle = (k: 'calm' | 'buzz' | 'hints') => { const b = h('button.toggle', { role: 'switch', 'aria-checked': String(s[k]), 'aria-label': t(k) }); b.addEventListener('click', () => { s[k] = !s[k]; b.setAttribute('aria-checked', String(s[k])); app.audio.sfx('tap'); app.applySettings(); app.keep(); }); return b; };
    const pick = <V extends string>(k: string, list: [V, string][], now: V, set: (v: V) => void) => h('div.pick', { role: 'group', 'aria-label': k }, ...list.map(([v, n]) => h('button', { 'aria-pressed': String(v === now), on: { click: () => { set(v); app.audio.sfx('tap'); app.keep(); draw(); } } }, n)));
    let sure = false; const wipe = app.btn(t('erase'), () => { if (!sure) { sure = true; wipe.textContent = t('erase_sure'); return; } const keep = { ...s }; Object.assign(app.save, fresh(getLang()), { set: keep }); app.keep(); c.shut(); app.toast(app.icons.spoon!, t('erased'), ''); location.hash = ''; after(); }, '.plain'); wipe.style.fontSize = '.9em';
    clear(c.body); c.body.append(h('h2', {}, t('settings')), h('div.set', {},
      h('span', {}, t('language')), pick(t('language'), [['pt', 'Português'], ['en', 'English']], getLang(), (v) => { s.lang = v; setLang(v); }),
      h('span', {}, t('music')), slider('music'), h('span', {}, t('sound')), slider('sound'), h('span', {}, t('voice')), slider('voice'),
      h('span', {}, t('hints')), toggle('hints'), h('span', {}, t('buzz')), toggle('buzz'), h('span', {}, t('calm'), h('small', {}, t('calm_d'))), toggle('calm')),
      h('div.set', { style: 'grid-template-columns:1fr' }, h('span', {}, t('quality')), pick(t('quality'), [['auto', t('q_auto')], ['low', t('q_low')], ['medium', t('q_medium')], ['high', t('q_high')]], s.quality, (v) => { s.quality = v; app.stage.setQuality(v); })), h('div.acts', {}, wipe));
  };
  const c = app.card([], { close: () => { app.keep(); after(); }, label: t('settings') }); draw(); c.el.querySelector<HTMLElement>('.x')?.focus();
}

export function album(app: App) {
  const sv = app.save, c = app.card([], { close: () => { sv.seen = sv.seen.filter((x) => !x.startsWith('new:')); app.keep(); }, wide: true, label: t('album') });
  const grid = h('div.album'); const info = h('p.quip', { 'aria-live': 'polite' }, t('album_n', { n: sv.stickers.length, m: STICKERS.length }));
  for (const s of STICKERS) { const got = sv.stickers.includes(s.id); grid.append(h('button.sticker', { class: `${got ? '' : 'no'} ${sv.seen.includes(`new:${s.id}`) ? 'new' : ''}`, style: `--bg:${s.bg}`, on: { click: () => { app.audio.sfx(got ? 'sticker' : 'tap'); clear(info); info.append(h('b', {}, tx(s.title)), ': ', got ? tx(s.text) : tx(s.how)); } } }, h('div.art', {}, h('img', { src: app.icons[s.art], alt: '' })), h('span', {}, got ? tx(s.title) : tx(s.how)))); }
  c.body.append(h('h2', {}, t('album')), info, grid);
}
