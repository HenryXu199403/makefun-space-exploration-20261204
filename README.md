# makefun-space-exploration-20261204

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/HenryXu199403/makefun-space-exploration-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/HenryXu199403/makefun-space-exploration-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

## For the judge

A run is 60–90 seconds: WASD or the arrow keys thrust, M shows the whole chart, and holding a ring surveys it.
Fuel, the clock and the drive's heat are spent against each other, so every hop is a trade rather than a habit.
Four beacons, fourteen bodies, two storms — the sheet at the end grades the route you chose.

Emberwake is an eighty-second star-chart sweep: fourteen charted bodies, four dead beacons, two drifting hazards and one survey skiff, the Wick.

Hold station inside a body's ring to survey it and take its ember; spend that ember holding a beacon's ring until it lights. The drive overheats if you hold the burn, so a long push costs the time a coast buys back. An ion storm wipes whatever ring you are holding, and a drifting supply pod hands ember back to a route that overspent. Light all four beacons and the Warden's Gate opens; the sheet at the end grades the sweep on beacons lit, catalogue surveyed, ember still in the hold and window left unused.

Six systems are live at once and visible at a glance: the fourteen-body catalogue on the left, three real-time percentages (drive heat, catalogue, ring charge) on the right, the survey target card, the top strip of window, ember, beacons and catalogue, the last three ledger lines, and the chart notes. Press `M` for the whole reach in one frame.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

The game is plain static files under `game/` with no build step: `game/index.html` opens in desktop Chrome and makes no network request. Fly with WASD or the arrow keys, press `M` for the cosmo view, and hold a ring by staying inside it.

To hand the entry in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier` from `vendor/makefun-game.ts`.

The four screenshots are the game's own frames: each one is `game/index.html?shot=<scene>&seed=1`, where the scene plays the real rules forward with a pilot and freezes on the frame it is named for (`shots.json` lists the four).

---

<sub>Entered on [make.fun](https://make.fun/?ref=a61m2dnd&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>