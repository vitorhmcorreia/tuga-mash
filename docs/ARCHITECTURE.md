# Architecture

```
content ──► sim ──events──► game ──► render (three.js)
 levels      pure rules      screens ─► audio (Web Audio)
 story       no screen,      input    ─► ui (DOM over the canvas)
 text        no clock        save
```

One rule holds it together: **the rules know nothing about the screen.** `src/sim` imports only the random generator. It takes
moves and steps, and returns events. Everything else listens.

## Folders

| Folder | What it does |
|---|---|
| `src/core/rng.ts` | seeded random numbers |
| `src/sim/` | `sim.ts` the rules, `types.ts` the vocabulary, `bot.ts` a player made of code |
| `src/content/` | levels, story, interface text, stickers. Portuguese and English sit side by side in one record, so neither can be forgotten. `moves.json` (move limits) and `logo.json` (letter outlines) are generated |
| `src/render/` | materials, models, landscapes, map, people, effects, the board |
| `src/audio/` | instruments, tunes, sequencer, effects, voices |
| `src/game/` | screens and flow, play, cast, save, daily board |
| `src/ui/` | small DOM helpers and the stylesheet |
| `src/dev/` | the pages for working on one thing at a time; not in the build |
| `scripts/` | tuning, tests in a browser, screenshots, voices, pictures |

## The rules (`src/sim/sim.ts`)

- `Sim` runs at 60 steps a second. The same level, seed and moves always give the same game.
- A piece belongs to its new cell from the moment it starts to fall; `ox`, `oy` say how far it still has to go. That lets the player
  move in one corner while another is still falling.
- `swap`, `tap` and the boosters are the only ways in. `events` is the only way out, besides reading the grid.
- Maps are text. Rows of five letters are mirrored to nine. The letters are documented at `parse`.
- At the end, up to 12 leftover moves become special pieces and go off (`party`). The game speeds this up as it goes on, so that a win never keeps you waiting.
- `bot.ts` looks at the possible moves and picks well but not perfectly. It is used by the tuner, the balance test and the hints in tests.

### Move limits

`scripts/tune.sh` lets the bot play every level without a limit. The limit is where the chosen share of games would have been won:
about 96% in Lisboa, going down to about 60% on the islands, 55% on hard levels and 42% on the last ones. Stars come from the quicker games.
`tests/balance` repeats the exercise with other seeds and fails if a level drifts.

## Rendering (`src/render`)

**Order of a frame** (`stage.ts`): the landscape at half resolution, blurred while a board is up → the board on top in high dynamic range →
glow, shockwaves, colour grading → people, each in a rectangle of the page, drawn last so that they stand in front.

- `kit.ts` builds models: rounded boxes, lathes, tubes, puffs, painted per vertex and merged into one mesh. `toy.ts` is the single
  "glazed toy" material: a soft clear coat, a warm rim, light that passes through a little. One material for everything is what makes it one world.
- `pieces.ts` has the pieces. The board draws them with instancing: about 55 draw calls for a full scene.
- `boardview.ts` turns events into movement: squash, jelly, flights to the goal, hit pauses. It keeps its own state, and can be behind the rules but never change them.
- `azulejo.ts` paints tile patterns on canvases. They are under the board, on walls, on stickers and in the wipe between screens.
- `world.ts` has the eight landscapes. `map.ts` has the country: a smoothed real outline, with the islands in a box like in the weather report.
- `people.ts` builds the cast from one body with options; faces are morphs driven by mood, blinking and the voice.
- **Quality**: three tiers (resolution, glow, shadows). It starts in the middle, drops after 1.2 s of slow frames, and only goes back up after a long calm period.

## Sound (`src/audio`)

- Plucked strings and drums are computed sample by sample (Karplus–Strong and friends) in a worker, once per note. Reeds, flutes and choir are
  oscillators with their own partials, so they cost nothing to prepare.
- A tune is a few lines of text in scale degrees (`tunes.ts`). The sequencer schedules a little ahead of the clock.
- Effects are pitched to the scale of the tune that is playing, so a chain of matches is always in key.
- A "busy" layer comes in with the action. Music ducks under voices. Mouths move with the level of the voice.
- `scripts/audio.mjs` renders tunes to WAV for measuring. All sit within about 3 LU of each other.

**Voices**: `scripts/lines.ts` lists what is spoken, `scripts/voice.py` speaks it with Piper and changes the pitch per person. What has no
recording is mumbled by a synthesiser: Gary's English, and Mimosa, who is a cow.

## Game (`src/game`)

- `app.ts` owns the canvas, the current place, the cards and the wipe. A `Screen` is an element with `frame`, `key` and `leave`.
  The old screen leaves before the next is built.
- `flow.ts` is the order of things: title, map, card, story, level, result, lunch.
- `play.ts` is a level: layout for upright and sideways screens, dragging, tapping, keyboard, boosters, lessons, hints, praise.
- `save.ts` keeps one JSON record in `localStorage` under `tuga-mash`. Reading fills in what an older version lacked. Unreadable means a fresh start.
- `daily.ts` makes the board of the day from the date alone. There is no server.

**Offline** (`public/sw.js`): pages from the network first, everything else from the cache first. Nine seconds after the start the page sends the worker the
list of files it uses, voices included, and the worker drops program files from older versions.

**For tests**: `window.game` gives access to everything. `game.manual(true)` stops the clock and `game.run(frames, dt)` moves it, which is how screenshots are repeatable.

## Limits to know about

- WebGL 2 is required. Without it there is a message instead of a game.
- The daily board uses the date of the device.
- The save lives in one browser. Clearing site data clears it.
