// Everything drawn on the chart itself, in world space: the star sky, the fourteen bodies, the four
// beacons with their rings, the storms and pods, the gate and the route line. The camera decides how
// much of it is in frame; this file only knows where things are.
import { BEACON_KINDS } from '../beacons.js';
import { BODY_KINDS } from '../catalog.js';
import { DOCK, WORLD } from '../config.js';
import { stormCenter } from '../hazards.js';
import { ACCENT, AMBER, DIM, MINT, MONO, glow, text } from './ink.js';

/** The star field and the chart's paper edge, in world space. */
export function drawSky(ctx, game, cam) {
  const gradient = ctx.createLinearGradient(0, 0, WORLD.width, WORLD.height);
  gradient.addColorStop(0, '#05070f');
  gradient.addColorStop(0.45, '#080d1a');
  gradient.addColorStop(1, '#0b0a16');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);

  for (const cloud of game.world.dust) {
    const tint = ['76, 122, 190', '126, 96, 168', '58, 140, 152'][cloud.hue];
    glow(ctx, cloud.x, cloud.y, cloud.radius, tint, cloud.alpha);
  }
  for (const star of game.world.sky) {
    ctx.fillStyle = star.warm ? `rgba(240, 196, 150, ${star.alpha})` : `rgba(206, 226, 255, ${star.alpha})`;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(126, 170, 210, 0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, WORLD.width, WORLD.height);
  return cam;
}

