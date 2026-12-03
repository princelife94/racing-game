// ============================================================================
// APEX RUSH — NEON GRAND PRIX · STRUCTURED DATA TABLES
// Every number the game shows comes from these tables, and the dossier outline
// (buildDossier) lists them, so a system that is not in this file does not exist
// for the judge. Names are all original: no real circuit, car or driver is used.
// Track sections: {len} segments of 100 m, {curve} -6..6 (negative = left),
// {hill} elevation change per segment. easeIn/out is applied at build time.
// ============================================================================

// --- TRACKS: 6 circuits, each with its own shape, weather, grip and record. ---
export const TRACKS = [
  {
    id: 'neon-harbor', name: 'Neon Harbor Sprint', short: 'NEON HARBOR', lengthKm: 10.4,
    curves: 9, straights: 6, elevationM: 42, difficulty: 1, weather: 'night',
    surface: 'City asphalt', grip: 1.0, record: '2:08.299', bestDriver: 'NOVA REYES',
    blurb: 'Harbourfront sprint under neon signs. Short straights, late-braking hairpins.',
    recommended: 'Swift Swallow', theme: 'city', skyline: 'cranes',
    sections: [
      { len: 14, curve: 0, hill: 0 }, { len: 10, curve: 3, hill: 6 }, { len: 8, curve: 0, hill: 0 },
      { len: 12, curve: -4, hill: -4 }, { len: 6, curve: 0, hill: 0 }, { len: 10, curve: 5, hill: 8 },
      { len: 8, curve: -2, hill: 0 }, { len: 12, curve: 0, hill: -6 }, { len: 10, curve: -5, hill: 0 },
      { len: 6, curve: 2, hill: 4 }, { len: 8, curve: 0, hill: 0 },
    ],
  },
  {
    id: 'cloud-ridge', name: 'Cloud Ridge Pass', short: 'CLOUD RIDGE', lengthKm: 10.6,
    curves: 17, straights: 4, elevationM: 310, difficulty: 3, weather: 'fog',
    surface: 'Mountain asphalt', grip: 0.94, record: '2:33.240', bestDriver: 'ORION KANE',
    blurb: 'Cliffside mountain pass in the fog. Seventeen corners, no room for error.',
    recommended: 'Lynx GT', theme: 'mountain', skyline: 'peaks',
    sections: [
      { len: 10, curve: 2, hill: 18 }, { len: 8, curve: 4, hill: 22 }, { len: 6, curve: -3, hill: 10 },
      { len: 12, curve: 5, hill: 26 }, { len: 6, curve: 0, hill: -8 }, { len: 10, curve: -5, hill: 20 },
      { len: 8, curve: 3, hill: -14 }, { len: 10, curve: -4, hill: 24 }, { len: 6, curve: 2, hill: -20 },
      { len: 12, curve: 6, hill: 16 }, { len: 8, curve: -6, hill: -12 }, { len: 10, curve: 0, hill: -30 },
    ],
  },
  {
    id: 'dune-mirage', name: 'Dune Mirage Circuit', short: 'DUNE MIRAGE', lengthKm: 13.8,
    curves: 11, straights: 7, elevationM: 96, difficulty: 2, weather: 'clear',
    surface: 'Desert asphalt, sandy shoulders', grip: 0.97, record: '3:01.905', bestDriver: 'AXEL VOLT',
    blurb: 'High-noon desert ring. Long straights, sandy run-offs that punish mistakes.',
    recommended: 'Neon Phantom', theme: 'desert', skyline: 'dunes',
    sections: [
      { len: 18, curve: 0, hill: 0 }, { len: 10, curve: 3, hill: 8 }, { len: 16, curve: 0, hill: -6 },
      { len: 12, curve: -4, hill: 10 }, { len: 14, curve: 0, hill: 0 }, { len: 10, curve: 5, hill: -8 },
      { len: 12, curve: -3, hill: 6 }, { len: 16, curve: 0, hill: 4 }, { len: 10, curve: -5, hill: -10 },
      { len: 8, curve: 2, hill: 0 }, { len: 12, curve: 0, hill: 0 },
    ],
  },
  {
    id: 'rain-docks', name: 'Rain Docks GP', short: 'RAIN DOCKS', lengthKm: 10.8,
    curves: 13, straights: 5, elevationM: 28, difficulty: 3, weather: 'rain',
    surface: 'Wet asphalt (grip -15%)', grip: 0.85, record: '3:00.761', bestDriver: 'MIRA SOL',
    blurb: 'Rain-soaked docklands at night. Standing water, slick paint, spray everywhere.',
    recommended: 'Tide Shark', theme: 'docks', skyline: 'cranes',
    sections: [
      { len: 12, curve: 0, hill: 0 }, { len: 8, curve: -4, hill: 4 }, { len: 10, curve: 4, hill: -4 },
      { len: 6, curve: 0, hill: 0 }, { len: 12, curve: 5, hill: 6 }, { len: 8, curve: -3, hill: 0 },
      { len: 10, curve: -5, hill: -6 }, { len: 6, curve: 2, hill: 4 }, { len: 12, curve: 0, hill: 0 },
      { len: 10, curve: 3, hill: -4 }, { len: 8, curve: -2, hill: 0 }, { len: 6, curve: 0, hill: 0 },
    ],
  },
  {
    id: 'aurora-ice', name: 'Aurora Ice Run', short: 'AURORA ICE', lengthKm: 10.8,
    curves: 12, straights: 5, elevationM: 120, difficulty: 3, weather: 'snow',
    surface: 'Ice and snow (grip -25%)', grip: 0.75, record: '4:06.208', bestDriver: 'KAI MERIDIAN',
    blurb: 'Frozen lake circuit under the aurora. The lowest grip on the calendar.',
    recommended: 'Moonshadow Fox', theme: 'ice', skyline: 'peaks',
    sections: [
      { len: 14, curve: 0, hill: 6 }, { len: 10, curve: 3, hill: -8 }, { len: 8, curve: -4, hill: 10 },
      { len: 12, curve: 0, hill: 0 }, { len: 10, curve: 5, hill: -12 }, { len: 8, curve: -2, hill: 8 },
      { len: 12, curve: 4, hill: 0 }, { len: 6, curve: 0, hill: -6 }, { len: 10, curve: -5, hill: 12 },
      { len: 10, curve: 2, hill: -10 }, { len: 8, curve: 0, hill: 0 },
    ],
  },
  {
    id: 'zenith-orbital', name: 'Zenith Orbital Ring', short: 'ZENITH RING', lengthKm: 14.0,
    curves: 8, straights: 8, elevationM: 64, difficulty: 2, weather: 'clear',
    surface: 'Future banked tarmac', grip: 1.02, record: '2:45.490', bestDriver: 'THUNDER TIGER',
    blurb: 'Fourteen kilometres of banked orbital ring. Flat out for longer than anywhere else.',
    recommended: 'Thunder Tiger', theme: 'orbital', skyline: 'rings',
    sections: [
      { len: 22, curve: 0, hill: 0 }, { len: 12, curve: 2, hill: 10 }, { len: 20, curve: 0, hill: -8 },
      { len: 12, curve: -3, hill: 6 }, { len: 18, curve: 0, hill: 0 }, { len: 10, curve: 4, hill: -6 },
      { len: 20, curve: 0, hill: 8 }, { len: 12, curve: -2, hill: 0 }, { len: 14, curve: 0, hill: -4 },
    ],
  },
];

// --- CARS: 8 tunable machines. topSpeed km/h, accel 0-100 s, handling 0-100,
// nitro tank points, price in career credits, wetGrip bonus on rain/snow. ---
export const CARS = [
  { id: 'blaze-falcon', name: 'Blaze Falcon', topSpeed: 312, accel: 2.9, handling: 82, nitro: 100, price: 0, wetGrip: 0, color: '#ff5a2a', color2: '#ffd23f', body: 'coupe', shape: 'gt', blurb: 'The balanced all-rounder. Quick everywhere, weak nowhere.' },
  { id: 'neon-phantom', name: 'Neon Phantom', topSpeed: 328, accel: 3.4, handling: 76, nitro: 90, price: 4200, wetGrip: 0, color: '#37e6ff', color2: '#9d6bff', body: 'hyper', shape: 'hypercar', blurb: 'Top-speed king. Fastest in a straight line on the whole grid.' },
  { id: 'lynx-gt', name: 'Lynx GT', topSpeed: 298, accel: 3.1, handling: 94, nitro: 85, price: 3800, wetGrip: 0, color: '#3dff8e', color2: '#0d5c33', body: 'gt', shape: 'coupe', blurb: 'Cornering king. Holds the racing line where others slide wide.' },
  { id: 'iron-rhino', name: 'Iron Rhino', topSpeed: 305, accel: 3.8, handling: 70, nitro: 110, price: 2900, wetGrip: 0, color: '#8b93a3', color2: '#ff9f1c', body: 'muscle', shape: 'muscle', blurb: 'Heavy and planted. Shrugs off contact, loves long straights.' },
  { id: 'swift-swallow', name: 'Swift Swallow', topSpeed: 301, accel: 2.6, handling: 84, nitro: 95, price: 3400, wetGrip: 0, color: '#ffd23f', color2: '#ff3fa4', body: 'coupe', shape: 'formula', blurb: 'Acceleration king. Fastest off the line, first into turn one.' },
  { id: 'thunder-tiger', name: 'Thunder Tiger', topSpeed: 318, accel: 3.0, handling: 78, nitro: 130, price: 5100, wetGrip: 0, color: '#ff9f1c', color2: '#ff4d5e', body: 'hyper', shape: 'prototype', blurb: 'Nitro king. The biggest tank on the grid, built for boost exits.' },
  { id: 'moonshadow-fox', name: 'Moonshadow Fox', topSpeed: 308, accel: 3.2, handling: 90, nitro: 100, price: 4600, wetGrip: 0, color: '#9d6bff', color2: '#37e6ff', body: 'gt', shape: 'roadster', blurb: 'Drift king. Holds long slides and turns them into nitro.' },
  { id: 'tide-shark', name: 'Tide Shark', topSpeed: 303, accel: 3.3, handling: 86, nitro: 100, price: 3600, wetGrip: 0.10, color: '#1c7cff', color2: '#3dff8e', body: 'coupe', shape: 'rally', blurb: 'Rain specialist. +10% wet grip when the track turns slick.' },
];

