// The drive's thermal curve: burning raises heat, coasting sheds it, and holding the burn too long
// cuts the drive until the coils fall below the release mark. The band is what the gauge and the
// hull lamp read, so one number drives both the meter and the fiction.
import { HEAT } from './config.js';

export function createHeat() {
  return { value: HEAT.start, overheated: false };
}

/** Advance the coils by `dt`; `thrusting` is whether the drive asked for power this step. */
export function stepHeat(heat, thrusting, dt) {
  if (thrusting && !heat.overheated) {
    heat.value = Math.min(100, heat.value + HEAT.gainPerSecond * dt);
    if (heat.value >= 100) heat.overheated = true;
  } else {
    heat.value = Math.max(0, heat.value - HEAT.coolPerSecond * dt);
    if (heat.overheated && heat.value <= HEAT.releaseAt) heat.overheated = false;
  }
  return heat;
}

/** cool | warm | hot | critical, with the label the interface prints. */
export function heatBand(heat) {
  if (heat.overheated) return { id: 'overheat', label: 'DRIVE CUT', tint: '#ff7a5c' };
  if (heat.value >= 88) return { id: 'critical', label: 'CRITICAL', tint: '#ff7a5c' };
  if (heat.value >= HEAT.warnAt) return { id: 'hot', label: 'RUNNING HOT', tint: '#f0b46b' };
  if (heat.value >= 38) return { id: 'warm', label: 'WARM', tint: '#a8e4ef' };
  return { id: 'cool', label: 'COOL', tint: '#9ef0c0' };
}
