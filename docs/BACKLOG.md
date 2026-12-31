# Backlog

Ordered by how much a player would notice. Sizes: S hours, M a day or two, L more.

## Weak today
- **People test the difficulty, not a bot** (M). The limits come from a bot (D12). Watch five people play the first 20 levels, and adjust `target` in `scripts/tune.ts`.
- **A very easy start** (S). Levels 1 to 5 leave a careful player with a third to half of the moves. The jump that followed at level 10 is gone (D28): over 300 games a careful bot now wins it 84% of the time (57% before), and one that plays a quarter of its moves at random 75% (47% before).
- **Bumps between ordinary levels** (S). Only the hard levels are tuned with 300 games; the others still get 40. Over 300 games a careful bot wins levels 65 to 68 in 74, 57, 86 and 56%: levels 66 and 68 are as hard as the finale at 70. Tune them all with more games, then look at the drops between neighbours.
- **Help after losing misses who needs it most** (S). The free tool after every second loss is given on the level's card. "Try again" skips the card, so a player who keeps trying gets nothing until they go back to the map.
- **Voice actors** (L). The synthetic voice is one man at different pitches. Real recordings for the 90 lines would change the game more than anything else here. `scripts/lines.ts` is the script to give them.
- **The people are simple** (L). Made from spheres and lathes in code. A sculptor would give them better hands, clothes and hair.
- **More kinds of goal** (M). The first three levels, and many later ones, are "collect so many of a colour". A goal of a new kind (deliver, fill, escort) would help the middle regions too.

## Next
- **Tiles under a full board** (S): cement, double cement and restored tile are easier to tell apart now, but should be tried on a small phone in sunlight.
- **Difficulty levels to choose from** (M): relaxed, normal, spicy. Only if real players ask for more or less of a challenge: every level needs its own limits and stars for each, and the dish of the day has to stay the same for everybody (D9). Why not now: D28.
- **Regional special pieces** (M): one per region, such as a surfer who carries a row away or a sheep that eats a column.
- **Hard levels with their own idea** (M): the tenth of each region as a small boss, with the host interfering.
- **A second trip** (L): Coimbra, Aveiro, Évora, Beira. The board shapes, places and story are data and need no new rules.
- **Colour-blind check with real players** (S). Every colour has its own shape, but nobody has verified it.
- **Move saves between devices** (S): a code to copy, no server.
- **Leaderboard for the dish of the day** (M): needs a server and moderation, so it goes against D7.
- **More languages** (S each): French first, for the cousins. Text is in `src/content`; the types will list what is missing.

## Technical
- **Split the program** (S): the landscapes and the lunch could load when needed. About 268 KB compressed today.
- **Fewer triangles on the board** (M): around 500,000 in a full scene. Lower-detail pieces for the low tier.
- **Visual regression test** (M): `game.manual` makes screenshots repeatable; compare them in CI.
- **Replay of a daily game** (M): the rules are deterministic, so a replay is just the list of moves.
- **Break up `sim.ts`** (M): over 1,000 lines; the obstacles could be their own files.

## Not checked yet
- Nobody has heard the music, effects or voices; they were measured (level, clipping, tuning), not listened to.
- No real phone or tablet, no Safari, no screen reader. Chromium ran on a real graphics chip, Firefox on software graphics in CI.
- The clean-up of sounds between screens, and an update arriving while somebody plays: read in the code, no test of their own.
- Whether people laugh. The Portuguese has been reviewed, but not by a room full of Portuguese grandmothers.

## Not planned
Lives, energy, adverts, purchases, notifications (D5). Real brands, clubs or people (D6).
