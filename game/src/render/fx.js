// The run's short-lived answers: a pulse ring leaving the hull while a scan is held, a burst where a
// discovery lands, and the red edge that comes up when the drive is near its limit. Effects live in
// world space (except the vignette, which is the frame's own edge), and every one is driven by the run
// clock, so a seed replays them the same way.
import { HEAT, VIEW } from '../config.js';

/** Expanding rings and pulsing hull rings, drawn in chart units under the interface. */
export function drawEffects(ctx, game) {
  for (const effect of game.fx) {
    const progress = 1 - effect.ttl / effect.life;
    const radius = effect.from + (effect.to - effect.from) * progress;
    const alpha = Math.max(0, 1 - progress);
    ctx.strokeStyle = effect.tint;
    ctx.globalAlpha = effect.kind === 'pulse' ? alpha * 0.5 : alpha * 0.9;
    ctx.lineWidth = effect.kind === 'pulse' ? 1.6 : 2.6 * (1 - progress * 0.5);
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

/** The red edge that says the coils are hot: four soft bars, deepest when the drive is cut. */
export function drawHeatVignette(ctx, game) {
  const heat = game.heat.value;
  if (heat < HEAT.warnAt) return;
  const strength = Math.min(1, (heat - HEAT.warnAt) / (100 - HEAT.warnAt)) * 0.55 + (game.heat.overheated ? 0.18 : 0);
  const edge = 96;
  const sides = [
    [0, 0, VIEW.width, edge, 0, 0, 0, edge],
    [0, VIEW.height - edge, VIEW.width, edge, 0, VIEW.height, 0, VIEW.height - edge],
    [0, 0, edge, VIEW.height, 0, 0, edge, 0],
    [VIEW.width - edge, 0, edge, VIEW.height, VIEW.width, 0, VIEW.width - edge, 0],
  ];
  for (const [x, y, w, h, x0, y0, x1, y1] of sides) {
    const gradient = ctx.createLinearGradient(x0, y0, x1 || x0 + w, y1 || y0 + h);
    gradient.addColorStop(0, `rgba(255, 92, 62, ${strength})`);
    gradient.addColorStop(1, 'rgba(255, 92, 62, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);
  }
}
