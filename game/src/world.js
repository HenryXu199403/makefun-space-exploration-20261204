// The chart itself: the star sky it is printed on, plus the catalogue, beacons, hazards and gate that
// the run moves through. Nothing in this file knows about the ship or the clock.
import { WORLD } from './config.js';
import { between, seededRandom } from './random.js';
import { createCatalog } from './catalog.js';
import { createBeacons, GATE } from './beacons.js';
import { createHazards } from './hazards.js';

/** A fresh chart for `seed`: three depths of stars, a nebula wash, and every system reset. */
export function createWorld(seed) {
  const next = seededRandom(seed);
  const sky = [];
  for (const layer of [
    { count: 230, size: [0.6, 1.1], alpha: [0.18, 0.42], depth: 0.18 },
    { count: 130, size: [1.1, 1.8], alpha: [0.35, 0.7], depth: 0.34 },
    { count: 55, size: [1.8, 2.8], alpha: [0.6, 1], depth: 0.6 },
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
  const dust = [];
  for (let index = 0; index < 22; index += 1) {
    dust.push({
      x: between(next, -200, WORLD.width + 200),
      y: between(next, -200, WORLD.height + 200),
      radius: between(next, 140, 420),
      alpha: between(next, 0.025, 0.065),
      hue: index % 3,
    });
  }
  return {
    seed,
    sky,
    dust,
    catalog: createCatalog(seed),
    beacons: createBeacons(),
    hazards: createHazards(),
    gate: { ...GATE },
    ledger: [],
  };
}

/** How much of the catalogue has been surveyed, as a fraction of its fourteen bodies. */
export function surveyShare(world) {
  const surveyed = world.catalog.filter((body) => body.surveyed).length;
  return { surveyed, total: world.catalog.length, share: surveyed / world.catalog.length };
}
