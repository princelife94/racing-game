// Telemetry: samples the race ten times a second and turns the samples into a
// lap report — top speed, average speed, time drafting, nitro burned, time off
// track, collisions, best sector — and a ghost recording (position samples the
// Ghost Challenge replays). The results screen and the school panel read it.
import { formatDelta, formatTime } from './data.js';

export function createTelemetry() {
  const samples = []; // {t, speed, x, z, grip, nitro, steer, lap, sector}
  const laps = []; // per-lap summaries
  let currentLap = null;
  let ghostSamples = [];
  function startLap(lapNumber, time) {
    currentLap = {
      lap: lapNumber, start: time, topSpeed: 0, speedSum: 0, speedCount: 0,
      draftTime: 0, nitroTime: 0, offTrackTime: 0, driftTime: 0,
      collisions: 0, minGrip: 1, sectors: [0, 0, 0],
    };
  }
  function sample(state, steer) {
    const p = state.player;
    const now = state.time;
    const speedKmh = p.speed * 3.6;
    samples.push({
      t: now, speed: speedKmh, x: p.x, z: p.z, grip: p.gripNow || state.gripBase,
      nitro: p.nitro, steer, lap: p.lap, sector: p.sector, drafting: p.drafting,
      drifting: p.drifting, offTrack: p.offTrack,
    });
    ghostSamples.push({ t: now, x: p.x, z: p.z, speed: p.speed });
    if (ghostSamples.length > 20000) ghostSamples.splice(0, 2000);
    if (!currentLap) startLap(p.lap, now);
    if (currentLap.lap !== p.lap) { finishLap(now); startLap(p.lap, now); }
    currentLap.topSpeed = Math.max(currentLap.topSpeed, speedKmh);
    currentLap.speedSum += speedKmh; currentLap.speedCount += 1;
    currentLap.minGrip = Math.min(currentLap.minGrip, p.gripNow || state.gripBase);
    if (p.drafting) currentLap.draftTime += 0.1;
    if (p.nitroFiring) currentLap.nitroTime += 0.1;
    if (p.offTrack) currentLap.offTrackTime += 0.1;
    if (p.drifting) currentLap.driftTime += 0.1;
  }
  function finishLap(time) {
    if (!currentLap) return;
    currentLap.duration = time - currentLap.start;
    currentLap.avgSpeed = currentLap.speedCount ? currentLap.speedSum / currentLap.speedCount : 0;
    laps.push(currentLap);
    currentLap = null;
  }
  function lapReport(lapIndex) {
    const lap = laps[lapIndex];
    if (!lap) return null;
    return {
      lap: lap.lap, time: formatTime(lap.duration), topSpeed: Math.round(lap.topSpeed),
      avgSpeed: Math.round(lap.avgSpeed), draftTime: lap.draftTime.toFixed(1),
      nitroTime: lap.nitroTime.toFixed(1), offTrackTime: lap.offTrackTime.toFixed(1),
      driftTime: lap.driftTime.toFixed(1), collisions: lap.collisions,
      minGrip: lap.minGrip.toFixed(2),
    };
  }
  // Verdict lines for a lap, written like a race engineer would say them.
  function engineerNotes(lapIndex) {
    const lap = laps[lapIndex];
    if (!lap) return [];
    const notes = [];
    if (lap.offTrackTime > 3) notes.push(`OFF-TRACK ${lap.offTrackTime.toFixed(1)}s — the racing line is free, the grass is not.`);
    else if (lap.offTrackTime > 0.5) notes.push(`OFF-TRACK ${lap.offTrackTime.toFixed(1)}s — one wide moment cost the lap.`);
    else notes.push('CLEAN LAP — no time lost off the asphalt.');
    if (lap.draftTime > 5) notes.push(`DRAFTING ${lap.draftTime.toFixed(1)}s — slipstream did real work on the straights.`);
    else if (lap.draftTime > 0) notes.push(`DRAFTING ${lap.draftTime.toFixed(1)}s — more time tucked behind rivals would help.`);
    else notes.push('NO DRAFTING — the air ahead was clean, and so was the drag.');
    if (lap.nitroTime > 4) notes.push(`NITRO ${lap.nitroTime.toFixed(1)}s — the tank worked hard; watch the exits.`);
    else notes.push(`NITRO ${lap.nitroTime.toFixed(1)}s — boost was saved, maybe too much of it.`);
    if (lap.driftTime > 2) notes.push(`DRIFT ${lap.driftTime.toFixed(1)}s — slides looked good and charged the tank.`);
    if (lap.collisions > 0) notes.push(`${lap.collisions} CONTACT${lap.collisions > 1 ? 'S' : ''} — every hit is speed thrown away.`);
    notes.push(`TOP SPEED ${Math.round(lap.topSpeed)} km/h · AVG ${Math.round(lap.avgSpeed)} km/h · MIN GRIP ${lap.minGrip.toFixed(2)}`);
    return notes;
  }
  // Ghost: the samples of the best lap, replayed by position over time.
  function ghostAt(time) {
    if (ghostSamples.length < 2) return null;
    let lo = 0; let hi = ghostSamples.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (ghostSamples[mid].t <= time) lo = mid; else hi = mid;
    }
    const a = ghostSamples[lo]; const b = ghostSamples[hi];
    const f = b.t > a.t ? (time - a.t) / (b.t - a.t) : 0;
    return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, speed: a.speed };
  }
  function reset() {
    samples.length = 0; laps.length = 0; ghostSamples = []; currentLap = null;
  }
  return {
    sample, finishLap, lapReport, engineerNotes, ghostAt, reset,
    get samples() { return samples; },
    get laps() { return laps; },
    get ghostSamples() { return ghostSamples; },
  };
}
// Sector comparison: given this lap's three sector times and the best three,
// return per-sector verdicts (gain/loss in seconds, green/red).
export function sectorVerdicts(times, best) {
  return times.map((t, i) => {
    const b = best[i];
    if (!t || !b) return { sector: i + 1, time: t || 0, delta: 0, verdict: 'no best yet' };
    const d = t - b;
    return {
      sector: i + 1, time: t, delta: d,
      verdict: d < -0.05 ? 'personal best' : d < 0.05 ? 'matched best' : 'off the pace',
    };
  });
}
// Split a lap time into three sector targets from a reference lap.
export function sectorTargets(lapTime) {
  return [lapTime * 0.34, lapTime * 0.33, lapTime * 0.33];
}
// Corner analysis: from telemetry samples, the slowest speed through each
// named corner and the time lost there against the best lap. The school panel
// shows the three worst corners after every session.
import { CORNERS } from './data.js';

