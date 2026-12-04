// The skiff's motion. Thrust in, acceleration out, with drag so a coast is a coast; the drive only
// answers when the coils allow it, which is why the heat module can cut it.
import { SHIP, WORLD } from './config.js';

export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    glint: 0,
    docked: null,   // the ring currently held, for the interface
    trail: [],      // last 0.6s of positions, newest last, for the wake
  };
}

/**
 * Advance the skiff by `dt` under `input` ({x, y} in -1..1) while `driveReady` allows thrust.
 * Returns true when the drive actually fired this step.
 */
export function stepShip(ship, input, dt, driveReady) {
  const power = Math.hypot(input.x, input.y);
  const fired = power > 0.001 && driveReady;
  ship.thrusting = fired;

  if (fired) {
    ship.vx += (input.x / power) * SHIP.accel * dt;
    ship.vy += (input.y / power) * SHIP.accel * dt;
    ship.angle = Math.atan2(input.y, input.x);
    ship.glint += dt;
  }

  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The wake: one sample every other step, so 0.6s of travel stays on screen.
  ship.trail.push({ x: ship.x, y: ship.y, t: 0.6 });
  for (const point of ship.trail) point.t -= dt;
  while (ship.trail.length > 0 && ship.trail[0].t <= 0) ship.trail.shift();

  // The chart has edges; the hull keeps inside them rather than leaving the paper.
  const margin = SHIP.radius + 4;
  if (ship.x < margin) {
    ship.x = margin;
    ship.vx = Math.abs(ship.vx) * 0.2;
  } else if (ship.x > WORLD.width - margin) {
    ship.x = WORLD.width - margin;
    ship.vx = -Math.abs(ship.vx) * 0.2;
  }
  if (ship.y < margin) {
    ship.y = margin;
    ship.vy = Math.abs(ship.vy) * 0.2;
  } else if (ship.y > WORLD.height - margin) {
    ship.y = WORLD.height - margin;
    ship.vy = -Math.abs(ship.vy) * 0.2;
  }
  return fired;
}

/** How fast the skiff is moving, in chart units a second. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}