# Tuga Mash

**Play it: https://vitorhmcorreia.github.io/tuga-mash/**

A cheeky 3D match-three trip around Portugal. Avó Lurdes is making Sunday lunch for forty people and is "only missing
a few little things". They are in eight different regions. You have a tram.

It runs in a browser on phones and computers, in European Portuguese and English, works offline once it has loaded (the voices follow in the background),
and has no adverts, no purchases, no accounts, no lives and no timers.

![A heart-shaped board in Minho](docs/img/play.jpg)

## What is in it

- **80 levels in 8 regions**: Lisboa, Porto and Douro, Minho, Nazaré, Serra and Trás-os-Montes, Alentejo, Algarve, Açores and Madeira.
- **Four special pieces**: tram (four in a row), seagull (a square), bass drum (an L or a T), rooster (five in a row). Then put two together.
- **Nine kinds of trouble**: crates, broken tiles, double-parked cars, cod, nets, chestnut roasters, masked caretos, forms that multiply, fog.
- **Dish of the day**: one board a day, the same for everybody. **The Tavern**: orders without end.
- **A sticker album**, a family of ten characters, 90 recorded lines, 10 original tunes.
- Mouse, touch and keyboard; a calm mode with less motion; the board and the story are read out to screen readers; every colour also has its own shape.

![Four of the eight landscapes](docs/img/places.jpg)
![On a phone](docs/img/phone.jpg)
![Sunday lunch](docs/img/lunch.jpg)

Everything you see and hear is made by code in this repository: models, textures, landscapes, music and sound effects.
The exceptions are the two fonts and the synthetic voice (see *Credits*). All people, businesses and brands are invented, except King Sebastian, who is still expected.

## Run it

```sh
npm ci
npm run dev        # http://localhost:5173
npm run build      # into dist/
```

| Command | What it checks |
|---|---|
| `npm test` | rules, all 80 levels, lessons, saves, tunes, tuning of the instruments |
| `npm run balance` | a bot plays every level with seeds the tuner never saw (about 20 s) |
| `npm run e2e` | builds, plays level 1 with a real mouse and keyboard, then opens the other modes, regions and cards (`BROWSER=firefox`, `SIZE=1366x700`, `URL=…`). If headless Firefox has no WebGL: `HEADED=1 SOFTWARE=1 BROWSER=firefox xvfb-run -a -s "-screen 0 1280x900x24" npm run e2e` |
| `npm run lint`, `npm run typecheck` | the code |
| `node scripts/perf.mjs <url>` | real frame times in every place |
| `scripts/tune.sh [games]` | sets the move limits again after changing a rule or a level ([Bun](https://bun.sh)) |

Every push to `main` is checked, tried in Chromium and Firefox, and published to GitHub Pages only if all of it passes (`.github/workflows/deploy.yml`).

Pages for working on one thing at a time (with `npm run dev`): `gallery.html`, `board.html`, `people.html`, `world.html`, `map.html`.

## More

- [Architecture](docs/ARCHITECTURE.md): how it is put together
- [Decisions](DECISIONS.md): what was decided and why
- [Backlog](docs/BACKLOG.md): what is weak and what could come next

## Credits

- Fonts: [Lilita One](https://fonts.google.com/specimen/Lilita+One) and [Baloo 2](https://fonts.google.com/specimen/Baloo+2), SIL Open Font License.
- Voice: spoken by [Piper](https://github.com/OHF-Voice/piper1-gpl) with the `pt_PT-tugão-medium` voice, whose training recordings are CC0; pitched per character.
- Rendering: [three.js](https://threejs.org), MIT.
- The build puts the full licence texts of these in `licenses.txt`.

Code and artwork: [MIT](LICENSE).
