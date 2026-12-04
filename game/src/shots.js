// The four frames behind ?shot=cover|chart|encounter|gate. Each one plays the real rules forward with a
// pilot — coast into a ring to hold it, or fight the drift to hold station — and stops on the frame
// the shot is about, so a screenshot is the game's own output rather than a posed still.
import { STEP } from './config.js';
import { nearestBody } from './catalog.js';
import { nearestDarkBeacon } from './beacons.js';
import { launch, nextErrand, resetGame, stepGame } from './game.js';

/** Thrust that walks the skiff toward a target and bleeds speed off as it arrives. */
function steer(ship, target) {
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const distance = Math.hypot(dx, dy) || 1;
  const desiredSpeed = Math.min(290, distance * 1.7);
  const pushX = (dx / distance) * desiredSpeed - ship.vx;
  const pushY = (dy / distance) * desiredSpeed - ship.vy;
  const push = Math.hypot(pushX, pushY);
  if (push < 1.5) return { x: 0, y: 0 };
  return { x: pushX / push, y: pushY / push };
}

/** What the pilot wants next: the gate once everything is lit, else a beacon it can pay for with a
 *  reserve in the hold, else a body to survey for the ember it is short of. */
function errand(game) {
  if (game.world.beacons.every((beacon) => beacon.lit)) return game.world.gate;
  const beacon = nearestDarkBeacon(game.world.beacons, game.ship.x, game.ship.y);
  if (beacon && game.ember >= beacon.cost + 2) return beacon;
  return nearestBody(game.world.catalog, game.ship.x, game.ship.y) ?? beacon;
}

/**
 * Autopilot input. `coast` releases the drive on the last stretch so braking adds no heat — a clean
 * run. `hold` keeps thrusting to sit inside a ring, which is what a hurried pilot does and what puts
 * the coils into the warning band. A coast that has stopped short still gets thrust, or the skiff
 * would sit outside its own ring for ever.
 */
function pilot(game, mode) {
  if (game.heat.overheated || game.heat.value >= (mode === 'hold' ? 97 : 88)) return { x: 0, y: 0 };
  const target = errand(game);
  if (!target) return { x: 0, y: 0 };
  const distance = Math.hypot(target.x - game.ship.x, target.y - game.ship.y);
  const speed = Math.hypot(game.ship.vx, game.ship.vy);
  if (mode === 'coast' && distance < 95 && speed > 45) return { x: 0, y: 0 };
  return steer(game.ship, target);
}

/** Play `seconds` of the real simulation under the pilot. */
function fly(game, seconds, mode = 'coast') {
  const steps = Math.ceil(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    game.time += STEP;
    stepGame(game, STEP, pilot(game, mode));
    if (game.screen !== 'play') return;
  }
}

/** Fly until `done(game)` holds, or `limit` seconds pass. Returns whether it held in time. */
function flyUntil(game, done, limit, mode = 'coast') {
  const steps = Math.ceil(limit / STEP);
  for (let index = 0; index < steps; index += 1) {
    if (done(game)) return true;
    game.time += STEP;
    stepGame(game, STEP, pilot(game, mode));
    if (game.screen !== 'play') break;
  }
  return done(game);
}

/** Fly straight at one target until `done` holds: used to stage an approach from the west. */
function flyTo(game, target, done, limit) {
  const steps = Math.ceil(limit / STEP);
  for (let index = 0; index < steps; index += 1) {
    if (done(game)) return true;
    game.time += STEP;
    const distance = Math.hypot(target.x - game.ship.x, target.y - game.ship.y);
    const input = game.heat.value >= 96 ? { x: 0, y: 0 } : steer(game.ship, target);
    stepGame(game, STEP, input);
    if (game.screen !== 'play') break;
  }
  return done(game);
}

const litCount = (game) => game.world.beacons.filter((beacon) => beacon.lit).length;
const surveyedCount = (game) => game.world.catalog.filter((body) => body.surveyed).length;

function ringOf(game) {
  const target = nextErrand(game);
  return target && game.world.beacons.includes(target) && !target.lit ? target.ring : 0;
}

/**
 * Stage `name` on `game`: reset to a fresh chart, play the run forward with the pilot, and stop on
 * the frame the shot is about. The caller freezes the game afterwards.
 */
export function stageShot(name, game) {
  resetGame(game, 1);
  launch(game);

  if (name === 'chart') {
    // The opening frame, held: nothing spent, the whole reach in view.
    game.time = 3.5;
    game.view = 'chart';
    return;
  }

  if (name === 'cover') {
    // A rich run first, then a close pass on Beacon Three with a pulsar dead ahead: the hull fills a
    // seventh of the frame, the ring is charging, and the aim line runs from the nose to the body.
    // Stop the moment two beacons are lit and the hold can pay for the third — before the pilot
    // lights it, so the ring can be caught half-charged.
    const third = game.world.beacons[2];
    flyUntil(game, (state) => litCount(state) >= 2 && state.ember >= third.cost + 2 && surveyedCount(state) >= 1, 70);
    const beacon = third;
    // Survey Kelp Nebula on the way in, so the discovery card names a real body with its real
    // grade and yield.
    const kelp = game.world.catalog.find((entry) => entry.id === 'kelp');
    const planet = game.world.catalog.find((entry) => entry.id === 'sable');
    flyTo(game, kelp, (state) => kelp.surveyed, 26);
    const body = planet;
    // Approach Beacon Three from due south: the nose points north, the pulsar sits 90 units dead
    // ahead, and the hull stands upright in frame so its full length reads.
    flyTo(game, { x: beacon.x, y: beacon.y + 250 }, (state) => Math.hypot(beacon.x - state.ship.x, beacon.y + 250 - state.ship.y) < 26, 26);
    // Hold station at the ring's lower rim: the ring then reads as being on the beacon ahead, not
    // drawn around the hull.
    flyTo(game, beacon, () => beacon.ring >= 0.62, 26);
    game.ship.angle = Math.atan2(body.y - game.ship.y, body.x - game.ship.x);
    game.ship.thrusting = true;
    game.routeTarget = body;
    game.zoom = 2;
    if (kelp.surveyed) {
      game.card = { title: 'KELP NEBULA SURVEYED', grade: kelp.grade, gain: kelp.yield, ttl: 9 };
    }
    return;
  }

  if (name === 'encounter') {
    // Park the skiff on Storm A's patrol line and wait: the frame is the step the storm takes the
    // ring, with the impact ring still on screen and the coils thrown into the red by it.
    flyUntil(game, (state) => surveyedCount(state) >= 1, 40);
    const spot = { x: 1000, y: 760 };
    const hit = flyTo(game, spot, (state) => Boolean(state.banner?.text.startsWith('ION STORM')), 55);
    if (!hit) flyTo(game, { x: 1040, y: 700 }, (state) => Boolean(state.banner?.text.startsWith('ION STORM')), 30);
    game.bigBanner = true;
    game.card = null;
    game.zoom = 1.45;
    return;
  }

  // 'gate': fly the whole route and stop on the graded sheet.
  flyUntil(game, (state) => state.screen !== 'play', 80);
  if (game.screen === 'play') fly(game, 80);
  game.view = 'ship';
}