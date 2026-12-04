// Four beacons, each of a different make, and the gate they wake. A beacon's kind sets what it costs
// in ember and what it pays back into the ledger, so the order you light them in is a route choice:
// the deep beacon is cheap and early, the gravity well is expensive and worth the survey detour.
export const BEACON_KINDS = {
  deep: { code: 'DEEP', label: 'deep-space', tint: '#7fd0e0' },
  wreck: { code: 'WRECK', label: 'derelict', tint: '#8fa6c4' },
  pulsar: { code: 'PULSE', label: 'pulsar-fed', tint: '#9fd6ff' },
  well: { code: 'WELL', label: 'gravity well', tint: '#f0a56b' },
};

export const BEACONS = [
  { id: 'one', name: 'Beacon One', kind: 'deep', cost: 6, reward: 40, ember: 2, x: 620, y: 640, radius: 26 },
  { id: 'two', name: 'Beacon Two', kind: 'wreck', cost: 8, reward: 55, ember: 3, x: 1000, y: 760, radius: 28 },
  { id: 'three', name: 'Beacon Three', kind: 'pulsar', cost: 10, reward: 70, ember: 4, x: 1560, y: 620, radius: 22 },
  { id: 'four', name: 'Beacon Four', kind: 'well', cost: 12, reward: 90, ember: 5, x: 1980, y: 1120, radius: 30 },
];

/** The gate stays dark until all four beacons are lit. */
export const GATE = { id: 'gate', name: 'Warden\u2019s Gate', x: 2260, y: 760, radius: 40 };

/** A fresh set of beacons: dark, with a survey ring at zero. */
export function createBeacons() {
  return BEACONS.map((beacon) => ({ ...beacon, lit: false, ring: 0 }));
}

/** The nearest beacon still dark, or null when all four are lit. */
export function nearestDarkBeacon(beacons, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const beacon of beacons) {
    if (beacon.lit) continue;
    const distance = Math.hypot(beacon.x - x, beacon.y - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = beacon;
    }
  }
  return best;
}

/** How much ember the four beacons still to light will ask for. */
export function remainingCost(beacons) {
  return beacons.reduce((sum, beacon) => (beacon.lit ? sum : sum + beacon.cost), 0);
}
