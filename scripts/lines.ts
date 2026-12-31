// Prints every line that is spoken, as JSON: id, who, how it feels and the text. Used by scripts/voice.py.
import { BARKS, REGIONS } from '../src/content/story';
const out: { id: string; who: string; feel: string; text: string }[] = BARKS.map((b) => ({ id: b.id, who: 'avo', feel: b.feel, text: b.say ?? b.pt }));
const english = /\b(the|that|it|have|with|your|friends|shall)\b/i;
REGIONS.forEach((r, i) => { for (const [k, l] of [['i', r.intro], ['o', r.outro]] as const) l.forEach((x, n) => { const text = x.pt.replace(/\(.*?\)/g, '').trim(); if (x.who !== 'mimosa' && /[a-z]{2}/i.test(text) && !english.test(text)) out.push({ id: `s${i}${k}${n}`, who: x.who, feel: x.feel, text }); }); });
console.log(JSON.stringify(out));
