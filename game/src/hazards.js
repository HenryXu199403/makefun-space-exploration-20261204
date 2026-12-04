// Two kinds of trouble on the chart, both placed by the seed and both moving on the run clock alone.
// An ion storm wipes whatever ring the skiff is holding; a drifting pod hands back ember, which is
// how a route that overspent can still be rescued.
export const STORM_PATROL = [
  { id: 'storm-a', x: 1000, y: 700, radius: 90, amp: 190, axis: 'x', period: 14, phase: 0.9 },
  { id: 'storm-b', x: 1800, y: 1120, radius: 118, amp: 150, axis: 'y', period: 17, phase: 2.4 },
];

export const PODS = [
  { id: 'pod-a', x: 790, y: 1010, ember: 6 },
  { id: 'pod-b', x: 1690, y: 1010, ember: 8 },
];

/** A fresh hazard field: storms on their patrols, pods still drifting. */
export function createHazards() {
  return {
    storms: STORM_PATROL.map((storm) => ({ ...storm, inside: false })),
    pods: PODS.map((pod) => ({ ...pod, taken: false })),
    hits: 0,
  };
}

/** Where a storm's centre stands at `clock` seconds: a slow patrol back and forth. */
export function stormCenter(storm, clock) {
  const swing = Math.sin((clock / storm.period) * Math.PI * 2 + storm.phase) * storm.amp;
  return storm.axis === 'x' ? { x: storm.x + swing, y: storm.y } : { x: storm.x, y: storm.y + swing };
}

/**
 * Move the field to `clock` and report what the skiff met this step:
 * { storm } the first storm it entered, { pod } the first pod it collected.
 */
export function stepHazards(hazards, ship, clock) {
  const met = {};
  for (const storm of hazards.storms) {
    const center = stormCenter(storm, clock);
    storm.cx = center.x;
    storm.cy = center.y;
    const inside = Math.hypot(ship.x - center.x, ship.y - center.y) < storm.radius;
    if (inside && !storm.inside) met.storm = storm;
    storm.inside = inside;
  }
  for (const pod of hazards.pods) {
    if (pod.taken) continue;
    if (Math.hypot(ship.x - pod.x, ship.y - pod.y) < 26) {
      pod.taken = true;
      met.pod = pod;
    }
  }
  if (met.storm) hazards.hits += 1;
  return met;
}