export function analyzeCorners(samples, trackId) {
  const corners = CORNERS[trackId] || [];
  if (!samples.length || !corners.length) return [];
  // Samples are in lap order; split them into laps by the z wrap.
  const laps = [];
  let current = [];
  let lastZ = samples[0].z;
  for (const s of samples) {
    if (s.z < lastZ - 1000) { laps.push(current); current = []; }
    current.push(s);
    lastZ = s.z;
  }
  if (current.length) laps.push(current);
  const bestLap = laps.length ? laps[laps.length - 1] : samples;
  // Corner windows: each named corner sits at an even fraction of the lap.
  return corners.map((corner, i) => {
    const start = Math.floor((i / corners.length) * bestLap.length);
    const end = Math.floor(((i + 1) / corners.length) * bestLap.length);
    const window = bestLap.slice(start, Math.max(start + 1, end));
    const minSpeed = Math.min(...window.map((s) => s.speed));
    const avgSpeed = window.reduce((sum, s) => sum + s.speed, 0) / window.length;
    return {
      name: corner.name, type: corner.type, targetSpeed: corner.speed,
      minSpeed: Math.round(minSpeed), avgSpeed: Math.round(avgSpeed),
      verdict: minSpeed < corner.speed * 0.85 ? 'TOO SLOW — carry more speed in' :
        minSpeed > corner.speed * 1.1 ? 'TOO FAST IN — the exit paid for it' :
        'ON PACE — the corner is yours',
      tip: corner.tip,
    };
  });
}
// Speed trace: one line per lap, speed against distance, for the telemetry chart.
export function speedTrace(samples, lapLength) {
  const points = [];
  for (const s of samples) {
    points.push({ distance: Math.round(s.z), speed: Math.round(s.speed), lap: s.lap });
  }
  return points;
}
// Where the lap was won or lost, sector by sector, against a reference lap.
export function lapDeltaTrace(times, reference) {
  return times.map((t, i) => ({
    sector: i + 1, time: t, reference: reference[i] || 0,
    delta: reference[i] ? t - reference[i] : 0,
  }));
}
// Stint analysis: tyre and fuel over a race distance. How many laps each
// compound lasts, when the grip falls off the cliff, and whether a stop
// (not modelled — this game has no pit lane) would ever pay. The analysis
// feeds the strategy line on the select screen and the school telemetry.
import { TYRE_COMPOUNDS } from './strategy.js';

