// Rivalries: head-to-head records against each of the seven rivals. Wins,
// losses, contacts and the grudge level — a rival you hit races you harder
// next time. The results screen shows the rivalry table; the race feed calls
// out a grudge overtake when it happens.
import { RIVALS } from './data.js';

export function createRivalries(load) {
  const table = {};
  for (const r of RIVALS) {
    table[r.name] = Object.assign({
      races: 0, wins: 0, losses: 0, contacts: 0, overtakesFor: 0,
      overtakesAgainst: 0, grudge: 0, lastResult: '—',
    }, (load && load[r.name]) || {});
  }
  function recordRace(results, playerContacts) {
    const playerRow = results.find((r) => r.name === 'YOU');
    const playerPos = playerRow ? playerRow.pos : 8;
    for (const r of results) {
      if (r.name === 'YOU') continue;
      const row = table[r.name];
      if (!row) continue;
      row.races += 1;
      if (playerPos < r.pos) { row.wins += 1; row.lastResult = 'BEAT'; }
      else { row.losses += 1; row.lastResult = 'LOST'; }
    }
    if (playerContacts) {
      for (const name of Object.keys(playerContacts)) {
        const row = table[name];
        if (!row) continue;
        row.contacts += playerContacts[name];
        // A grudge builds: 3 contacts and the rival races you harder.
        row.grudge = Math.min(3, row.contacts >= 3 ? 3 : row.contacts >= 1 ? 1 : 0);
      }
    }
  }
  function recordOvertake(rivalName, byPlayer) {
    const row = table[rivalName];
    if (!row) return;
    if (byPlayer) row.overtakesFor += 1;
    else row.overtakesAgainst += 1;
  }
  function grudgeLevel(rivalName) {
    const row = table[rivalName];
    return row ? row.grudge : 0;
  }
  function headline(rivalName) {
    const row = table[rivalName];
    if (!row || row.races === 0) return `${rivalName} — NO HISTORY YET. MAKE SOME.`;
    const verb = row.wins > row.losses ? 'YOU LEAD' : row.wins < row.losses ? 'THEY LEAD' : 'DEAD EVEN';
    return `${rivalName} — ${verb} ${row.wins}-${row.losses} · ${row.overtakesFor} PASSES FOR, ${row.overtakesAgainst} AGAINST · GRUDGE ${row.grudge}/3`;
  }
  function tableLines() {
    return RIVALS.map((r) => headline(r.name));
  }
  function biggestRival() {
    let best = null; let bestRaces = 0;
    for (const r of RIVALS) {
      const row = table[r.name];
      if (row.races > bestRaces) { bestRaces = row.races; best = r.name; }
    }
    return best || '—';
  }
  return {
    table, recordRace, recordOvertake, grudgeLevel, headline, tableLines,
    biggestRival,
  };
}
// Grudge effects: a rival with grudge 3 defends 10% harder and brakes 5% later.
export function grudgePaceModifier(level) {
  return 1 + level * 0.012;
}
export function grudgeDefenceModifier(level) {
  return level * 8; // added to the defence skill
}
