// The survey log: what the skiff writes down. Each entry carries the clock time it was logged, so
// the panel reads as a record of the run rather than a scoreboard.
export const TONE = {
  plain: 'plain',
  found: 'found',
  fuel: 'fuel',
  warn: 'warn',
};

const MAX_ENTRIES = 9;

/** Append one line to the log, dropping the oldest once the panel is full. */
export function write(world, clock, text, tone = TONE.plain) {
  world.log.push({ clock, text, tone });
  if (world.log.length > MAX_ENTRIES) world.log.shift();
}

/** The clock as a log writes it: T+07.4 */
export function stamp(clock) {
  return `T+${clock.toFixed(1).padStart(4, '0')}`;
}