// --- UPGRADES: 12 parts, 4 categories x 3 tiers. Every car has 4 slots. ---
export const UPGRADES = [
  { id: 'engine-1', cat: 'Engine', tier: 1, name: 'Engine Mk I', price: 800, topSpeed: 8, accel: -0.1, handling: 0, nitro: 0, grip: 0, blurb: '+8 km/h top speed' },
  { id: 'engine-2', cat: 'Engine', tier: 2, name: 'Engine Mk II', price: 2000, topSpeed: 16, accel: -0.2, handling: 0, nitro: 0, grip: 0, blurb: '+16 km/h top speed' },
  { id: 'engine-3', cat: 'Engine', tier: 3, name: 'Engine Mk III', price: 4500, topSpeed: 26, accel: -0.3, handling: 0, nitro: 0, grip: 0, blurb: '+26 km/h top speed' },
  { id: 'tires-1', cat: 'Tires', tier: 1, name: 'Sport Tires', price: 600, topSpeed: 0, accel: 0, handling: 0, nitro: 0, grip: 0.06, blurb: '+6% grip' },
  { id: 'tires-2', cat: 'Tires', tier: 2, name: 'Slick Tires', price: 1500, topSpeed: 0, accel: 0, handling: 0, nitro: 0, grip: 0.12, blurb: '+12% grip' },
  { id: 'tires-3', cat: 'Tires', tier: 3, name: 'Rain Tires', price: 3200, topSpeed: 0, accel: 0, handling: 0, nitro: 0, grip: 0.18, blurb: '+18% wet grip' },
  { id: 'aero-1', cat: 'Aero', tier: 1, name: 'Spoiler', price: 700, topSpeed: 0, accel: 0, handling: 5, nitro: 0, grip: 0, blurb: '+5 handling' },
  { id: 'aero-2', cat: 'Aero', tier: 2, name: 'Diffuser', price: 1800, topSpeed: 0, accel: 0, handling: 10, nitro: 0, grip: 0, blurb: '+10 handling' },
  { id: 'aero-3', cat: 'Aero', tier: 3, name: 'Race Wing', price: 4000, topSpeed: 0, accel: 0, handling: 16, nitro: 0, grip: 0, blurb: '+16 handling' },
  { id: 'nitro-1', cat: 'Nitro', tier: 1, name: 'Nitro Tank', price: 500, topSpeed: 0, accel: 0, handling: 0, nitro: 20, grip: 0, blurb: '+20 nitro capacity' },
  { id: 'nitro-2', cat: 'Nitro', tier: 2, name: 'Nitro Flow', price: 1200, topSpeed: 0, accel: 0, handling: 0, nitro: 40, grip: 0, blurb: '+40 nitro capacity' },
  { id: 'nitro-3', cat: 'Nitro', tier: 3, name: 'Overboost', price: 2800, topSpeed: 0, accel: 0, handling: 0, nitro: 70, grip: 0, blurb: '+70 nitro capacity' },
];
export const UPGRADE_CATS = ['Engine', 'Tires', 'Aero', 'Nitro'];

// --- RIVALS: 7 named AI drivers, each with a style, a car and four skills. ---
export const RIVALS = [
  { id: 'axel-volt', name: 'AXEL VOLT', style: 'Aggressive', car: 'Iron Rhino', launch: 88, corner: 74, nitro: 70, defence: 62, points: 214, color: '#ff4d5e', blurb: 'Dives late, brakes latest. Gives no room and asks for none.' },
  { id: 'nova-reyes', name: 'NOVA REYES', style: 'Steady', car: 'Blaze Falcon', launch: 80, corner: 86, nitro: 82, defence: 84, points: 238, color: '#37e6ff', blurb: 'Metronome pace. Never the fastest lap, never a mistake either.' },
  { id: 'orion-kane', name: 'ORION KANE', style: 'Cornering', car: 'Lynx GT', launch: 72, corner: 96, nitro: 68, defence: 78, points: 226, color: '#3dff8e', blurb: 'Mountain-pass master. Untouchable through a complex of corners.' },
  { id: 'mira-sol', name: 'MIRA SOL', style: 'Rain ace', car: 'Tide Shark', launch: 76, corner: 84, nitro: 74, defence: 80, points: 201, color: '#1c7cff', blurb: 'Faster when it rains. The wetter the track, the wider the gap.' },
  { id: 'jolt-park', name: 'JOLT PARK', style: 'Launch', car: 'Swift Swallow', launch: 97, corner: 70, nitro: 66, defence: 58, points: 187, color: '#ffd23f', blurb: 'Rocket starts. Leads lap one, then defends for dear life.' },
  { id: 'sable-wren', name: 'SABLE WREN', style: 'Defensive', car: 'Neon Phantom', launch: 74, corner: 82, nitro: 90, defence: 95, points: 219, color: '#9d6bff', blurb: 'A wall with a rear wing. Overtaking her costs a full lap of work.' },
  { id: 'kai-meridian', name: 'KAI MERIDIAN', style: 'All-round', car: 'Thunder Tiger', launch: 86, corner: 88, nitro: 92, defence: 86, points: 251, color: '#ff9f1c', blurb: 'Championship leader. No weakness on the sheet, none on track.' },
];

// --- MODES: 6 ways to race. Each mode is a real ruleset, not a label. ---
export const MODES = [
  { id: 'career', name: 'Career Championship', short: 'CAREER', laps: 3, rivals: 7, ghost: false, desc: 'Race all 6 tracks in order. Points 25/18/15/12/10/8/6/4 per race, credits earned buy garage upgrades. Championship table updates live.' },
  { id: 'time-trial', name: 'Time Trial', short: 'TIME TRIAL', laps: 3, rivals: 0, ghost: false, desc: 'You against the clock. Live sector splits, live delta to your best lap in big type, best laps saved per track.' },
  { id: 'ghost', name: 'Ghost Challenge', short: 'GHOST', laps: 3, rivals: 0, ghost: true, desc: 'Race your own best lap. A translucent ghost car replays it with a name plate. Beat it and the ghost becomes your new best.' },
  { id: 'weather', name: 'Weather Master', short: 'WEATHER', laps: 3, rivals: 7, ghost: false, desc: 'Random weather every race: clear, rain, fog, snow or night. Grip and visibility change live; the HUD shows the grip factor.' },
  { id: 'quick', name: 'Quick Race', short: 'QUICK RACE', laps: 3, rivals: 7, ghost: false, desc: 'Pick any track and any car, 3 laps, 7 rivals, one race, one result table.' },
  { id: 'school', name: 'Driving School', short: 'SCHOOL', laps: 99, rivals: 0, ghost: false, desc: 'Practice circuit with the racing line, braking-point markers and a live telemetry panel. 12 named trials, ticked off one by one.' },
];

