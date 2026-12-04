// The survey ledger: what the skiff wrote down, newest last. The interface prints the last three
// lines, so a crowded ledger reads as a run that has been doing work.
export const TONE = { plain: 'plain', found: 'found', fuel: 'fuel', warn: 'warn' };

const KEEP = 12;

/** Append one line. `clock` is the run time in seconds; the stamp is derived, never read from a clock. */
export function write(ledger, clock, text, tone = TONE.plain) {
  ledger.push({ clock, text, tone });
  if (ledger.length > KEEP) ledger.shift();
  return ledger;
}

/** The stamp a line carries: T+21.4 */
export function stamp(clock) {
  return `T+${clock.toFixed(1).padStart(4, '0')}`;
}

/** The newest `count` lines, oldest first, for the panel. */
export function recent(ledger, count) {
  return ledger.slice(Math.max(0, ledger.length - count));
}
