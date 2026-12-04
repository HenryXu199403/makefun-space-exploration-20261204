// The end-of-run grade: four measured terms and a letter. Beacons lit is what the sweep is for, the
// catalogue is what paid for it, and ember plus unused window are what the route was allowed to
// spend — so the sheet reads as a route judged, not a mood.
import { RUN_SECONDS } from './config.js';

const LADDER = ['S', 'A', 'B', 'C'];

/**
 * Grade a finished run. `stats` is { lit, beacons, surveyed, bodies, ember, clock }.
 * Returns { letter, points, lines } where each line is { label, value, points, of }.
 */
export function gradeRun(stats) {
  const beaconPoints = Math.round((stats.lit / stats.beacons) * 40);
  const surveyPoints = Math.round((stats.surveyed / stats.bodies) * 30);
  const emberPoints = Math.min(10, Math.max(0, Math.round(stats.ember / 2)));
  const spent = Math.min(RUN_SECONDS, stats.clock);
  const timePoints = Math.round((1 - spent / RUN_SECONDS) * 20);
  const total = beaconPoints + surveyPoints + emberPoints + timePoints;
  const letter = total >= 82 ? LADDER[0] : total >= 64 ? LADDER[1] : total >= 46 ? LADDER[2] : LADDER[3];
  return {
    letter,
    points: total,
    lines: [
      { label: 'BEACONS LIT', value: `${stats.lit}/${stats.beacons}`, points: beaconPoints, of: 40 },
      { label: 'CATALOGUE SURVEYED', value: `${stats.surveyed}/${stats.bodies}`, points: surveyPoints, of: 30 },
      { label: 'EMBER IN HOLD', value: `${stats.ember}`, points: emberPoints, of: 10 },
      { label: 'WINDOW UNUSED', value: `${Math.max(0, RUN_SECONDS - spent).toFixed(1)}s`, points: timePoints, of: 20 },
    ],
  };
}