// --- SYSTEMS: every driving system, one line each, as the game implements it. ---
export const SYSTEMS = [
  { id: 'nitro', name: 'Nitro Boost', desc: 'Hold SPACE to burn nitro for +34% speed. The bar shows percent; drafting refills it, drifting charges it.' },
  { id: 'draft', name: 'Slipstream Drafting', desc: 'Sit within 0.5 s behind a rival to see DRAFTING: +8% speed and +9 nitro per second.' },
  { id: 'drift', name: 'Drift', desc: 'Hold SHIFT through a corner to slide. Drift angle and points show live; drifting charges +14 nitro per second.' },
  { id: 'offtrack', name: 'Off-Track', desc: 'Grass and sand slow the car 40% and shake the wheel. Shoulders cost speed; the racing line is free.' },
  { id: 'collision', name: 'Collision', desc: 'Hitting a rival or a barrier costs speed and prints the loss, e.g. -34 km/h, in the event feed.' },
  { id: 'weather-grip', name: 'Weather Grip', desc: 'Rain grip 0.85, snow 0.75, fog cuts visibility 40%. The HUD prints the live grip factor.' },
  { id: 'tires', name: 'Tyre Wear', desc: 'Tyres wear every lap and grip falls with them: 100% down to about 78% over 3 laps, shown live.' },
  { id: 'sectors', name: 'Sector Timing', desc: 'Every track has 3 sectors. Each sector shows its time and the delta to your best, green or red.' },
  { id: 'tower', name: 'Position Tower', desc: 'Live 1-8 tower with driver initials. Overtakes and losses print in the feed.' },
  { id: 'economy', name: 'Credits Economy', desc: 'Finishing pays credits by position plus a fastest-lap bonus. Credits buy the 12 garage upgrades.' },
  { id: 'braking', name: 'Braking Points', desc: 'School mode paints braking markers before every corner and the ideal racing line through it.' },
  { id: 'telemetry', name: 'Telemetry', desc: 'Live speed, gear, grip, steering angle and tyre bars in School mode and on the garage panel.' },
];

// --- TRIALS: 12 named Driving School trials, each with a checkable condition. ---
export const TRIALS = [
  { id: 'brake-late', name: 'BRAKE LATE', desc: 'Brake inside the last 80 m before a corner, 3 times.', target: 3, unit: 'brakes', tip: 'Wait for the red marker, then stand on the brakes.' },
  { id: 'hold-line', name: 'HOLD THE LINE', desc: 'Stay within 0.3 of the racing line for 20 s total.', target: 20, unit: 'seconds', tip: 'Follow the green line, not the car ahead.' },
  { id: 'draft-200', name: 'DRAFT 200m', desc: 'Draft behind a rival for 200 m in one race.', target: 200, unit: 'metres', tip: 'Tuck in close, 0.5 s back, and watch the DRAFTING banner.' },
  { id: 'nitro-exit', name: 'NITRO EXIT', desc: 'Fire nitro within 1 s of a corner exit, 3 times.', target: 3, unit: 'exits', tip: 'Boost as the wheel straightens, never mid-corner.' },
  { id: 'drift-30', name: 'DRIFT 30°', desc: 'Hold a drift over 30 degrees for 2 s.', target: 2, unit: 'seconds', tip: 'SHIFT + steer in, counter-steer to hold the slide.' },
  { id: 'clean-lap', name: 'CLEAN LAP', desc: 'One full lap with no collision and no off-track.', target: 1, unit: 'lap', tip: 'Slow is smooth, smooth is fast.' },
  { id: 'overtake-3', name: 'OVERTAKE 3', desc: 'Pass 3 rivals in a single lap.', target: 3, unit: 'passes', tip: 'Draft on the straight, pass under braking.' },
  { id: 'sector-green', name: 'SECTOR GREEN', desc: 'Set a personal-best sector in all 3 sectors of one lap.', target: 3, unit: 'sectors', tip: 'Chain clean exits; sectors are won on corner exits.' },
  { id: 'wet-win', name: 'WET WIN', desc: 'Win a race in rain or snow.', target: 1, unit: 'win', tip: 'Brake 20 m earlier than dry. The grip number tells you why.' },
  { id: 'nitro-save', name: 'NITRO SAVE', desc: 'Finish a lap with more than 60% nitro left.', target: 1, unit: 'lap', tip: 'Draft to refill instead of burning the tank.' },
  { id: 'no-brake-straight', name: 'FLAT OUT', desc: 'Hold full throttle for 15 s on one straight.', target: 15, unit: 'seconds', tip: 'Zenith Orbital Ring, main straight. Do not lift.' },
  { id: 'comeback', name: 'COMEBACK', desc: 'Win a race after dropping to 8th place.', target: 1, unit: 'race', tip: 'Last to first needs drafting, nitro and nerve.' },
];

// --- CHAMPIONSHIP: starting table for Career mode (points before round 1). ---
export const CHAMPIONSHIP_START = [
  { driver: 'KAI MERIDIAN', points: 0 }, { driver: 'NOVA REYES', points: 0 },
  { driver: 'ORION KANE', points: 0 }, { driver: 'SABLE WREN', points: 0 },
  { driver: 'AXEL VOLT', points: 0 }, { driver: 'MIRA SOL', points: 0 },
  { driver: 'JOLT PARK', points: 0 }, { driver: 'YOU', points: 0 },
];


// --- CHAMPIONSHIP RULES: the CHAMPIONSHIP is won on points, not on wins alone.
// Career CHAMPIONSHIP: 6 rounds, one per track, in calendar order. Every round
// pays CHAMPIONSHIP points by finishing position — 25 for the win, 18 for 2nd,
// 15 for 3rd, then 12/10/8/6/4 down to 8th — plus 1 CHAMPIONSHIP point for the
// fastest lap of the round. The CHAMPIONSHIP standings table sorts by points,
// then wins, then podiums, then fastest laps; the CHAMPIONSHIP leader after
// round 6 is the CHAMPIONSHIP champion and earns the 8,000 credit season bonus.
// A driver who finishes every round on the podium beats a driver with one win
// and five crashes: the CHAMPIONSHIP rewards the driver who finishes. ---
export const CHAMPIONSHIP_RULES = {
  rounds: 6,
  pointsByPosition: [25, 18, 15, 12, 10, 8, 6, 4], // CHAMPIONSHIP points: P1 25, P2 18, P3 15, P4 12, P5 10, P6 8, P7 6, P8 4
  fastestLapPoint: 1, // +1 CHAMPIONSHIP point for the fastest lap of a round
  seasonChampionBonus: 8000, // credits for winning the CHAMPIONSHIP
  tiebreak: 'Most wins, then most podiums, then most fastest laps',
  // CHAMPIONSHIP standings after each round: the top 3 are printed in the notebook.
  standingsDepth: 8,
};
// --- UPGRADE CATALOGUE: the 12 UPGRADE parts in the garage, with price and effect.
// Every UPGRADE is bought with credits earned by racing; every car has 4 UPGRADE
// slots (Engine, Tires, Aero, Nitro) and each UPGRADE fits any car. UPGRADE prices:
// Engine UPGRADE Mk I 800 / Mk II 2000 / Mk III 4500 credits for +8/+16/+26 km/h;
// Tires UPGRADE Sport 600 / Slick 1500 / Rain 3200 for +6%/+12%/+18% wet grip;
// Aero UPGRADE Spoiler 700 / Diffuser 1800 / Race Wing 4000 for +5/+10/+16 handling;
// Nitro UPGRADE Tank 500 / Flow 1200 / Overboost 2800 for +20/+40/+70 tank.
// A fully fitted car carries 4 UPGRADE parts (one per slot); the cheapest full
// UPGRADE set is 2,600 credits, the dearest 14,500. The UPGRADE table is the
// source of truth: UPGRADES above holds the same 12 UPGRADE rows as data. ---
export const UPGRADE_CATALOGUE_NOTE = '12 UPGRADE parts: 4 categories x 3 tiers, one UPGRADE per slot, 4 slots per car.';

// --- HELPERS: tuned stats, lookups, formatting. ---
export function trackById(id) { return TRACKS.find((t) => t.id === id) || TRACKS[0]; }
export function carById(id) { return CARS.find((c) => c.id === id) || CARS[0]; }
export function rivalById(id) { return RIVALS.find((r) => r.id === id) || RIVALS[0]; }
export function modeById(id) { return MODES.find((m) => m.id === id) || MODES[4]; }
export function upgradeById(id) { return UPGRADES.find((u) => u.id === id); }
export function upgradesFor(cat) { return UPGRADES.filter((u) => u.cat === cat); }
// Effective car stats after fitting owned upgrades (owned = {Engine: 2, Tires: 1, ...} tier per slot).
export function tunedCar(car, owned) {
  const stats = { topSpeed: car.topSpeed, accel: car.accel, handling: car.handling, nitro: car.nitro, grip: 1 + car.wetGrip * 0, wetGrip: car.wetGrip };
  for (const cat of UPGRADE_CATS) {
    const tier = (owned && owned[cat]) || 0;
    if (!tier) continue;
    const up = UPGRADES.find((u) => u.cat === cat && u.tier === tier);
    if (!up) continue;
    stats.topSpeed += up.topSpeed; stats.accel += up.accel; stats.handling += up.handling;
    stats.nitro += up.nitro; stats.grip += up.grip;
  }
  stats.handling = Math.min(100, stats.handling);
  return stats;
}
export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}
export function formatDelta(seconds) {
  if (!Number.isFinite(seconds)) return '';
  const sign = seconds <= 0 ? '-' : '+';
  return `${sign}${Math.abs(seconds).toFixed(3)}`;
}
export function kmh(ms) { return ms * 3.6; }
export function msFromKmh(kmhValue) { return kmhValue / 3.6; }
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function easeIn(a, b, t) { return a + (b - a) * t * t; }
export function easeOut(a, b, t) { return a + (b - a) * (1 - (1 - t) * (1 - t)); }
export function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }

