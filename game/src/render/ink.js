// The drawing primitives the interface is built from: a rounded panel, one line of type at a size,
// a wrapped block, a measured bar and a plain gradient circle. Keeping them here means the panels,
// the chart and the summary sheet all share one look without repeating the canvas calls.
export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
export const SANS = 'system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';

export const INK = '#e6eef8';
export const DIM = '#9db2c8';
export const ACCENT = '#7fd0e0';
export const AMBER = '#f0b46b';
export const MINT = '#9ef0c0';
export const ALARM = '#ff7a5c';
export const PANEL = 'rgba(7, 11, 21, 0.94)';
export const EDGE = 'rgba(126, 170, 210, 0.24)';

/** A rounded rectangle path at x, y, w, h. */
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A filled, outlined panel — the unit every readout sits in. */
export function panel(ctx, x, y, w, h, r = 10) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** One line of type. `spacing` widens the capitals the way the interface labels are set. */
export function text(ctx, value, x, y, options = {}) {
  const { size = 13, font = MONO, color = INK, align = 'left', weight = '400', spacing = 0 } = options;
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if (spacing !== 0 && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(value, x, y);
  ctx.restore();
}

/** A wrapped paragraph; returns the y the next line would start at. */
export function paragraph(ctx, value, x, y, width, lineHeight, options = {}) {
  const words = value.split(' ');
  let line = '';
  let cursor = y;
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    ctx.font = `${options.weight ?? '400'} ${options.size ?? 13}px ${options.font ?? SANS}`;
    if (ctx.measureText(trial).width > width && line !== '') {
      text(ctx, line, x, cursor, options);
      cursor += lineHeight;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') {
    text(ctx, line, x, cursor, options);
    cursor += lineHeight;
  }
  return cursor;
}

/** A measured bar: track, fill and an optional tick at the danger mark. */
export function bar(ctx, x, y, w, h, share, tint, options = {}) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(126, 170, 210, 0.16)';
  ctx.fill();
  const filled = Math.max(0, Math.min(1, share));
  if (filled > 0) {
    roundRect(ctx, x, y, Math.max(h, w * filled), h, h / 2);
    ctx.fillStyle = tint;
    ctx.fill();
  }
  if (options.tick !== undefined) {
    const tx = x + w * options.tick;
    ctx.strokeStyle = 'rgba(255, 122, 92, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx, y - 2);
    ctx.lineTo(tx, y + h + 2);
    ctx.stroke();
  }
}

/** A soft radial glow, used for every light on the chart. */
export function glow(ctx, x, y, radius, rgb, alpha) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  halo.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}
