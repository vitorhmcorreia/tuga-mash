# Decisions

What was decided, why, and what else was considered. Newest last. A decision that is replaced keeps its entry and gets a
pointer to the new one. The owner chose D1–D7 when the project started; the rest were made while building.

## D1. Cheeky and family-safe, and the joke is on the situation (2026-12-31)
Portuguese families, queues, forms, parking and grandmothers are the material. Nobody is laughed at for where they are from: every
region gets the last word. *Considered:* sharper satire, which dates quickly and leaves out children.

## D2. Glossy toy diorama (2026-12-31)
Everything looks like a glazed ceramic or a wooden toy on a table. It suits craft (tiles, Barcelos roosters, filigree), and simple shapes read well at
4 cm wide. *Considered:* realistic food, which needs photographs or scans, and flat illustration, which wastes 3D.

## D3. Everything is made in code; only the fonts and the voice come from outside (2026-12-31)
No licences to track, a small download, and one style. The price is that organic shapes (people, animals) are simpler than a sculptor's. *Considered:* free
model and sound libraries: mixed styles, and mixed licences.

## D4. A synthetic pt-PT voice, recorded in advance (2026-12-31)
Avó has to speak. The voice is an open European Portuguese model with CC0 recordings, run once on a computer; the game only ships MP3s.
Characters differ by pitch and pace. *Considered:* the browser's own speech (often Brazilian or missing, and different on every device) and mumbling only.

## D5. No lives, timers, purchases or streak threats (2026-12-31)
Losing costs nothing but the attempt. Boosters are earned by playing, and one is given after repeated losses. The daily streak only counts up on the card and is never used to nag.

## D6. No real people, brands or clubs (2026-12-31)
Everything is an invented parody. King Sebastian is the exception, since he has been expected since 1578.

## D7. GitHub Pages, MIT (2026-12-31)
A static site needs no server and costs nothing to keep. This also rules out shared leaderboards (see the backlog).

## D8. What was taken from the best (2026-12-31)
Three games were studied, through articles, guides and help pages rather than by playing them. From *Royal Match*: a quiet board, one silhouette per colour, a character in the corner who reacts, moves allowed during cascades. From
*Candy Crush Saga*: effects that leave the board, points in the colour of the piece, shaped boards. From *Bejeweled 3*: the scene goes quiet so that
events shine, feedback that climbs with the chain, hints without a penalty. Not taken: lives, shops, near-miss offers.

## D9. The rules are pure and deterministic (2026-12-31)
They run in fixed steps with a seeded generator and no screen, clock or sound. So the game can be tested without a browser, a bot can tune 80 levels in seconds, and everybody
gets the same dish of the day. *Considered:* logic inside the animations, which is quicker to start and impossible to test.

## D10. The player can move while pieces fall (2026-12-31)
Waiting for a cascade is the most tiring thing in older match-three games. It makes the rules harder (every cell can be in a different state), which is why they have the most tests.
A move made a moment too early is remembered for 0.28 s.

## D11. A square makes a seagull that steals what you need (2026-12-31)
It gives the most common "nearly" shape a use, and helps with the last few goals, where players get stuck. It is also what seagulls do.

## D12. Move limits come from play, not from feeling (2026-12-31)
A bot plays each level many times and the limit is a chosen share of its wins. The bot is not a person: it never tires and never plans three moves ahead. The curve between levels can be trusted
more than the absolute difficulty. *Considered:* setting 80 numbers by hand, and wrong ones would only be found by unhappy players.

## D13. One material, painted per vertex (2026-12-31)
No image textures to load, few draw calls, and everything belongs together. Patterns that need detail (tiles, faces, cloth) are drawn on canvases at start.

## D14. The landscape is drawn at half size and blurred during play (2026-12-31)
It keeps the board readable, looks like a lens, and saves a large part of the graphics time. On an Intel UHD 620 the game holds 60 frames a second at 1366×768.

## D15. Interface in DOM, not in the 3D scene (2026-12-31)
Sharp text at any size, screen readers, keyboard focus and translation for free. It is styled as Portuguese enamel street signs. *Considered:* panels in 3D, prettier in motion and worse in everything else.

