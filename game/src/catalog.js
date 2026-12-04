// The chart catalogue: fourteen named bodies, each with a class, a distance from the hub, and the
// ember a survey recovers. This is the map's depth: the reach pays better the further out you go,
// and every body you skip is ember you will not have when a beacon asks for it.
export const BODY_KINDS = {
  wreck: { code: 'WRK', tint: '#8fa6c4' },
  miningBelt: { code: 'BLT', tint: '#c8a878' },
  nebula: { code: 'NEB', tint: '#8f7bd6' },
  pulsar: { code: 'PSR', tint: '#9fd6ff' },
  moon: { code: 'MON', tint: '#e2b98a' },
  ringedGiant: { code: 'RNG', tint: '#f0a56b' },
  comet: { code: 'CMT', tint: '#b8a6ff' },
  binary: { code: 'BIN', tint: '#ffd9a0' },
  relay: { code: 'RLY', tint: '#7fd0e0' },
  nursery: { code: 'NUR', tint: '#9ef0c0' },
  dustCloud: { code: 'DST', tint: '#a8b8c8' },
  iceGiant: { code: 'ICE', tint: '#a8e4ef' },
};

/** Fourteen bodies, laid out so a route out to the gate can pass most of them. */
export const BODIES = [
  { id: 'cinder', name: 'Cinder Hold', kind: 'wreck', grade: 2, yield: 7, x: 560, y: 520, radius: 26 },
  { id: 'shoal', name: 'Meridian Run', kind: 'miningBelt', grade: 1, yield: 5, x: 900, y: 380, radius: 34 },
  { id: 'kelp', name: 'Kelp Nebula', kind: 'nebula', grade: 1, yield: 5, x: 1180, y: 560, radius: 40 },
  { id: 'bell', name: 'Hollow Bell', kind: 'pulsar', grade: 3, yield: 10, x: 1560, y: 530, radius: 20 },
  { id: 'ashfall', name: 'Ashfall Moon', kind: 'moon', grade: 2, yield: 7, x: 700, y: 900, radius: 30 },
  { id: 'sable', name: 'Sable Reach', kind: 'ringedGiant', grade: 3, yield: 10, x: 1420, y: 1250, radius: 36 },
  { id: 'glass', name: 'Glass Comet', kind: 'comet', grade: 2, yield: 7, x: 1880, y: 560, radius: 22 },
  { id: 'verge', name: 'Twin Verge', kind: 'binary', grade: 3, yield: 10, x: 2050, y: 900, radius: 24 },
  { id: 'reliquary', name: 'Reliquary', kind: 'relay', grade: 1, yield: 5, x: 980, y: 1180, radius: 22 },
  { id: 'nursery', name: 'Lanterns', kind: 'nursery', grade: 2, yield: 7, x: 1720, y: 1400, radius: 38 },
  { id: 'quiet', name: 'Quiet Salt', kind: 'dustCloud', grade: 1, yield: 5, x: 420, y: 1120, radius: 42 },
  { id: 'orrery', name: 'Orrery Wreck', kind: 'wreck', grade: 2, yield: 7, x: 2100, y: 420, radius: 28 },
  { id: 'echo', name: 'Long Echo', kind: 'pulsar', grade: 2, yield: 7, x: 2260, y: 1350, radius: 18 },
  { id: 'court', name: 'Pale Court', kind: 'iceGiant', grade: 1, yield: 5, x: 1600, y: 880, radius: 32 },
];

/** A fresh catalogue: every body unsurveyed, tilts drawn from the seed. */
export function createCatalog(seed) {
  return BODIES.map((body, index) => ({
    ...body,
    surveyed: false,
    scan: 0,
    // Distance is printed in the roster as chart units from the hub, rounded to tens.
    distance: Math.round(Math.hypot(body.x - 260, body.y - 780) / 10) * 10,
    tilt: ((seed * 37 + index * 61) % 360) * (Math.PI / 180),
  }));
}

/** The nearest body to (x, y) that has not been surveyed yet, or null when the catalogue is done. */
export function nearestBody(catalog, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const body of catalog) {
    if (body.surveyed) continue;
    const distance = Math.hypot(body.x - x, body.y - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = body;
    }
  }
  return best;
}