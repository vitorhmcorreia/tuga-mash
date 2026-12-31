/** The six everyday pieces. Each has its own silhouette as well as its own colour. */
export const COLORS = ['nata', 'sardine', 'heart', 'basil', 'grapes', 'coffee'] as const;
export type ColorName = (typeof COLORS)[number];

/** Pieces with a power. `tramH`/`tramV` clear a line, `drum` a square, `gull` steals one target, `rooster` a colour. */
export type Special = 'tramH' | 'tramV' | 'drum' | 'gull' | 'rooster';
export type BlockKind = 'crate' | 'paper' | 'car' | 'roaster' | 'careto';
export type GoalKind = 'color' | 'tile' | 'crate' | 'paper' | 'car' | 'careto' | 'chestnut' | 'cod' | 'net' | 'fog';

export type PieceState =
  | 'idle'
  | 'fall'
  | 'slide' // a swap, a shuffle or a hop: offsets run to zero over `dur` ticks
  | 'born' // a special being made; nothing can hurt it yet
  | 'die';

export interface Piece {
  id: number;
  kind: 'gem' | 'special' | 'cod' | 'block';
  color: number; // -1 when not a gem
  special: Special | null;
  block: BlockKind | null;
  hp: number;
  size: 1 | 2;
  x: number;
  y: number;
  /** Offset from the cell, in cells. The piece belongs to its cell from the moment it starts moving there. */
  ox: number;
  oy: number;
  sx: number; // slide start
  sy: number;
  vel: number;
  state: PieceState;
  t: number;
  dur: number;
  held: boolean; // claimed by a rooster
  /** Position on the previous tick, for drawing between ticks. */
  lx: number;
  ly: number;
  hitBy: number; // last source that damaged this block, so one blast counts once
}

export interface Goal { kind: GoalKind; color?: number; need: number; got: number }
export interface GoalSpec { kind: GoalKind; color?: number; n?: number }

export interface LevelSpec {
  id: string;
  /** Piece map, top row first. See `parse` in sim.ts for the letters. */
  map: string[];
  /** Tiles to restore under the pieces: digits 0-2. */
  tiles?: string[];
  /** Covers over the pieces: `n`/`N` net (1 or 2 layers), `f` fog. */
  over?: string[];
  colors: number[];
  moves: number;
  goals: GoalSpec[];
  /** Cod still to come in from the top, after those on the map. */
  codQueue?: number;
  codOnBoard?: number;
  seed?: number;
  orders?: boolean; // tavern mode: goals are customer orders and never end
}

export type Cause = 'match' | 'blast' | 'tool';

export type SimEvent =
  | { k: 'swap'; a: number; b: number; ok: boolean }
  | { k: 'match'; cells: number[]; color: number; chain: number; made: Special | null; at: number; score: number }
  | { k: 'die'; id: number; x: number; y: number; color: number; cause: Cause; to: number; delay: number }
  | { k: 'land'; id: number; x: number; y: number; v: number }
  | { k: 'made'; id: number; at: number; special: Special }
  | { k: 'tram'; at: number; dir: 'h' | 'v'; wide: boolean }
  | { k: 'drum'; at: number; r: number }
  | { k: 'gull'; from: number; to: number; ticks: number; carry: Special | null }
  | { k: 'gullHit'; at: number }
  | { k: 'rooster'; at: number; color: number; ticks: number }
  | { k: 'beam'; from: number; id: number; at: number; into: Special | null }
  | { k: 'nova'; at: number }
  | { k: 'combo'; a: Special; b: Special; at: number }
  | { k: 'blockHit'; id: number; block: BlockKind; at: number; hp: number; size: number }
  | { k: 'tile'; at: number; left: number }
  | { k: 'net'; at: number; left: number }
  | { k: 'fog'; at: number }
  | { k: 'goal'; goal: number; at: number; left: number; kind: GoalKind; color: number }
  | { k: 'cod'; at: number }
  | { k: 'spread'; from: number; to: number }
  | { k: 'hop'; id: number; from: number; to: number }
  | { k: 'shuffle' }
  | { k: 'moves'; left: number; delta: number }
  | { k: 'settle'; chain: number; cleared: number }
  | { k: 'order'; index: number; bonus: number }
  | { k: 'delivery'; cells: number[] }
  | { k: 'winning' }
  | { k: 'party'; at: number; id: number; special: Special; left: number }
  | { k: 'won' }
  | { k: 'lost' };
