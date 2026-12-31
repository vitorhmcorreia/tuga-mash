import { Rng, hashString } from '../core/rng';
import { COLORS } from './types';
import type { BlockKind, Cause, Goal, GoalKind, LevelSpec, Piece, SimEvent, Special } from './types';

/** Ticks per second of the rules. Everything below that counts time counts ticks. */
export const TPS = 60;
const SWAP = 10;
const DIE = 10;
const BORN = 12;
const GRAVITY = 0.0125;
const VMAX = 0.34;
const FIXED = 'NSHMUX';
const MAX_PARTY = 12;

export type Phase = 'play' | 'winning' | 'party' | 'won' | 'lost';
type Effect =
  | { t: number; k: 'hit'; i: number; src: number }
  | { t: number; k: 'gull'; i: number; src: number; carry: Special | null }
  | { t: number; k: 'beam'; from: number; p: Piece; into: Special | null }
  | { t: number; k: 'fire'; p: Piece }
  | { t: number; k: 'drum'; i: number; r: number }
  | { t: number; k: 'release'; p: Piece; src: number };

interface Group { cells: number[]; color: number; made: Special | null; at: number }

/**
 * The rules, and nothing else: no screen, clock or sound. Pieces belong to cells, and carry an offset while they
 * move, so parts of the board can still be falling while the player already makes the next swap elsewhere.
 */
export class Sim {
  readonly w: number;
  readonly h: number;
  readonly spec: LevelSpec;
  rng: Rng;
  tick = 0;
  phase: Phase = 'play';
  moves: number;
  movesMade = 0;
  score = 0;
  chain = 0;
  bestChain = 0;
  cleared = 0; // since the last time the board was still
  grid: (Piece | null)[];
  playable: Uint8Array;
  spawner: Uint8Array;
  exit: Uint8Array;
  tile: Int8Array;
  net: Int8Array;
  fog: Int8Array;
  hold: Int32Array;
  goals: Goal[] = [];
  effects: Effect[] = [];
  events: SimEvent[] = [];
  codQueue: number;
  orderIndex = 0;
  made: Record<Special, number> = { tramH: 0, tramV: 0, drum: 0, gull: 0, rooster: 0 };
  private nextId = 1;
  private nextSrc = 1;
  private dirty = true;
  private pendingMoves = 0;
  private paperHit = false;
  private swaps: { a: Piece; b: Piece; back: boolean }[] = [];
  private gullTargets = new Set<number>();
  private partyLeft = 0;
  private partyWait = 0;
  private partyFired = false;
  private lastSwap: number[] = [];
  private still = false;
  mute = false; // bots don't need events

  constructor(spec: LevelSpec, seed = spec.seed ?? hashString(spec.id)) {
    this.spec = spec;
    this.h = spec.map.length;
    this.w = spec.map[0]!.length;
    this.rng = new Rng(seed);
    this.moves = spec.moves;
    const n = this.w * this.h;
    this.grid = new Array<Piece | null>(n).fill(null);
    this.playable = new Uint8Array(n);
    this.spawner = new Uint8Array(n);
    this.exit = new Uint8Array(n);
    this.tile = new Int8Array(n);
    this.net = new Int8Array(n);
    this.fog = new Int8Array(n);
    this.hold = new Int32Array(n);
    this.codQueue = spec.codQueue ?? 0;
    this.parse();
    this.fillStart();
    this.setGoals();
  }

  // ---------------------------------------------------------------- set-up

