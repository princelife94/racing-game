// Race broadcast: the lap-by-lap story of the race as a feed of calls —
// position changes, battles, fastest laps, pit windows and the finish.
// The broadcast is what the results screen quotes back to the player.
export function createBroadcast() {
  const calls = [];
  function call(time, text, kind) {
    calls.push({ time, text, kind: kind || 'info' });
    if (calls.length > 40) calls.shift();
  }
  function lapStart(lap, totalLaps, trackName) {
    call(0, `LAP ${lap}/${totalLaps} — ${trackName.toUpperCase()}`, 'info');
  }
  function overtake(time, passer, passed, pos) {
    call(time, `${passer} PASSES ${passed} FOR P${pos}`, 'good');
  }
  function battle(time, a, b) {
    call(time, `BATTLE — ${a} AND ${b} SIDE BY SIDE`, 'info');
  }
  function fastestLap(time, name, lapTime) {
    call(time, `FASTEST LAP — ${name} ${lapTime}`, 'good');
  }
  function pitWindow(time, lap) {
    call(time, `PIT WINDOW OPENS — LAP ${lap} IS THE TIME TO CHANGE TYRES`, 'info');
  }
  function lastLap(time) {
    call(time, 'LAST LAP — EVERYTHING IS FOR THIS LAP', 'warn');
  }
  function finish(time, winner, margin) {
    call(time, `${winner} WINS${margin ? ` BY ${margin}` : ''}`, 'good');
  }
  function weatherChange(time, from, to) {
    call(time, `WEATHER — ${from.toUpperCase()} TO ${to.toUpperCase()}`, 'warn');
  }
  function crash(time, name) {
    call(time, `CRASH — ${name} IS OFF. YELLOW FLAG.`, 'bad');
  }
  function summary() {
    return calls.slice(-8).map((c) => c.text);
  }
  function full() { return calls.slice(); }
  return {
    call, lapStart, overtake, battle, fastestLap, pitWindow, lastLap,
    finish, weatherChange, crash, summary, full,
    get count() { return calls.length; },
  };
}
// The broadcast's headline for a race, one line.
export function broadcastHeadline(results, trackName) {
  const winner = results[0];
  const second = results[1];
  if (!winner) return 'NO RESULT YET.';
  const margin = second ? (second.time - winner.time).toFixed(1) : '0.0';
  return `${winner.name} WINS ${trackName.toUpperCase()} BY ${margin}s — ${results.length} CARS, ${results.filter((r) => r.bestLap).length} FASTEST LAPS SET.`;
}
