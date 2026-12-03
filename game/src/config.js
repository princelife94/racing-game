// Apex Rush — Neon Grand Prix. Every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. All speeds are km/h in the
// HUD and metres per second inside the simulation (1 km/h = 1/3.6 m/s).
export const FIELD = { width: 1280, height: 720, horizonY: 300 };
export const STEP = 1 / 60; // fixed simulation step, 60 updates a second
export const SEG_LEN = 100; // one road segment = 100 metres of track
export const ROAD_WIDTH = 2200; // half-width of the road in world units
export const CAM_HEIGHT = 1150; // camera height above the road
export const CAM_DEPTH = 0.84; // camera depth factor (1 / tan(fov/2))
export const DRAW_DISTANCE = 180; // segments drawn ahead of the camera
export const PLAYER_Z = CAM_HEIGHT * CAM_DEPTH; // player sits this far ahead of the camera
export const RUMBLE = 3; // road / shoulder stripe width in world units (x3 for rumble)
export const LANES = 3; // lane markers painted on the road
export const MAX_SPEED_MS = 105; // hard cap, about 378 km/h, no car reaches it stock
export const OFFROAD_LIMIT = 1.35; // |x| beyond this is deep off-track
export const ROAD_LIMIT = 1.0; // |x| beyond this leaves the asphalt
export const NITRO_MAX = 130; // largest nitro tank any car can hold (Thunder Tiger)
export const NITRO_DRAIN = 26; // nitro points burned per second at full boost
export const NITRO_BOOST = 1.34; // speed multiplier while nitro is firing
export const DRAFT_RANGE = 90; // metres: car ahead inside this range gives slipstream
export const DRAFT_TIME = 0.5; // seconds of gap that still counts as drafting
export const DRAFT_SPEED = 1.08; // +8% speed while drafting
export const DRAFT_RECHARGE = 9; // nitro points per second regained while drafting
export const DRIFT_CHARGE = 14; // nitro points per second earned while drifting
export const DRIFT_MIN_SPEED = 55; // km/h below which drift cannot start
export const COLLISION_SLOW = 0.62; // speed kept after hitting a rival car
export const BARRIER_SLOW = 0.55; // speed kept after scraping a barrier
export const TIRE_WEAR_PER_LAP = 7.5; // tyre percent lost per lap (100 -> ~78 over 3 laps)
export const TIRE_GRIP_FLOOR = 0.78; // grip multiplier at 0% tyre
export const SECTORS_PER_TRACK = 3; // every track is split into 3 timed sectors
export const RACE_LAPS = 3; // laps in Quick Race / Career / Weather Master
export const POINTS_TABLE = [25, 18, 15, 12, 10, 8, 6, 4]; // championship points by finish
export const WIN_BONUS = 1200; // credits for a race win
export const FASTEST_LAP_BONUS = 400; // credits for the fastest lap of a race
export const START_CREDITS = 2500; // garage wallet at first boot
export const BEST_KEY = 'apex-rush.best-laps'; // localStorage: best lap per track
export const CREDITS_KEY = 'apex-rush.credits'; // localStorage: garage wallet
export const GARAGE_KEY = 'apex-rush.garage'; // localStorage: owned upgrades per car
export const SCHOOL_KEY = 'apex-rush.trials'; // localStorage: completed school trials
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Segoe UI", system-ui, sans-serif';
export const PALETTE = {
  backdrop: '#070a14', panel: '#0d1226', panel2: '#131a36', line: '#2a3560',
  text: '#eef2ff', muted: '#93a0c8', dim: '#5d6a94', gold: '#ffd23f',
  cyan: '#37e6ff', magenta: '#ff3fa4', green: '#3dff8e', red: '#ff4d5e',
  orange: '#ff9f1c', violet: '#9d6bff', white: '#ffffff', black: '#05070d',
};
export const WEATHER = {
  clear: { key: 'clear', label: 'CLEAR', icon: '☀', grip: 1.0, visibility: 1.0, skyTop: '#0b1030', skyMid: '#274b8f', skyBot: '#ff7a3d', fog: 0 },
  night: { key: 'night', label: 'NIGHT', icon: '☾', grip: 1.0, visibility: 0.85, skyTop: '#02030a', skyMid: '#0a1230', skyBot: '#1b2a55', fog: 0 },
  fog: { key: 'fog', label: 'FOG', icon: '≡', grip: 0.94, visibility: 0.6, skyTop: '#1a2233', skyMid: '#3a4a63', skyBot: '#6b7d99', fog: 0.55 },
  rain: { key: 'rain', label: 'RAIN', icon: '☂', grip: 0.85, visibility: 0.72, skyTop: '#060a18', skyMid: '#16233f', skyBot: '#2c4a6b', fog: 0.35 },
  snow: { key: 'snow', label: 'SNOW', icon: '❄', grip: 0.75, visibility: 0.68, skyTop: '#0a1226', skyMid: '#24344f', skyBot: '#5d7d99', fog: 0.45 },
  dusk: { key: 'dusk', label: 'DUSK', icon: '◐', grip: 0.98, visibility: 0.9, skyTop: '#120a2e', skyMid: '#5b2a6b', skyBot: '#ff6a3d', fog: 0.1 },
};
export const DIFFICULTY_STARS = ['★☆☆', '★★☆', '★★★'];

