// The three frames behind ?shot=start|play|end. Each scene runs the real rules forward with a
// simple pilot: fly at the nearest unsurveyed beacon, brake into its ring, then head for the gate.
// The same seed and the same scene name always give the same frame, so the screenshots are the
// game's own output rather than a posed still.
import { DOCK, RUN_SECONDS, STEP } from './config.js';
import { nearestUnscanned } from './world.js';

const MAX_STEPS = Math.ceil(RUN_SECONDS / STEP);

/** Thrust that walks the skiff toward `target` and bleeds speed off as it arrives. */
function steer(ship, target) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const distance = Math.hypot(dx, dy) || 1;
  const desiredSpeed = Math.min(320, distance * 1.6);
  const desiredX = (dx / distance) * desiredSpeed;
  const desiredY = (dy / distance) * desiredSpeed;
  let pushX = desiredX - ship.vx;
  let pushY = desiredY - ship.vy;
  const push = Math.hypot(pushX, pushY);
  if (push < 1.5) return { x: 0, y: 0 };
  return { x: pushX / push, y: pushY / push };
}

function pilot(game) {
  const target = nearestUnscanned(game.world, game.ship.x, game.ship.y) ?? game.world.gate;
  return steer(game.ship, target);
}

/** Run `seconds` of the real simulation under the pilot. */
function fly(game, seconds, stepGame) {
  const steps = Math.ceil(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    stepGame(game, STEP, pilot(game));
    if (game.screen !== 'play') return;
  }
}

/**
 * Stage `name` on `game` and return the screen to draw. Imported by main.js, which passes its own
 * stepGame so a staged frame and a played frame are the same code path.
 */
export function stageShot(name, game, stepGame) {
  game.screen = 'play';
  game.clock = 0;
  game.world.lit = 0;
  game.world.log.length = 0;

  if (name === 'start') {
    game.screen = 'title';
    // A short idle tick so the title's pulse and the beacon rings have a phase to draw at.
    for (let index = 0; index < 90; index += 1) game.time += STEP;
    return 'title';
  }

  if (name === 'play') {
    // Fly until two beacons are logged, then let the frame settle beside the second one.
    for (let index = 0; index < MAX_STEPS && game.world.lit < 2; index += 1) {
      game.time += STEP;
      stepGame(game, STEP, pilot(game));
      if (game.screen !== 'play') break;
    }
    fly(game, 0.5, stepGame);
    return 'play';
  }

  // The end scene flies the whole route until the gate takes the skiff.
  let hold = 0;
  while (game.screen === 'play' && hold < MAX_STEPS) {
    game.time += STEP;
    stepGame(game, STEP, pilot(game));
    hold += 1;
  }
  fly(game, 0.6, stepGame);
  return game.screen;
}
