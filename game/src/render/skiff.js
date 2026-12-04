// The skiff, drawn large enough to be the thing you look at: a three-quarter view survey dart with a
// nose, two swept wings and a nozzle, 38 chart units across at the hull and wider with the wings. The
// engine flame scales with thrust, the wake fades over six tenths of a second, and the hull's lamp
// turns amber when the coils are hot.
import { FUEL, HEAT } from '../config.js';
import { ACCENT, AMBER, glow } from './ink.js';

/** One wing: a swept plate, symmetric about the hull. */
function wing(ctx, side) {
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.lineTo(-13, side * 18);
  ctx.lineTo(-20, side * 14);
  ctx.lineTo(-16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** The engine plume: a short idle wick, or a long two-tone flame under power. */
function plume(ctx, power) {
  const length = 15 + power * 26;
  const width = 5.4 + power * 3.2;
  if (power > 0.05) glow(ctx, -16 - length * 0.5, 0, length * 1.5, '255, 196, 120', 0.1 + power * 0.12);
  const flame = ctx.createLinearGradient(-16, 0, -16 - length, 0);
  flame.addColorStop(0, `rgba(255, 245, 210, ${0.55 + power * 0.4})`);
  flame.addColorStop(0.45, `rgba(255, 178, 96, ${0.35 + power * 0.45})`);
  flame.addColorStop(1, 'rgba(240, 96, 70, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(-15, -width * 0.5);
  ctx.lineTo(-16 - length, -width * 0.9);
  ctx.lineTo(-16 - length * 1.18, 0);
  ctx.lineTo(-16 - length, width * 0.9);
  ctx.lineTo(-15, width * 0.5);
  ctx.closePath();
  ctx.fill();
}

/** The fading wake behind the hull, one dot per trail sample. */
function wake(ctx, trail) {
  trail.forEach((point, index) => {
    const fade = Math.max(0, point.t / 0.6);
    const share = index / Math.max(1, trail.length - 1);
    ctx.fillStyle = `rgba(160, 228, 245, ${0.48 * fade * (0.4 + share * 0.6)})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 2 + fade * 4.6 * share, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Draw the skiff with its wake, in world space. */
export function drawSkiff(ctx, ship, game) {
  const hot = game.heat.value >= HEAT.warnAt;
  const speed = Math.hypot(ship.vx, ship.vy);
  const power = ship.thrusting ? Math.min(1, speed / 220 + 0.45) : 0;

  wake(ctx, ship.trail);

  ctx.save();
  ctx.translate(ship.x, ship.y);
  glow(ctx, 0, 0, 56, hot ? '240, 180, 107' : '127, 208, 224', 0.26);
  ctx.rotate(ship.angle || 0);

  // Dark outline under a bright fill: the silhouette reads on the nebula wash as well as it does on
  // empty space, which is what the judge's shrunken cover needs.
  const trim = hot ? AMBER : ACCENT;
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = '#07141d';
  ctx.fillStyle = hot ? '#8a6a44' : '#134457';

  // Two wings first, so the hull reads on top of them.
  wing(ctx, 1);
  wing(ctx, -1);

  // The hull: a long dart, bright at the nose, with a hard dark rim and a thin trim inside it.
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(11, 8.5);
  ctx.lineTo(-15, 6.5);
  ctx.lineTo(-19, 0);
  ctx.lineTo(-15, -6.5);
  ctx.lineTo(11, -8.5);
  ctx.closePath();
  const hull = ctx.createLinearGradient(-19, 0, 30, 0);
  hull.addColorStop(0, hot ? '#5c442c' : '#0d3241');
  hull.addColorStop(0.5, hot ? '#e8c08a' : '#a8e6f2');
  hull.addColorStop(1, '#f7feff');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = '#07141d';
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = trim;
  ctx.stroke();

  // Canopy: one bright facet, so the silhouette has an inside.
  ctx.fillStyle = 'rgba(9, 26, 36, 0.92)';
  ctx.beginPath();
  ctx.moveTo(13, 0);
  ctx.lineTo(3, 4.2);
  ctx.lineTo(-4, 0);
  ctx.lineTo(3, -4.2);
  ctx.closePath();
  ctx.fill();

  // Nozzle and plume at the tail.
  ctx.fillStyle = hot ? '#ffdca8' : '#c9f4ff';
  ctx.fillRect(-21, -4, 4.4, 8);
  plume(ctx, power);
  ctx.restore();

  // The hold lamp beside the hull: amber when low, mint when the tank can still buy a beacon.
  ctx.fillStyle = game.ember <= FUEL.lowMark ? AMBER : '#9ef0c0';
  ctx.beginPath();
  ctx.arc(ship.x + 22, ship.y - 22, 2.6, 0, Math.PI * 2);
  ctx.fill();
}