// Blacktide Run — config.js
// All tunable constants: world size, ship numbers, prices, win target.

export const WORLD = { w: 2560, h: 1600 };

export const WIN_GOLD = 500;
export const START_GOLD = 60;
export const START_HULL = 100;
export const START_CREW = 12;
export const START_SUPPLIES = 100;
export const CARGO_CAP = 40;

export const SHIP = {
  maxSpeed: 150,          // px/s at full sail, beam reach
  accel: 90,              // px/s^2 toward target speed
  turnRate: 1.9,          // rad/s at full speed
  sailSteps: [0, 0.45, 0.75, 1.0], // sail level -> speed multiplier
  hullMax: 100,
  crewMax: 20,
  suppliesMax: 100,
  repairCost: 8,          // gold per repair
  repairHull: 25,         // hull restored per repair
  repairSupplies: 10,    // supplies spent per repair
  cannonRange: 340,
  cannonDamage: 14,
  cannonSpread: 0.22,     // radians of arc spread
  baseReload: 2.6,        // seconds, scaled by crew
  ballSpeed: 420,
  ballLife: 1.3,
  ramDamage: 6,
  reefDamage: 10,
};

export const WIND = {
  baseStrength: 0.65,
  minStrength: 0.35,
  maxStrength: 1.0,
  driftRate: 0.05,        // rad/s slow direction drift
  gustEvery: 7,           // seconds between gusts
  gustLength: 3,
  gustBoost: 0.45,
};

// Point-of-sail speed multipliers: angle between heading and wind
// direction (0 = sailing straight into the wind, PI = wind dead astern).
export function sailFactor(angleToWind) {
  const a = Math.abs(angleToWind);
  if (a < 0.5) return 0.28;          // in irons
  if (a < 1.1) return 0.5;           // close hauled
  if (a < 2.0) return 1.0;           // beam reach — fastest
  if (a < 2.6) return 0.85;          // broad reach
  return 0.8;                        // running
}

export const PORTS = [
  {
    id: 'sable', name: 'Port Sable', x: 330, y: 330, color: '#d9a441',
    blurb: 'Rum murah, sutra mahal.',
    base: { rum: 4, spice: 14, silk: 26 },
    sell: { rum: 9, spice: 20, silk: 34 },
  },
  {
    id: 'gull', name: 'Gull Isle', x: 2210, y: 380, color: '#7fb069',
    blurb: 'Rempah murah, rum mahal.',
    base: { rum: 12, spice: 6, silk: 24 },
    sell: { rum: 17, spice: 13, silk: 32 },
  },
  {
    id: 'whisper', name: 'Whisper Cove', x: 1290, y: 1290, color: '#b388eb',
    blurb: 'Sutra murah, rempah mahal.',
    base: { rum: 11, spice: 15, silk: 12 },
    sell: { rum: 16, spice: 23, silk: 22 },
  },
];

export const GOODS = [
  { id: 'rum', name: 'Rum', icon: '◈' },
  { id: 'spice', name: 'Spice', icon: '✦' },
  { id: 'silk', name: 'Silk', icon: '❖' },
];

export const ISLANDS = [
  { x: 330, y: 330, r: 95, name: 'Port Sable' },
  { x: 2210, y: 380, r: 85, name: 'Gull Isle' },
  { x: 1290, y: 1290, r: 90, name: 'Whisper Cove' },
  { x: 700, y: 1150, r: 70, name: 'Turtle Rock' },
  { x: 1900, y: 950, r: 60, name: 'Crow Point' },
  { x: 1150, y: 520, r: 55, name: 'Rat Isle' },
];

export const REEFS = [
  { x: 900, y: 700, r: 46 },
  { x: 1650, y: 620, r: 40 },
  { x: 1500, y: 1050, r: 52 },
  { x: 600, y: 950, r: 36 },
  { x: 2050, y: 1150, r: 44 },
  { x: 2250, y: 1250, r: 30 }, // guards the Sunken Galleon cove
];

export const WRECK = { x: 2180, y: 1330, r: 42, gold: 150, taken: false };

export const ENEMY_DEFS = [
  {
    id: 'galloway', name: 'HMS Galloway', kind: 'brig', sail: '#2b2b33',
    x: 1700, y: 500, hp: 60, speed: 105, range: 320, damage: 8,
    reload: 3.4, loot: 70, waypoints: [[1700, 500], [1200, 800], [1900, 900]],
  },
  {
    id: 'redgull', name: 'Red Gull', kind: 'brig', sail: '#8c1d18',
    x: 900, y: 1200, hp: 45, speed: 120, range: 300, damage: 7,
    reload: 3.0, loot: 55, waypoints: [[900, 1200], [1500, 1400], [700, 900]],
  },
];

export const STORM = { x: 1800, y: 1100, r: 190, speed: 26, damage: 3 };

export const SCORE = { killBonus: 50, wreckBonus: 0 };

export const TICKER_LINES = [
  'Musuh mendekat dari timur!',
  'Badai bergerak di barat!',
  'Harga sutra naik di Port Sable.',
  'Angin berubah — perhatikan panah angin.',
  'Kargo penuh membuat kapal lambat.',
  'Kru lapar: supplies menipis.',
];