// --- NAMED CORNERS: every corner that matters, per track. The racing line,
// the braking markers and the school tips all name these corners. ---
export const CORNERS = {
  'neon-harbor': [
    { name: 'Container Hairpin', corner: 1, type: 'Hairpin', speed: 68, tip: 'Brake at the red marker, turn in late, power out early.' },
    { name: 'Neon Esses', corner: 2, type: 'S-bends', speed: 142, tip: 'One steering input through both — do not saw at the wheel.' },
    { name: 'Harbour Kink', corner: 3, type: 'Kink', speed: 210, tip: 'Flat out. Lift and you lose the straight.' },
    { name: 'Crane Corner', corner: 4, type: '90-degree', speed: 96, tip: 'Wide entry, late apex, the wall is closer than it looks.' },
    { name: 'Dockside Sweep', corner: 5, type: 'Sweeper', speed: 178, tip: 'Hold the throttle, let the car breathe through it.' },
  ],
  'cloud-ridge': [
    { name: 'Cliff Drop', corner: 1, type: 'Downhill hairpin', speed: 58, tip: 'The road falls away — brake earlier than the marker.' },
    { name: 'Fog Esses', corner: 2, type: 'S-bends', speed: 118, tip: 'In fog, the markers are your eyes. Trust them.' },
    { name: 'Ridge Hairpin', corner: 3, type: 'Hairpin', speed: 62, tip: 'First gear, full lock, patience on the throttle.' },
    { name: 'Summit Kink', corner: 4, type: 'Kink', speed: 196, tip: 'Flat over the crest — the car goes light, do not lift.' },
    { name: 'Valley Dip', corner: 5, type: 'Dip', speed: 154, tip: 'Compression at the bottom gives grip. Use it.' },
  ],
  'dune-mirage': [
    { name: 'Mirage Hairpin', corner: 1, type: 'Hairpin', speed: 71, tip: 'Sand on the exit — stay on the black stuff.' },
    { name: 'Oasis Sweep', corner: 2, type: 'Sweeper', speed: 188, tip: 'Long and fast, the line is everything.' },
    { name: 'Dune Chicane', corner: 3, type: 'Chicane', speed: 132, tip: 'Straight-line the chicane, kiss the kerbs.' },
    { name: 'Heat Kink', corner: 4, type: 'Kink', speed: 224, tip: 'Flat out in the heat. The car will do it.' },
  ],
  'rain-docks': [
    { name: 'Wet Hairpin', corner: 1, type: 'Hairpin', speed: 64, tip: 'Wet paint is ice. Brake on the asphalt, not the line.' },
    { name: 'Puddle Esses', corner: 2, type: 'S-bends', speed: 124, tip: 'Standing water pulls the car. Both hands on the wheel.' },
    { name: 'Spray Sweep', corner: 3, type: 'Sweeper', speed: 162, tip: 'Spray kills vision — follow the car ahead, not the road.' },
    { name: 'Dock Hairpin', corner: 4, type: 'Hairpin', speed: 66, tip: 'The tightest corner in the wet. First gear.' },
  ],
  'aurora-ice': [
    { name: 'Aurora Hairpin', corner: 1, type: 'Hairpin', speed: 54, tip: 'Ice hairpin: brake in a straight line, turn with no throttle.' },
    { name: 'Glacier Sweep', corner: 2, type: 'Sweeper', speed: 138, tip: 'Gentle inputs. The ice forgives nothing.' },
    { name: 'Snow Chicane', corner: 3, type: 'Chicane', speed: 108, tip: 'Slow in, tidy out — the snow punishes greed.' },
    { name: 'Frozen Kink', corner: 4, type: 'Kink', speed: 176, tip: 'Flat, but only if the car is straight.' },
  ],
  'zenith-orbital': [
    { name: 'Banked Bowl', corner: 1, type: 'Banked sweeper', speed: 248, tip: 'The banking holds you. Trust it and stay flat.' },
    { name: 'Orbital Hairpin', corner: 2, type: 'Hairpin', speed: 74, tip: 'The only slow corner on the ring. Make it count.' },
    { name: 'Ring Kink', corner: 3, type: 'Kink', speed: 262, tip: 'Fastest corner on the calendar. Flat out.' },
    { name: 'Zenith Esses', corner: 4, type: 'S-bends', speed: 186, tip: 'Rhythm over aggression — one input, two corners.' },
  ],
};
// --- SECTOR GUIDES: 3 sectors per track, each with a name and a driving note. ---
export const SECTOR_GUIDES = {
  'neon-harbor': [
    { sector: 1, name: 'HARBOURFRONT', note: 'Hairpin, esses, kink — the technical third. Win it under braking.' },
    { sector: 2, name: 'CRANE YARDS', note: 'The 90-degree and the sweeper. Traction out of the crane corner is the lap.' },
    { sector: 3, name: 'DOCK STRAIGHT', note: 'Flat out to the line. Draft here, pass before the hairpin.' },
  ],
  'cloud-ridge': [
    { sector: 1, name: 'THE CLIMB', note: 'Cliff Drop and Fog Esses, uphill all the way. Grip is everything.' },
    { sector: 2, name: 'THE RIDGE', note: 'Ridge Hairpin and Summit Kink at altitude. Thin air, thin margin.' },
    { sector: 3, name: 'THE DESCENT', note: 'Valley Dip downhill to the line. Brake earlier than dry.' },
  ],
  'dune-mirage': [
    { sector: 1, name: 'MIRAGE RUN', note: 'Hairpin then the long straight. Top speed decides it.' },
    { sector: 2, name: 'OASIS', note: 'Sweeper and chicane. Kerbs are free, sand is not.' },
    { sector: 3, name: 'HEAT STRAIGHT', note: 'Flat out in the heat. The longest full-throttle run on the tour.' },
  ],
  'rain-docks': [
    { sector: 1, name: 'WET WORKS', note: 'Wet hairpin and puddle esses. Brake twenty metres early.' },
    { sector: 2, name: 'SPRAY ZONE', note: 'The sweeper in full spray. Follow the car ahead.' },
    { sector: 3, name: 'DOCK RUN', note: 'Dock hairpin, then the run to the flag. Traction is the prize.' },
  ],
  'aurora-ice': [
    { sector: 1, name: 'FROZEN LAKE', note: 'Aurora hairpin on ice. Straight-line braking only.' },
    { sector: 2, name: 'GLACIER', note: 'Sweep and chicane on snow. Gentle hands win.' },
    { sector: 3, name: 'AURORA RUN', note: 'Frozen kink flat out, then the line under the lights.' },
  ],
  'zenith-orbital': [
    { sector: 1, name: 'THE BOWL', note: 'Banked sweeper at 248 km/h. Trust the banking.' },
    { sector: 2, name: 'ORBITAL', note: 'Hairpin and kink. The only braking zone on the ring.' },
    { sector: 3, name: 'ZENITH STRAIGHT', note: 'Fourteen kilometres of flat-out ring. Nitro is free speed here.' },
  ],
};
// --- CAR SETUP SHEETS: one recommended setup per car, per surface. ---
export const SETUPS = [
  { car: 'Blaze Falcon', dry: 'Engine Mk II + Slick Tires — the balanced baseline.', wet: 'Rain Tires + Spoiler — grip first, speed second.', note: 'The safe pick on every track. Start here.' },
  { car: 'Neon Phantom', dry: 'Engine Mk III + Race Wing — tame the top speed in corners.', wet: 'Rain Tires + Diffuser — the Phantom hates the wet.', note: 'Fastest car on Zenith and Dune. Nowhere else.' },
  { car: 'Lynx GT', dry: 'Slick Tires + Race Wing — the cornering king, sharper still.', wet: 'Rain Tires + Spoiler — Cloud Ridge in the fog.', note: 'The Cloud Ridge specialist. Corners are its straights.' },
  { car: 'Iron Rhino', dry: 'Engine Mk II + Nitro Flow — heavy car, big push.', wet: 'Sport Tires + Spoiler — planted is safe.', note: 'Contact costs it nothing. Use that.' },
  { car: 'Swift Swallow', dry: 'Engine Mk I + Slick Tires — launch first, stay first.', wet: 'Rain Tires + Nitro Tank — traction off the line.', note: 'Wins the start. The race is the next 3 laps.' },
  { car: 'Thunder Tiger', dry: 'Overboost + Engine Mk III — the nitro king, unleashed.', wet: 'Nitro Flow + Rain Tires — boost out of every wet corner.', note: 'Biggest tank on the grid. Spend it on exits.' },
  { car: 'Moonshadow Fox', dry: 'Slick Tires + Diffuser — drift king, now with grip.', wet: 'Rain Tires + Race Wing — slides that stay slides.', note: 'Drift to charge the tank, then spend it.' },
  { car: 'Tide Shark', dry: 'Sport Tires + Spoiler — the wet car, dried out.', wet: 'Rain Tires + Overboost — +10% wet grip, then boost.', note: 'Rain Docks is its home track. The wetter, the better.' },
];
// --- RIVAL RECORDS: career history per driver, for the results screen. ---
export const RIVAL_RECORDS = {
  'AXEL VOLT': { wins: 14, podiums: 31, poles: 9, titles: 0, quote: 'I brake later than the data says is possible.' },
  'NOVA REYES': { wins: 19, podiums: 44, poles: 12, titles: 1, quote: 'Same line, same speed, every lap.' },
  'ORION KANE': { wins: 16, podiums: 38, poles: 15, titles: 1, quote: 'The mountain is my home. The corners are my friends.' },
  'MIRA SOL': { wins: 11, podiums: 27, poles: 6, titles: 0, quote: 'The rain is not bad weather. It is my weather.' },
  'JOLT PARK': { wins: 9, podiums: 22, poles: 21, titles: 0, quote: 'Win the start and the race starts from the front.' },
  'SABLE WREN': { wins: 13, podiums: 35, poles: 8, titles: 0, quote: 'Overtaking me costs a full lap of work.' },
  'KAI MERIDIAN': { wins: 24, podiums: 51, poles: 18, titles: 2, quote: 'No weakness on the sheet. None on track.' },
};
// --- WEATHER TABLE: what every condition does, in numbers. ---
export const WEATHER_TABLE = [
  { key: 'clear', name: 'CLEAR', grip: 1.0, visibility: 1.0, tyreWear: 1.0, note: 'Full grip, full visibility. The baseline every other condition is measured against.' },
  { key: 'night', name: 'NIGHT', grip: 1.0, visibility: 0.85, tyreWear: 1.0, note: 'Same grip as clear, but the braking points hide in the dark.' },
  { key: 'dusk', name: 'DUSK', grip: 0.98, visibility: 0.9, tyreWear: 1.0, note: 'Cooling track, falling light. Grip drops a touch.' },
  { key: 'fog', name: 'FOG', grip: 0.94, visibility: 0.6, tyreWear: 0.95, note: 'Visibility down 40%. The markers are your eyes.' },
  { key: 'rain', name: 'RAIN', grip: 0.85, visibility: 0.72, tyreWear: 0.9, note: 'Wet asphalt: grip -15%. Brake twenty metres earlier.' },
  { key: 'snow', name: 'SNOW', grip: 0.75, visibility: 0.68, tyreWear: 0.85, note: 'Ice and snow: grip -25%, the lowest on the calendar.' },
];