## D16. Music in scale degrees, effects in the key of the tune (2026-12-31)
Tunes are text, small, and can be tested (every bar must add up). Effects take their notes from the pentatonic scale of the current tune, so nothing you do sounds wrong.

## D17. Strings in a worker, reeds as oscillators (2026-12-31)
The first version computed every note on the main thread, up to several seconds for one tune. Plucked strings now come from a worker; sustained sounds are oscillators with fixed
partials. The music starts a moment later on the first visit. *Considered:* shipping recorded loops, about 1 MB a tune.

## D18. The islands are in a box (2026-12-31)
On the map the Açores and Madeira are in a frame in the corner, as in every weather report. It is a joke the islands make themselves, and it keeps the mainland large.

## D19. The party speeds up (2026-12-31)
Leftover moves going off is the reward, but measured in a phone-sized window it took 9 to 15 s before the result. It now starts at normal speed and accelerates; a tap makes it faster still.

## D20. Browser tests report but do not block (2026-12-31)
*Replaced by D27 the same day.*

On GitHub they run with software graphics, slow and sensitive to timing. Rules, levels, balance, types, lint and build do block a deploy.

## D21. Lessons are set up by hand and ask for two moves (2026-12-31)
The first version explained a piece in words over a random board. Measured over 300 boards, the rooster could be made in only 15% of them, and any move dismissed the lesson. Now the
board always contains the move, only that move counts, and the player then uses the piece. *Considered:* waiting until a player makes one by chance, which may be ten levels later.

## D22. A level survives a graphics crash by being replayed (2026-12-31)
Phones take the graphics away when memory is short. Since the rules are deterministic (D9), seed and moves are enough to rebuild the level. A crash in the final fireworks plays them again, so the win counts. *Considered:* storing the state of the board, which would need a
format that has to be kept in step with the rules.

## D23. Avó calls everybody "meu amor" (2026-12-31)
The first script said "filho" and "neto". That left out half the players. *Considered:* asking neto or neta at the start, with two sets of recordings: one more question before the fun, and still not everybody.

## D24. Gary's jokes are in broken Portuguese when the game is in Portuguese (2026-12-31)
They were in English at first, because Gary is. In a conversation that works; on a level card a child or a grandparent simply gets no joke.

## D25. A new version waits until the old one is closed (2026-12-31)
The offline worker does not take over a running game, and the old cache stays until that game is closed, so nobody loses a file in the middle of a level. The page itself comes from the network first: with a connection, the next visit already plays the new version. *Considered:* updating at once, which deleted
files that an open tab still needed.

## D26. The first tap on a special piece only picks it up when another is next to it (2026-12-31)
Otherwise two specials could be combined only by dragging, and tapping wasted the best move in the game. A lone special still goes off with one tap.

## D27. Nothing is published unless it passes in both browsers (2026-12-31)
Replaces D20. That one expected the browser tests to fail at random on GitHub's software graphics. Of the first five runs that finished, four passed in both browsers, and the fifth failed because of real faults in the
test, after the version was already public. A public site should not go out before its tests are done. The price: a push takes 3 to 4 minutes to go live instead of under one, and a random failure has to be run again.
*Considered:* waiting for Chromium only, which would let a version that is broken in Firefox through.

## D28. The hard levels climb in a straight line (2026-12-31)
The hard level that closes a region had one target for the first four regions (55% of the bot's games won) and one for the last four (42%). So level 10 aimed as low as level 40, right after levels won nine times in ten,
and level 50 dropped again. A wall makes people leave, and the game is there to entertain: some difficulty, never at the expense of the fun. The target now goes down evenly, from 78% in Lisboa to the same 42% as before for the Sunday lunch.
Hard levels are also tuned and checked with 300 games instead of 40 and 24. The target was the fault, but luck hid it: the check's 24 games gave level 10 71% when 300 gave 57%. And 40 games are too few to hit a target: they left level 70 at 68% when it aimed for 42%. The check stops a hard level from being too hard, not from being too easy. *Considered:* easing only level 10, which moves the wall to level 20;
making levels 5 to 9 harder, which removes the jump by taking away the fun; difficulty levels to choose from, kept in the backlog because every level would need its own limits and stars for each.
