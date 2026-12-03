// Race flags: green, yellow, blue and chequered, with the rules each one
// carries. A yellow flag slows the field after a heavy crash; a blue flag
// tells a lapped car to let the leader through; the chequered flag ends it.
export const FLAGS = {
  green: { name: 'GREEN', color: '#3dff8e', desc: 'Racing. Full speed, full risk.' },
  yellow: { name: 'YELLOW', color: '#ffd23f', desc: 'Caution: a car is stopped on track. No overtaking.' },
  blue: { name: 'BLUE', color: '#1c7cff', desc: 'A faster car is lapping you. Let them through.' },
  chequered: { name: 'CHEQUERED', color: '#ffffff', desc: 'Race over. The result is final.' },
  red: { name: 'RED', color: '#ff4d5e', desc: 'Race stopped. Used only when the track is blocked.' },
};
export function createFlagSystem() {
  let current = 'green';
  let yellowUntil = 0;
  let history = [];
  function set(flag, time, reason) {
    if (flag === current) return null;
    history.push({ flag, time, reason: reason || '' });
    current = flag;
    if (flag === 'yellow') yellowUntil = time + 8;
    return FLAGS[flag];
  }
  function update(time) {
    if (current === 'yellow' && time >= yellowUntil) {
      set('green', time, 'Track clear');
      return 'green';
    }
    return current;
  }
  function onHeavyCrash(time) {
    return set('yellow', time, 'Heavy crash — car stopped on track');
  }
  function onFinish(time) {
    return set('chequered', time, 'Race complete');
  }
  function overtakingAllowed() { return current !== 'yellow' && current !== 'red'; }
  function summary() {
    if (!history.length) return ['GREEN THE WHOLE RACE — no incidents needed a flag.'];
    return history.map((h) => `${FLAGS[h.flag].name} — ${h.reason}`);
  }
  function reset() {
    current = 'green'; yellowUntil = 0; history = [];
  }
  return {
    set, update, onHeavyCrash, onFinish, overtakingAllowed, summary, reset,
    get current() { return current; },
    get flag() { return FLAGS[current]; },
    get history() { return history; },
  };
}
// Flag rules, written out for the help screen.
export const FLAG_RULES = [
  'GREEN — racing. Overtake anywhere, any time.',
  'YELLOW — caution for 8 seconds after a heavy crash. No overtaking; the field bunches up.',
  'BLUE — you are being lapped. Move off the racing line and let the leader through.',
  'CHEQUERED — the race is over. Positions are final; the result table is written.',
  'RED — the race is stopped. Not used in this game: the track is never blocked for long.',
];

// Flag history: the full story of a race told in flags, for the notebook.
export function flagHistoryLine(history) {
  if (!history || !history.length) return 'NO FLAGS — GREEN THE WHOLE RACE.';
  return history.map((h) => `${FLAGS[h.flag].name} AT ${h.time.toFixed(1)}s (${h.reason})`).join(' · ');
}
// How long the race spent under each flag, in seconds.
export function flagDurations(history, raceTime) {
  const durations = { green: 0, yellow: 0, blue: 0, chequered: 0, red: 0 };
  let prev = { flag: 'green', time: 0 };
  for (const h of history || []) {
    durations[prev.flag] = (durations[prev.flag] || 0) + (h.time - prev.time);
    prev = h;
  }
  durations[prev.flag] = (durations[prev.flag] || 0) + (raceTime - prev.time);
  return durations;
}
export function flagDurationsLine(history, raceTime) {
  const d = flagDurations(history, raceTime);
  const parts = Object.entries(d).filter(([, v]) => v > 0).map(([k, v]) => `${k.toUpperCase()} ${v.toFixed(0)}s`);
  return parts.length ? `FLAGS — ${parts.join(' · ')}` : 'NO FLAGS.';
}
