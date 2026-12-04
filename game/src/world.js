// The Cinder Reach: four dead survey beacons and the gate they unlock. This file holds the chart's
// sites and the sky it hangs in; nothing here knows about the ship or the clock.
import { WORLD } from './config.js';
import { between, seededRandom } from './random.js';

/**
 * The four beacons, in the order the house chart lists them. `kind` picks the silhouette the
 * renderer draws; `entry` is the line the log writes when its survey ring closes.
 */
export const SITES = [
  {
    id: 'hollow',
    name: 'Hollow Anchorage',
    kind: 'dock',
    x: 620,
    y: 520,
    radius: 30,
    tint: '#7fd0e0',
    ember: 2,
    entry: 'Hollow Anchorage answers our hail in a voice older than its hull. Its berths are empty; one lantern still burns.',
  },
  {
    id: 'ashfall',
    name: 'Ashfall Moon',
    kind: 'moon',
    x: 1180,
    y: 300,
    radius: 42,
    tint: '#e2b98a',
    ember: 2,
    entry: 'Ashfall\u2019s dust seas swallow the landing struts and give up a boot from a survey that was never filed.',
  },
  {
    id: 'glass',
    name: 'The Glass Comet',
    kind: 'comet',
    x: 1880,
    y: 560,
    radius: 26,
    tint: '#b8a6ff',
    ember: 3,
    entry: 'The glass comet sings as we skim it: a lattice of ice grown around someone\u2019s lost antenna.',
  },
  {
    id: 'sable',
    name: 'Sable Meridian',
    kind: 'ring',
    x: 1420,
    y: 1250,
    radius: 34,
    tint: '#f0a56b',
    ember: 3,
    entry: 'Sable Meridian\u2019s ring is a graveyard of sails. We cut the last of their ember free.',
  },
];

/** The gate stays dark until every beacon is lit. */
export const GATE = {
  id: 'gate',
  name: 'Warden\u2019s Gate',
  x: 2260,
  y: 1210,
  radius: 46,
  tint: '#9ef0c0',
  entry: 'Four beacons lit. The Warden\u2019s Gate opens, and the Reach is charted at last.',
};

/** A fresh chart for `seed`: sites with an unscanned survey ring, the gate shut, and the sky. */
export function createWorld(seed) {
  const next = seededRandom(seed);
  const sky = [];
  // Three depths of stars: far ones small and dim, near ones bright enough to read.
  for (const layer of [
    { count: 260, size: [0.6, 1.1], alpha: [0.18, 0.42], depth: 0.18 },
    { count: 150, size: [1.1, 1.8], alpha: [0.35, 0.7], depth: 0.34 },
    { count: 60, size: [1.8, 2.8], alpha: [0.6, 1], depth: 0.6 },
  ]) {
    for (let index = 0; index < layer.count; index += 1) {
      sky.push({
        x: between(next, 0, WORLD.width),
        y: between(next, 0, WORLD.height),
        size: between(next, layer.size[0], layer.size[1]),
        alpha: between(next, layer.alpha[0], layer.alpha[1]),
        depth: layer.depth,
        warm: next() > 0.82,
      });
    }
  }
  // Drifting dust: the nebula wash the chart is printed on.
  const dust = [];
  for (let index = 0; index < 26; index += 1) {
    dust.push({
      x: between(next, -200, WORLD.width + 200),
      y: between(next, -200, WORLD.height + 200),
      radius: between(next, 120, 430),
      alpha: between(next, 0.025, 0.07),
      hue: index % 3,
    });
  }
  return {
    seed,
    sky,
    dust,
    sites: SITES.map((site, index) => ({
      ...site,
      scanned: false,
      scan: 0,
      pulse: next() * Math.PI * 2 + index,
    })),
    gate: { ...GATE, scanned: false, scan: 0, pulse: 0.7 },
    lit: 0,
    ember: 0,
    log: [],
  };
}

/** The beacon nearest the skiff that still needs a survey, or null once all four are lit. */
export function nearestUnscanned(world, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const site of world.sites) {
    if (site.scanned) continue;
    const distance = Math.hypot(site.x - x, site.y - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = site;
    }
  }
  return best;
}
