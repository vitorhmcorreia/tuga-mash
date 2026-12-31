import { drum, render, type Drum, type Inst } from './instruments';
// Works out strings and drums away from the main thread, so that starting a tune never drops a frame.
onmessage = (e: MessageEvent<{ sr: number; keys: string[] }>) => {
  for (const k of e.data.keys) { const m = /^([a-z]+2?)(?::(\d+))?$/.exec(k)!, d = m[2] ? render(e.data.sr, m[1] as Inst, Number(m[2])) : drum(e.data.sr, m[1] as Drum); (postMessage as (m: unknown, t: Transferable[]) => void)({ k, d }, [d.buffer]); }
  postMessage({ done: true });
};
