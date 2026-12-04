// Everything the screen shows, in a fixed 1280x720 frame scaled to the window: the chart, the skiff,
// the survey rings, the instrument strip and the survey log. The renderer reads a game and never
// changes it.
import { DOCK, FUEL, RUN_SECONDS, SHIP, VIEW, WORLD } from './config.js';
import { GATE } from './world.js';
import { stamp, TONE } from './log.js';

const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const SANS = 'system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';

const INK = '#e6eef8';
const DIM = '#a4b8cc';
const ACCENT = '#7fd0e0';
const AMBER = '#f0b46b';
const MINT = '#9ef0c0';
const PANEL = 'rgba(8, 13, 24, 0.74)';
const EDGE = 'rgba(126, 170, 210, 0.22)';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    // Fit the fixed frame inside the window, letterboxed, so nothing is cropped or stretched.
    scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    offsetX = (canvas.width - VIEW.width * scale) / 2;
    offsetY = (canvas.height - VIEW.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function panel(x, y, w, h, r = 12) {
    roundRect(x, y, w, h, r);
    ctx.fillStyle = PANEL;
    ctx.fill();
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function text(value, x, y, { size = 14, font = SANS, color = INK, align = 'left', weight = '400', spacing = 0 } = {}) {
    ctx.save();
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    if (spacing !== 0 && 'letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
    ctx.fillText(value, x, y);
    ctx.restore();
  }

  /** A wrapped block of log text; returns the y the next line would start at. */
  function paragraph(value, x, y, width, lineHeight, options) {
    const words = value.split(' ');
    let line = '';
    let cursor = y;
    for (const word of words) {
      const trial = line === '' ? word : `${line} ${word}`;
      ctx.font = `${options.weight ?? '400'} ${options.size ?? 12}px ${options.font ?? SANS}`;
      if (ctx.measureText(trial).width > width && line !== '') {
        text(line, x, cursor, options);
        cursor += lineHeight;
        line = word;
      } else {
        line = trial;
      }
    }
    if (line !== '') {
      text(line, x, cursor, options);
      cursor += lineHeight;
    }
    return cursor;
  }

  function camera(game) {
    const halfW = VIEW.width / 2;
    const halfH = VIEW.height / 2;
    return {
      x: Math.min(Math.max(game.ship.x, halfW), WORLD.width - halfW),
      y: Math.min(Math.max(game.ship.y, halfH), WORLD.height - halfH),
    };
  }

  // ---- the sky and the chart ----

  function drawSky(cam, game) {
    const gradient = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height);
    gradient.addColorStop(0, '#05070f');
    gradient.addColorStop(0.45, '#080d1a');
    gradient.addColorStop(1, '#0b0a16');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // The nebula wash, in chart space so it drifts as the skiff moves.
    for (const cloud of game.world.dust) {
      const x = cloud.x - cam.x + VIEW.width / 2;
      const y = cloud.y - cam.y + VIEW.height / 2;
      if (x < -cloud.radius || x > VIEW.width + cloud.radius) continue;
      if (y < -cloud.radius || y > VIEW.height + cloud.radius) continue;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, cloud.radius);
      const tint = ['76, 122, 190', '126, 96, 168', '58, 140, 152'][cloud.hue];
      halo.addColorStop(0, `rgba(${tint}, ${cloud.alpha})`);
      halo.addColorStop(1, `rgba(${tint}, 0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, cloud.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stars at three depths: the near layers slide further than the far ones.
    for (const star of game.world.sky) {
      const x = star.x - cam.x * star.depth + VIEW.width / 2;
      const y = star.y - cam.y * star.depth + VIEW.height / 2;
      if (x < -4 || x > VIEW.width + 4 || y < -4 || y > VIEW.height + 4) continue;
      ctx.fillStyle = star.warm ? `rgba(240, 196, 150, ${star.alpha})` : `rgba(206, 226, 255, ${star.alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // The chart's paper edge, so the Reach reads as a bounded place.
    ctx.strokeStyle = 'rgba(126, 170, 210, 0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-cam.x + VIEW.width / 2, -cam.y + VIEW.height / 2, WORLD.width, WORLD.height);
  }

  function drawGate(site, x, y, time, open) {
    ctx.save();
    ctx.translate(x, y);
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.6 + site.pulse);
    const radius = site.radius;

    const halo = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius * 2.4);
    halo.addColorStop(0, open ? `rgba(158, 240, 192, ${0.28 + pulse * 0.18})` : 'rgba(110, 140, 170, 0.1)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = open ? MINT : 'rgba(140, 168, 196, 0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Three arcs that turn only once the gate is awake.
    ctx.lineWidth = 2;
    for (let index = 0; index < 3; index += 1) {
      const from = time * (open ? 0.9 : 0.15) + index * 2.1;
      ctx.strokeStyle = open ? 'rgba(158, 240, 192, 0.75)' : 'rgba(140, 168, 196, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, radius + 9, from, from + 0.9);
      ctx.stroke();
    }

    if (open) {
      ctx.fillStyle = `rgba(158, 240, 192, ${0.1 + pulse * 0.09})`;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSite(site, x, y, time, ship) {
    ctx.save();
    ctx.translate(x, y);
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.7 + site.pulse);
    const radius = site.radius;

    // Reach ring: a surveyed site keeps a steady lit ring instead of a slow pulse.
    const glow = ctx.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius * 2.2);
    glow.addColorStop(0, site.scanned ? 'rgba(158, 240, 192, 0.2)' : 'rgba(127, 208, 224, 0.16)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    if (site.kind === 'dock') {
      ctx.strokeStyle = site.tint;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let index = 0; index <= 6; index += 1) {
        const angle = (index / 6) * Math.PI * 2;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(127, 208, 224, 0.18)';
      ctx.fill();
      for (let index = 0; index < 6; index += 1) {
        const angle = (index / 6) * Math.PI * 2 + time * 0.25;
        ctx.fillStyle = index % 2 === 0 ? site.tint : 'rgba(240, 180, 107, 0.8)';
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * radius, Math.sin(angle) * radius, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (site.kind === 'moon') {
      const ball = ctx.createRadialGradient(-radius * 0.35, -radius * 0.4, radius * 0.1, 0, 0, radius);
      ball.addColorStop(0, '#f4dcc0');
      ball.addColorStop(0.55, site.tint);
      ball.addColorStop(1, '#6b5340');
      ctx.fillStyle = ball;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(88, 66, 48, 0.45)';
      for (const [cx, cy, cr] of [[-10, -6, 7], [9, 7, 5], [4, -14, 4], [-4, 13, 6]]) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (site.kind === 'comet') {
      const angle = Math.atan2(0.35, 1);
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(184, 166, 255, 0.28)';
      ctx.beginPath();
      ctx.ellipse(radius * 1.6, 0, radius * 2.1, radius * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const core = ctx.createRadialGradient(0, 0, 1, 0, 0, radius);
      core.addColorStop(0, '#f2ecff');
      core.addColorStop(1, site.tint);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.15, radius * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      const ball = ctx.createRadialGradient(-radius * 0.3, -radius * 0.35, radius * 0.1, 0, 0, radius);
      ball.addColorStop(0, '#ffd9b8');
      ball.addColorStop(0.6, site.tint);
      ball.addColorStop(1, '#5d3f2c');
      ctx.fillStyle = ball;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 226, 190, 0.62)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.85, radius * 0.46, -0.22, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Survey ring: opens where the skiff may hold station, and fills as the scan lands.
    const range = Math.hypot(ship.x - site.x, ship.y - site.y);
    if (range < DOCK.radius * 2.6 && !site.scanned) {
      ctx.strokeStyle = range < DOCK.radius ? 'rgba(158, 240, 192, 0.8)' : 'rgba(127, 208, 224, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, DOCK.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (site.scan > 0) {
        ctx.strokeStyle = MINT;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, DOCK.radius, -Math.PI / 2, -Math.PI / 2 + site.scan * Math.PI * 2);
        ctx.stroke();
      }
    }
    if (site.scanned) {
      ctx.strokeStyle = 'rgba(158, 240, 192, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      text('LOGGED', 0, -radius - 22, { size: 10, font: MONO, color: MINT, align: 'center', spacing: 2 });
    } else {
      ctx.fillStyle = `rgba(127, 208, 224, ${0.12 + pulse * 0.1})`;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 16 + pulse * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLabel(site, x, y, visited) {
    // A label whose name would run off the frame is left out rather than cut.
    const width = site.name.length * 7.4;
    if (x - width / 2 < 12 || x + width / 2 > VIEW.width - 12) return;
    text(site.name.toUpperCase(), x, y + site.radius + 30, {
      size: 12,
      font: MONO,
      color: visited ? MINT : DIM,
      align: 'center',
      spacing: 1.6,
    });
  }

  function drawShip(ship) {
    ctx.save();
    ctx.translate(ship.x, ship.y);

    // The wake: a short chain of fading dots behind the hull, longer the faster it goes.
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 12) {
      const back = Math.atan2(-ship.vy, -ship.vx);
      for (let index = 1; index <= 5; index += 1) {
        const fade = 1 - index / 6;
        ctx.fillStyle = `rgba(127, 208, 224, ${0.18 * fade})`;
        ctx.beginPath();
        ctx.arc(Math.cos(back) * index * 9, Math.sin(back) * index * 9, 4 * fade + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.rotate(ship.angle || -Math.PI / 2);

    // Hull: a survey dart, brighter than the chart around it.
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-11, 10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-11, -10);
    ctx.closePath();
    const hull = ctx.createLinearGradient(-11, 0, 18, 0);
    hull.addColorStop(0, '#25414f');
    hull.addColorStop(1, ship.fuel < FUEL.lowMark ? '#ffca7a' : '#dff3f7');
    ctx.fillStyle = hull;
    ctx.fill();
    ctx.strokeStyle = ship.fuel < FUEL.lowMark ? AMBER : ACCENT;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    if (ship.thrusting) {
      const flare = 9 + Math.sin(ship.glint * 22) * 3;
      const flame = ctx.createLinearGradient(-8, 0, -8 - flare * 2, 0);
      flame.addColorStop(0, 'rgba(255, 236, 180, 0.95)');
      flame.addColorStop(0.4, 'rgba(240, 180, 107, 0.55)');
      flame.addColorStop(1, 'rgba(240, 120, 90, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-8, 0);
      ctx.lineTo(-8 - flare * 2, -flare * 0.55);
      ctx.lineTo(-8 - flare * 2.6, 0);
      ctx.lineTo(-8 - flare * 2, flare * 0.55);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(158, 240, 192, 0.85)';
      ctx.beginPath();
      ctx.arc(-6, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- instruments ----

  function fuelGauge(game) {
    const x = 24;
    const y = 20;
    const w = 296;
    const h = 88;
    panel(x, y, w, h);
    const low = game.ship.fuel < FUEL.lowMark;
    const tint = low ? AMBER : ACCENT;

    text('FUEL', x + 18, y + 28, { size: 10, font: MONO, color: DIM, spacing: 2.4 });
    text(game.ship.fuel.toFixed(0), x + 18, y + 68, { size: 36, font: MONO, color: tint, weight: '600' });
    text('CELLS', x + 88, y + 66, { size: 11, font: MONO, color: DIM, spacing: 1.4 });

    const bx = x + 168;
    const by = y + 44;
    const bw = 110;
    const bh = 10;
    roundRect(bx, by, bw, bh, 5);
    ctx.fillStyle = 'rgba(126, 170, 210, 0.14)';
    ctx.fill();
    const filled = Math.max(0, Math.min(1, game.ship.fuel / FUEL.start));
    if (filled > 0) {
      roundRect(bx, by, Math.max(6, bw * filled), bh, 5);
      const bar = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      bar.addColorStop(0, low ? '#f0b46b' : '#4aa8bd');
      bar.addColorStop(1, low ? '#ffd9a3' : '#a8ecf7');
      ctx.fillStyle = bar;
      ctx.fill();
    }
    text(low ? 'DRIVE STARVING' : 'DRIVE NOMINAL', bx, by + 30, {
      size: 10,
      font: MONO,
      color: low ? AMBER : DIM,
      spacing: 1.4,
    });
  }

  function runClock(game) {
    const w = 186;
    const x = VIEW.width / 2 - w / 2;
    const y = 20;
    panel(x, y, w, 62, 14);
    const remaining = Math.max(0, RUN_SECONDS - game.clock);
    const hurry = remaining < 12;
    text('WINDOW', x + 18, y + 24, { size: 10, font: MONO, color: DIM, spacing: 2.4 });
    const minutes = Math.floor(remaining / 60);
    const seconds = Math.floor(remaining % 60);
    text(`${minutes}:${String(seconds).padStart(2, '0')}`, x + 18, y + 50, {
      size: 24,
      font: MONO,
      color: hurry ? AMBER : INK,
      weight: '600',
    });
    text('REACH 01', x + w - 18, y + 44, { size: 10, font: MONO, color: DIM, align: 'right', spacing: 1.4 });
  }

  function surveyTally(game) {
    const w = 258;
    const x = VIEW.width - w - 24;
    const y = 20;
    panel(x, y, w, 88);
    text('BEACONS', x + 18, y + 28, { size: 10, font: MONO, color: DIM, spacing: 2.4 });
    for (let index = 0; index < 4; index += 1) {
      const lit = index < game.world.lit;
      const px = x + 18 + index * 26;
      ctx.fillStyle = lit ? MINT : 'rgba(126, 170, 210, 0.2)';
      ctx.beginPath();
      ctx.arc(px + 5, y + 46, 6, 0, Math.PI * 2);
      ctx.fill();
      if (lit) {
        ctx.fillStyle = 'rgba(158, 240, 192, 0.2)';
        ctx.beginPath();
        ctx.arc(px + 5, y + 46, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    text(`${game.world.lit}/4`, x + w - 18, y + 52, {
      size: 22,
      font: MONO,
      color: game.world.lit === 4 ? MINT : INK,
      align: 'right',
      weight: '600',
    });
    text('EMBER', x + 18, y + 76, { size: 10, font: MONO, color: DIM, spacing: 2.4 });
    text(String(game.world.ember), x + w - 18, y + 78, { size: 14, font: MONO, color: AMBER, align: 'right' });
  }

  function surveyLog(game) {
    const w = 340;
    const h = 268;
    const x = VIEW.width - w - 24;
    const y = VIEW.height - h - 24;
    panel(x, y, w, h);

    text('SURVEY LOG', x + 18, y + 26, { size: 10, font: MONO, color: DIM, spacing: 2.6 });
    ctx.strokeStyle = EDGE;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 36);
    ctx.lineTo(x + w - 18, y + 36);
    ctx.stroke();

    if (game.world.log.length === 0) {
      paragraph('No survey filed yet. Bring the skiff inside a beacon\u2019s dashed ring and hold it there.', x + 18, y + 60, w - 36, 16, {
        size: 12,
        color: DIM,
      });
      return;
    }
    let cursor = y + 58;
    for (const entry of game.world.log) {
      const color = entry.tone === TONE.found ? MINT : entry.tone === TONE.fuel ? AMBER : entry.tone === TONE.warn ? '#f08a6b' : INK;
      text(stamp(entry.clock), x + 18, cursor, { size: 10, font: MONO, color: DIM });
      cursor = paragraph(entry.text, x + 74, cursor, w - 94, 14, { size: 12, color, font: SANS });
      cursor += 6;
      if (cursor > y + h - 14) break;
    }
  }

  /** Width of a string at a size, so a label can be kept inside the frame. */
  function measureWidth(value, size, font) {
    ctx.save();
    ctx.font = `400 ${size}px ${font}`;
    const width = ctx.measureText(value).width;
    ctx.restore();
    return width;
  }

  /** Edge chevrons for beacons off screen, so the chart never hides the next errand. */
  function edgeMarkers(game, cam) {
    const pad = 54;
    for (const site of game.world.sites) {
      if (site.scanned) continue;
      const sx = site.x - cam.x + VIEW.width / 2;
      const sy = site.y - cam.y + VIEW.height / 2;
      if (sx > pad && sx < VIEW.width - pad && sy > pad && sy < VIEW.height - pad) continue;
      const angle = Math.atan2(sy - VIEW.height / 2, sx - VIEW.width / 2);
      const rx = (VIEW.width / 2 - pad) / Math.abs(Math.cos(angle) || 0.0001);
      const ry = (VIEW.height / 2 - pad) / Math.abs(Math.sin(angle) || 0.0001);
      const reach = Math.min(rx, ry);
      const mx = VIEW.width / 2 + Math.cos(angle) * reach;
      const my = VIEW.height / 2 + Math.sin(angle) * reach;

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(127, 208, 224, 0.85)';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -5);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const distance = Math.round(Math.hypot(site.x - game.ship.x, site.y - game.ship.y) / 10) * 10;
      const label = `${site.name.toUpperCase()}  ${distance}`;
      const labelWidth = measureWidth(label, 9, MONO);
      const align = Math.cos(angle) > 0.25 ? 'left' : Math.cos(angle) < -0.25 ? 'right' : 'center';
      let labelX = mx - Math.cos(angle) * 22;
      let labelY = my - Math.sin(angle) * 22 + 4;
      // Keep the marker's name inside the frame: a marker at the edge still says what it points at.
      if (align === 'left') labelX = Math.min(labelX, VIEW.width - 8 - labelWidth);
      else if (align === 'right') labelX = Math.max(labelX, 8 + labelWidth);
      else labelX = Math.min(Math.max(labelX, 8 + labelWidth / 2), VIEW.width - 8 - labelWidth / 2);
      labelY = Math.min(Math.max(labelY, 16), VIEW.height - 16);
      text(label, labelX, labelY, {
        size: 9,
        font: MONO,
        color: 'rgba(170, 205, 225, 0.9)',
        align,
      });
    }
    if (game.world.lit === 4) {
      const sx = GATE.x - cam.x + VIEW.width / 2;
      const sy = GATE.y - cam.y + VIEW.height / 2;
      if (sx < 0 || sx > VIEW.width || sy < 0 || sy > VIEW.height) {
        text('GATE OPEN', VIEW.width / 2, VIEW.height - 96, { size: 12, font: MONO, color: MINT, align: 'center', spacing: 3 });
      }
    }
  }

  // ---- screens ----

  function titleScreen(game) {
    ctx.fillStyle = 'rgba(4, 7, 14, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const x = 76;
    text('EMBERWAKE', x, 268, { size: 76, font: SANS, weight: '700', color: INK, spacing: 6 });
    ctx.fillStyle = ACCENT;
    ctx.fillRect(x, 292, 84, 3);
    text('a chart of the cinder reach', x, 332, { size: 17, font: MONO, color: ACCENT, spacing: 4 });
    paragraph(
      'Four survey beacons went dark in this reach. Fly the skiff Wick, hold station inside each beacon\u2019s ring until its survey lands, and spend the ember you find to keep the drive lit. Light all four and the Warden\u2019s Gate will open. The window is sixty seconds.',
      x,
      386,
      600,
      26,
      { size: 15, color: '#b9c9da' },
    );
    text('WASD  or  ARROW KEYS   \u00b7   THRUST', x, 540, { size: 13, font: MONO, color: INK, spacing: 2 });
    text('FUEL BURNS WHILE THE DRIVE IS LIT', x, 566, { size: 13, font: MONO, color: DIM, spacing: 2 });
    const pulse = 0.78 + 0.22 * Math.sin(game.time * 3);
    text('PRESS ANY KEY TO LAUNCH', x, 632, {
      size: 13,
      font: MONO,
      color: `rgba(158, 240, 192, ${pulse})`,
      spacing: 3,
    });
  }

  function endScreen(game) {
    ctx.fillStyle = 'rgba(4, 7, 14, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const x = 76;
    const won = game.screen === 'won';
    text(won ? 'REACH CHARTED' : 'WINDOW CLOSED', x, 250, {
      size: 56,
      font: SANS,
      weight: '700',
      color: won ? MINT : AMBER,
      spacing: 4,
    });
    ctx.fillStyle = won ? MINT : AMBER;
    ctx.fillRect(x, 274, 84, 3);
    paragraph(
      won
        ? 'The gate closes behind us with the whole reach on the chart: four beacons logged, and the ember we cut free still burning in the hold.'
        : 'The window closed with beacons still dark. The chart goes back in the drawer, and the next skiff will fly the route we should have taken.',
      x,
      320,
      620,
      26,
      { size: 15, color: '#b9c9da' },
    );
    text(`BEACONS  ${game.world.lit}/4`, x, 442, { size: 14, font: MONO, color: INK, spacing: 2 });
    text(`EMBER    ${game.world.ember}`, x, 470, { size: 14, font: MONO, color: AMBER, spacing: 2 });
    text(`TIME     ${game.clock.toFixed(1)}s`, x, 498, { size: 14, font: MONO, color: INK, spacing: 2 });
    text(`FUEL     ${game.ship.fuel.toFixed(0)}`, x, 526, { size: 14, font: MONO, color: INK, spacing: 2 });
    const pulse = 0.78 + 0.22 * Math.sin(game.time * 3);
    text('PRESS ANY KEY TO FLY AGAIN', x, 606, {
      size: 13,
      font: MONO,
      color: `rgba(158, 240, 192, ${pulse})`,
      spacing: 3,
    });
  }

  return {
    resize,
    draw(game) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#04060c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW.width, VIEW.height);
      ctx.clip();

      const cam = camera(game);
      drawSky(cam, game);

      // Sites in chart space, translated to the frame once each.
      for (const site of game.world.sites) {
        const x = site.x - cam.x + VIEW.width / 2;
        const y = site.y - cam.y + VIEW.height / 2;
        if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) continue;
        drawSite(site, x, y, game.time, game.ship);
        if (game.screen === 'play' || game.screen === 'title') drawLabel(site, x, y, site.scanned);
      }
      {
        const x = game.world.gate.x - cam.x + VIEW.width / 2;
        const y = game.world.gate.y - cam.y + VIEW.height / 2;
        if (!(x < -200 || x > VIEW.width + 200 || y < -200 || y > VIEW.height + 200)) {
          drawGate(game.world.gate, x, y, game.time, game.world.lit === 4);
          if (game.screen === 'play' || game.screen === 'title') {
            drawLabel({ ...game.world.gate, radius: game.world.gate.radius }, x, y, game.world.lit === 4);
          }
        }
      }

      drawShip({ ...game.ship, x: game.ship.x - cam.x + VIEW.width / 2, y: game.ship.y - cam.y + VIEW.height / 2 });
      edgeMarkers(game, cam);

      fuelGauge(game);
      runClock(game);
      surveyTally(game);
      surveyLog(game);

      if (game.screen === 'title') titleScreen(game);
      if (game.screen === 'won' || game.screen === 'lost') endScreen(game);

      // A soft vignette keeps the eye on the chart.
      const vignette = ctx.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.35, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.92);
      vignette.addColorStop(0, 'rgba(0,0,0,0)');
      vignette.addColorStop(1, 'rgba(0,0,0,0.45)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);

      ctx.restore();
    },
  };
}
