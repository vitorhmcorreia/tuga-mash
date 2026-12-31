import type { Drum, Inst } from './instruments';
/**
 * Ten original tunes in the manner of each region. One character is one step: a digit is a degree of the scale
 * (' above, , below, # sharp, b flat), `-` holds, `.` rests. Bars are split by spaces, chords go one to a bar.
 */
export interface Tune { bpm: number; steps: number; beat: number; key: number; minor?: boolean; mix?: boolean; a: string; b: string; ca: string; cb: string; lead: [Inst, Inst]; comp: Inst; strum: string; bass: string; drums: Partial<Record<Drum, string>>; busy: Partial<Record<Drum, string>>; drone?: boolean; air?: 'mar' | 'grilos' | 'vento'; gain?: number }
export const TUNES: Record<string, Tune> = {
  // The hook everything else comes back to
  title: { bpm: 104, steps: 8, beat: 4, key: 67, lead: ['guitarra', 'concertina'], comp: 'viola', strum: '..x...x.', bass: '1...5...', drums: { bombo: 'x...x...', ferrinhos: '..x...x.' }, busy: { caixa: '..x.x.xx', palmas: '..x...x.' },
    a: "5-3-1-35 6-5-3--. 5-3-1-31 2------. 5-3-1-35 6-1'-6--. 5-4-3-2- 1------.", ca: 'G C G D7 G C D7 G', b: "1'-7-6-5- 6-5-3--. 4-3-2-4- 3-2-1--. 1'-7-6-5- 6-1'-2'--. 1'-7-6-7- 1'------.", cb: 'C G D7 G C Am D7 G' },
  tavern: { bpm: 126, steps: 8, beat: 4, key: 69, minor: true, lead: ['guitarra', 'guitarra'], comp: 'viola', strum: '..x...x.', bass: '1...5...', drums: { adufe: 'x...x...', adufe2: '..x...xx' }, busy: { palmas: '..x...x.', castanhola: 'x.xxx.xx' },
    a: "1'-7-6-5- 5--4-3-. 3-4-5-1'- 7------. 7-6-5-4- 4--3-2-. 2-3-4-2- 1------.", ca: 'Am Am Dm E7 Dm Am E7 Am', b: "3'-2'-1'-7- 1'--7-6-. 6-7-1'-2'- 3'------. 2'-1'-7-6- 5--4-3-. 4-3-2-2- 1------.", cb: 'F C G C Dm Am E7 Am' },
  // Lisbon: a street march, with a sigh in the middle
  0: { bpm: 112, steps: 8, beat: 4, key: 62, lead: ['guitarra', 'guitarra'], comp: 'viola', strum: '..x...x.', bass: '1...5...', drums: { bombo: 'x.......', pandeireta: '..x...x.' }, busy: { caixa: 'x.xxx.xx', ferrinhos: '..x...x.' },
    a: "5-5653-5 1'---7-6- 5-5653-4 2------. 4-4542-4 7---6-5- 5-4-3-2- 1------.", ca: 'D D D A7 A7 A7 A7 D', b: "1'-1'-7-1'- 2'-1'-6--. 6-6-5-6- 5-3-1--. 4-3-2-3- 6-5-3--. 2-3-4-7,- 1------.", cb: 'G G D D Em A7 A7 D' },
  // Porto: Saint John's night, everybody in the street with a plastic hammer
  1: { bpm: 122, steps: 8, beat: 4, key: 65, lead: ['concertina', 'concertina'], comp: 'cavaquinho', strum: '..x.x.x.', bass: '1...5...', drums: { bombo: 'x...x...', caixa: '..x...x.' }, busy: { ferrinhos: 'x.x.x.x.', caixa: '..xxx.xx' },
    a: "3-3455-- 6-5-3--. 2-2344-- 5-4-2--. 3-3455-- 1'-7-6--. 5-6-7-2'- 1'------.", ca: 'F Bb C7 C7 F Bb C7 F', b: "6-6-6-1'- 7-6-5--. 5-5-5-7- 6-5-3--. 6-6-6-1'- 2'-1'-6--. 5-4-3-2- 1------.", cb: 'Bb F C7 F Bb Gm C7 F' },
  // Minho: a vira, three steps and turn
  2: { gain: 0.8, bpm: 184, steps: 6, beat: 3, key: 67, lead: ['concertina', 'pifaro'], comp: 'cavaquinho', strum: '.xx.xx', bass: '1..5..', drums: { bombo: 'x..x..', castanhola: '..x.xx' }, busy: { ferrinhos: 'x..x..', caixa: 'x.xx.x' },
    a: "5-5345 6-53-. 5-5345 4-22-. 4-4234 5-42-. 7,-1234 3--1-.", ca: 'G G G D7 D7 D7 D7 G', b: "1'-1'765 6-1'5-. 5-5432 3-51-. 1'-1'765 6-1'2'-. 1'-7654 1'----.", cb: 'C G D7 G C C D7 G' },
  // Nazaré: a waltz that rocks like a boat
  3: { gain: 1.2, bpm: 138, steps: 6, beat: 2, key: 64, minor: true, lead: ['concertina', 'guitarra'], comp: 'viola', strum: '..x.x.', bass: '1.....', drums: { adufe: 'x.....', pandeireta: '..x.x.' }, busy: { caixa: '..x.xx', ferrinhos: 'x.....' }, air: 'mar',
    a: "5---43 5---1'- 7---65 5----. 4---34 6---5- 4---32 2----.", ca: 'Em Em Am Em Am Em B7 B7', b: "3'---2'1' 2'---7- 1'---76 5----. 6---1'6 5---3- 4-3-2- 1----.", cb: 'C G Am Em Am Em B7 Em' },
  // The mountains: a bagpipe over its own drone
  4: { bpm: 168, steps: 6, beat: 3, key: 69, mix: true, lead: ['gaita', 'pifaro'], comp: 'campanica', strum: 'x..x..', bass: '1..1..', drums: { bombo: 'x.....', caixa: 'x.xxxx' }, busy: { chocalho: 'x..x..', bombo: 'x..x..' }, drone: true, air: 'vento', gain: 0.85,
    a: "1-1232 3-55-. 4-3432 3-11-. 1-1232 3-56-. 5-4321 1----.", ca: 'A A G A A D G A', b: "5-5657 1'-55-. 6-6543 4-22-. 5-5657 1'-2'1'-. 7-5432 1----.", cb: 'A A D G A A G A' },
  // Alentejo: slow voices, one behind the other. Nobody is in a hurry
  5: { bpm: 72, steps: 8, beat: 4, key: 60, lead: ['coro', 'coro'], comp: 'campanica', strum: 'x.x.x.x.', bass: '1.......', drums: { adufe: 'x.......' }, busy: { adufe2: '....x.x.', adufe: 'x...x...' }, air: 'grilos', gain: 1.45,
    a: "1---3-4- 5------. 5---4-3- 4---2--. 2---4-5- 6---5--. 4---3-2- 1------.", ca: 'C C F G7 G7 C G7 C', b: "5---1'-7- 6------. 6---7-6- 5---3--. 4---6-5- 4---3--. 2---4-2- 1------.", cb: 'C F F C F C G7 C' },
  // Algarve: a corridinho, as fast as the fingers go
  6: { bpm: 132, steps: 8, beat: 4, key: 65, lead: ['concertina', 'concertina'], comp: 'viola', strum: '..x...x.', bass: '1...5...', drums: { bombo: 'x...x...', ferrinhos: '..x...x.' }, busy: { castanhola: 'x.xxx.xx', caixa: '..x...xx' },
    a: "34565434 5-3-1--. 23454323 4-2-7,--. 34565434 5-1'-6--. 56765423 1-1-1--.", ca: 'F F C7 C7 F Bb C7 F', b: "1'765671'6 6-6-6--. 76545676 5-5-5--. 1'765671'6 2'-1'-6--. 56765423 1-1-1--.", cb: 'Bb Bb C7 F Bb Gm C7 F' },
  // The islands: little guitars and a stick with bottle tops on it
  7: { bpm: 116, steps: 8, beat: 4, key: 62, lead: ['campanica', 'pifaro'], comp: 'cavaquinho', strum: 'x.xxx.xx', bass: '1...5...', drums: { brinquinho: 'x...x...', adufe: 'x.....x.' }, busy: { brinquinho: 'x.x.x.x.', palmas: '..x...x.' }, air: 'mar',
    a: "3-3-5-3- 2-2-4--. 4-4-6-4- 3-3-5--. 3-3-5-1'- 7-6-4--. 5-4-3-2- 1------.", ca: 'D A7 A7 D D G A7 D', b: "1'---6-1'- 7---5--. 6---4-6- 5---3--. 1'---6-1'- 7---5--. 4-6-5-2- 1------.", cb: 'G D Em D G D A7 D' },
};
export interface Note { at: number; len: number; deg: number; oct: number }
/** Text to notes, in steps from the start of the section. */
export function parse(text: string, steps: number): { notes: Note[]; bars: number } {
  const bars = text.split(/\s+/), notes: Note[] = [];
  bars.forEach((bar, b) => { let s = 0; const m = bar.match(/[1-7][',]*|[-.]/g) ?? []; for (const k of m) { if (k === '-') { const l = notes[notes.length - 1]; if (l) l.len++; } else if (k !== '.') notes.push({ at: b * steps + s, len: 1, deg: Number(k[0]) - 1, oct: (k.match(/'/g)?.length ?? 0) - (k.match(/,/g)?.length ?? 0) }); s++; } });
  return { notes, bars: bars.length };
}
export const barLengths = (text: string) => text.split(/\s+/).map((b) => (b.match(/[1-7][',]*|[-.]/g) ?? []).length);
const N: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function chord(name: string): { root: number; tones: number[] } { const m = /^([A-G])(b|#)?(m)?(7)?$/.exec(name); if (!m) throw new Error(`chord ${name}`); const root = N[m[1]!]! + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0); return { root: (root + 12) % 12, tones: m[3] ? [0, 3, 7] : m[4] ? [0, 4, 7, 10] : [0, 4, 7] }; }
export const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 11], mix: [0, 2, 4, 5, 7, 9, 10] };