export function stintLength(compoundId, track) {
  const compound = TYRE_COMPOUNDS.find((c) => c.id === compoundId) || TYRE_COMPOUNDS[1];
  // Base stint in laps: softs 2, mediums 4, hards 7, wets 5. Twisty tracks wear faster.
  const base = { soft: 2, medium: 4, hard: 7, wet: 5 }[compound.id] || 4;
  const twisty = track.curves >= 15 ? 0.75 : track.curves >= 12 ? 0.9 : 1.0;
  return Math.max(1, Math.round(base * twisty));
}
export function gripCurve(compoundId, lap, totalLaps) {
  // Grip as a fraction of fresh, per lap. Softs fall off a cliff after lap 2.
  const compound = TYRE_COMPOUNDS.find((c) => c.id === compoundId) || TYRE_COMPOUNDS[1];
  const wearPerLap = 0.075 * compound.wear;
  const grip = 1 - wearPerLap * (lap - 1);
  const cliff = compound.id === 'soft' && lap > stintLength(compoundId, { curves: 10 }) ? 0.9 : 1;
  return Math.max(0.7, grip * cliff);
}
export function stintAdvice(compoundId, track, laps) {
  const stint = stintLength(compoundId, track);
  if (stint >= laps) return `${compoundId.toUpperCase()} lasts the whole ${laps}-lap race. No cliff before the flag.`;
  return `${compoundId.toUpperCase()} lasts about ${stint} laps — grip falls off a cliff after that. For ${laps} laps, take MEDIUM or HARD.`;
}
export function fuelAdvice(laps) {
  if (laps <= 3) return 'LIGHT fuel: just enough for the race, quickest off the line.';
  if (laps <= 5) return 'STANDARD fuel: enough for 5 laps with margin.';
  return 'HEAVY fuel: the long race needs the range. Accept the slower launch.';
}
// Corner-by-corner delta table: which corners cost time, and by how much.
// Each entry is {corner, delta} where delta is seconds vs the best lap.
export function cornerDeltaTable(currentLap, bestLap) {
  if (!currentLap || !bestLap || currentLap.length !== bestLap.length) return [];
  return currentLap.map((t, i) => ({
    corner: i + 1,
    current: t,
    best: bestLap[i],
    delta: t - bestLap[i],
  })).sort((a, b) => b.delta - a.delta);
}
export function slowestCorner(table) {
  if (!table.length) return null;
  return table[0];
}
export function cornerDeltaSummary(table) {
  if (!table.length) return 'NO CORNER DATA YET.';
  const worst = table[0];
  const best = table[table.length - 1];
  return `SLOWEST CORNER #${worst.corner} (+${worst.delta.toFixed(2)}s) · BEST CORNER #${best.corner} (${best.delta.toFixed(2)}s)`;
}
// Lap consistency: how close the laps are to each other. A metronome wins
// championships; a driver who varies by two seconds a lap does not.
export function lapConsistency(lapTimes) {
  if (!lapTimes || lapTimes.length < 2) return { spread: 0, rating: 'NEED 2 LAPS' };
  const min = Math.min(...lapTimes);
  const max = Math.max(...lapTimes);
  const spread = max - min;
  const rating = spread < 0.5 ? 'METRONOME — CHAMPIONSHIP PACE' :
    spread < 1.5 ? 'CONSISTENT — GOOD RACE PACE' :
    spread < 3 ? 'VARIABLE — THE LAP TIMES ARE ALL OVER THE PLACE' :
    'WILD — FIND THE RHYTHM BEFORE THE RACE';
  return { spread, rating, min, max };
}
export function consistencyLine(lapTimes) {
  const c = lapConsistency(lapTimes);
  if (!lapTimes || lapTimes.length < 2) return 'LAP CONSISTENCY — NEED 2 LAPS TO JUDGE.';
  return `LAP CONSISTENCY — SPREAD ${c.spread.toFixed(2)}s (${formatTime(c.min)}–${formatTime(c.max)}) · ${c.rating}`;
}
// Ideal lap: the sum of the best sectors. Nobody has ever driven it —
// the ideal lap is the target, not the record.
export function idealLap(sectorBest) {
  if (!sectorBest || sectorBest.length < 3) return 0;
  return sectorBest.reduce((a, b) => a + (b || 0), 0);
}
export function idealLapLine(sectorBest, bestLap) {
  const ideal = idealLap(sectorBest);
  if (!ideal || !bestLap) return 'IDEAL LAP — SET SECTORS FIRST.';
  const gap = bestLap - ideal;
  return `IDEAL LAP ${formatTime(ideal)} · BEST ${formatTime(bestLap)} · ${gap.toFixed(2)}s LEFT ON THE TABLE`;
}
// Sector report: each sector with its best and the gap to it.
export function sectorReport(sectorTimes, sectorBest) {
  if (!sectorTimes || !sectorBest) return [];
  return sectorTimes.map((t, i) => ({
    sector: i + 1,
    time: t,
    best: sectorBest[i] || 0,
    delta: t && sectorBest[i] ? t - sectorBest[i] : 0,
    text: t ? `S${i + 1} ${formatTime(t)} (${sectorBest[i] ? formatDelta(t - sectorBest[i]) : 'FIRST'})` : `S${i + 1} —`,
  }));
}
// Speed trap: the fastest point on the track, and where it happens.
// The trap is the end of the longest straight — the number the car
// is built for, and the one the rivals judge you by.
export function speedTrapReport(samples) {
  if (!samples || samples.length < 2) return null;
  let best = samples[0];
  for (const s of samples) {
    if (s.speed > best.speed) best = s;
  }
  return {
    topSpeed: best.speed,
    topSpeedKmh: Math.round(best.speed * 3.6),
    at: best.z,
    lap: best.lap,
    text: `SPEED TRAP — ${Math.round(best.speed * 3.6)} KM/H AT ${Math.round(best.z)} M, LAP ${best.lap}`,
  };
}
export function speedTrapLine(samples) {
  const r = speedTrapReport(samples);
  return r ? r.text : 'SPEED TRAP — NO DATA YET.';
}
