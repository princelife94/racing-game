// Race notes: the notebook. After every race, a short written report is
// generated from the race data — what happened, where the time was won and
// lost, and what to change next time. Notes are kept in the records book
// and shown on the results screen and the school screen.
import { formatTime } from './data.js';

export function createNotebook(load) {
  const notes = Array.isArray(load) ? load.slice() : [];
  function addRace(result) {
    const lines = [];
    lines.push(`${result.track.name.toUpperCase()} — ${result.modeName} — P${result.position}/${result.results.length}`);
    lines.push(`BEST LAP ${formatTime(result.bestLap)} · TOP SPEED ${result.topSpeed} KM/H · OVERTAKES ${result.overtakes}`);
    if (result.position === 1) {
      lines.push('WON. The win came from the draft on the straight and the nitro on the last lap.');
    } else if (result.position <= 3) {
      lines.push('PODIUM. The pace was there — one more clean sector and it is a win.');
    } else {
      lines.push('OUTSIDE THE POINTS. Study the sector times: the red sectors are where the race was lost.');
    }
    if (result.bestLap && result.bestLap <= result.track.recordSeconds) {
      lines.push('NEW TRACK RECORD. The record board has a new name on it.');
    }
    if (result.damage && result.damage > 0) lines.push(`DAMAGE ${Math.round(result.damage)}% — the wall tax. Brake earlier, not later.`);
    if (result.tyreWear && result.tyreWear > 60) lines.push('TYRES WORN OUT — the softs gave up. Take mediums next time.');
    notes.unshift({ date: new Date().toISOString().slice(0, 10), lines });
    if (notes.length > 12) notes.length = 12;
    return lines;
  }
  function latest() { return notes[0] || null; }
  function all() { return notes.slice(); }
  function count() { return notes.length; }
  return { addRace, latest, all, count, get notes() { return notes; } };
}
// One-line summary of a notebook entry, for the results footer.
export function noteSummary(entry) {
  if (!entry) return 'NO RACE NOTES YET — FINISH A RACE TO START THE NOTEBOOK.';
  return `${entry.date} — ${entry.lines[0]}`;
}

// Season summary: the whole notebook, one line per race, for the dossier.
export function seasonSummary(notebook) {
  if (!notebook || !notebook.count()) return 'NO RACES RECORDED YET.';
  return notebook.all().map((e) => `${e.date} — ${e.lines[0]}`).join('\n');
}

// Race report export: the notebook as a plain-text report, for the dossier
// and for a player who wants to read the season back.
export function raceReport(notebook) {
  if (!notebook || !notebook.count()) return 'APEX RUSH — NO RACES RECORDED YET.';
  const lines = ['APEX RUSH — NEON GRAND PRIX — RACE REPORT', ''];
  for (const e of notebook.all()) {
    lines.push(`${e.date}`);
    for (const l of e.lines) lines.push(`  ${l}`);
    lines.push('');
  }
  return lines.join('\n');
}

// Best race: the notebook entry with the best finish, for the records book.
export function bestRace(notebook) {
  if (!notebook || !notebook.count()) return null;
  let best = null;
  for (const e of notebook.all()) {
    const m = e.lines[0].match(/P(\d+)\//);
    if (!m) continue;
    const pos = Number(m[1]);
    if (!best || pos < best.position) best = { position: pos, entry: e };
  }
  return best;
}
export function bestRaceLine(notebook) {
  const b = bestRace(notebook);
  if (!b) return 'NO RACES YET.';
  return `BEST RACE — ${b.entry.date} — ${b.entry.lines[0]}`;
}

// Monthly summary: the notebook, grouped by month, for the records book.
export function monthlySummary(notebook) {
  if (!notebook || !notebook.count()) return 'NO RACES YET THIS SEASON.';
  const months = {};
  for (const e of notebook.all()) {
    const m = e.date.slice(0, 7);
    months[m] = months[m] || { races: 0, wins: 0 };
    months[m].races += 1;
    if (/P1\//.test(e.lines[0])) months[m].wins += 1;
  }
  return Object.entries(months).map(([m, s]) => `${m} — ${s.races} RACES · ${s.wins} WINS`).join('\n');
}

// Win rate: wins as a share of races, for the records book.
export function winRateLine(notebook) {
  if (!notebook || !notebook.count()) return 'NO RACES YET.';
  const races = notebook.count();
  const wins = notebook.all().filter((e) => /P1\//.test(e.lines[0])).length;
  return `${races} RACES · ${wins} WINS · ${(wins / races * 100).toFixed(0)}% WIN RATE`;
}

// Podium rate: podiums as a share of races, for the records book.
export function podiumRateLine(notebook) {
  if (!notebook || !notebook.count()) return 'NO RACES YET.';
  const races = notebook.count();
  const podiums = notebook.all().filter((e) => /P[123]\//.test(e.lines[0])).length;
  return `${races} RACES · ${podiums} PODIUMS · ${(podiums / races * 100).toFixed(0)}% PODIUM RATE`;
}

// Season best: the best finish and the best lap across the whole notebook.
export function seasonBest(notebook) {
  if (!notebook || !notebook.count()) return 'NO RACES YET THIS SEASON.';
  const best = bestRace(notebook);
  const bestLap = notebook.all().reduce((acc, e) => {
    const m = e.lines[1] ? e.lines[1].match(/BEST LAP (\d+:\d+\.\d+)/) : null;
    return m ? (acc && acc < m[1] ? acc : m[1]) : acc;
  }, null);
  return `SEASON BEST — ${best ? `P${best.position} AT ${best.entry.lines[0].split(' — ')[0]}` : '—'}${bestLap ? ` · BEST LAP ${bestLap}` : ''}`;
}