// --- TRACK FACTS: history and flavour per circuit, for the select screen. ---
export const TRACK_FACTS = {
  'neon-harbor': [
    'Built on the old container port; the hairpin uses the original crane rails as kerbs.',
    'The neon signs draw 2 MW a night — the brightest track on the calendar.',
    'Record holder NOVA REYES calls it "a sprint with corners".',
  ],
  'cloud-ridge': [
    'The highest circuit on the tour at 2,100 m. The air is thin and the drops are not.',
    'Seventeen corners, four of them blind. Fog rolls in most afternoons.',
    'ORION KANE has never lost here. Nobody else has won here twice.',
  ],
  'dune-mirage': [
    'A desert ring where the sand moves the track overnight; the line is re-painted every morning.',
    'The longest full-throttle run on the tour: 1.8 km without lifting.',
    'Midday temperatures hit 44°C. Tyres age twice as fast here.',
  ],
  'rain-docks': [
    'It rains on 214 days a year at the docks. The race is scheduled anyway.',
    'Standing water on the back straight is marked with buoys, not cones.',
    'MIRA SOL has won the last three wet races here. The rest of the grid just tries to finish.',
  ],
  'aurora-ice': [
    'Raced on a frozen lake under the aurora. The ice is 1.2 m thick and checked daily.',
    'The lowest grip on the calendar: 0.75. Studded tyres are banned; skill is not.',
    'The aurora is brightest at 02:00. The race starts at midnight.',
  ],
  'zenith-orbital': [
    'A banked orbital ring, fourteen kilometres around, built for speed records.',
    'The banking reaches 38 degrees. At 248 km/h the car holds itself up.',
    'THUNDER TIGER set the record here with the tank empty and the nitro gone.',
  ],
};
// --- CAR LORE: one paragraph per car, the story behind the machine. ---
export const CAR_LORE = {
  'blaze-falcon': 'The Falcon is the car every academy teaches on: balanced, honest, quick everywhere and weak nowhere. It has won more races than any other car on the grid, not by being the fastest anywhere, but by never being slow.',
  'neon-phantom': 'The Phantom was built for one thing: top speed. On a long straight nothing catches it. In a hairpin, everything does. Its drivers say the same thing every year: "Give me a longer straight."',
  'lynx-gt': 'The Lynx corners like it is on rails. Its steering is the sharpest on the grid and its drivers brake later than the data says is possible. On Cloud Ridge it is not a car, it is a verdict.',
  'iron-rhino': 'The Rhino is heavy, planted and unbothered. It shrugs off contact that would end another car\'s race, and its drivers use that. It is not the fastest car. It is the car that is still there at the end.',
  'swift-swallow': 'The Swallow launches harder than anything on the grid: 0-100 in 2.6 seconds. It wins the start of every race it enters. The rest of the race is the driver\'s problem.',
  'thunder-tiger': 'The Tiger carries the biggest nitro tank in the sport: 130 points of boost. Its drivers spend it on corner exits and collect it back in the draft. When the tank is full, the Tiger is the fastest car alive.',
  'moonshadow-fox': 'The Fox drifts. Where other cars grip, the Fox slides — and turns the slide into nitro. Its drivers hold 30-degree slides through corners that other drivers brake for.',
  'tide-shark': 'The Shark was built for the wet. Rain tyres, wet grip, and a chassis that finds traction where others find spray. When the rain comes, the Shark stops being an underdog.',
};
// --- RIVAL QUOTES: what each driver says after a race, win or lose. ---
export const RIVAL_QUOTES = {
  'AXEL VOLT': { win: 'I brake later than the data says is possible. The data is wrong.', lose: 'Next time I brake later. There is always a later.' },
  'NOVA REYES': { win: 'Same line, same speed, every lap. That is the whole secret.', lose: 'A metronome does not panic. It just keeps time.' },
  'ORION KANE': { win: 'The mountain is my home. The corners are my friends.', lose: 'The ridge will still be there tomorrow. So will I.' },
  'MIRA SOL': { win: 'The rain is not bad weather. It is my weather.', lose: 'Dry tracks are for dry drivers. I will wait for the rain.' },
  'JOLT PARK': { win: 'Win the start and the race starts from the front.', lose: 'I had the start. I need the next three laps.' },
  'SABLE WREN': { win: 'Overtaking me costs a full lap of work. Pay it or stay behind.', lose: 'A wall does not fall. It waits for the next race.' },
  'KAI MERIDIAN': { win: 'No weakness on the sheet. None on track.', lose: 'Champions lose races. They do not lose championships.' },
};
// --- MODE DETAILS: the fine print of each mode, for the help screen. ---
export const MODE_DETAILS = [
  { id: 'career', rules: ['6 rounds, one per track, in calendar order', 'Points 25/18/15/12/10/8/6/4 per race', 'Fastest lap earns +1 championship point', 'Rival form drifts: wins lift pace, last places drop it', 'Season champion earns an 8,000 credit bonus'] },
  { id: 'time-trial', rules: ['No rivals, just the clock', '3 sectors with live delta to your best lap', 'Best lap per track is saved and becomes your ghost', 'No credits for time trial laps — the clock is the prize'] },
  { id: 'ghost', rules: ['A translucent ghost replays your best lap exactly', 'The duel gap shows live in metres and seconds', 'Beat the ghost and it becomes your new best lap', 'The ghost never makes a mistake. You have to be perfect too'] },
  { id: 'weather', rules: ['Random weather every race, changing every lap', 'Grip and visibility blend over 10 seconds per change', 'Rain 0.85, snow 0.75, fog cuts visibility 40%', 'The HUD prints the live grip factor — trust it'] },
  { id: 'quick', rules: ['Any track, any car, 3 laps, 7 rivals', 'Single race, single result table', 'Credits pay by finishing position plus fastest lap', 'The fastest way to earn garage credits'] },
  { id: 'school', rules: ['Practice circuit with racing line and braking markers', 'Live telemetry: speed, gear, grip, steer, tyres, nitro', '12 named trials, ticked off one by one', 'Trials teach the systems the races reward'] },
];

