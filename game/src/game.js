// The rules of a sweep: fly the skiff, hold a ring to survey a body or light a beacon, spend ember on
// beacons and earn it from bodies, weather the storms, and end with a graded sheet. The whole state
// lives in one object so a screenshot scene can play it forward and hold a frame.
import { DOCK, FUEL, RUN_SECONDS } from './config.js';
import { createWorld, surveyShare } from './world.js';
import { createShip, stepShip } from './ship.js';
import { createHeat, stepHeat } from './heat.js';
import { stepHazards } from './hazards.js';
import { nearestBody } from './catalog.js';
import { nearestDarkBeacon } from './beacons.js';
import { TONE, write } from './ledger.js';
import { gradeRun } from './grade.js';

const START = { x: 260, y: 780 };

export function createGame(seed = 1) {
  return {
    seed,
    screen: 'title',
    view: 'ship',          // 'ship' flight view, 'chart' the whole-reach overview
    world: createWorld(seed),
    ship: createShip(START.x, START.y),
    heat: createHeat(),
    ember: FUEL.start,
    score: 0,
    clock: 0,
    time: 0,               // presentation clock; drives pulses only
    banner: null,          // { text, tint, ttl }
    card: null,            // { title, grade, gain, ttl }: the last discovery, at card size
    bigBanner: false,      // a staged frame may ask for the banner at poster size
    fx: [],                // short-lived pulses and bursts, drawn by render/fx.js
    zoom: 1,               // camera close-up factor, 1 unless a scene asks for a closer look
    pulseClock: 0,         // seconds since the last scan pulse left the hull
    frozen: false,
    grade: null,
  };
}

/** Put the chart back to a fresh run under `seed`. */
export function resetGame(game, seed = game.seed) {
  game.seed = seed;
  game.screen = 'title';
  game.view = 'ship';
  game.world = createWorld(seed);
  game.ship = createShip(START.x, START.y);
  game.heat = createHeat();
  game.ember = FUEL.start;
  game.score = 0;
  game.clock = 0;
  game.banner = null;
  game.fx = [];
  game.pulseClock = 0;
  game.card = null;
  game.bigBanner = false;
  game.zoom = 1;
  game.grade = null;
}

/** Raise the banner the interface prints across the top of the chart. */
function shout(game, text, tint, ttl = 3) {
  game.banner = { text, tint, ttl };
}

export function launch(game) {
  game.screen = 'play';
  game.clock = 0;
  write(game.world.ledger, 0, 'Skiff Wick away from the hub: four beacons dark, fourteen bodies uncharted.', TONE.plain);
}

/** A short ring that travels out from a point: the scan answering, or a discovery landing. */
function burst(game, x, y, tint, radius, ttl = 0.6) {
  game.fx.push({ kind: 'ring', x, y, tint, from: 6, to: radius, ttl, life: ttl });
}

/** A thin pulse ring around the hull while a scan is being held. */
function pulse(game) {
  game.fx.push({ kind: 'pulse', x: game.ship.x, y: game.ship.y, tint: '#7fd0e0', from: 12, to: 74, ttl: 0.45, life: 0.45 });
}

/** Light the beacon whose ring the skiff is holding, if the hold can pay for it. */
function lightBeacon(game, beacon) {
  game.ember -= beacon.cost;
  beacon.lit = true;
  beacon.ring = 1;
  game.score += beacon.reward;
  write(game.world.ledger, game.clock, `${beacon.name} lit (${beacon.kind}, ${beacon.cost} ember) +${beacon.reward}`, TONE.found);
  shout(game, `${beacon.name.toUpperCase()} LIT`, '#9ef0c0');
  burst(game, beacon.x, beacon.y, '#9ef0c0', 96, 0.8);
  if (game.world.beacons.every((entry) => entry.lit)) {
    write(game.world.ledger, game.clock, 'All four answer. The Warden\u2019s Gate is awake: fly the ring.', TONE.warn);
    shout(game, 'GATE OPEN', '#9ef0c0', 4);
  }
}

/** Log the body whose scan ring the skiff is holding. */
function logBody(game, body) {
  body.surveyed = true;
  body.scan = 1;
  game.ember = Math.min(FUEL.max, game.ember + body.yield);
  game.score += body.yield * 10;
  write(game.world.ledger, game.clock, `${body.name} surveyed (grade ${body.grade}) +${body.yield} ember`, TONE.fuel);
  shout(game, `SURVEY LOGGED: ${body.name.toUpperCase()}`, '#a8e4ef');
  body.flash = 0.7;
  game.card = { title: `${body.name.toUpperCase()} SURVEYED`, grade: body.grade, gain: body.yield, ttl: 6 };
  burst(game, body.x, body.y, '#a8e4ef', body.radius * 3.4, 0.75);
}

/**
 * Hold the ring under the skiff: beacons light, bodies are logged. A ring only advances while the
 * hold can pay for what it is working on, and slips back when the skiff drifts out.
 */
