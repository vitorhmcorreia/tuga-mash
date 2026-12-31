import { h, icon } from '../ui/dom';
import { t, tx, getLang } from '../content/text';
import { NAMES, REGIONS, type Line, type Who } from '../content/story';
import type { App, Screen } from './app';

/** Two people talking in front of a landscape. Tap to finish the line, tap again for the next. */
export function talk(app: App, region: number, lines: Line[], done: () => void, title = true): Screen {
  app.setPlace(region); app.stage.focus = 0.35; app.stage.worldDim = 0.92; app.view.group.visible = false; app.cast.cut(); app.audio.music(region);
  const who = h('div.who'), text = h('p', { 'aria-hidden': true }), more = h('span.more', {}, icon('play')), box = h('div.sign.say', {}, who, text, more), r = REGIONS[region]!;
  let i = -1, shown = 0, full = '', over = false, hold = title ? 1.5 : 0.2; const met = new Set<Who>();
  const sign = title ? h('div.sign.blue.rtitle', {}, h('h2', {}, tx(r.name)), h('p', {}, tx(r.sub))) : null; let gone = 0;
  const el = h('div.screen.talk', { role: 'button', tabindex: 0, 'aria-label': t('next'), on: { click: () => tap() } }, sign, box,
    h('button.btn.plain.skip', { on: { click: (e: Event) => { e.stopPropagation(); end(); } } }, t('skip')));
  box.style.visibility = 'hidden';
  const end = () => { if (over) return; over = true; app.audio.hush(); done(); };
  const rects = () => { const { w, h: H } = app.stage, tall = H > w, b = box.getBoundingClientRect(), S = Math.min(tall ? w * 0.86 : w * 0.42, H * (tall ? 0.42 : 0.66)), y = b.top - S * 0.86; const solo = ![...met].some((m) => m === 'avo') || met.size === 1; if (solo) { const c = { x: w / 2 - S * 0.6, y, w: S * 1.2, h: S }; return { avo: c, other: c }; } return { avo: { x: tall ? w * 0.5 - S * 0.12 : w * 0.56, y, w: S, h: S }, other: { x: tall ? w * 0.5 - S * 0.88 : w * 0.44 - S, y, w: S, h: S } }; };
  const seat = () => { const l = lines[i]; if (!l) return; const q = rects(); if (l.who === 'avo') { app.cast.show('avo', q.avo, 1); for (const m of met) if (m !== 'avo') app.cast.show(m, q.other, -1); } else { for (const m of met) if (m !== 'avo' && m !== l.who) { app.cast.hide(m); met.delete(m); } app.cast.show(l.who, q.other, -1); if (met.has('avo')) app.cast.show('avo', q.avo, 1); } app.cast.light(l.who); };
  const next = () => {
    if (++i >= lines.length) { end(); return; }
    const l = lines[i]!; box.style.visibility = ''; full = l[getLang()]; shown = 0; text.textContent = ''; who.textContent = tx(NAMES[l.who]).split(',')[0]!; who.classList.toggle('right', l.who === 'avo'); more.style.visibility = 'hidden';
    app.say(`${who.textContent}: ${full}`); met.add(l.who); seat(); app.cast.feel(l.who, l.feel, 60, true); app.audio.talk(l.who, full, `s${region}${title ? 'i' : 'o'}${i}`);
  };
  const tap = () => { if (hold > 0) { hold = 0; return; } if (shown < full.length) { shown = full.length; } else { app.audio.sfx('page'); next(); } };
  return {
    el, resize: seat, leave: () => { app.cast.cut(); app.cast.light(null); app.audio.hush(); },
    key: (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { tap(); return true; } if (e.key === 'Escape') { end(); return true; } return false; },
    update(dt) {
      if (hold > 0) { hold -= dt; return; } if (sign && (gone += dt) > 0.35) sign.classList.add('gone'); if (i < 0) { next(); return; }
      if (shown < full.length || text.textContent !== full) { shown = Math.min(full.length, shown + dt * 46); text.textContent = full.slice(0, Math.floor(shown)); if (shown >= full.length) more.style.visibility = ''; }
      const l = lines[i]!; if (l) app.cast.person(l.who).talk = app.audio.speaking(shown < full.length);
    },
  };
}
