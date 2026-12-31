type Child = Node | string | null | undefined | false;
type Props = Record<string, unknown> & { class?: string; on?: Partial<Record<keyof HTMLElementEventMap, (e: never) => void>> };
/** A small helper for building elements: h('button.big', { title: 'x', on: { click } }, 'Text'). */
export function h<K extends string>(sel: K, props: Props = {}, ...kids: Child[]): HTMLElement {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className += ` ${v as string}`;
    else if (k === 'on') for (const [n, f] of Object.entries(v as Record<string, EventListener>)) e.addEventListener(n, f);
    else if (k === 'style') e.setAttribute('style', v as string);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c) e.append(c);
  return e;
}
export const clear = (e: Element) => { while (e.firstChild) e.firstChild.remove(); };
const NS = 'http://www.w3.org/2000/svg';
const PATHS: Record<string, string> = {
  star: 'M12 1.8l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.5l-6.3 3.6 1.5-7.1L1.8 9.2 9 8.4z',
  pause: 'M6 4h4.5v16H6zM13.5 4H18v16h-4.5z', play: 'M7 3.5l13 8.5-13 8.5z', close: 'M5 7.5L7.5 5 12 9.5 16.5 5 19 7.5 14.5 12l4.5 4.5-2.5 2.5-4.5-4.5L7.5 19 5 16.5 9.5 12z',
  gear: 'M10.3 2h3.4l.5 2.7 2 .9 2.3-1.6 2.4 2.4-1.6 2.3.9 2 2.7.5v3.4l-2.7.5-.9 2 1.6 2.3-2.4 2.4-2.3-1.6-2 .9-.5 2.7h-3.4l-.5-2.7-2-.9-2.3 1.6-2.4-2.4 1.6-2.3-.9-2L1.1 14.6v-3.4l2.7-.5.9-2-1.6-2.3 2.4-2.4 2.3 1.6 2-.9zM12 8.5a3.7 3.7 0 100 7.4 3.7 3.7 0 000-7.4z',
  left: 'M15.5 3.5L18 6l-6 6 6 6-2.5 2.5L7 12z', right: 'M8.5 3.5L6 6l6 6-6 6 2.5 2.5L17 12z', lock: 'M7 10V7.5a5 5 0 0110 0V10h1.5v11h-13V10zm2.5 0h5V7.5a2.5 2.5 0 00-5 0z', check: 'M4 12.5l3-3 3.2 3.3L17.5 5l3 3L10.3 19z',
  home: 'M12 2.5L2 11.5h3V21h5v-6h4v6h5v-9.5h3z', back: 'M10 4v5c7 .5 10.5 4.5 11 11-2.5-3.5-5.5-5-11-5v5l-8-8z', again: 'M12 4a8 8 0 107.7 10.2h-3.3A5 5 0 1112 7c1.4 0 2.6.6 3.5 1.5L12.5 11.5H21V3l-3.2 3.2A8 8 0 0012 4z', share: 'M12 2l5.5 5.5h-4V15h-3V7.5h-4zM4 12h3v7h10v-7h3v10H4z',
};
export function icon(name: string, cls = ''): SVGElement {
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `ico ${cls}`); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', PATHS[name]!); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s;
}
export function hand(): SVGElement {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 64 72'); s.setAttribute('class', 'hand'); s.setAttribute('aria-hidden', 'true');
  s.innerHTML = '<path d="M20 34V10a6 6 0 0112 0v18l3-1a6 6 0 017 4 6 6 0 017 3 6 6 0 018 5v13c0 11-7 18-18 18h-4c-7 0-11-3-15-8L16 47c-3-4 1-9 5-7l3 3z" fill="#fff6e3" stroke="#0d2a66" stroke-width="3.5" stroke-linejoin="round"/><path d="M36 30v9M44 33v8M52 38v6" stroke="#0d2a66" stroke-width="2.5" stroke-linecap="round" fill="none"/>'; return s;
}