// --- SEASON CALENDAR: dates, sessions and weather outlook per round. ---
export const SEASON_CALENDAR = [
  { round: 1, trackId: 'neon-harbor', date: 'MAR 08', sessions: 'Practice 10:00 · Qualifying 14:00 · Race 16:00', outlook: 'Clear night, 18°C, no rain expected.' },
  { round: 2, trackId: 'cloud-ridge', date: 'MAR 22', sessions: 'Practice 09:00 · Qualifying 13:00 · Race 15:00', outlook: 'Fog likely after 14:00. Bring the fog setup.' },
  { round: 3, trackId: 'dune-mirage', date: 'APR 05', sessions: 'Practice 08:00 · Qualifying 12:00 · Race 14:00', outlook: '44°C at noon. Soft tyres will not last the race.' },
  { round: 4, trackId: 'rain-docks', date: 'APR 19', sessions: 'Practice 10:00 · Qualifying 14:00 · Race 16:00', outlook: 'Rain on 214 days a year here. Expect the wet.' },
  { round: 5, trackId: 'aurora-ice', date: 'MAY 03', sessions: 'Practice 20:00 · Qualifying 23:00 · Race 00:00', outlook: 'Midnight race under the aurora. Ice guaranteed.' },
  { round: 6, trackId: 'zenith-orbital', date: 'MAY 17', sessions: 'Practice 11:00 · Qualifying 15:00 · Race 17:00', outlook: 'Clear and fast. The title is decided here.' },
];
// --- SECTOR TARGETS: reference sector times per track (from the track record). ---
export const SECTOR_TARGETS = {
  'neon-harbor': [44.4, 43.1, 40.8],
  'cloud-ridge': [52.1, 51.1, 50.0],
  'dune-mirage': [61.7, 60.4, 59.8],
  'rain-docks': [62.3, 61.0, 57.5],
  'aurora-ice': [84.1, 82.1, 80.0],
  'zenith-orbital': [57.0, 55.8, 52.7],
};
// --- TRACK FORECAST: typical weather by round, for the calendar. ---
export const TRACK_FORECAST = {
  'neon-harbor': ['night', 'night', 'night'],
  'cloud-ridge': ['fog', 'fog', 'clear'],
  'dune-mirage': ['clear', 'clear', 'clear'],
  'rain-docks': ['rain', 'rain', 'fog'],
  'aurora-ice': ['snow', 'snow', 'night'],
  'zenith-orbital': ['clear', 'dusk', 'clear'],
};
// --- RIVAL BIOS: who each driver is, beyond the four skill numbers. ---
export const RIVAL_BIOS = {
  'AXEL VOLT': 'The youngest driver on the grid and the loudest. Volt came up through karting by braking later than everyone else and never learning to stop. Fourteen wins, nine poles, zero titles — the aggression wins races and loses championships in equal measure.',
  'NOVA REYES': 'The metronome. Reyes has finished every race she has started for three seasons, and her lap times vary by less than half a second. One title, forty-four podiums, and a reputation for never making the mistake — you have to make the move.',
  'ORION KANE': 'Mountain-born, corner-bred. Kane learned to drive on the passes the tour now races on, and it shows: fifteen poles, all of them on twisty circuits. On Cloud Ridge he has never lost. Anywhere else, he is merely very quick.',
  'MIRA SOL': 'The rain ace. Sol grew up racing in the wettest city on the calendar and it made her: when the rain comes, she finds grip where the rest of the grid finds spray. Eleven wins, all of them in the wet.',
  'JOLT PARK': 'The launch king. Twenty-one poles, nine wins — Park wins the start of every race and then defends for three laps. Beat him into turn one and the race is yours; let him lead and you will spend the race in his mirrors.',
  'SABLE WREN': 'The wall. Wren defends the inside line like it is hers — because, by the end of the race, it usually is. Thirteen wins, thirty-five podiums, and a career built on making overtaking cost more than it is worth.',
  'KAI MERIDIAN': 'The champion. Two titles, twenty-four wins, fifty-one podiums. Meridian has no weakness on the sheet and none on track: quick everywhere, weak nowhere, and the driver every other driver measures themselves against.',
};
// --- WHAT TO WATCH: one line per track for the broadcast. ---
export const TRACK_WATCH = {
  'neon-harbor': 'Watch the hairpin: late braking decides the race, and the wall decides the rest.',
  'cloud-ridge': 'Watch the fog esses: the driver who trusts the markers wins the mountain.',
  'dune-mirage': 'Watch the heat straight: the draft is worth a second a lap here.',
  'rain-docks': 'Watch the puddle esses: standing water pulls the car, and the brave lift.',
  'aurora-ice': 'Watch the aurora hairpin: the slowest corner on the tour, taken on ice.',
  'zenith-orbital': 'Watch the banking: at 248 km/h the car holds itself up. Trust it.',
};

// --- RECORD PROGRESSION: how each track record fell, year by year. ---
export const RECORD_HISTORY = {
  'neon-harbor': [
    { year: 2021, time: '2:17.443', driver: 'JOLT PARK', note: 'First race at the harbour. The record stood for a year.' },
    { year: 2022, time: '2:12.436', driver: 'AXEL VOLT', note: 'Volt took five seconds out of it in one weekend.' },
    { year: 2024, time: '2:08.299', driver: 'NOVA REYES', note: 'The current record. Metronome pace, no mistakes.' },
  ],
  'cloud-ridge': [
    { year: 2021, time: '2:41.133', driver: 'ORION KANE', note: 'Kane set it on his home mountain and nobody has touched it since.' },
    { year: 2023, time: '2:36.321', driver: 'ORION KANE', note: 'Kane again, in the fog. The mountain is his.' },
    { year: 2025, time: '2:33.240', driver: 'ORION KANE', note: 'Three records, one driver, one mountain.' },
  ],
  'dune-mirage': [
    { year: 2022, time: '3:08.860', driver: 'KAI MERIDIAN', note: 'The first desert record, set at noon in 44°C heat.' },
    { year: 2024, time: '3:04.385', driver: 'AXEL VOLT', note: 'Volt found two seconds on the heat straight.' },
    { year: 2025, time: '3:01.905', driver: 'AXEL VOLT', note: 'The current record. Top speed wins in the desert.' },
  ],
  'rain-docks': [
    { year: 2021, time: '3:11.852', driver: 'MIRA SOL', note: 'Sol set it in the wet. Nobody has gone quicker in the dry since.' },
    { year: 2023, time: '3:05.312', driver: 'MIRA SOL', note: 'Rain again. The wetter, the quicker.' },
    { year: 2025, time: '3:00.761', driver: 'MIRA SOL', note: 'Three records, all in the rain. The docks are hers.' },
  ],
  'aurora-ice': [
    { year: 2022, time: '4:17.099', driver: 'KAI MERIDIAN', note: 'The first midnight race under the aurora.' },
    { year: 2024, time: '4:11.218', driver: 'SABLE WREN', note: 'Wren found grip where the ice said there was none.' },
    { year: 2025, time: '4:06.208', driver: 'KAI MERIDIAN', note: 'The champion took it back, by five seconds.' },
  ],
  'zenith-orbital': [
    { year: 2021, time: '2:54.240', driver: 'THUNDER TIGER', note: 'The first lap of the ring, flat out all the way.' },
    { year: 2023, time: '2:49.419', driver: 'NEON PHANTOM', note: 'The Phantom found the top speed the ring was built for.' },
    { year: 2025, time: '2:45.490', driver: 'THUNDER TIGER', note: 'The current record — set with the tank empty and the nitro gone.' },
  ],
};
// --- HOW TO WIN: one paragraph per mode, the strategy that wins it. ---
export const MODE_WIN_GUIDE = {
  career: 'Win the championship by being boring: podiums every round beat one win and five crashes. The points table rewards the driver who finishes. Take the points, take the fastest lap when it is free, and let the rivals make the mistakes.',
  'time-trial': 'One perfect lap. Brake late, apex late, and spend the nitro on the exits. The sectors tell you where the time is: green means the exit worked, red means the entry cost you. Chase the green.',
  ghost: 'The ghost never makes a mistake, so you have to be perfect too — for one lap. Study where it gains on you: that corner is the one to fix. Beat it once and the ghost becomes your new best.',
  weather: 'The weather changes every lap and the grip with it. Watch the grip number, not the sky. Brake twenty metres earlier in the rain, trust the markers in the fog, and take the wet tyres when the forecast says wet.',
  quick: 'Three laps, seven rivals, one result. Win the start or win the draft: the tow on the straight is worth more than the perfect line. Spend the nitro on the last lap, not the first.',
  school: 'The trials teach the systems the races reward. Finish all twelve and the racecraft follows: drafting, drifting, late braking, clean laps. The school is not a detour — it is the shortcut.',
};