function holdRings(game, dt) {
  const ship = game.ship;
  let held = null;

  for (const beacon of game.world.beacons) {
    if (beacon.lit) continue;
    const distance = Math.hypot(beacon.x - ship.x, beacon.y - ship.y);
    if (distance >= DOCK.beaconRing) {
      if (beacon.ring > 0) beacon.ring = Math.max(0, beacon.ring - (dt * DOCK.decay) / DOCK.beaconSeconds);
      continue;
    }
    held = { kind: 'beacon', id: beacon.id };
    if (game.ember < beacon.cost) {
      if (!game.shoutedShort) {
        game.shoutedShort = true;
        shout(game, `NEED ${beacon.cost - game.ember} MORE EMBER`, '#f0b46b');
      }
      continue;
    }
    game.shoutedShort = false;
    beacon.ring = Math.min(1, beacon.ring + dt / DOCK.beaconSeconds);
    if (beacon.ring >= 1) lightBeacon(game, beacon);
    ship.docked = held;
    return held;
  }

  for (const body of game.world.catalog) {
    if (body.surveyed) continue;
    const distance = Math.hypot(body.x - ship.x, body.y - ship.y);
    if (distance >= DOCK.bodyRing) {
      if (body.scan > 0) body.scan = Math.max(0, body.scan - (dt * DOCK.decay) / DOCK.bodySeconds);
      continue;
    }
    body.scan = Math.min(1, body.scan + dt / DOCK.bodySeconds);
    body.flash = Math.max(body.flash ?? 0, 0.18);
    held = { kind: 'body', id: body.id };
    if (body.scan >= 1) logBody(game, body);
    ship.docked = held;
    return held;
  }

  ship.docked = null;
  return null;
}

/** Finish the sweep and grade it. */
function finish(game, screen) {
  game.screen = screen;
  const share = surveyShare(game.world);
  game.route = {
    surveys: share.surveyed,
    beacons: game.world.beacons.filter((beacon) => beacon.lit).length,
    storms: game.world.hazards.hits,
  };
  game.grade = gradeRun({
    lit: game.world.beacons.filter((beacon) => beacon.lit).length,
    beacons: game.world.beacons.length,
    surveyed: share.surveyed,
    bodies: share.total,
    ember: game.ember,
    clock: game.clock,
  });
  write(
    game.world.ledger,
    game.clock,
    screen === 'won' ? 'Warden\u2019s Gate crossed. Sweep closed.' : 'Window closed with the chart unfinished.',
    screen === 'won' ? TONE.found : TONE.warn,
  );
}

/** Advance one fixed step. Does nothing once the run has ended. */
export function stepGame(game, dt, input) {
  if (game.frozen) return;
  game.time += dt;
  if (game.banner) {
    game.banner.ttl -= dt;
    if (game.banner.ttl <= 0) game.banner = null;
  }
  if (game.card) {
    game.card.ttl -= dt;
    if (game.card.ttl <= 0) game.card = null;
  }
  for (const effect of game.fx) effect.ttl -= dt;
  game.fx = game.fx.filter((effect) => effect.ttl > 0);
  for (const body of game.world.catalog) {
    if (body.flash > 0) body.flash = Math.max(0, body.flash - dt);
  }
  if (game.screen !== 'play') return;

  game.clock += dt;
  const driveReady = !game.heat.overheated;
  const fired = stepShip(game.ship, input, dt, driveReady);
  stepHeat(game.heat, fired, dt);

  const met = stepHazards(game.world.hazards, game.ship, game.clock);
  if (met.storm) {
    for (const beacon of game.world.beacons) beacon.ring = 0;
    for (const body of game.world.catalog) body.scan = 0;
    shout(game, 'ION STORM — RING WIPED', '#ff7a5c', 4);
    burst(game, game.ship.x, game.ship.y, '#ffb08c', 130, 0.55);
    game.heat.value = Math.max(game.heat.value, 88);
    game.heat.overheated = game.heat.value >= 100;
    write(game.world.ledger, game.clock, 'Ion storm crossed the hull: every ring lost its hold.', TONE.warn);
  }
  if (met.pod) {
    game.ember = Math.min(FUEL.max, game.ember + met.pod.ember);
    shout(game, `SUPPLY POD +${met.pod.ember} EMBER`, '#f0b46b');
    write(game.world.ledger, game.clock, `Drifting supply pod recovered +${met.pod.ember} ember`, TONE.fuel);
  }

  holdRings(game, dt);
  if (game.ship.docked && game.ship.docked.kind === 'body') {
    game.pulseClock += dt;
    if (game.pulseClock >= 0.45) {
      game.pulseClock = 0;
      pulse(game);
    }
  } else {
    game.pulseClock = 0;
  }

  const gate = game.world.gate;
  if (game.world.beacons.every((beacon) => beacon.lit) && Math.hypot(gate.x - game.ship.x, gate.y - game.ship.y) < gate.radius) {
    finish(game, 'won');
    return;
  }
  if (game.clock >= RUN_SECONDS) finish(game, 'lost');
}

/** The next errand the interface names: the nearest dark beacon, else the nearest unsurveyed body. */
export function nextErrand(game) {
  return nearestDarkBeacon(game.world.beacons, game.ship.x, game.ship.y)
    ?? nearestBody(game.world.catalog, game.ship.x, game.ship.y);
}