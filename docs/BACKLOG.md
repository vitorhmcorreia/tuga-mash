# Backlog

Ordered by how much a player would notice. Sizes: S hours, M a day or two, L more.

## Weak today
_See the end of this file for what could not be checked._
- **People test the difficulty, not a bot** (M). The limits come from a bot (D12). Watch five people play the first 20 levels, and adjust `target` in `scripts/tune.ts`.
- **Voice actors** (L). The synthetic voice is one man at different pitches. Real recordings for the 90 lines would change the game more than anything else here. `scripts/lines.ts` is the script to give them.
- **Avó says "filho" and "neto" to everyone** (S text, M voice). Offer neto/neta at the start, with both recordings.

## Next
- **Regional special pieces** (M): one per region, such as a surfer who carries a row away or a sheep that eats a column.
- **Hard levels with their own idea** (M): the tenth of each region as a small boss, with the host interfering.
- **A second trip** (L): Coimbra, Aveiro, Évora, Beira. The board shapes, places and story are data and need no new rules.
- **Colour-blind check with real players** (S). Every colour has its own shape, but nobody has verified it.
- **Move saves between devices** (S): a code to copy, no server.
- **Leaderboard for the dish of the day** (M): needs a server and moderation, so it goes against D7.
- **More languages** (S each): French first, for the cousins. Text is in `src/content`; the types will list what is missing.

## Technical
- **Split the program** (S): the landscapes and the lunch could load when needed. About 265 KB compressed today.
- **Fewer triangles on the board** (M): around 500,000 in a full scene. Lower-detail pieces for the low tier.
- **Visual regression test** (M): `game.manual` makes screenshots repeatable; compare them in CI.
- **Replay of a daily game** (M): the rules are deterministic, so a replay is just the list of moves.
- **Break up `sim.ts`** (M): over 1,000 lines; the obstacles could be their own files.

## Not planned
Lives, energy, adverts, purchases, notifications (D5). Real brands, clubs or people (D6).