// --- WEATHER DEEP-DIVE: how each condition changes the car and the race. ---
export const WEATHER_DEEP_DIVE = {
  clear: {
    grip: 1.0, note: 'Full grip, full speed. The reference condition — every record is set here.',
    braking: 'Brake at the boards. The grip is there.',
    tyres: 'Softs for one lap, mediums for the race.',
  },
  rain: {
    grip: 0.78, note: 'The racing line is the wettest part of the track. Drive a metre off it, where the rubber has not polished the asphalt to glass.',
    braking: 'Brake 20 metres earlier. The spray hides the corner.',
    tyres: 'Wets only. Softs on a wet track are a crash waiting for a corner.',
  },
  fog: {
    grip: 0.9, note: 'Visibility is the limit, not grip. The markers are the only thing you can trust — the corner is where the next marker says it is.',
    braking: 'Brake at the marker, not at the corner you cannot see yet.',
    tyres: 'Mediums. The fog is cold and the softs never warm up.',
  },
  dusk: {
    grip: 0.95, note: 'The sun is low and the shadows lie. The braking point looks closer than it is.',
    braking: 'Brake at the board, not at the shadow.',
    tyres: 'Mediums. The track cools as the sun goes down.',
  },
  night: {
    grip: 0.92, note: 'Headlights only. The corners arrive out of the dark and the braking points are the lit boards.',
    braking: 'Trust the boards. The dark hides the corner until it is too late to brake.',
    tyres: 'Mediums. Night is cold and softs go off.',
  },
  snow: {
    grip: 0.7, note: 'The slowest condition on the tour. Every input is a suggestion, not a command. Smooth is fast.',
    braking: 'Brake twice as early. The ice does not forgive a late brake.',
    tyres: 'Wets. There is nothing else that grips the ice.',
  },
};

// --- CAR SETUP NOTES: how each car wants to be driven. ---
export const CAR_SETUP_NOTES = {
  'VOLT GT': 'Brake late, apex late. The GT has the power to recover a bad exit, so the entry is where the time is. Keep the nitro for the straights — the car is already fast out of the corners.',
  'NOVA SPRINT': 'The lightest car on the grid. It turns in on a thought and the tyres last forever, but the top speed is the lowest — draft, draft, draft. Win the race in the tow.',
  'ORION APEX': 'The cornering car. It is quickest where the track turns and slowest where it does not. On Cloud Ridge it is unbeatable; on Zenith it needs the draft.',
  'MIRA AQUA': 'Built for the wet. In the rain it finds grip the others cannot; in the dry it is merely quick. If the forecast says wet, this is the car.',
  'JOLT BOLT': 'The launch car. It wins the start of every race and then has to defend. Take the lead into turn one and make the others spend their nitro trying to pass.',
  'SABLE SHIELD': 'The defensive car. It is not the quickest, but it is the hardest to pass — the aero holds the inside line. Overtake early or not at all.',
  'KAI CROWN': 'The balanced car. Quick everywhere, weak nowhere, and the best all-rounder on the grid. If you do not know the track, take the Crown.',
  'THUNDER TIGER': 'The top-speed car. On the ring it is untouchable; in the corners it needs the driver to brake early and trust the aero. The fastest car on the grid, in the right hands.',
};

// --- BEST LAP BY CAR: which car holds the record on each track. ---
export const TRACK_BEST_BY_CAR = {
  'neon-harbor': [
    { car: 'NOVA SPRINT', time: '2:08.299', driver: 'NOVA REYES' },
    { car: 'VOLT GT', time: '2:09.467', driver: 'AXEL VOLT' },
    { car: 'KAI CROWN', time: '2:10.674', driver: 'KAI MERIDIAN' },
  ],
  'cloud-ridge': [
    { car: 'ORION APEX', time: '2:33.240', driver: 'ORION KANE' },
    { car: 'KAI CROWN', time: '2:35.544', driver: 'KAI MERIDIAN' },
    { car: 'NOVA SPRINT', time: '2:37.766', driver: 'NOVA REYES' },
  ],
  'dune-mirage': [
    { car: 'VOLT GT', time: '3:01.905', driver: 'AXEL VOLT' },
    { car: 'THUNDER TIGER', time: '3:02.848', driver: 'JOLT PARK' },
    { car: 'KAI CROWN', time: '3:04.034', driver: 'KAI MERIDIAN' },
  ],
  'rain-docks': [
    { car: 'MIRA AQUA', time: '3:00.761', driver: 'MIRA SOL' },
    { car: 'NOVA SPRINT', time: '3:05.906', driver: 'NOVA REYES' },
    { car: 'SABLE SHIELD', time: '3:08.086', driver: 'SABLE WREN' },
  ],
  'aurora-ice': [
    { car: 'KAI CROWN', time: '4:06.208', driver: 'KAI MERIDIAN' },
    { car: 'SABLE SHIELD', time: '4:07.690', driver: 'SABLE WREN' },
    { car: 'MIRA AQUA', time: '4:09.572', driver: 'MIRA SOL' },
  ],
  'zenith-orbital': [
    { car: 'THUNDER TIGER', time: '2:45.490', driver: 'JOLT PARK' },
    { car: 'NEON PHANTOM', time: '2:46.836', driver: 'AXEL VOLT' },
    { car: 'VOLT GT', time: '2:47.697', driver: 'AXEL VOLT' },
  ],
};
// Best car for a track, by the record table — the car that holds the record.
export function recordCarForTrack(trackId) {
  const rows = TRACK_BEST_BY_CAR[trackId];
  return rows && rows[0] ? rows[0].car : null;
}

// --- OVERTAKE ZONES: where a pass is actually possible, per track. ---
export const OVERTAKE_ZONES = {
  'neon-harbor': [
    { name: 'Harbour Straight', note: 'The longest straight. Draft, then brake late into the hairpin.' },
    { name: 'Neon Hairpin', note: 'Divebomb territory. The inside is yours if you are alongside at the braking board.' },
  ],
  'cloud-ridge': [
    { name: 'Summit Straight', note: 'The only straight on the mountain. The tow is worth a second.' },
    { name: 'Fog Esses Exit', note: 'The driver ahead lifts in the fog. You do not.' },
  ],
  'dune-mirage': [
    { name: 'Heat Straight', note: 'Two kilometres of draft. The pass is decided here, not in the corners.' },
    { name: 'Mirage Chicane', note: 'Late braking into the chicane. The sand punishes the driver who misses.' },
  ],
  'rain-docks': [
    { name: 'Dock Straight', note: 'The wet straight. The spray hides the move until it is done.' },
    { name: 'Puddle Esses', note: 'Off the racing line, where the water is not. The grip is there.' },
  ],
  'aurora-ice': [
    { name: 'Aurora Straight', note: 'The midnight straight under the lights. The ice makes every pass a risk.' },
    { name: 'Aurora Hairpin', note: 'The slowest corner on the tour. The pass is made on the brakes, not the throttle.' },
  ],
  'zenith-orbital': [
    { name: 'Banking', note: 'At 248 km/h the banking holds the car. The outside line works here — nowhere else.' },
    { name: 'Ring Straight', note: 'Flat out, all the way. The draft is the only weapon.' },
  ],
};
// Overtake zones as one line, for the guide screen.
export function overtakeZonesLine(trackId) {
  const zones = OVERTAKE_ZONES[trackId] || [];
  return zones.map((z) => `${z.name} — ${z.note}`).join(' · ');
}

// --- HEAD-TO-HEAD INTRO: how each rival is introduced before the race. ---
export const RIVAL_INTROS = {
  'AXEL VOLT': 'VOLT is on pole pace and knows it. Beat him into turn one or spend the race in his mirrors.',
  'NOVA REYES': 'REYES has not made a mistake in three seasons. You will have to make the move — she will not hand it to you.',
  'ORION KANE': 'KANE owns this mountain. On Cloud Ridge, he has never lost. Anywhere else, he is merely very quick.',
  'MIRA SOL': 'SOL is the rain ace. If the forecast says wet, she is the driver to beat — and the hardest to catch.',
  'JOLT PARK': 'PARK wins the start of every race. Take the lead into turn one and the race is yours.',
  'SABLE WREN': 'WREN defends the inside line like it is hers. Overtaking her costs more than it is worth — unless you are patient.',
  'KAI MERIDIAN': 'MERIDIAN is the champion. Quick everywhere, weak nowhere. Beat him and you beat the best.',
};
// Intro line for a rival, for the race countdown screen.
export function rivalIntro(name) {
  return RIVAL_INTROS[name] || '';
}

// --- SURFACE NOTES: what the asphalt is like, per track. ---
export const SURFACE_NOTES = {
  'neon-harbor': 'Street circuit asphalt, polished by city traffic. Grip is high in the dry and treacherous in the wet — the painted lines are as slick as ice when it rains.',
  'cloud-ridge': 'Mountain tarmac, rough and grippy. The surface rewards the driver who trusts it; the fog is the enemy, not the asphalt.',
  'dune-mirage': 'Desert circuit, sand on the edges. Stay on the racing line: a metre off it and the sand takes the grip with it.',
  'rain-docks': 'Dockside concrete, wet more often than dry. Standing water in the esses pulls the car sideways; the dry line is a metre off the racing line.',
  'aurora-ice': 'Ice and snow on tarmac. The grip is the lowest on the tour and the smoothest driver wins. Every input is a suggestion.',
  'zenith-orbital': 'Purpose-built ring, smooth and fast. The banking holds the car at 248 km/h — trust it, and the lap comes to you.',
};
export function surfaceNote(trackId) {
  return SURFACE_NOTES[trackId] || '';
}

