[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/kskbl123868/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/kskbl123868/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starlight Survey

Chart the Vela Reach. You fly the survey vessel **Kestrel** across a star
map of six uncharted sites — an ocean world, an ice moon, an asteroid field,
a century-old derelict, a signal that answers back, and a bioluminescent
garden world — and scan each one before the mission clock runs out.

## How it plays

- **WASD / arrow keys** — thrust and steer. The ship drifts, so every burn
  is a decision: thrust costs fuel, and fuel is the route.
- **E (hold)** — scan a site when you are close. A full scan charts it,
  pays its survey value in credits, and writes its field note into the log.
- **F** — dock at **Beacon Vela**, the home station, to refuel. Fuel costs
  1 credit per unit, so charting pays for the next leg out.
- **Click the map** — set a waypoint; a dashed line and a distance readout
  guide you there.
- **R** — restart the mission.

Win by charting all six sites before the 8-minute clock runs out. Lose by
running the clock out, or by running dry and drifting dead in the dark.

## What is in the game

- `game/index.html` — the page; all art is drawn on canvas, no assets.
- `game/src/config.js` — every tuned number in one place.
- `game/src/random.js` — the seeded generator that builds the Reach.
- `game/src/world.js` — the six sites, Beacon Vela, stars and dust.
- `game/src/ship.js` — Newtonian thrust, drift, drag and fuel.
- `game/src/input.js` — keyboard and click-to-waypoint input.
- `game/src/render.js` — starfield, planets, the Kestrel, HUD and log.
- `game/src/shots.js` — `?shot=start|play|end&seed=N` staging for screenshots.
- `game/src/main.js` — the loop: scanning, docking, win and loss.

## Play it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Open the page in desktop Chrome. No network request is made; the game is
static files only. Screenshots live in `screenshots/` (cover first).

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## License

MIT. See `LICENSE`.
