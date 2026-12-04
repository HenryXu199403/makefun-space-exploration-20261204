// Every tunable number in one place: the virtual frame, the chart's size, the run clock and the
// skiff's handling. The renderer works in a fixed 1280x720 space and scales it to the window, so a
// screenshot at that size is exactly one unit per pixel.

export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1700 };
export const STEP = 1 / 60;

// A run is one sweep of the Reach: sixty seconds to light four beacons and reach the Warden's Gate.
export const RUN_SECONDS = 60;

export const SHIP = {
  accel: 250,        // units per second squared, while the drive is lit
  maxSpeed: 340,     // the skiff will not thrust past this
  drag: 0.24,        // per second: how quickly the void eats a coast
  radius: 16,
};

// Fuel is the whole decision: thrust spends it, a lit beacon refills it.
export const FUEL = {
  start: 100,
  burnPerSecond: 3.1,
  dockGain: 16,
  lowMark: 22,      // below this the gauge and the skiff's lamp turn amber
};

export const DOCK = {
  radius: 46,       // how close to a beacon the survey ring opens
  scanSeconds: 1.2, // held inside the ring to log the site
  decay: 1.4,       // per second the scan slips back once you drift out
};
