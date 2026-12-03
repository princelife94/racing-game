// Qualifying: one flying lap, alone on track, sets the grid for the race.
// The session is three stages: out lap (tyres warm up), flying lap (the time
// counts), in lap (cool down). The grid position comes from the flying lap
// against the rivals' qualifying times, which use their cornering skill.
import { RIVALS } from './data.js';
import { formatTime } from './data.js';

export function createQualifying(track, seed) {
  const base = parseRecord(track.record);
  const rivalTimes = RIVALS.map((r) => {
    const skill = (r.corner + r.launch) / 2;
    const spread = (100 - skill) * 0.012;
    const jitter = ((seed * 7919 + r.name.length * 131) % 100) / 100 * 0.4;
    return { name: r.name, car: r.car, time: base + spread + jitter, skill };
  });
  rivalTimes.sort((a, b) => a.time - b.time);
  const state = {
    stage: 'out', // out | flying | in | done
    lapTime: 0, flyingTime: 0, gridPos: 8, stageStart: 0,
  };
  function parseRecord(text) {
    const m = /^(\d+):(\d+\.\d+)$/.exec(text || '');
    if (!m) return 90;
    return Number(m[1]) * 60 + Number(m[2]);
  }
  function startFlying(time) {
    state.stage = 'flying';
    state.stageStart = time;
  }
  function finishFlying(time) {
    state.stage = 'in';
    state.flyingTime = time - state.stageStart;
    const faster = rivalTimes.filter((r) => r.time < state.flyingTime).length;
    state.gridPos = faster + 1;
    return { time: state.flyingTime, gridPos: state.gridPos };
  }
  function grid() {
    const rows = rivalTimes.map((r, i) => ({ pos: i + 1, name: r.name, car: r.car, time: r.time, timeText: formatTime(r.time) }));
    const you = { pos: state.gridPos, name: 'YOU', car: '—', time: state.flyingTime, timeText: formatTime(state.flyingTime) };
    rows.push(you);
    rows.sort((a, b) => a.time - b.time);
    rows.forEach((r, i) => { r.pos = i + 1; });
    return rows;
  }
  function verdict() {
    if (!state.flyingTime) return 'SET A FLYING LAP TO SET THE GRID.';
    if (state.gridPos === 1) return 'POLE POSITION — the front row is yours. Defend it into turn one.';
    if (state.gridPos <= 3) return `P${state.gridPos} — front of the grid. The win is there to take.`;
    if (state.gridPos <= 5) return `P${state.gridPos} — midfield. The draft is your friend on lap one.`;
    return `P${state.gridPos} — back of the grid. Overtaking practice starts now.`;
  }
  function stageText() {
    if (state.stage === 'out') return 'OUT LAP — warm the tyres, learn the line. The clock is not running.';
    if (state.stage === 'flying') return 'FLYING LAP — the clock is running. This lap sets the grid.';
    if (state.stage === 'in') return 'IN LAP — cool down. The grid is set.';
    return 'QUALIFYING COMPLETE.';
  }
  return {
    state, rivalTimes, startFlying, finishFlying, grid, verdict, stageText,
    get gridPos() { return state.gridPos; },
    get flyingTime() { return state.flyingTime; },
  };
}