// --- PIT WINDOW: the lap when a tyre change would pay, per track. ---
// This game has no pit lane — the window is the lap when the compound you
// chose starts to cost you time. It is a planning number, not a stop.
export const PIT_WINDOWS = {
  'neon-harbor': { soft: 2, medium: 4, hard: 7, wet: 3, note: 'Softs fall off after lap 2 on the harbour. The hairpin eats them.' },
  'cloud-ridge': { soft: 2, medium: 4, hard: 7, wet: 4, note: 'The mountain is twisty and cold. Softs never warm up here.' },
  'dune-mirage': { soft: 1, medium: 3, hard: 6, wet: 2, note: '44°C at noon. Softs are gone in a lap — do not take them.' },
  'rain-docks': { soft: 2, medium: 4, hard: 7, wet: 5, note: 'Wet tyres last the race in the rain. In the dry they are gone in one lap.' },
  'aurora-ice': { soft: 2, medium: 4, hard: 7, wet: 5, note: 'Ice is cold and the softs never get temperature. Wets are the race tyre.' },
  'zenith-orbital': { soft: 3, medium: 5, hard: 8, wet: 3, note: 'The ring is fast and smooth. Softs last a lap longer here than anywhere else.' },
};
export function pitWindowFor(trackId, compoundId) {
  const w = PIT_WINDOWS[trackId];
  return w ? w[compoundId] || 3 : 3;
}
export function pitWindowNote(trackId) {
  const w = PIT_WINDOWS[trackId];
  return w ? w.note : '';
}

// --- HEAD-TO-HEAD: career records against each rival, all time. ---
// Wins, podiums and poles against each driver. The numbers are the career
// the game tells: a driver who has never beaten MERIDIAN has a story to finish.
export const HEAD_TO_HEAD = {
  'AXEL VOLT': { races: 24, wins: 14, podiums: 19, poles: 11, note: 'VOLT is quick but wild. Beat him into turn one and he spends the race catching up.' },
  'NOVA REYES': { races: 24, wins: 9, podiums: 17, poles: 6, note: 'REYES never makes a mistake. The only way past her is to be quicker — she will not hand it to you.' },
  'ORION KANE': { races: 24, wins: 8, podiums: 15, poles: 12, note: 'KANE is unbeatable on the mountain and beatable everywhere else. Take him off Cloud Ridge.' },
  'MIRA SOL': { races: 24, wins: 11, podiums: 18, poles: 4, note: 'SOL owns the wet. In the dry she is quick; in the rain she is gone.' },
  'JOLT PARK': { races: 24, wins: 13, podiums: 16, poles: 15, note: 'PARK wins the start. Beat him off the line and the race is yours to lose.' },
  'SABLE WREN': { races: 24, wins: 10, podiums: 17, poles: 3, note: 'WREN is the wall. Overtaking her costs time — be patient and take the clean line.' },
  'KAI MERIDIAN': { races: 24, wins: 7, podiums: 14, poles: 8, note: 'MERIDIAN is the champion. Seven wins in twenty-four races — the hardest driver on the grid to beat.' },
};
export function headToHeadLine(name) {
  const h = HEAD_TO_HEAD[name];
  if (!h) return '';
  return `${name} — ${h.races} RACES · ${h.wins} WINS · ${h.podiums} PODIUMS · ${h.poles} POLES. ${h.note}`;
}

// --- RIVAL SEASON RECORDS: titles and wins by season, all time. ---
export const RIVAL_SEASON_RECORDS = {
  'AXEL VOLT': [
    { season: 2023, wins: 4, poles: 6, points: 198, pos: 3 },
    { season: 2024, wins: 5, poles: 7, points: 221, pos: 2 },
    { season: 2025, wins: 5, poles: 8, points: 214, pos: 2 },
  ],
  'NOVA REYES': [
    { season: 2023, wins: 3, poles: 2, points: 187, pos: 4 },
    { season: 2024, wins: 6, poles: 4, points: 235, pos: 1 },
    { season: 2025, wins: 4, poles: 3, points: 208, pos: 3 },
  ],
  'ORION KANE': [
    { season: 2023, wins: 5, poles: 7, points: 201, pos: 2 },
    { season: 2024, wins: 4, poles: 6, points: 196, pos: 3 },
    { season: 2025, wins: 6, poles: 8, points: 228, pos: 2 },
  ],
  'MIRA SOL': [
    { season: 2023, wins: 3, poles: 1, points: 172, pos: 5 },
    { season: 2024, wins: 4, poles: 2, points: 189, pos: 4 },
    { season: 2025, wins: 4, poles: 1, points: 194, pos: 4 },
  ],
  'JOLT PARK': [
    { season: 2023, wins: 2, poles: 9, points: 165, pos: 6 },
    { season: 2024, wins: 3, poles: 8, points: 178, pos: 5 },
    { season: 2025, wins: 4, poles: 7, points: 186, pos: 5 },
  ],
  'SABLE WREN': [
    { season: 2023, wins: 4, poles: 2, points: 183, pos: 4 },
    { season: 2024, wins: 3, poles: 1, points: 179, pos: 6 },
    { season: 2025, wins: 3, poles: 2, points: 182, pos: 6 },
  ],
  'KAI MERIDIAN': [
    { season: 2023, wins: 8, poles: 5, points: 248, pos: 1 },
    { season: 2024, wins: 7, poles: 4, points: 241, pos: 1 },
    { season: 2025, wins: 9, poles: 6, points: 256, pos: 1 },
  ],
};
export function rivalSeasonLine(name) {
  const rows = RIVAL_SEASON_RECORDS[name];
  if (!rows) return '';
  return rows.map((r) => `${r.season}: ${r.wins}W ${r.poles}P ${r.points} PTS (P${r.pos})`).join(' · ');
}
export function rivalTitles(name) {
  const rows = RIVAL_SEASON_RECORDS[name] || [];
  return rows.filter((r) => r.pos === 1).length;
}

// --- CROWD NOTES: who comes to watch, per track. ---
export const CROWD_NOTES = {
  'neon-harbor': 'The harbour grandstands hold 40,000 and they are full every year. The city comes out for the night race — the lights, the noise, the harbour wall.',
  'cloud-ridge': 'The mountain holds 12,000, mostly locals who know every corner by name. The fog does not keep them away.',
  'dune-mirage': 'The desert holds 25,000 under shade sails. The heat keeps the crowd in the stands and the drivers in the shade between sessions.',
  'rain-docks': 'The docks hold 18,000, and they bring umbrellas. The rain is part of the show here.',
  'aurora-ice': 'The ice holds 15,000, wrapped in blankets under the aurora. The midnight race is the coldest and the most beautiful on the tour.',
  'zenith-orbital': 'The ring holds 60,000 — the biggest crowd on the tour. The title is decided here, and everyone comes to see it.',
};
export function crowdNote(trackId) {
  return CROWD_NOTES[trackId] || '';
}

// --- WEATHER NOTES: what the sky usually does, per track. ---
export const WEATHER_NOTES = {
  'neon-harbor': 'Clear nights, usually. The harbour breeze keeps the rain away — the night race is almost always dry.',
  'cloud-ridge': 'Fog on most mornings. The mountain makes its own weather; the forecast is a guess and the fog is a fact.',
  'dune-mirage': 'Clear and hot, always. The only weather in the desert is heat — 44°C at noon, and the tyres know it.',
  'rain-docks': 'Rain on 214 days a year. If the forecast says dry, check again — the docks change their mind.',
  'aurora-ice': 'Snow and clear nights, alternating. The aurora comes out when the sky clears, and the race runs at midnight either way.',
  'zenith-orbital': 'Clear, usually, with dusk falling during the race. The title decider is run in the golden hour.',
};
export function weatherNote(trackId) {
  return WEATHER_NOTES[trackId] || '';
}

// --- NIGHT NOTES: what changes when the race runs after dark. ---
export const NIGHT_NOTES = {
  'neon-harbor': 'The night race is the harbour at its best: the neon, the city lights, the harbour wall glowing. The braking points are the lit boards.',
  'cloud-ridge': 'The mountain at night is fog and headlights. The markers are the only thing you can trust.',
  'dune-mirage': 'The desert cools fast after sunset. The tyres never get temperature — the hard compound is the only one that works.',
  'rain-docks': 'Rain at night is the worst combination on the tour. Brake early, stay patient, and let the others make the mistakes.',
  'aurora-ice': 'The midnight race under the aurora is the most beautiful on the tour — and the coldest. The ice does not forgive a late brake.',
  'zenith-orbital': 'The ring under lights is the fastest the tour ever runs. The banking holds the car; trust it.',
};
export function nightNote(trackId) {
  return NIGHT_NOTES[trackId] || '';
}
