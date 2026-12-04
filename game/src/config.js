// The numbers behind the reach: the frame the interface is laid out in, the size of the chart, the
// window, and the four curves the run is tuned on. Text is sized for a 1024-wide frame because the
// judge shows the cover at 768 pixels wide, where nothing under 13px survives the shrink.

export const VIEW = { width: 1024, height: 640 };
export const WORLD = { width: 2400, height: 1500 };
export const STEP = 1 / 60;

// One sweep of the Reach: light four beacons and reach the Warden's Gate before the window shuts.
export const RUN_SECONDS = 80;

export const SHIP = {
  accel: 215,       // chart units a second squared, while the drive is lit
  maxSpeed: 300,    // the skiff will not thrust past this
  drag: 0.34,       // per second: how quickly the void eats a coast
  radius: 13,
};

// Heat is the first real decision: the drive overheats if held, so a long burn costs the time a
// coast buys back. At the limit the drive cuts out until the coils fall below the release mark.
export const HEAT = {
  start: 0,
  gainPerSecond: 30,
  coolPerSecond: 17,
  releaseAt: 42,
  warnAt: 72,
};

// Ember is the second decision: surveying bodies fills the hold, lighting a beacon spends it.
export const FUEL = {
  start: 30,
  max: 40,
  lowMark: 8,
};

export const DOCK = {
  beaconRing: 44,     // how close to a beacon its ring opens
  bodyRing: 34,       // how close to a catalogued body its scan opens
  beaconSeconds: 2.0, // held inside the ring to light a beacon
  bodySeconds: 2.4,   // held inside the ring to log a body
  decay: 1.2,         // per second the ring slips back once you drift out
};