  /**
   * Map letters: `.` any piece, `#` hole, `1 2 3` crate, `p` paperwork, `C` car (2×2), `R` roaster (2×2),
   * `k` careto, `b` cod, `T t` tram across / down, `B` drum, `G` gull, `O` rooster, `N S H M U X` a fixed piece.
   */
  private parse() {
    const { map, tiles, over } = this.spec;
    for (let y = 0; y < this.h; y++) {
      if (map[y]!.length !== this.w) throw new Error(`${this.spec.id}: row ${y} is ${map[y]!.length} wide, not ${this.w}`);
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        const c = map[y]![x]!;
        this.playable[i] = c === '#' ? 0 : 1;
        this.tile[i] = Number(tiles?.[y]?.[x] ?? 0) || 0;
        const o = over?.[y]?.[x];
        this.net[i] = o === 'n' ? 1 : o === 'N' ? 2 : 0;
        this.fog[i] = o === 'f' ? 1 : 0;
        if (c === '#' || c === '.' || this.grid[i]) continue;
        if (c >= '1' && c <= '3') this.put(this.block('crate', Number(c)), i);
        else if (c === 'p') this.put(this.block('paper', 1), i);
        else if (c === 'k') this.put(this.block('careto', 3), i);
        else if (c === 'C') this.put(this.block('car', 8, 2), i);
        else if (c === 'R') this.put(this.block('roaster', 99, 2), i);
        else if (c === 'b') this.put(this.piece('cod'), i);
        else if (c === 'T') this.put(this.specialPiece('tramH'), i);
        else if (c === 't') this.put(this.specialPiece('tramV'), i);
        else if (c === 'B') this.put(this.specialPiece('drum'), i);
        else if (c === 'G') this.put(this.specialPiece('gull'), i);
        else if (c === 'O') this.put(this.specialPiece('rooster'), i);
        else if (FIXED.includes(c)) this.put(this.gem(FIXED.indexOf(c)), i);
        else throw new Error(`${this.spec.id}: unknown letter ${c}`);
      }
    }
    for (let x = 0; x < this.w; x++) {
      let last = -1;
      for (let y = 0; y < this.h; y++) {
        const i = y * this.w + x;
        if (!this.playable[i]) continue;
        if (y === 0 || !this.playable[i - this.w]) this.spawner[i] = 1;
        last = i;
      }
      if (last >= 0) this.exit[last] = 1;
    }
  }

  private fillStart() {
    const empties: number[] = [];
    for (let i = 0; i < this.grid.length; i++) if (this.playable[i] && !this.grid[i]) empties.push(i);
    for (let tries = 0; ; tries++) {
      for (const i of empties) this.grid[i] = null;
      for (const i of empties) {
        const opts = this.rng.shuffle([...this.spec.colors]);
        let g = this.gem(opts[0]!);
        for (const c of opts) {
          g.color = c;
          this.put(g, i);
          if (!this.matchesAt(i)) break;
          g = this.grid[i]!;
        }
      }
      if (this.findMoves(1).length || tries > 200) break;
    }
  }

  private setGoals() {
    if (this.spec.orders) { this.goals = this.makeOrder(0); return; }
    for (const g of this.spec.goals) this.goals.push({ kind: g.kind, color: g.color, need: g.n ?? this.countKind(g.kind), got: 0 });
  }

  /** How many of a thing are on the board now. */
  countKind(kind: GoalKind): number {
    let n = 0;
    const seen = new Set<number>();
    for (let i = 0; i < this.grid.length; i++) {
      const p = this.grid[i];
      if (kind === 'tile') n += this.tile[i]!;
      else if (kind === 'net') n += this.net[i] ? 1 : 0;
      else if (kind === 'fog') n += this.fog[i] ? 1 : 0;
      else if (p && !seen.has(p.id) && p.state !== 'die') {
        if (p.block === kind || (kind === 'cod' && p.kind === 'cod')) { n++; seen.add(p.id); }
      }
    }
    if (kind === 'cod') n += this.codQueue;
    return n;
  }

  private piece(kind: Piece['kind']): Piece {
    return {
      id: this.nextId++, kind, color: -1, special: null, block: null, hp: 1, size: 1, x: 0, y: 0, ox: 0, oy: 0, sx: 0, sy: 0,
      vel: 0, state: 'idle', t: 0, dur: 0, held: false, lx: 0, ly: 0, hitBy: 0,
    };
  }
  private gem(color: number) { const p = this.piece('gem'); p.color = color; return p; }
  private specialPiece(s: Special) { const p = this.piece('special'); p.special = s; return p; }
  private block(b: BlockKind, hp: number, size: 1 | 2 = 1) { const p = this.piece('block'); p.block = b; p.hp = hp; p.size = size; return p; }

  private put(p: Piece, i: number) {
    p.x = i % this.w;
    p.y = (i / this.w) | 0;
    p.lx = p.x + p.ox;
    p.ly = p.y + p.oy;
    this.grid[i] = p;
    if (p.size === 2) { this.grid[i + 1] = p; this.grid[i + this.w] = p; this.grid[i + this.w + 1] = p; }
  }

  private emit(e: SimEvent) { if (!this.mute) this.events.push(e); }
  idx(x: number, y: number) { return y * this.w + x; }
  inside(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }

  /** The four cells around one, as indexes. */
  around(i: number): number[] {
    const x = i % this.w, y = (i / this.w) | 0, r: number[] = [];
    if (x > 0) r.push(i - 1);
    if (x < this.w - 1) r.push(i + 1);
    if (y > 0) r.push(i - this.w);
    if (y < this.h - 1) r.push(i + this.w);
    return r;
  }

  clone(): Sim {
    const s = Object.create(Sim.prototype) as Sim;
    Object.assign(s, this);
    s.rng = new Rng(0); s.rng.s = this.rng.s;
    const map = new Map<Piece, Piece>();
    const cp = (p: Piece) => { let q = map.get(p); if (!q) { q = { ...p }; map.set(p, q); } return q; };
    s.grid = this.grid.map((p) => (p ? cp(p) : null));
    s.tile = this.tile.slice(); s.net = this.net.slice(); s.fog = this.fog.slice(); s.hold = this.hold.slice();
    s.goals = this.goals.map((g) => ({ ...g }));
    s.effects = this.effects.map((e) => ('p' in e ? { ...e, p: cp(e.p) } : { ...e }));
    s.swaps = this.swaps.map((x) => ({ a: cp(x.a), b: cp(x.b), back: x.back }));
    s.gullTargets = new Set(this.gullTargets);
    s.made = { ...this.made };
    s.lastSwap = [...this.lastSwap];
    s.events = [];
    return s;
  }

  // ---------------------------------------------------------------- questions

  /** Can this cell's piece be picked up by the player right now? */
  canGrab(i: number): boolean {
    const p = this.grid[i];
    return !!p && this.phase === 'play' && this.moves > 0 && p.kind !== 'block' && p.state === 'idle' && !p.held
      && !this.net[i] && !this.fog[i] && this.hold[i]! <= this.tick && !this.canDrop(p);
  }

  private matchable(i: number, color: number): boolean {
    const p = this.grid[i];
    return !!p && p.kind === 'gem' && p.color === color && p.state === 'idle' && !p.held && !this.fog[i];
  }

  /** Would the piece in this cell be part of a match? */
  private matchesAt(i: number): boolean {
    const p = this.grid[i];
    if (!p || p.kind !== 'gem' || this.fog[i]) return false;
    const x = i % this.w, y = (i / this.w) | 0, c = p.color;
    const ok = (X: number, Y: number) => this.inside(X, Y) && this.matchable(Y * this.w + X, c);
    let n = 1;
    for (let k = x - 1; ok(k, y); k--) n++;
    for (let k = x + 1; ok(k, y); k++) n++;
    if (n >= 3) return true;
    n = 1;
    for (let k = y - 1; ok(x, k); k--) n++;
    for (let k = y + 1; ok(x, k); k++) n++;
    if (n >= 3) return true;
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) if (ok(x + dx, y) && ok(x, y + dy) && ok(x + dx, y + dy)) return true;
    return false;
  }

  private exchange(a: number, b: number) {
    const p = this.grid[a]!, q = this.grid[b]!;
    this.grid[a] = q; this.grid[b] = p;
    q.x = a % this.w; q.y = (a / this.w) | 0;
    p.x = b % this.w; p.y = (b / this.w) | 0;
  }

  /** Is this swap worth a move? */
  validSwap(a: number, b: number): boolean {
    if (!this.canGrab(a) || !this.canGrab(b)) return false;
    const p = this.grid[a]!, q = this.grid[b]!;
    if (p.special || q.special) return true;
    this.exchange(a, b);
    const ok = this.matchesAt(a) || this.matchesAt(b);
    this.exchange(a, b);
    return ok;
  }

  /** Every useful swap on a still board, up to `max`. */
  findMoves(max = 1e9): [number, number][] {
    const r: [number, number][] = [];
    const phase = this.phase;
    for (let i = 0; i < this.grid.length && r.length < max; i++) {
      if (!this.grid[i]) continue;
      if (i % this.w < this.w - 1 && this.validSwap(i, i + 1)) r.push([i, i + 1]);
      if (i + this.w < this.grid.length && this.validSwap(i, i + this.w)) r.push([i, i + this.w]);
    }
    this.phase = phase;
    return r;
  }

  get busy(): boolean {
    if (this.effects.length || this.swaps.length) return true;
    for (let i = 0; i < this.grid.length; i++) {
      const p = this.grid[i];
      if (p ? p.state !== 'idle' || p.held : this.playable[i] && this.hold[i]! > this.tick) return true;
    }
    return false;
  }

  goalLeft(g: Goal): number {
    if (g.kind === 'paper') return this.countKind('paper');
    return Math.max(0, g.need - g.got);
  }
  goalsDone(): boolean { return this.goals.every((g) => this.goalLeft(g) === 0); }

  // ---------------------------------------------------------------- the player's hands

  swap(a: number, b: number): boolean {
    if (!this.canGrab(a) || !this.canGrab(b) || !this.around(a).includes(b)) return false;
    const ok = this.validSwap(a, b);
    const p = this.grid[a]!, q = this.grid[b]!;
    this.exchange(a, b);
    this.slide(p, a, SWAP);
    this.slide(q, b, SWAP);
    this.swaps.push({ a: p, b: q, back: !ok });
    this.emit({ k: 'swap', a, b, ok });
    if (ok) this.spendMove();
    this.still = false;
    return ok;
  }

  /** Set off a special where it stands. */
  tap(i: number): boolean {
    if (!this.canGrab(i) || !this.grid[i]!.special) return false;
    this.spendMove();
    this.lastSwap = [];
    this.fire(this.grid[i]!);
    this.still = false;
    return true;
  }

  private spendMove() {
    this.moves--;
    this.movesMade++;
    this.pendingMoves++;
    this.chain = 0;
    this.emit({ k: 'moves', left: this.moves, delta: -1 });
  }

  addMoves(n: number) {
    this.moves += n;
    if (this.phase === 'lost') this.phase = 'play';
    this.emit({ k: 'moves', left: this.moves, delta: n });
  }

  /** Would a tool do anything here? A cod cannot be hit, and a piece in the middle of something is left alone. */
  canHit(i: number): boolean {
    if (this.phase !== 'play' || !this.playable[i]) return false;
    const p = this.grid[i];
    if (this.fog[i]) return true;
    if (!p) return this.tile[i]! > 0;
    if (p.kind === 'block') return p.state !== 'die';
    return p.state !== 'die' && p.state !== 'born' && (p.kind !== 'cod' || this.net[i]! > 0);
  }
  /** Wooden spoon: one cell. Costs no move. */
  spoon(i: number): boolean {
    if (!this.canHit(i)) return false;
    this.still = false;
    this.hit(i, this.nextSrc++, 'tool');
    return true;
  }
  /** Flying slipper: a row and a column. */
  slipper(i: number): boolean {
    if (this.phase !== 'play' || !this.playable[i]) return false;
    this.still = false;
    this.line(i, 'h', this.nextSrc++, 1);
    this.line(i, 'v', this.nextSrc++, 1);
    return true;
  }
  /** Shuffle on request. */
  shuffleNow(): boolean {
    if (this.phase !== 'play' || this.busy) return false;
    this.shuffle();
    return true;
  }
  /** Turn a random plain piece into a special (starting boosters). */
  gift(s: Special): number {
    const c: number[] = [];
    for (let i = 0; i < this.grid.length; i++) if (this.grid[i]?.kind === 'gem' && this.canGrab(i)) c.push(i);
    if (!c.length) return -1;
    const i = this.rng.pick(c);
    this.replace(i, s);
    return i;
  }

  private slide(p: Piece, from: number, dur: number) {
    p.sx = (from % this.w) - p.x;
    p.sy = ((from / this.w) | 0) - p.y;
    p.ox = p.sx; p.oy = p.sy;
    p.state = 'slide'; p.t = dur; p.dur = dur; p.vel = 0;
  }

  private replace(i: number, s: Special): Piece {
    const n = this.specialPiece(s);
    n.state = 'born'; n.t = BORN;
    this.put(n, i);
    this.made[s]++;
    this.emit({ k: 'made', id: n.id, at: i, special: s });
    return n;
  }

  // ---------------------------------------------------------------- damage

  private goal(kind: GoalKind, at: number, color = -1) {
    for (let g = 0; g < this.goals.length; g++) {
      const G = this.goals[g]!;
      if (G.kind !== kind || (kind === 'color' && G.color !== color) || (this.goalLeft(G) === 0 && kind !== 'paper')) continue; // forms are counted on the board, where this one is already gone
      G.got++;
      this.emit({ k: 'goal', goal: g, at, left: this.goalLeft(G), kind, color });
    }
    // From here the level is won: no more moves, only the end of the cascade.
    if (this.phase === 'play' && !this.spec.orders && this.goalsDone()) this.phase = 'winning';
  }

  private kill(p: Piece, cause: Cause, to = -1, dur = DIE) {
    p.state = 'die'; p.t = dur; p.dur = dur; p.held = false;
    const i = this.idx(p.x, p.y);
    this.emit({ k: 'die', id: p.id, x: p.x, y: p.y, color: p.color, cause, to, delay: dur });
    if (p.kind === 'gem') {
      this.cleared++;
      this.goal('color', i, p.color);
      if (cause !== 'match') this.score += 30;
    }
  }

  private hurtTile(i: number) {
    if (this.tile[i]! <= 0) return;
    this.tile[i]!--;
    this.score += 50;
    this.emit({ k: 'tile', at: i, left: this.tile[i]! });
    this.goal('tile', i);
  }

  private hurtBlock(p: Piece, src: number) {
    if (p.hitBy === src || p.state === 'die') return;
    p.hitBy = src;
    const at = this.idx(p.x, p.y);
    this.score += 60;
    if (p.block === 'roaster') {
      this.emit({ k: 'blockHit', id: p.id, block: 'roaster', at, hp: 1, size: 2 });
      this.goal('chestnut', at);
      return;
    }
    p.hp--;
    if (p.block === 'paper') this.paperHit = true;
    this.emit({ k: 'blockHit', id: p.id, block: p.block!, at, hp: p.hp, size: p.size });
    if (p.hp > 0) return;
    this.kill(p, 'blast', -1, p.block === 'car' ? 16 : 8);
    this.goal(p.block as GoalKind, at);
  }

  /** One blast, tool or gull reaches a cell. */
  private hit(i: number, src: number, cause: Cause) {
    if (!this.playable[i]) return;
    if (this.fog[i]) { this.clearFog(i); return; }
    const p = this.grid[i];
    if (!p) { this.hurtTile(i); return; }
    if (p.kind === 'block') { this.hurtBlock(p, src); return; }
    if (p.state === 'die' || p.state === 'born') return;
    if (this.net[i]) { this.cutNet(i); return; }
    if (p.kind === 'cod') return;
    if (p.special) { this.fire(p); this.hurtTile(i); return; }
    this.kill(p, cause);
    this.hurtTile(i);
  }

  private cutNet(i: number) {
    this.net[i]!--;
    this.score += 60;
    this.emit({ k: 'net', at: i, left: this.net[i]! });
    if (!this.net[i]) this.goal('net', i);
    this.dirty = true;
  }
  private clearFog(i: number) {
    this.fog[i] = 0;
    this.score += 60;
    this.emit({ k: 'fog', at: i });
    this.goal('fog', i);
    this.dirty = true;
  }

  // ---------------------------------------------------------------- specials

  private later(e: Effect) { this.effects.push(e); }

  private line(i: number, dir: 'h' | 'v', src: number, lag = 2) {
    const x = i % this.w, y = (i / this.w) | 0;
    for (let k = 0; k < (dir === 'h' ? this.w : this.h); k++) {
      const j = dir === 'h' ? this.idx(k, y) : this.idx(x, k);
      const d = Math.abs(k - (dir === 'h' ? x : y));
      if (!this.playable[j]) continue;
      this.hold[j] = Math.max(this.hold[j]!, this.tick + d * lag + 9);
      if (d > 0 || lag === 1) this.later({ t: this.tick + d * lag + 1, k: 'hit', i: j, src });
    }
  }

  private boom(i: number, r: number, src: number) {
    const x = i % this.w, y = (i / this.w) | 0;
    this.emit({ k: 'drum', at: i, r });
    for (let Y = y - r; Y <= y + r; Y++)
      for (let X = x - r; X <= x + r; X++) {
        if (!this.inside(X, Y)) continue;
        const j = this.idx(X, Y), d = Math.max(Math.abs(X - x), Math.abs(Y - y));
        this.hold[j] = Math.max(this.hold[j]!, this.tick + 14 + d);
        if (d) this.later({ t: this.tick + 1 + d, k: 'hit', i: j, src });
      }
  }

  /** Set off a special that stands on the board. */
  private fire(p: Piece, dieFor = DIE) {
    if (p.state === 'die') return;
    const i = this.idx(p.x, p.y), src = this.nextSrc++;
    if (this.fog[i]) this.clearFog(i);
    if (this.net[i]) this.cutNet(i);
    this.score += 100;
    this.kill(p, 'blast', -1, dieFor);
    this.hurtTile(i);
    if (p.special === 'tramH' || p.special === 'tramV') {
      const dir = p.special === 'tramH' ? 'h' : 'v';
      this.emit({ k: 'tram', at: i, dir, wide: false });
      this.line(i, dir, src);
    } else if (p.special === 'drum') {
      p.t = 8;
      this.later({ t: this.tick + 6, k: 'drum', i, r: 2 });
    } else if (p.special === 'gull') this.launch(i, null, src);
    else if (p.special === 'rooster') this.crow(p, this.commonColor(), null);
  }

  private launch(i: number, carry: Special | null, src: number, splash = true) {
    if (splash) for (const j of this.around(i)) this.later({ t: this.tick + 2, k: 'hit', i: j, src });
    const to = this.gullTarget(i);
    const d = Math.hypot((to % this.w) - (i % this.w), ((to / this.w) | 0) - ((i / this.w) | 0));
    const ticks = Math.round(30 + d * 3);
    this.gullTargets.add(to);
    this.emit({ k: 'gull', from: i, to, ticks, carry });
    this.later({ t: this.tick + ticks, k: 'gull', i: to, src: this.nextSrc++, carry });
  }

  /** What would a hungry seagull take? Whatever helps the goals most. */
  gullTarget(from: number): number {
    const want = (k: GoalKind) => this.goals.some((g) => g.kind === k && this.goalLeft(g) > 0);
    const wantColor = new Set(this.goals.filter((g) => g.kind === 'color' && this.goalLeft(g) > 0).map((g) => g.color));
    let best = -1, bestV = -1;
    for (let i = 0; i < this.grid.length; i++) {
      if (!this.playable[i] || i === from || this.gullTargets.has(i)) continue;
      const p = this.grid[i];
      if (p?.state === 'die') continue;
      let v = 0;
      if (this.fog[i]) v = want('fog') ? 9 : 5;
      else if (this.net[i]) v = want('net') ? 9 : 5;
      else if (p?.kind === 'block') v = (p.block === 'roaster' ? want('chestnut') : want(p.block as GoalKind)) ? 10 : p.block === 'roaster' ? 0 : 4;
      else if (p?.kind === 'cod') v = 0;
      else if (this.tile[i]! > 0 && want('tile')) v = 9;
      else if (p?.kind === 'gem' && wantColor.has(p.color)) v = 6;
      else v = 1;
      if (p?.kind !== 'cod' && want('cod') && i >= this.w) {
        for (let k = i - this.w; k >= 0; k -= this.w) if (this.grid[k]?.kind === 'cod') { v = Math.max(v, 8); break; }
      }
      if (v <= 0) continue;
      v += this.rng.next() * 0.9;
      if (v > bestV) { bestV = v; best = i; }
    }
    return best < 0 ? from : best;
  }

  private commonColor(): number {
    const n = new Array<number>(COLORS.length).fill(0);
    for (let i = 0; i < this.grid.length; i++) { const p = this.grid[i]; if (p?.kind === 'gem' && p.state !== 'die' && !p.held && !this.fog[i]) n[p.color]!++; }
    let b = this.spec.colors[0]!;
    for (let c = 0; c < n.length; c++) if (n[c]! > n[b]!) b = c;
    return b;
  }

  /** The rooster calls every piece of one colour, or turns them all into another special. */
  private crow(p: Piece, color: number, into: Special | null) {
    const at = this.idx(p.x, p.y), src = this.nextSrc++;
    const list: Piece[] = [];
    for (let i = 0; i < this.grid.length; i++) {
      const q = this.grid[i];
      if (q?.kind === 'gem' && q.color === color && (q.state === 'idle' || q.state === 'fall') && !q.held && !this.fog[i]) { q.held = true; list.push(q); }
    }
    this.rng.shuffle(list);
    const step = Math.min(3, 48 / Math.max(1, list.length));
    const end = Math.round(8 + step * list.length + 14);
    p.t = p.dur = end;
    this.emit({ k: 'rooster', at, color, ticks: end });
    list.forEach((q, n) => {
      this.later({ t: this.tick + 8 + Math.round(n * step), k: 'beam', from: at, p: q, into });
      if (!into) this.later({ t: this.tick + end, k: 'release', p: q, src });
    });
  }

  private combo(p: Piece, q: Piece) {
    // q is where the player dropped the piece: effects start there
    const at = this.idx(p.x, p.y);
    const a = p.special!, b = q.special!;
    const isTram = (s: Special) => s === 'tramH' || s === 'tramV';
    this.emit({ k: 'combo', a, b, at });
    this.score += 500;
    const both = (d = DIE) => { this.kill(p, 'blast', -1, d); this.kill(q, 'blast', at, d); this.hurtTile(at); this.hurtTile(this.idx(q.x, q.y)); };
    if (a === 'rooster' && b === 'rooster') {
      both(40);
      this.emit({ k: 'nova', at });
      for (let i = 0; i < this.grid.length; i++) {
        if (!this.playable[i]) continue;
        const d = Math.hypot((i % this.w) - p.x, ((i / this.w) | 0) - p.y);
        this.hold[i] = this.tick + 70;
        this.later({ t: this.tick + 18 + Math.round(d * 3), k: 'hit', i, src: -1 - this.nextSrc });
      }
      this.nextSrc++;
      return;
    }
    if (a === 'rooster' || b === 'rooster') {
      const r = a === 'rooster' ? p : q, o = r === p ? q : p;
      this.kill(o, 'blast', this.idx(r.x, r.y));
      this.hurtTile(this.idx(o.x, o.y));
      this.kill(r, 'blast');
      this.hurtTile(this.idx(r.x, r.y));
      this.crow(r, this.commonColor(), o.special);
      return;
    }
    if (a === 'gull' && b === 'gull') {
      both();
      const src = this.nextSrc++;
      for (const j of this.around(at)) this.later({ t: this.tick + 2, k: 'hit', i: j, src });
      for (let n = 0; n < 3; n++) this.launch(at, null, src, false);
      return;
    }
    if (a === 'gull' || b === 'gull') { both(); this.launch(at, a === 'gull' ? b : a, this.nextSrc++); return; }
    if (isTram(a) && isTram(b)) {
      both();
      this.emit({ k: 'tram', at, dir: 'h', wide: false });
      this.emit({ k: 'tram', at, dir: 'v', wide: false });
      this.line(at, 'h', this.nextSrc++);
      this.line(at, 'v', this.nextSrc++);
      return;
    }
    if (a === 'drum' && b === 'drum') { both(14); this.later({ t: this.tick + 10, k: 'drum', i: at, r: 4 }); return; }
    both(14);
    this.wide(at);
  }

  private wide(at: number) {
    this.emit({ k: 'tram', at, dir: 'h', wide: true });
    this.emit({ k: 'tram', at, dir: 'v', wide: true });
    for (let d = -1; d <= 1; d++) {
      const y = ((at / this.w) | 0) + d, x = (at % this.w) + d;
      if (y >= 0 && y < this.h) { const j = this.idx(at % this.w, y); this.line(j, 'h', this.nextSrc++); if (d) this.later({ t: this.tick + 1, k: 'hit', i: j, src: this.nextSrc++ }); }
      if (x >= 0 && x < this.w) { const j = this.idx(x, (at / this.w) | 0); this.line(j, 'v', this.nextSrc++); if (d) this.later({ t: this.tick + 1, k: 'hit', i: j, src: this.nextSrc++ }); }
    }
  }

  // ---------------------------------------------------------------- matches

  private findGroups(): Group[] {
    const { w, h } = this;
    const col = new Int8Array(w * h).fill(-1);
    for (let i = 0; i < col.length; i++) {
      const p = this.grid[i];
      if (p && this.matchable(i, p.color) && !this.canDrop(p)) col[i] = p.color;
    }
    const hr = new Uint8Array(w * h), vr = new Uint8Array(w * h), sq = new Uint8Array(w * h);
    let any = false;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; ) {
        const c = col[y * w + x]!; let e = x + 1;
        while (e < w && c >= 0 && col[y * w + e] === c) e++;
        if (c >= 0 && e - x >= 3) { any = true; for (let k = x; k < e; k++) hr[y * w + k] = e - x; }
        x = e;
      }
    for (let x = 0; x < w; x++)
      for (let y = 0; y < h; ) {
        const c = col[y * w + x]!; let e = y + 1;
        while (e < h && c >= 0 && col[e * w + x] === c) e++;
        if (c >= 0 && e - y >= 3) { any = true; for (let k = y; k < e; k++) vr[k * w + x] = e - y; }
        y = e;
      }
    for (let y = 0; y < h - 1; y++)
      for (let x = 0; x < w - 1; x++) {
        const i = y * w + x, c = col[i]!;
        if (c >= 0 && col[i + 1] === c && col[i + w] === c && col[i + w + 1] === c) { any = true; sq[i] = sq[i + 1] = sq[i + w] = sq[i + w + 1] = 1; }
      }
    if (!any) return [];
    const seen = new Uint8Array(w * h), groups: Group[] = [];
    for (let s = 0; s < col.length; s++) {
      if (seen[s] || !(hr[s] || vr[s] || sq[s])) continue;
      const cells: number[] = [], q = [s], c = col[s]!;
      seen[s] = 1;
      while (q.length) {
        const i = q.pop()!;
        cells.push(i);
        for (const j of this.around(i)) if (!seen[j] && col[j] === c && (hr[j] || vr[j] || sq[j])) { seen[j] = 1; q.push(j); }
      }
      // A same-coloured piece about to land beside the group could make it bigger: give it the few ticks it needs.
      if (cells.some((i) => this.around(i).some((j) => { const p = this.grid[j]; return !!p && p.kind === 'gem' && p.color === c && p.state === 'fall' && p.oy > -0.7 && !this.fog[j] && !this.canDrop(p); }))) { this.dirty = true; continue; }
      const mh = Math.max(...cells.map((i) => hr[i]!)), mv = Math.max(...cells.map((i) => vr[i]!));
      const cross = cells.filter((i) => hr[i] && vr[i]);
      let made: Special | null = null, opts = cells;
      if (mh >= 5 || mv >= 5) { made = 'rooster'; opts = cells.filter((i) => (mh >= 5 ? hr[i]! >= 5 : vr[i]! >= 5)); }
      else if (cross.length) { made = 'drum'; opts = cross; }
      else if (mh === 4) { made = 'tramV'; opts = cells.filter((i) => hr[i] === 4); }
      else if (mv === 4) { made = 'tramH'; opts = cells.filter((i) => vr[i] === 4); }
      else if (cells.some((i) => sq[i])) { made = 'gull'; opts = cells.filter((i) => sq[i]); }
      const free = opts.filter((i) => !this.net[i]);
      if (!free.length) made = null;
      const swapped = this.lastSwap.find((i) => free.includes(i)) ?? this.lastSwap.find((i) => cells.includes(i) && !this.net[i]);
      const at = swapped ?? free[(free.length / 2) | 0] ?? cells[0]!;
      groups.push({ cells, color: c, made, at });
    }
    return groups;
  }

  private resolve(g: Group) {
    const src = this.nextSrc++;
    this.chain++;
    this.bestChain = Math.max(this.bestChain, this.chain);
    const score = Math.round(20 * g.cells.length * (1 + (this.chain - 1) * 0.5)) + (g.made ? 100 : 0);
    this.score += score;
    this.emit({ k: 'match', cells: g.cells, color: g.color, chain: this.chain, made: g.made, at: g.at, score });
    const touched = new Set<number>();
    for (const i of g.cells) {
      const p = this.grid[i]!;
      for (const j of this.around(i)) if (!g.cells.includes(j)) touched.add(j);
      if (this.net[i]) { this.cutNet(i); continue; }
      this.kill(p, 'match', g.made ? g.at : -1);
      this.hurtTile(i);
    }
    if (g.made) this.replace(g.at, g.made);
    for (const j of touched) {
      if (this.fog[j]) { this.clearFog(j); continue; }
      const p = this.grid[j];
      if (p?.kind === 'block') this.hurtBlock(p, src);
    }
  }

  // ---------------------------------------------------------------- gravity

  private movable(p: Piece, i: number) {
    return p.size === 1 && !(p.kind === 'block' && p.block !== 'careto') && !p.held && !this.net[i] && !this.fog[i];
  }
  private open(i: number) { return this.playable[i] === 1 && !this.grid[i] && this.hold[i]! <= this.tick && !this.fog[i]; }
  private canDrop(p: Piece): boolean {
    const i = this.idx(p.x, p.y);
    return p.y < this.h - 1 && this.movable(p, i) && this.open(i + this.w);
  }

  /** Nothing can ever fall straight down into this cell, so it has to be fed from the side. */
  private starved(i: number): boolean {
    for (let k = i; k >= 0; k -= this.w) {
      if (!this.playable[k]) return false;
      const p = this.grid[k];
      if (p && !this.movable(p, k) && !p.held && p.state !== 'die') return true;
      if (k !== i && this.fog[k]) return true;
      if (p) return false;
      if (this.spawner[k]) return false;
    }
    return false;
  }

  private moveTo(p: Piece, j: number) {
    const i = this.idx(p.x, p.y);
    this.grid[i] = null;
    p.ox += p.x - (j % this.w);
    p.oy += p.y - ((j / this.w) | 0);
    p.x = j % this.w; p.y = (j / this.w) | 0;
    this.grid[j] = p;
    p.state = 'fall';
  }

  private gravity() {
    const { w, h } = this;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x, p = this.grid[i];
        if (!p || p.size === 2) continue;
        if (p.state === 'idle') {
          if (this.canDrop(p)) { p.vel = 0.02; this.moveTo(p, i + w); }
          else if (y < h - 1 && this.movable(p, i) && this.hold[i]! <= this.tick) {
            const first = (this.tick + x) & 1 ? 1 : -1;
            for (const d of [first, -first]) {
              const X = x + d;
              if (X < 0 || X >= w) continue;
              const j = i + w + d;
              if (this.open(j) && this.starved(j)) { p.vel = 0.05; this.moveTo(p, j); break; }
            }
          }
        }
      }
    // Move from the bottom up, so nothing passes through the piece below it.
    for (let y = h - 1; y >= 0; y--)
      for (let x = 0; x < w; x++) {
        const p = this.grid[y * w + x];
        if (!p || p.state !== 'fall' || p.y !== y) continue;
        p.vel = Math.min(VMAX, p.vel + GRAVITY);
        p.oy += p.vel;
        const below = y < h - 1 ? this.grid[(y + 1) * w + x] : null;
        if (below && below.state === 'fall' && below.ox === 0 && p.oy > below.oy) { p.oy = below.oy; p.vel = below.vel; }
        if (p.ox) p.ox = p.oy >= 0 ? 0 : Math.sign(p.ox) * Math.min(Math.abs(p.ox), -p.oy);
        if (p.oy < 0) continue;
        if (this.canDrop(p) && !p.ox) { this.moveTo(p, (y + 1) * w + x); continue; }
        const v = p.vel;
        p.ox = p.oy = 0; p.vel = 0; p.state = 'idle';
        this.dirty = true;
        this.emit({ k: 'land', id: p.id, x: p.x, y: p.y, v });
      }
    // New pieces arrive from above the top cell of each run.
    for (let i = 0; i < this.grid.length; i++) {
      if (!this.spawner[i] || !this.open(i)) continue;
      let p: Piece;
      if (this.codQueue > 0 && ((i / w) | 0) === 0 && this.rng.next() < 0.3 && this.codsOnBoard() < (this.spec.codOnBoard ?? 1)) { p = this.piece('cod'); this.codQueue--; }
      else p = this.gem(this.rng.pick(this.spec.colors));
      const under = i + w < this.grid.length ? this.grid[i + w] : null;
      p.oy = Math.min(-1, under && under.state === 'fall' && !under.ox ? under.oy - 0.04 : -1);
      p.vel = under && under.state === 'fall' ? under.vel : 0.03;
      p.state = 'fall';
      this.put(p, i);
    }
  }

  private codsOnBoard() { let n = 0; for (const p of this.grid) if (p?.kind === 'cod' && p.state !== 'die') n++; return n; }

  // ---------------------------------------------------------------- one tick

  step() {
    this.tick++;
    for (const p of this.grid) if (p) { p.lx = p.x + p.ox; p.ly = p.y + p.oy; }

    for (let y = this.h - 1; y >= 0; y--)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x, p = this.grid[i];
        if (!p || this.idx(p.x, p.y) !== i) continue;
        if (p.state === 'slide') {
          p.t--;
          const k = p.t / p.dur, e = k * k * (3 - 2 * k);
          p.ox = p.sx * e; p.oy = p.sy * e;
          if (p.t <= 0) { p.ox = p.oy = 0; p.state = 'idle'; this.dirty = true; }
        } else if (p.state === 'born') {
          if (--p.t <= 0) { p.state = 'idle'; this.dirty = true; }
        } else if (p.state === 'die' && --p.t <= 0) {
          this.grid[i] = null;
          if (p.size === 2) { this.grid[i + 1] = null; this.grid[i + this.w] = null; this.grid[i + this.w + 1] = null; }
        }
      }

    this.finishSwaps();
    this.runEffects();
    this.gravity();
    if (this.dirty) {
      this.dirty = false;
      const groups = this.findGroups();
      for (const g of groups) this.resolve(g);
      if (groups.length) this.lastSwap = [];
      this.takeCods();
    }
    if (!this.busy) { if (!this.still) this.settled(); else if (this.phase === 'party') this.party(); }
  }

  private finishSwaps() {
    if (!this.swaps.length) return;
    const done = this.swaps.filter((s) => s.a.state !== 'slide' && s.b.state !== 'slide');
    if (!done.length) return;
    this.swaps = this.swaps.filter((s) => !done.includes(s));
    for (const { a, b, back } of done) {
      const ia = this.idx(a.x, a.y), ib = this.idx(b.x, b.y);
      if (back) {
        if (a.state !== 'idle' || b.state !== 'idle') continue;
        this.exchange(ia, ib);
        this.slide(a, ia, SWAP);
        this.slide(b, ib, SWAP);
        continue;
      }
      this.lastSwap = [ia, ib];
      if (a.state !== 'idle' || b.state !== 'idle') continue; // something else got there first
      if (a.special && b.special) this.combo(a, b);
      else if (a.special === 'rooster' || b.special === 'rooster') {
        const r = a.special ? a : b, o = r === a ? b : a;
        const c = o.kind === 'gem' ? o.color : this.commonColor();
        this.kill(r, 'blast');
        this.hurtTile(this.idx(r.x, r.y));
        this.crow(r, c, null);
      } else if (a.special) this.fire(a);
      else if (b.special) this.fire(b);
    }
  }

  private runEffects() {
    if (!this.effects.length) return;
    const now = this.effects.filter((e) => e.t <= this.tick);
    if (!now.length) return;
    this.effects = this.effects.filter((e) => e.t > this.tick);
    for (const e of now) {
      if (e.k === 'hit') this.hit(e.i, e.src, 'blast');
      else if (e.k === 'drum') { this.boom(e.i, e.r, this.nextSrc++); }
      else if (e.k === 'fire') { e.p.held = false; if (this.grid[this.idx(e.p.x, e.p.y)] === e.p) { e.p.state = e.p.state === 'born' ? 'idle' : e.p.state; this.fire(e.p); } }
      else if (e.k === 'gull') this.gullLands(e.i, e.src, e.carry);
      else if (e.k === 'beam') {
        const p = e.p, i = this.idx(p.x, p.y);
        if (this.grid[i] !== p) continue;
        this.emit({ k: 'beam', from: e.from, id: p.id, at: i, into: e.into });
        if (!e.into) continue;
        if (this.net[i]) this.cutNet(i);
        const s: Special = e.into === 'tramH' || e.into === 'tramV' ? (this.rng.next() < 0.5 ? 'tramH' : 'tramV') : e.into;
        this.cleared++;
        this.goal('color', i, p.color);
        const n = this.replace(i, s);
        n.ox = p.ox; n.oy = p.oy; n.held = true;
        const last = Math.max(...this.effects.map((x) => (x.k === 'beam' ? x.t : 0)), this.tick);
        this.later({ t: last + 16 + this.rng.int(24), k: 'fire', p: n });
      } else if (e.k === 'release') {
        const p = e.p, i = this.idx(p.x, p.y);
        p.held = false;
        if (this.grid[i] !== p || p.state === 'die') continue;
        for (const j of this.around(i)) if (this.grid[j]?.kind === 'block') this.hurtBlock(this.grid[j]!, e.src); else if (this.fog[j]) this.clearFog(j);
        this.hit(i, e.src, 'blast');
      }
    }
  }

  private gullLands(i: number, src: number, carry: Special | null) {
    this.gullTargets.delete(i);
    this.emit({ k: 'gullHit', at: i });
    this.hit(i, src, 'blast');
    if (carry === 'tramH' || carry === 'tramV') {
      this.emit({ k: 'tram', at: i, dir: carry === 'tramH' ? 'h' : 'v', wide: false });
      this.line(i, carry === 'tramH' ? 'h' : 'v', this.nextSrc++);
    } else if (carry === 'drum') this.boom(i, 2, this.nextSrc++);
  }

  private takeCods() {
    for (let i = 0; i < this.grid.length; i++) {
      const p = this.grid[i];
      if (!this.exit[i] || p?.kind !== 'cod' || p.state !== 'idle' || this.net[i] || this.fog[i]) continue;
      this.kill(p, 'tool', -1, 12);
      this.score += 500;
      this.emit({ k: 'cod', at: i });
      this.goal('cod', i);
    }
  }

  // ---------------------------------------------------------------- when the board is still

  private settled() {
    this.still = true;
    this.takeCods();
    if (this.busy) { this.still = false; return; }
    this.emit({ k: 'settle', chain: this.chain, cleared: this.cleared });
    this.chain = 0;
    this.cleared = 0;
    if (this.phase === 'party') { this.party(); return; }
    if (this.phase !== 'play' && this.phase !== 'winning') return;
    if (this.goalsDone()) {
      if (this.spec.orders) { this.nextOrder(); return; }
      this.phase = 'party';
      this.still = true;
      this.partyLeft = Math.min(this.moves, MAX_PARTY);
      this.partyFired = false;
      this.partyWait = 30;
      this.emit({ k: 'winning' });
      return;
    }
    if (this.pendingMoves > 0) {
      const spread = !this.paperHit;
      const n = this.pendingMoves;
      this.pendingMoves = 0;
      this.paperHit = false;
      if (spread) for (let k = 0; k < Math.min(n, 2); k++) this.spreadPaper();
      this.hopCaretos();
      if (this.busy) { this.still = false; return; }
    }
    if (this.moves <= 0) { this.phase = 'lost'; this.emit({ k: 'lost' }); return; }
    if (!this.findMoves(1).length) this.shuffle();
  }

  private spreadPaper() {
    const opts: [number, number][] = [];
    for (let i = 0; i < this.grid.length; i++) {
      if (this.grid[i]?.block !== 'paper') continue;
      for (const j of this.around(i)) { const q = this.grid[j]; if (q?.kind === 'gem' && q.state === 'idle' && !this.net[j] && !this.fog[j]) opts.push([i, j]); }
    }
    if (!opts.length) return;
    const [from, to] = this.rng.pick(opts);
    this.put(this.block('paper', 1), to);
    this.emit({ k: 'spread', from, to });
  }

  private hopCaretos() {
    const list = new Set<Piece>();
    for (const p of this.grid) if (p?.block === 'careto' && p.state === 'idle') list.add(p);
    for (const p of list) {
      const i = this.idx(p.x, p.y);
      const o = this.around(i).filter((j) => { const q = this.grid[j]; return q?.kind === 'gem' && q.state === 'idle' && !this.net[j] && !this.fog[j]; });
      if (!o.length) continue;
      const j = this.rng.pick(o), q = this.grid[j]!;
      this.exchange(i, j);
      this.slide(p, i, 16);
      this.slide(q, j, 16);
      this.emit({ k: 'hop', id: p.id, from: i, to: j });
    }
  }

  private shuffle() {
    const cells: number[] = [];
    for (let i = 0; i < this.grid.length; i++) { const p = this.grid[i]; if (p?.kind === 'gem' && !this.net[i] && !this.fog[i]) cells.push(i); }
    const ps = cells.map((i) => this.grid[i]!), from = new Map(ps.map((p, k) => [p, cells[k]!]));
    for (let tries = 0; tries < 300; tries++) {
      this.rng.shuffle(ps);
      if (tries > 150) for (const p of ps) p.color = this.rng.pick(this.spec.colors);
      cells.forEach((i, k) => this.put(ps[k]!, i));
      if (!cells.some((i) => this.matchesAt(i)) && this.findMoves(1).length) break;
    }
    if (!this.findMoves(1).length && cells.length) this.put(this.specialPiece('drum'), cells[(cells.length / 2) | 0]!);
    for (const p of ps) if (this.grid[this.idx(p.x, p.y)] === p) this.slide(p, from.get(p)!, 32);
    this.emit({ k: 'shuffle' });
    this.still = false;
  }

  /** Moves left over at the end become trams and drums, and then they all go off. */
  private party() {
    if (--this.partyWait > 0) return;
    if (this.partyLeft > 0) {
      const c: number[] = [];
      for (let i = 0; i < this.grid.length; i++) { const p = this.grid[i]; if (p?.kind === 'gem' && p.state === 'idle' && !this.net[i] && !this.fog[i]) c.push(i); }
      if (c.length) {
        const i = this.rng.pick(c), s = this.rng.pick(['tramH', 'tramV', 'drum'] as const);
        const n = this.replace(i, s);
        n.state = 'idle';
        this.partyLeft--;
        this.moves = Math.max(0, this.moves - 1);
        this.score += 250;
        this.emit({ k: 'party', at: i, id: n.id, special: s, left: this.partyLeft });
        this.partyWait = 7;
        return;
      }
      this.partyLeft = 0;
    }
    const sp = this.grid.filter((p): p is Piece => !!p?.special);
    if (sp.length) {
      this.rng.shuffle(sp);
      sp.forEach((p, k) => { p.held = true; this.later({ t: this.tick + 12 + k * 9, k: 'fire', p }); });
      this.partyWait = 12;
      this.still = false;
      return;
    }
    if (this.partyFired) return;
    this.partyFired = true;
    this.moves = 0;
    this.phase = 'won';
    this.emit({ k: 'won' });
  }

  // ---------------------------------------------------------------- tavern orders

  private makeOrder(n: number): Goal[] {
    const kinds = Math.min(this.spec.colors.length, n < 2 ? 1 : n < 7 ? 2 : 3);
    const cs = this.rng.shuffle([...this.spec.colors]).slice(0, kinds);
    const total = Math.min(48, 9 + n * 2.2);
    return cs.map((color) => ({ kind: 'color' as const, color, need: Math.max(4, Math.round(total / kinds + this.rng.range(-1, 2))), got: 0 }));
  }

  private nextOrder() {
    this.orderIndex++;
    const bonus = Math.max(4, 9 - Math.floor(this.orderIndex / 4));
    this.score += 1000 + this.orderIndex * 100;
    this.goals = this.makeOrder(this.orderIndex);
    this.pendingMoves = 0;
    this.emit({ k: 'order', index: this.orderIndex, bonus });
    this.addMoves(bonus);
    if (this.orderIndex % 3 === 0) this.delivery();
    if (!this.findMoves(1).length) this.shuffle();
  }

  /** Every third order the supplier drops crates in the way. */
  private delivery() {
    const n = Math.min(9, 2 + Math.floor(this.orderIndex / 3)), hp = Math.min(3, 1 + Math.floor(this.orderIndex / 9));
    const c: number[] = [];
    for (let i = this.w * 3; i < this.grid.length; i++) if (this.grid[i]?.kind === 'gem') c.push(i);
    const cells = this.rng.shuffle(c).slice(0, n);
    for (const i of cells) this.put(this.block('crate', this.orderIndex % 6 === 0 ? 1 : hp), i);
    this.emit({ k: 'delivery', cells });
  }

  /** Run until nothing moves (tests and bots). */
  settle(max = 4000): number {
    let n = 0;
    do { this.step(); n++; } while (n < max && (this.busy || !this.still) );
    return n;
  }
}
