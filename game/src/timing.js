// Timing tower: live gaps to the cars ahead and behind, in seconds and
// metres, plus the interval to the leader and the last-lap delta. The tower
// is what the position list on the HUD is built from.
export function createTimingTower() {
  function progress(state, c) {
    const lapLength = state.built.lapLength;
    return (c.lap - 1) * lapLength + (c.z >= lapLength ? lapLength : c.z);
  }
  function gaps(state) {
    const p = state.player;
    const myProgress = progress(state, p);
    const speed = Math.max(15, p.speed);
    let ahead = null; let behind = null;
    let aheadGap = Infinity; let behindGap = Infinity;
    for (const c of state.cars) {
      if (c === p || c.isGhost || c.finished) continue;
      const d = progress(state, c) - myProgress;
      if (d > 0 && d < aheadGap) { aheadGap = d; ahead = c; }
      if (d < 0 && -d < behindGap) { behindGap = -d; behind = c; }
    }
    return {
      ahead: ahead ? { name: ahead.rival.name, gapM: aheadGap, gapS: aheadGap / speed } : null,
      behind: behind ? { name: behind.rival.name, gapM: behindGap, gapS: behindGap / speed } : null,
    };
  }
  function intervalToLeader(state) {
    const p = state.player;
    const myProgress = progress(state, p);
    let leader = null; let best = -Infinity;
    for (const c of state.cars) {
      if (c.isGhost) continue;
      const d = progress(state, c);
      if (d > best) { best = d; leader = c; }
    }
    const gapM = best - myProgress;
    const gapS = gapM / Math.max(15, p.speed);
    return { leader: leader === p ? null : leader.rival ? leader.rival.name : 'YOU', gapM, gapS };
  }
  // Full tower rows, with gaps to the car ahead, for the HUD list.
  function tower(state) {
    const order = state.cars.filter((c) => !c.isGhost).slice()
      .sort((a, b) => progress(state, b) - progress(state, a));
    const rows = [];
    let prevProgress = null;
    for (const c of order) {
      const prog = progress(state, c);
      const gapToAhead = prevProgress === null ? 0 : prevProgress - prog;
      rows.push({
        pos: rows.length + 1,
        name: c.isPlayer ? 'YOU' : c.rival.name,
        car: c.car.name,
        gapToAheadM: gapToAhead,
        gapToAheadS: gapToAhead / Math.max(15, c.speed),
        lap: c.lap,
        isPlayer: c.isPlayer,
      });
      prevProgress = prog;
    }
    return rows;
  }
  function lastLapDelta(state) {
    const p = state.player;
    if (!p.lapTimes.length || p.lapTimes.length < 2) return null;
    const last = p.lapTimes[p.lapTimes.length - 1];
    const prev = p.lapTimes[p.lapTimes.length - 2];
    return { last, prev, delta: last - prev };
  }
  return { gaps, intervalToLeader, tower, lastLapDelta };
}
// Format a gap: "+1.234" seconds or "+45m".
export function formatGap(seconds, metres) {
  if (seconds === 0) return 'LEADER';
  if (seconds < 10) return `+${seconds.toFixed(3)}s`;
  return `+${Math.round(metres)}m`;
}
