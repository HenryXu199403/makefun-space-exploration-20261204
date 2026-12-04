// The skiff and its wake, drawn in world space. The hull points where the drive pushed it, the
// engine flames only while the drive is lit, and the lamp turns amber when the coils are near their
// limit — three facts the interface repeats in numbers.
import { FUEL, HEAT } from '../config.js';
import { AMBER, ACCENT, MINT, glow } from './ink.js';

/** A survey dart with a lit engine: bright enough to find at the centre of a busy chart. */
export function drawSkiff(ctx, ship, game) {
  const hot = game.heat.value >= HEAT.warnAt;
  const pressed = ship.thrusting;

  ctx.save();
  ctx.translate(ship.x, ship.y);

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 12) {
    const back = Math.atan2(-ship.vy, -ship.vx);
    for (let index = 1; index <= 5; index += 1) {
      const fade = 1 - index / 6;
      ctx.fillStyle = `rgba(127, 208, 224, ${0.2 * fade})`;
      ctx.beginPath();
      ctx.arc(Math.cos(back) * index * 9, Math.sin(back) * index * 9, 4 * fade + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  glow(ctx, 0, 0, 34, hot ? '240, 180, 107' : '127, 208, 224', 0.22);
  ctx.rotate(ship.angle || -Math.PI / 2);

  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, 9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -9);
  ctx.closePath();
  const hull = ctx.createLinearGradient(-10, 0, 16, 0);
  hull.addColorStop(0, '#25414f');
  hull.addColorStop(1, hot ? '#ffd9a3' : '#e6f7fb');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = hot ? AMBER : ACCENT;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (pressed) {
    const flare = 8 + Math.sin(ship.glint * 26) * 3;
    const flame = ctx.createLinearGradient(-7, 0, -7 - flare * 2, 0);
    flame.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
    flame.addColorStop(0.4, 'rgba(240, 180, 107, 0.55)');
    flame.addColorStop(1, 'rgba(240, 120, 90, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-7 - flare * 2, -flare * 0.55);
    ctx.lineTo(-7 - flare * 2.6, 0);
    ctx.lineTo(-7 - flare * 2, flare * 0.55);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = game.ember <= FUEL.lowMark ? AMBER : MINT;
    ctx.beginPath();
    ctx.arc(-5, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
