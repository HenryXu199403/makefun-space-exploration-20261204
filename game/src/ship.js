// The skiff's motion and its tank. Thrust in, acceleration out, and a tank that only empties while
// the drive is lit; the void's drag is what makes a long coast feel like coasting.
import { FUEL, SHIP, WORLD } from './config.js';

export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    fuel: FUEL.start,
    thrusting: false,
    angle: 0,      // where the hull points, eased toward the drive
    glint: 0,      // a small counter the renderer uses to pulse the engine
    docked: null,  // the site the survey ring is currently held on
  };
}

/**
 * Advance the skiff by `dt` under `input` ({x, y} in -1..1). Returns nothing; the ship is mutated.
 * Fuel never goes below zero: an empty tank is a coast, not an explosion.
 */
export function stepShip(ship, input, dt) {
  const power = Math.hypot(input.x, input.y);
  ship.thrusting = power > 0.001 && ship.fuel > 0;

  if (ship.thrusting) {
    const ax = (input.x / power) * SHIP.accel;
    const ay = (input.y / power) * SHIP.accel;
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    ship.fuel = Math.max(0, ship.fuel - FUEL.burnPerSecond * dt);
    ship.angle = Math.atan2(ay, ax);
    ship.glint += dt;
  }

  // Drag: a coast bleeds speed, so a run is steered rather than slid.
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

  // The chart has edges; the hull keeps inside them instead of leaving the paper.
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
}

/** How fast the skiff is moving, in chart units a second. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
