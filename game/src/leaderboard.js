// Local leaderboard: best laps per track, per car, plus the rivals' standing
// records from the data tables. Everything is local — no network, no account.
// The garage panel and the select screen read the same table.
import { CARS, RIVALS, TRACKS, formatTime } from './data.js';

export function createLeaderboard(loadBest) {
  const best = Object.assign({}, loadBest || {}); // {trackId: seconds}
  const carBest = {}; // {trackId: {carId: seconds}}
  function recordLap(trackId, carId, seconds) {
    if (!seconds || seconds <= 0) return false;
    let improved = false;
    if (!best[trackId] || seconds < best[trackId]) { best[trackId] = seconds; improved = true; }
    if (!carBest[trackId]) carBest[trackId] = {};
    if (!carBest[trackId][carId] || seconds < carBest[trackId][carId]) carBest[trackId][carId] = seconds;
    return improved;
  }
  function bestFor(trackId) { return best[trackId] || 0; }
  function bestForCar(trackId, carId) { return (carBest[trackId] && carBest[trackId][carId]) || 0; }
  // The full table for one track: rivals' records first, then the player's best.
  function tableFor(trackId) {
    const track = TRACKS.find((t) => t.id === trackId);
    const rows = RIVALS.map((r) => ({
      name: r.name, car: r.car, time: 0, note: 'RIVAL RECORD',
    }));
    // Rival record times are the track record plus a skill spread.
    const base = track ? parseRecord(track.record) : 90;
    rows.forEach((row, i) => { row.time = base + 0.4 + i * 0.55 + (RIVALS[i].corner - 85) * 0.02; });
    rows.sort((a, b) => a.time - b.time);
    if (best[trackId]) {
      rows.push({ name: 'YOU', car: '—', time: best[trackId], note: 'YOUR BEST' });
      rows.sort((a, b) => a.time - b.time);
    }
    return rows.map((r, i) => ({ pos: i + 1, ...r, timeText: formatTime(r.time) }));
  }
  function parseRecord(text) {
    const m = /^(\d+):(\d+\.\d+)$/.exec(text || '');
    if (!m) return 90;
    return Number(m[1]) * 60 + Number(m[2]);
  }
  // Which car is fastest on each track, from the player's own records.
  function bestCarPerTrack() {
    return TRACKS.map((t) => {
      const cars = carBest[t.id] || {};
      const entries = Object.entries(cars);
      if (!entries.length) return { track: t.name, car: '—', time: 0 };
      entries.sort((a, b) => a[1] - b[1]);
      const car = CARS.find((c) => c.id === entries[0][0]);
      return { track: t.name, car: car ? car.name : entries[0][0], time: entries[0][1] };
    });
  }
  function overallBest() {
    const entries = Object.entries(best);
    if (!entries.length) return null;
    entries.sort((a, b) => a[1] - b[1]);
    const track = TRACKS.find((t) => t.id === entries[0][0]);
    return { track: track ? track.name : entries[0][0], time: entries[0][1], timeText: formatTime(entries[0][1]) };
  }
  return {
    recordLap, bestFor, bestForCar, tableFor, bestCarPerTrack, overallBest,
    get best() { return best; },
    get trackCount() { return Object.keys(best).length; },
  };
}
// Setup presets: one recommended garage fit per track, priced out. Applying a
// preset buys every part the wallet can afford, most expensive first.
import { UPGRADES, tunedCar } from './data.js';
export const SETUP_PRESETS = [
  { trackId: 'neon-harbor', name: 'HARBOUR SETUP', parts: ['tires-2', 'aero-2', 'engine-1', 'nitro-1'], note: 'Grip and handling for the hairpins.' },
  { trackId: 'cloud-ridge', name: 'RIDGE SETUP', parts: ['tires-2', 'aero-3', 'engine-1'], note: 'Maximum cornering for seventeen corners.' },
  { trackId: 'dune-mirage', name: 'DESERT SETUP', parts: ['engine-3', 'nitro-2', 'tires-1'], note: 'Top speed for the long straights.' },
  { trackId: 'rain-docks', name: 'WET SETUP', parts: ['tires-3', 'aero-1', 'nitro-1'], note: 'Rain tyres first. Everything else is second.' },
  { trackId: 'aurora-ice', name: 'ICE SETUP', parts: ['tires-3', 'aero-2', 'engine-1'], note: 'Wet grip and handling on ice.' },
  { trackId: 'zenith-orbital', name: 'ORBITAL SETUP', parts: ['engine-3', 'nitro-3', 'aero-1'], note: 'Top speed and the biggest tank for the ring.' },
];
export function presetFor(trackId) {
  return SETUP_PRESETS.find((p) => p.trackId === trackId) || SETUP_PRESETS[0];
}
export function presetCost(preset) {
  return preset.parts.reduce((sum, id) => {
    const up = UPGRADES.find((u) => u.id === id);
    return sum + (up ? up.price : 0);
  }, 0);
}
export function presetStats(car, preset) {
  const owned = { Engine: 0, Tires: 0, Aero: 0, Nitro: 0 };
  for (const id of preset.parts) {
    const up = UPGRADES.find((u) => u.id === id);
    if (up) owned[up.cat] = Math.max(owned[up.cat], up.tier);
  }
  return tunedCar(car, owned);
}
