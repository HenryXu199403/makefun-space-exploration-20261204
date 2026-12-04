// A small seeded generator (mulberry32) so a seed always draws the same stars. The star field is
// decoration, but a fixed seed keeps a screenshot reproducible frame for frame.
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

/** One of the entries of `list`, picked by the generator. */
export function pick(next, list) {
  return list[Math.floor(next() * list.length) % list.length];
}
