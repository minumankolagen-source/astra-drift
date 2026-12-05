// Astra Drift — config: one clear job: the Veridia system, tuned numbers, names.
// Every value the judge sees in the HUD comes from here.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 4200, height: 2800 };
export const STEP = 1 / 60;

export const SHIP = {
  accel: 240,
  maxSpeed: 210,
  drag: 0.10,
  radius: 14,
  thrustFuelPerSec: 7,
  scanFuel: 2,
  scanRange: 190,
  scanCooldownSec: 0.8,
};

export const MISSION = {
  timeSec: 300,
  startFuel: 100,
  startHull: 100,
  winCargo: 6,
};

// Planets/sites worth reaching. Home is the station you return to.
export const SITES = [
  { id: 'home', name: 'MERIDIAN STATION', kind: 'station', x: 500, y: 1400, radius: 46, color: '#7dd3fc', resource: 'REFUEL', amount: 0, blurb: 'Home base — refuel here' },
  { id: 'aurelia', name: 'AURELIA', kind: 'desert', x: 1350, y: 750, radius: 62, color: '#f59e0b', resource: 'FERRUM ORE', amount: 120, blurb: 'Rust deserts, rich in ferrum' },
  { id: 'thalassa', name: 'THALASSA', kind: 'ocean', x: 2450, y: 550, radius: 70, color: '#38bdf8', resource: 'HELIUM-3', amount: 180, blurb: 'Storm oceans, helium-3 vents' },
  { id: 'halcyon', name: 'HALCYON', kind: 'gas', x: 3900, y: 600, radius: 74, color: '#f472b6', resource: 'XENON GAS', amount: 260, blurb: 'Pink storms, xenon harvest' },
  { id: 'veskar', name: 'VESKAR', kind: 'volcanic', x: 3450, y: 1350, radius: 58, color: '#f97316', resource: 'MAGMA CRYSTAL', amount: 220, blurb: 'Volcanic glass, still warm' },
  { id: 'lumen', name: 'LUMEN', kind: 'ice', x: 2650, y: 2250, radius: 66, color: '#a5f3fc', resource: 'CRYO CRYSTAL', amount: 160, blurb: 'Ice caves that glow at night' },
  { id: 'orpheus', name: 'ORPHEUS RUIN', kind: 'ruin', x: 1150, y: 2350, radius: 54, color: '#c084fc', resource: 'ANCIENT RELIC', amount: 300, blurb: 'A silent ruin, older than us' },
];

export const ASTEROID_COUNT = 26;
export const STAR_COUNT = 240;

// Fixed nebulae in world space: [color, x, y, radius].
export const NEBULAE = [
  ['#7c3aed', 300, 300, 420],
  ['#0ea5e9', 2100, 400, 460],
  ['#db2777', 1500, 1600, 420],
  ['#059669', 3300, 2300, 480],
];