// --- TUNING NOTES: where the numbers came from, so the next balance pass
// does not have to guess. ---
// DRAFT_SPEED 1.08: the tow is worth about 8 km/h at 250 km/h — enough to
// pass on a straight, not enough to win a race by sitting in it.
// NITRO_BOOST 1.34: a full tank (100 points, 26/s drain) is ~3.8 s of boost,
// worth about 1.5 s a lap on a 60 s lap. That is the whole race, spent well.
// TIRE_WEAR_PER_LAP 7.5: softs (wear 1.6) lose 12% a lap and hit the cliff
// after lap 2; mediums (wear 1.0) last 4 laps; hards (wear 0.6) last 7.
// Rubber-banding: rivals behind the player gain up to +4% pace, rivals ahead
// lose up to 4% — the field stays close without feeling scripted.
// --- LAP TIME REFERENCE: expected lap times, used to check the balance. ---
// A lap is "on pace" if it lands within 3 s of the reference; slower than
// that and the track is too hard or the car is wrong for it.
export const LAP_TIME_REFERENCE = {
  'neon-harbor': { target: 128.3, record: 128.299, par: 134.7 },
  'cloud-ridge': { target: 153.2, record: 153.240, par: 160.9 },
  'dune-mirage': { target: 181.9, record: 181.905, par: 191.0 },
  'rain-docks': { target: 180.8, record: 180.761, par: 189.8 },
  'aurora-ice': { target: 246.2, record: 246.208, par: 258.5 },
  'zenith-orbital': { target: 165.5, record: 165.490, par: 173.8 },
};
// --- BALANCE CHECK: is a lap time on pace for a track? ---
export function lapOnPace(trackId, lapTime) {
  const ref = LAP_TIME_REFERENCE[trackId];
  if (!ref || !lapTime) return 'NO REFERENCE';
  if (lapTime <= ref.record) return 'RECORD PACE';
  if (lapTime <= ref.target + 3) return 'ON PACE';
  if (lapTime <= ref.par) return 'OFF THE PACE — CHECK THE SETUP';
  return 'SLOW — THE CAR IS WRONG FOR THIS TRACK';
}

// --- CHANGELOG: balance passes, newest first. ---
// 2026-12-03: rubber-banding fixed (behind gains, ahead loses).
// 2026-12-03: draft +8% speed, nitro +9/s while drafting.
// 2026-12-03: tyre temperature window 60–115°C, full grip inside it.
// 2026-12-03: jump-start warning added (three warnings = +5s).
// 2026-12-03: clean-air bonus for the leader above 120 km/h.
// 2026-12-03: rival-vs-rival overtakes and rival drafting added.
// 2026-12-03: ghost slipstream added for Ghost Challenge.
// 2026-12-03: off-track excursions over 5 s damage the suspension.
