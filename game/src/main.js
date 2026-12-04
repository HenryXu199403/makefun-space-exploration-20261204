// The run itself: title, flight, the survey rings, and the two ways it ends. The loop is fixed-step
// so a run plays the same at any frame rate, and ?shot= hands the same rules to a staged scene.
import { DOCK, FUEL, RUN_SECONDS, STEP } from './config.js';
import { createShip, stepShip } from './ship.js';
import { createWorld, nearestUnscanned } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stamp, TONE, write } from './log.js';
import { stageShot } from './shots.js';

const START = { x: 300, y: 900 };

export function createGame(seed = 1) {
  return {
    seed,
    screen: 'title',
    world: createWorld(seed),
    ship: createShip(START.x, START.y),
    clock: 0,
    time: 0,
    frozen: false,
    empties: 0,
  };
}

/** Put the chart back to a fresh run under `seed`. */
export function resetGame(game, seed = game.seed) {
  game.seed = seed;
  game.screen = 'title';
  game.world = createWorld(seed);
  game.ship = createShip(START.x, START.y);
  game.clock = 0;
  game.empties = 0;
}

function launch(game) {
  game.screen = 'play';
  game.clock = 0;
  write(game.world, game.clock, 'Skiff Wick away from the hub. Sixty-second window open.', TONE.plain);
}

/** Hold station inside a beacon's ring long enough and the survey lands. */
function survey(game, dt) {
  const ship = game.ship;
  let inside = null;
  for (const site of game.world.sites) {
    if (site.scanned) continue;
    const distance = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (distance < DOCK.radius) {
      inside = site;
      site.scan = Math.min(1, site.scan + dt / DOCK.scanSeconds);
      if (site.scan >= 1) {
        site.scanned = true;
        game.world.lit += 1;
        game.world.ember += site.ember;
        ship.fuel = Math.min(FUEL.start, ship.fuel + FUEL.dockGain);
        write(game.world, game.clock, site.entry, TONE.found);
        write(game.world, game.clock, `+${site.ember} ember recovered, ${FUEL.dockGain} fuel cells pumped.`, TONE.fuel);
        if (game.world.lit === 4) {
          write(game.world, game.clock, 'All four beacons answer. The Warden\u2019s Gate is awake: fly the ring.', TONE.warn);
        }
      }
      break;
    }
    // Out of range: a survey in progress slips back rather than resetting outright.
    if (site.scan > 0) site.scan = Math.max(0, site.scan - (dt * DOCK.decay) / DOCK.scanSeconds);
  }
  ship.docked = inside ? inside.id : null;
}

/** Advance one fixed step. Does nothing once the run has ended. */
export function stepGame(game, dt, input) {
  if (game.frozen) return;
  game.time += dt;
  if (game.screen !== 'play') return;

  game.clock += dt;
  stepShip(game.ship, input, dt);
  survey(game, dt);

  if (game.ship.fuel <= 0 && game.empties === 0) {
    game.empties = 1;
    write(game.world, game.clock, 'Tank dry: the Wick can only coast. Reach a beacon to refuel.', TONE.warn);
  }

  if (game.world.lit === 4) {
    const gate = game.world.gate;
    if (Math.hypot(gate.x - game.ship.x, gate.y - game.ship.y) < gate.radius) {
      write(game.world, game.clock, gate.entry, TONE.found);
      game.screen = 'won';
      return;
    }
  }

  if (game.clock >= RUN_SECONDS) {
    write(game.world, game.clock, 'Window closed with beacons still dark. The reach keeps its secrets.', TONE.warn);
    game.screen = 'lost';
  }
}

function start() {
  const canvas = document.getElementById('game');
  const status = document.getElementById('status');
  const game = createGame(1);
  const renderer = createRenderer(canvas);
  const input = createInput();

  // A screenshot scene takes the same rules, plays them forward and then holds the frame still.
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) {
    stageShot(shot, game, stepGame);
    game.frozen = true;
  }

  const restart = () => {
    resetGame(game, game.seed);
    launch(game);
  };

  window.addEventListener('keydown', () => {
    if (game.screen === 'title') launch(game);
    else if (game.screen === 'won' || game.screen === 'lost') restart();
  });
  window.addEventListener('pointerdown', () => {
    if (game.screen !== 'play') {
      if (game.screen === 'title') launch(game);
      else restart();
    }
  });

  let last = performance.now();
  let carry = 0;
  let announced = 0;

  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!game.frozen) {
      carry += elapsed;
      while (carry >= STEP) {
        stepGame(game, STEP, game.screen === 'play' ? input.thrust() : { x: 0, y: 0 });
        carry -= STEP;
      }
    }
    renderer.draw(game);

    if (now - announced > 700) {
      announced = now;
      const remaining = Math.max(0, RUN_SECONDS - game.clock);
      const errand = nearestUnscanned(game.world, game.ship.x, game.ship.y);
      status.textContent =
        game.screen === 'play'
          ? `Fuel ${game.ship.fuel.toFixed(0)}. Time left ${remaining.toFixed(0)} seconds. Beacons ${game.world.lit} of 4. ${
              errand ? `Next survey: ${errand.name}.` : 'The gate is open.'
            }`
          : game.screen === 'title'
            ? 'Emberwake. Press any key to launch.'
            : game.screen === 'won'
              ? `Reach charted with ${game.world.ember} ember in the hold. Press any key to fly again.`
              : 'Window closed. Press any key to fly again.';
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

start();
