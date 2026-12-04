# makefun-space-exploration-20261204

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/HenryXu199403/makefun-space-exploration-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/HenryXu199403/makefun-space-exploration-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Emberwake is a sixty-second star-chart run. You fly the survey skiff Wick through the Cinder Reach, hold station inside each dark beacon's survey ring until its log lands, and spend the ember you cut free to keep the drive lit. Light all four beacons and the Warden's Gate opens. Fuel burns only while the drive is lit, so the route you pick — not the speed you fly it at — is the decision, and the clock is the window that closes on it.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

The game is plain static files under `game/` with no build step: `game/index.html` opens in desktop Chrome and makes no network request. Fly with WASD or the arrow keys.

To hand the entry in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier` from `vendor/makefun-game.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=a61m2dnd&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
