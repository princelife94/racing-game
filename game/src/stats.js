// Per-car statistics: races, wins and best laps per car, so the garage can
// say which car the player actually wins with — not just which one looks
// fastest on paper. Persisted alongside the records book.
import { CARS } from './data.js';

export function createCarStats(load) {
  const stats = {};
  for (const c of CARS) {
    stats[c.id] = Object.assign({
      races: 0, wins: 0, podiums: 0, bestLap: 0, topSpeed: 0,
      distanceKm: 0, overtakes: 0,
    }, (load && load[c.id]) || {});
  }
  function recordRace(carId, result) {
    const s = stats[carId];
    if (!s) return;
    s.races += 1;
    s.distanceKm += result.distanceKm || 0;
    s.overtakes += result.overtakes || 0;
    s.topSpeed = Math.max(s.topSpeed, Math.round(result.topSpeed || 0));
    if (result.bestLap && (!s.bestLap || result.bestLap < s.bestLap)) s.bestLap = result.bestLap;
    if (result.position === 1) s.wins += 1;
    if (result.position <= 3) s.podiums += 1;
  }
  function winRate(carId) {
    const s = stats[carId];
    return s && s.races ? (s.wins / s.races * 100).toFixed(0) : '—';
  }
  function mostRaced() {
    const entries = Object.entries(stats);
    entries.sort((a, b) => b[1].races - a[1].races);
    return entries[0] ? entries[0][0] : null;
  }
  function mostWinning() {
    const entries = Object.entries(stats).filter(([, s]) => s.races >= 2);
    if (!entries.length) return null;
    entries.sort((a, b) => (b[1].wins / b[1].races) - (a[1].wins / a[1].races));
    return entries[0][0];
  }
  function lines() {
    return CARS.filter((c) => stats[c.id].races > 0).map((c) => {
      const s = stats[c.id];
      return `${c.name.toUpperCase()} — ${s.races} RACES · ${s.wins} WINS (${winRate(c.id)}%) · BEST ${s.bestLap ? s.bestLap.toFixed(3) : '—'}s · TOP ${s.topSpeed} KM/H`;
    });
  }
  return { stats, recordRace, winRate, mostRaced, mostWinning, lines };
}
