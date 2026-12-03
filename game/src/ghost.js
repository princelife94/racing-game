// Ghost Challenge: record the player's best lap as position samples, replay it
// as a translucent car with a name plate, and judge the duel. The ghost is a
// recording, not a second AI: it does exactly what the player did, at exactly
// the pace the player did it. Beat it and the new best lap becomes the ghost.
import { formatTime } from './data.js';

export function createGhostRecorder() {
  let recording = false;
  let samples = []; // {t, x, z, speed}
  let lapStart = 0;
  let bestLap = 0;
  let bestSamples = [];
  function startLap(time) {
    recording = true;
    samples = [];
    lapStart = time;
  }
  function record(time, x, z, speed) {
    if (!recording) return;
    samples.push({ t: time - lapStart, x, z, speed });
    if (samples.length > 12000) samples.splice(0, 1000);
  }
  function endLap(time, lapTime) {
    recording = false;
    if (lapTime > 0 && (!bestLap || lapTime < bestLap)) {
      bestLap = lapTime;
      bestSamples = samples.slice();
      return true; // new best — the ghost changes
    }
    return false;
  }
  // Interpolated ghost state at `time` seconds into the lap.
  function at(time) {
    if (bestSamples.length < 2) return null;
    const t = time;
    if (t <= 0) return bestSamples[0];
    if (t >= bestSamples[bestSamples.length - 1].t) return bestSamples[bestSamples.length - 1];
    let lo = 0; let hi = bestSamples.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (bestSamples[mid].t <= t) lo = mid; else hi = mid;
    }
    const a = bestSamples[lo]; const b = bestSamples[hi];
    const f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
    return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, speed: a.speed + (b.speed - a.speed) * f };
  }
  // Live duel verdict: ahead/behind in metres, and the gap in seconds.
  function duel(playerZ, lapLength, playerLap, ghostLap, time) {
    const g = at(time);
    if (!g) return { gapM: 0, gapS: 0, verdict: 'NO GHOST YET — SET A LAP FIRST' };
    const ghostProgress = (ghostLap - 1) * lapLength + g.z;
    const playerProgress = (playerLap - 1) * lapLength + playerZ;
    const gapM = playerProgress - ghostProgress;
    const speed = Math.max(20, g.speed);
    const gapS = gapM / speed;
    return {
      gapM, gapS,
      verdict: gapM > 10 ? `AHEAD OF GHOST BY ${gapM.toFixed(0)}m (${gapS.toFixed(2)}s)` :
        gapM < -10 ? `BEHIND GHOST BY ${(-gapM).toFixed(0)}m (${(-gapS).toFixed(2)}s)` :
        'NECK AND NECK WITH YOUR GHOST',
    };
  }
  function load(saved) {
    if (!saved) return;
    bestLap = saved.bestLap || 0;
    bestSamples = saved.samples || [];
  }
  function save() {
    return { bestLap, samples: bestSamples };
  }
  return {
    startLap, record, endLap, at, duel, load, save,
    get bestLap() { return bestLap; },
    get bestLapText() { return bestLap ? formatTime(bestLap) : '--:--.---'; },
    get hasGhost() { return bestSamples.length > 10; },
    get sampleCount() { return bestSamples.length; },
  };
}
// A ghost lap's headline stats, for the Ghost Challenge panel.
export function ghostSummary(recorder) {
  if (!recorder.hasGhost) return ['NO GHOST YET', 'Set a lap in Time Trial or Ghost Challenge first.', 'The ghost replays your best lap exactly.'];
  return [
    `GHOST LAP ${recorder.bestLapText}`,
    `${recorder.sampleCount} SAMPLES RECORDED`,
    'BEAT IT AND THE GHOST BECOMES YOUR NEW BEST.',
  ];
}

// Replay saving: a dated record of each ghost improvement, so the player can
// see how the ghost got faster over the season. The record is a plain object
// the caller persists; the ghost itself stays in memory during the race.
export function ghostReplayRecord(recorder, trackId, previousBest) {
  if (!recorder.hasGhost) return null;
  return {
    trackId,
    bestLap: recorder.bestLap,
    bestLapText: recorder.bestLapText,
    samples: recorder.sampleCount,
    improvedBy: previousBest ? (previousBest - recorder.bestLap) : 0,
    savedAt: new Date().toISOString(),
  };
}
// Ghost history line: how the ghost improved across saved records.
export function ghostHistoryLine(records) {
  if (!records || !records.length) return 'NO GHOST HISTORY YET.';
  const first = records[records.length - 1];
  const latest = records[0];
  const gain = first.bestLap - latest.bestLap;
  return `${records.length} GHOST RECORD${records.length === 1 ? '' : 'S'} — FIRST ${first.bestLapText}, LATEST ${latest.bestLapText}, GAINED ${gain.toFixed(3)}s.`;
}