/** One body, drawn by class: a silhouette the roster's code also names. */
function drawBody(ctx, body, time) {
  const { x, y, radius, kind, surveyed } = body;
  const tint = BODY_KINDS[kind].tint;
  glow(ctx, x, y, radius * 2.6, surveyed ? '158, 240, 192' : '127, 208, 224', surveyed ? 0.16 : 0.1);

  if (kind === 'miningBelt') {
    ctx.fillStyle = tint;
    for (let index = 0; index < 9; index += 1) {
      const angle = body.tilt + index * 0.7;
      const orbit = radius * (0.4 + (index % 3) * 0.28);
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * orbit, y + Math.sin(angle) * orbit, 2.4 + (index % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'nebula' || kind === 'dustCloud') {
    for (let index = 0; index < 3; index += 1) {
      glow(ctx, x + Math.cos(body.tilt + index * 2) * radius * 0.3, y + Math.sin(body.tilt + index * 2) * radius * 0.3, radius * (1 - index * 0.16), '143, 123, 214', 0.16);
    }
  } else if (kind === 'comet') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(body.tilt);
    ctx.fillStyle = 'rgba(184, 166, 255, 0.3)';
    ctx.beginPath();
    ctx.ellipse(radius * 1.5, 0, radius * 2, radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#efe9ff';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'binary') {
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(x - radius * 0.5, y, radius * 0.55, 0, Math.PI * 2);
    ctx.arc(x + radius * 0.55, y + radius * 0.15, radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 217, 160, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.35, radius * 0.5, 0.4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'ringedGiant' || kind === 'iceGiant') {
    const ball = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.35, radius * 0.1, x, y, radius);
    ball.addColorStop(0, '#ffe6c8');
    ball.addColorStop(0.6, tint);
    ball.addColorStop(1, '#2c3a4a');
    ctx.fillStyle = ball;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 226, 190, 0.55)`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y, radius * 1.7, radius * 0.4, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'pulsar') {
    glow(ctx, x, y, radius * 4, '159, 214, 255', 0.22 + 0.06 * Math.sin(time * 3 + body.tilt));
    ctx.fillStyle = '#eaf7ff';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(159, 214, 255, 0.7)';
    ctx.lineWidth = 1.5;
    const beam = time * 0.9 + body.tilt;
    ctx.beginPath();
    ctx.moveTo(x - Math.cos(beam) * radius * 3, y - Math.sin(beam) * radius * 3);
    ctx.lineTo(x + Math.cos(beam) * radius * 3, y + Math.sin(beam) * radius * 3);
    ctx.stroke();
  } else if (kind === 'relay' || kind === 'wreck') {
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let index = 0; index <= 5; index += 1) {
      const angle = (index / 5) * Math.PI * 2 + body.tilt;
      const px = x + Math.cos(angle) * radius * 0.7;
      const py = y + Math.sin(angle) * radius * 0.7;
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(143, 166, 196, 0.22)';
    ctx.fill();
  } else if (kind === 'nursery') {
    glow(ctx, x, y, radius * 2, '158, 240, 192', 0.14);
    ctx.fillStyle = 'rgba(158, 240, 192, 0.5)';
    for (let index = 0; index < 6; index += 1) {
      const angle = body.tilt + index * 1.1;
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * radius * 0.55, y + Math.sin(angle) * radius * 0.55, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const ball = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
    ball.addColorStop(0, '#f4dcc0');
    ball.addColorStop(0.6, tint);
    ball.addColorStop(1, '#4a4038');
    ctx.fillStyle = ball;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (surveyed) {
    ctx.strokeStyle = 'rgba(158, 240, 192, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, radius + 9, 0, Math.PI * 2);
    ctx.stroke();
  } else if (body.scan > 0) {
    ctx.strokeStyle = MINT;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, y, DOCK.bodyRing, -Math.PI / 2, -Math.PI / 2 + body.scan * Math.PI * 2);
    ctx.stroke();
  }
}

/** A beacon: a mast with a ring that fills while the skiff holds station on it. */
function drawBeacon(ctx, beacon, time, ember) {
  const { x, y, radius, lit, ring } = beacon;
  const kind = BEACON_KINDS[beacon.kind];
  const tint = lit ? MINT : kind.tint;

  glow(ctx, x, y, radius * 3.4, lit ? '158, 240, 192' : '127, 208, 224', lit ? 0.22 : 0.14);
  ctx.strokeStyle = tint;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - radius * 1.5);
  ctx.lineTo(x, y + radius * 1.5);
  ctx.moveTo(x - radius * 1.5, y);
  ctx.lineTo(x + radius * 1.5, y);
  ctx.stroke();

  // Affordability: a beacon the hold cannot pay for keeps a broken dashed ring.
  const afforable = lit || ember >= beacon.cost;
  ctx.setLineDash(afforable ? [] : [5, 6]);
  ctx.strokeStyle = afforable ? 'rgba(158, 240, 192, 0.45)' : 'rgba(240, 180, 107, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, DOCK.beaconRing, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (ring > 0 && !lit) {
    ctx.strokeStyle = MINT;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, DOCK.beaconRing, -Math.PI / 2, -Math.PI / 2 + ring * Math.PI * 2);
    ctx.stroke();
  }
  if (lit) {
    ctx.fillStyle = 'rgba(158, 240, 192, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.9 + Math.sin(time * 2) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Ion storms and drifting pods: the two things on the chart that move against the skiff. */
function drawHazards(ctx, game, time) {
  for (const storm of game.world.hazards.storms) {
    const center = stormCenter(storm, game.clock);
    const shimmer = 0.5 + 0.5 * Math.sin(time * 2.2 + storm.phase);
    glow(ctx, center.x, center.y, storm.radius * 1.5, '255, 122, 92', 0.16 + shimmer * 0.06);
    ctx.strokeStyle = `rgba(255, 122, 92, ${0.5 + shimmer * 0.3})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.arc(center.x, center.y, storm.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let index = 0; index < 5; index += 1) {
      const angle = time * 0.8 + index * 1.26;
      ctx.strokeStyle = 'rgba(255, 170, 140, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(center.x, center.y, storm.radius * (0.4 + index * 0.14), angle, angle + 0.9);
      ctx.stroke();
    }
    text(ctx, 'ION STORM', center.x, center.y - storm.radius - 10, { size: 15, color: 'rgba(255, 170, 140, 0.9)', align: 'center', spacing: 2 });
  }
  for (const pod of game.world.hazards.pods) {
    if (pod.taken) continue;
    glow(ctx, pod.x, pod.y, 34, '240, 180, 107', 0.22);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(pod.x - 8, pod.y - 6, 16, 12);
    text(ctx, `POD +${pod.ember}`, pod.x, pod.y + 26, { size: 14, color: AMBER, align: 'center' });
  }
}

/** The gate: dark until four beacons answer, then a lit ring with turning arcs. */
function drawGate(ctx, game, time) {
  const gate = game.world.gate;
  const open = game.world.beacons.every((beacon) => beacon.lit);
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.8);
  glow(ctx, gate.x, gate.y, gate.radius * 2.6, open ? '158, 240, 192' : '110, 140, 170', open ? 0.25 + pulse * 0.1 : 0.08);
  ctx.strokeStyle = open ? MINT : 'rgba(140, 168, 196, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(gate.x, gate.y, gate.radius, 0, Math.PI * 2);
  ctx.stroke();
  for (let index = 0; index < 3; index += 1) {
    const from = time * (open ? 1.1 : 0.2) + index * 2.1;
    ctx.strokeStyle = open ? 'rgba(158, 240, 192, 0.8)' : 'rgba(140, 168, 196, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, gate.radius + 10, from, from + 0.9);
    ctx.stroke();
  }
  if (open) {
    ctx.fillStyle = `rgba(158, 240, 192, ${0.1 + pulse * 0.08})`;
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, gate.radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The whole chart's shapes in one call: sky, bodies, beacons, hazards, gate and an optional route. */
export function drawChart(ctx, game, options = {}) {
  const { route = null } = options;
  const time = game.time;
  drawSky(ctx, game, null);
  drawHazards(ctx, game, time);
  for (const body of game.world.catalog) drawBody(ctx, body, time);
  for (const beacon of game.world.beacons) drawBeacon(ctx, beacon, time, game.ember);
  drawGate(ctx, game, time);
  if (route) {
    ctx.strokeStyle = 'rgba(127, 208, 224, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(game.ship.x, game.ship.y);
    ctx.lineTo(route.x, route.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  return route;
}

/**
 * Every name on the chart as screen-space text, so a name stays 15px whether the view is the flight
 * view or the zoomed-out chart: { x, y, text, color } in world coordinates, for the renderer to
 * project. Bodies first, then beacons, then the gate.
 */
export function chartLabels(game) {
  const labels = [];
  for (const body of game.world.catalog) {
    labels.push({
      x: body.x,
      y: body.y + body.radius + 20,
      text: `${body.name.toUpperCase()}  ${BODY_KINDS[body.kind].code} ${'I'.repeat(body.grade)} +${body.yield}`,
      color: body.surveyed ? MINT : DIM,
    });
  }
  for (const beacon of game.world.beacons) {
    const kind = BEACON_KINDS[beacon.kind];
    labels.push({
      x: beacon.x,
      y: beacon.y + DOCK.beaconRing + 18,
      text: `${beacon.name.toUpperCase()} · ${kind.code} · ${beacon.cost} EMBER`,
      color: beacon.lit ? MINT : ACCENT,
    });
  }
  labels.push({
    x: game.world.gate.x,
    y: game.world.gate.y + game.world.gate.radius + 20,
    text: 'WARDEN\u2019S GATE',
    color: game.world.beacons.every((beacon) => beacon.lit) ? MINT : DIM,
  });
  return labels;
}
