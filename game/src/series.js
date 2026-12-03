// Series: the championship across seasons. One season is 6 rounds; the
// series keeps the titles, the wins and the best season, so a driver who
// wins the title once is not forgotten when the next season starts.
import { RIVALS } from './data.js';

export function createSeries(load) {
  const state = {
    seasons: (load && load.seasons) || [],
    titles: (load && load.titles) || {},
    totalWins: (load && load.totalWins) || 0,
    totalRaces: (load && load.totalRaces) || 0,
  };
  function finishSeason(champion, standings, rounds) {
    const season = {
      number: state.seasons.length + 1,
      champion,
      rounds,
      standings: standings.slice(0, 3).map((s) => ({ name: s.name, points: s.points, wins: s.wins })),
      finishedAt: new Date().toISOString().slice(0, 10),
    };
    state.seasons.push(season);
    state.titles[champion] = (state.titles[champion] || 0) + 1;
    return season;
  }
  function recordRace(position) {
    state.totalRaces += 1;
    if (position === 1) state.totalWins += 1;
  }
  function mostTitled() {
    const entries = Object.entries(state.titles);
    if (!entries.length) return null;
    entries.sort((a, b) => b[1] - a[1]);
    return { name: entries[0][0], titles: entries[0][1] };
  }
  function winRate() {
    return state.totalRaces ? (state.totalWins / state.totalRaces * 100).toFixed(1) : '0.0';
  }
  function summaryLines() {
    const lines = [];
    lines.push(`${state.seasons.length} SEASON${state.seasons.length === 1 ? '' : 'S'} COMPLETE — ${state.totalRaces} RACES · ${state.totalWins} WINS (${winRate()}%)`);
    const best = mostTitled();
    if (best) lines.push(`MOST TITLES — ${best.name} (${best.titles})`);
    for (const s of state.seasons.slice(-3)) {
      lines.push(`SEASON ${s.number} — CHAMPION ${s.champion} · ${s.standings.map((r) => `${r.name} ${r.points}`).join(' · ')}`);
    }
    return lines;
  }
  return { state, finishSeason, recordRace, mostTitled, winRate, summaryLines };
}
// All-time driver table: titles and wins across every season.
export function allTimeTable(series) {
  const table = new Map();
  for (const name of ['YOU', ...RIVALS.map((r) => r.name)]) {
    table.set(name, { name, titles: series.state.titles[name] || 0, wins: 0 });
  }
  for (const s of series.state.seasons) {
    for (const row of s.standings) {
      const entry = table.get(row.name);
      if (entry) entry.wins += row.wins;
    }
  }
  return Array.from(table.values()).sort((a, b) => b.titles - a.titles || b.wins - a.wins);
}
