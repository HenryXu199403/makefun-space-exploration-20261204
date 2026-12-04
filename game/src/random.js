// A small seeded generator (mulberry32) so one seed draws one sky, one hazard pattern and one tilt
// for every body. The run never reads the clock to decide anything, so a seed replays exactly.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from the generator. */
export function between(next, min, max) {
  return min + (max - min) * next();
}
