// Career Championship: six rounds, one per track, in calendar order. Points
// 25/18/15/12/10/8/6/4, fastest-lap bonus, rival form that drifts round to
// round, and a season table that carries across rounds. The mode is a real
// championship, not a label on a quick race.
import { POINTS_TABLE, RACE_LAPS } from './config.js';
import { CHAMPIONSHIP_RULES, RIVALS, TRACKS } from './data.js';

export const CAREER_ROUNDS = TRACKS.map((t, i) => ({
  round: i + 1, trackId: t.id, trackName: t.name, weather: t.weather,
  laps: RACE_LAPS, title: `ROUND ${i + 1} — ${t.name.toUpperCase()}`,
}));
export function createCareer() {
  const table = RIVALS.map((r) => ({
    name: r.name, car: r.car, points: 0, wins: 0, podiums: 0, fastestLaps: 0,
    form: 0, // -2..+2, drifts after every round
  }));
  table.push({ name: 'YOU', car: '—', points: 0, wins: 0, podiums: 0, fastestLaps: 0, form: 0 });
  const state = {
    round: 1, table, history: [], // history: {round, track, results:[{name,pos,points}]}
    champion: null, finished: false,
  };
  function applyResult(trackId, results, fastestLapName) {
    const round = CAREER_ROUNDS[state.round - 1];
    const scored = results.map((r) => {
      const row = state.table.find((t) => t.name === r.name);
      const pts = POINTS_TABLE[r.pos - 1] || 0;
      if (row) {
        row.points += pts;
        if (r.pos === 1) row.wins += 1;
        if (r.pos <= 3) row.podiums += 1;
        if (r.name === fastestLapName) { row.fastestLaps += 1; row.points += CHAMPIONSHIP_RULES.fastestLapPoint; }
        // Form drifts: a win lifts form, a last place drops it.
        row.form = Math.max(-2, Math.min(2, row.form + (r.pos === 1 ? 1 : r.pos >= 7 ? -1 : 0)));
      }
      return { name: r.name, pos: r.pos, points: pts };
    });
    state.history.push({ round: state.round, track: trackId, title: round.title, results: scored });
    state.table.sort((a, b) => b.points - a.points || b.wins - a.wins);
    if (state.round >= CAREER_ROUNDS.length) {
      state.finished = true;
      state.champion = state.table[0].name;
    } else {
      state.round += 1;
    }
    return scored;
  }
  function standings() {
    return state.table.map((row, i) => ({
      pos: i + 1, name: row.name, car: row.car, points: row.points,
      wins: row.wins, podiums: row.podiums, fastestLaps: row.fastestLaps, form: row.form,
    }));
  }
  function playerRow() { return standings().find((s) => s.name === 'YOU'); }
  function nextRound() { return CAREER_ROUNDS[state.round - 1] || null; }
  function seasonSummary() {
    const you = playerRow();
    const leader = standings()[0];
    const lines = [];
    lines.push(`SEASON ${state.finished ? 'COMPLETE' : `ROUND ${state.round} OF 6`} — YOU ARE P${you.pos} WITH ${you.points} PTS`);
    lines.push(`LEADER ${leader.name} — ${leader.points} PTS, ${leader.wins} WIN${leader.wins === 1 ? '' : 'S'}`);
    if (state.finished) {
      lines.push(state.champion === 'YOU'
        ? 'CHAMPION — YOU WON THE NEON GRAND PRIX CHAMPIONSHIP.'
        : `CHAMPION — ${state.champion} TAKES THE TITLE. YOU FINISH P${you.pos}.`);
    } else {
      const next = nextRound();
      lines.push(`NEXT — ${next.title}, ${next.laps} LAPS, ${next.weather.toUpperCase()} WEATHER`);
    }
    return lines;
  }
  // Season calendar: the six rounds with dates and outlooks, for the menu.
  function calendarLines() {
    return CAREER_ROUNDS.map((r) => {
      const done = r.round < state.round;
      const current = r.round === state.round;
      return `${done ? '✓' : current ? '▶' : '·'} ROUND ${r.round} — ${r.trackName.toUpperCase()} — ${r.weather.toUpperCase()}`;
    });
  }
  // Form history: each driver's form after every round, for the standings page.
  function formHistory() {
    return state.history.map((h) => ({
      round: h.round, track: h.track, title: h.title,
      winner: h.results.find((r) => r.pos === 1)?.name || '—',
      playerPos: h.results.find((r) => r.name === 'YOU')?.pos || 0,
    }));
  }
  // Rival form as a pace offset for the next round: +2 form is worth ~1.5%.
  function rivalPaceOffset(name) {
    const row = state.table.find((t) => t.name === name);
    return row ? row.form * 0.0075 : 0;
  }
  function reset() {
    state.round = 1; state.history.length = 0; state.finished = false; state.champion = null;
    for (const row of state.table) { row.points = 0; row.wins = 0; row.podiums = 0; row.fastestLaps = 0; row.form = 0; }
    state.table.sort((a, b) => a.name === 'YOU' ? 1 : b.name === 'YOU' ? -1 : 0);
  }
  // Standings history: the points table after every round, for the notebook.
  function standingsHistory() {
    return state.history.map((h, i) => {
      const table = new Map();
      for (const name of DRIVERS) table.set(name, { name, points: 0, wins: 0 });
      for (let j = 0; j <= i; j += 1) {
        for (const r of state.history[j].results) {
          const row = table.get(r.name);
          row.points += POINTS_TABLE[r.pos - 1] || 0;
          if (r.pos === 1) row.wins += 1;
        }
      }
      const rows = Array.from(table.values()).sort((a, b) => b.points - a.points || b.wins - a.wins);
      return { round: h.round, track: h.track, rows: rows.slice(0, 3).map((r, k) => `P${k + 1} ${r.name} ${r.points} PTS`) };
    });
  }
  // Season preview: the six rounds with the player's position in each,
  // for the career panel on the select screen.
  function seasonPreview() {
    return CAREER_ROUNDS.map((r) => {
      const done = state.history.find((h) => h.round === r.round);
      const you = done ? done.results.find((x) => x.name === 'YOU') : null;
      const winner = done ? done.results.find((x) => x.pos === 1) : null;
      return {
        round: r.round, title: r.title, track: r.trackName, weather: r.weather,
        done: !!done,
        line: done
          ? `ROUND ${r.round} ${r.title.toUpperCase()} — YOU P${you ? you.pos : '?'} · WON BY ${winner ? winner.name : '—'}`
          : `ROUND ${r.round} ${r.title.toUpperCase()} — ${r.weather.toUpperCase()} · NOT RUN YET`,
      };
    });
  }
  // Points to the title: how many points the player still needs to clinch,
  // and the earliest round it can happen. The title is won when no rival can
  // catch up, even by winning every remaining round.
  function pointsToTitle() {
    const table = standings();
    const you = table.find((r) => r.name === 'YOU');
    const bestRival = table.find((r) => r.name !== 'YOU');
    const remaining = 6 - state.round + 1;
    const maxRemaining = remaining * 25;
    const gap = you.points - bestRival.points;
    const needed = Math.max(0, (bestRival.points + maxRemaining) - you.points + 1);
    return {
      gap, needed, remaining,
      clinched: gap > maxRemaining,
      line: gap > maxRemaining
        ? 'TITLE CLINCHED — NO RIVAL CAN CATCH YOU.'
        : `TITLE — YOU LEAD BY ${gap} PTS · NEED ${needed} MORE TO CLINCH · ${remaining} ROUND${remaining === 1 ? '' : 'S'} LEFT`,
    };
  }
  return {
    state, applyResult, standings, playerRow, nextRound, seasonSummary,
    rivalPaceOffset, reset, calendarLines, formHistory, standingsHistory, seasonPreview, pointsToTitle,
    get round() { return state.round; },
    get finished() { return state.finished; },
    get champion() { return state.champion; },
  };
}
// Credits prize table per finishing position (career rounds pay the same as
// quick races, plus a round-win bonus and a season champion bonus).
export function roundPrize(position, fastest) {
  const base = [1800, 1200, 900, 700, 550, 450, 350, 250][position - 1] || 250;
  return { base, fastestBonus: fastest ? 400 : 0, winBonus: position === 1 ? 500 : 0 };
}
export function seasonPrize(playerPos) {
  return [CHAMPIONSHIP_RULES.seasonChampionBonus, 5000, 3000, 2000, 1200, 800, 500, 300][playerPos - 1] || 300;
}
