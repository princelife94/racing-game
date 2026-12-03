// Spotter: the voice in the driver's ear. Gap to the car ahead and behind in
// seconds, cars on the left and right, blue-flag warnings when lapping, and
// the call when a rival is alongside. Gaps are computed from lap progress,
// the same numbers the position tower uses.
export function createSpotter() {
  let lastCall = 0;
  let lastGapAhead = 0;
  let lastGapBehind = 0;
  function gaps(state) {
    const p = state.player;
    const lapLength = state.built.lapLength;
    const progress = (c) => (c.lap - 1) * lapLength + (c.z >= lapLength ? lapLength : c.z);
    const myProgress = progress(p);
    let ahead = null; let behind = null;
    let aheadGap = Infinity; let behindGap = Infinity;
    for (const c of state.cars) {
      if (c === p || c.isGhost || c.finished) continue;
      const d = progress(c) - myProgress;
      if (d > 0 && d < aheadGap) { aheadGap = d; ahead = c; }
      if (d < 0 && -d < behindGap) { behindGap = -d; behind = c; }
    }
    const speed = Math.max(15, p.speed);
    return {
      ahead: ahead ? { name: ahead.rival.name, gapM: aheadGap, gapS: aheadGap / speed } : null,
      behind: behind ? { name: behind.rival.name, gapM: behindGap, gapS: behindGap / speed } : null,
    };
  }
  function alongside(state) {
    const p = state.player;
    const near = [];
    for (const c of state.cars) {
      if (c === p || c.isGhost || c.finished) continue;
      const dz = Math.abs(c.z - p.z);
      const dx = c.x - p.x;
      if (dz < 40 && Math.abs(dx) < 0.7) near.push({ name: c.rival.name, side: dx > 0 ? 'RIGHT' : 'LEFT', gapM: dz });
    }
    return near;
  }
  // One call per second at most; returns the line or null.
  function call(state) {
    if (state.time - lastCall < 1) return null;
    const g = gaps(state);
    const side = alongside(state);
    let line = null;
    if (side.length) {
      line = `CAR ${side[0].side} — ${side[0].name}. HOLD YOUR LINE.`;
    } else if (g.ahead && Math.abs(g.ahead.gapS - lastGapAhead) > 0.5) {
      line = g.ahead.gapS < 0.5 ? `${g.ahead.name} RIGHT AHEAD — DRAFT AND PASS.` :
        g.ahead.gapS < 1.5 ? `GAP AHEAD ${g.ahead.gapS.toFixed(1)}s — ${g.ahead.name}.` :
        `GAP AHEAD ${g.ahead.gapS.toFixed(1)}s.`;
    } else if (g.behind && Math.abs(g.behind.gapS - lastGapBehind) > 0.5) {
      line = g.behind.gapS < 0.5 ? `${g.behind.name} RIGHT BEHIND — DEFEND THE INSIDE.` :
        `GAP BEHIND ${g.behind.gapS.toFixed(1)}s — ${g.behind.name}.`;
    }
    if (g.ahead) lastGapAhead = g.ahead.gapS;
    if (g.behind) lastGapBehind = g.behind.gapS;
    if (line) lastCall = state.time;
    return line;
  }
  function blueFlag(state) {
    // A faster car is a lap ahead: the backmarker must let it through.
    const p = state.player;
    for (const c of state.cars) {
      if (c === p || c.isGhost || c.finished) continue;
      if (c.lap > p.lap + 1) return `BLUE FLAG — ${c.rival.name} IS A LAP AHEAD. LET THEM THROUGH.`;
    }
    return null;
  }
  return { gaps, alongside, call, blueFlag };
}

// Spotter phrases: the full callbook, by situation, so the voice in the
// driver's ear never repeats itself twice in a race.
export const SPOTTER_CALLS = {
  clearAhead: [
    'CLEAR AHEAD — the road is yours, push.',
    'Nobody in front. Set your own pace.',
    'Clear air. The lap is yours to take.',
  ],
  closing: [
    'You are closing. One more straight and the tow does the work.',
    'The gap is falling. Stay patient — the pass comes to you.',
    'Closing fast. Brake late and take the inside.',
  ],
  defending: [
    'Defend the inside. Do not give them the line.',
    'Car behind is close. Hold your line and make them work for it.',
    'They are on your gearbox. Brake late, stay tidy.',
  ],
  lastLap: [
    'Last lap. Everything is for this lap.',
    'One lap to go. The race is won or lost here.',
    'Final lap — leave nothing on the table.',
  ],
  win: [
    'You have done it. The win is yours.',
    'Chequered flag. Brilliant drive.',
    'That is a win. Take it in.',
  ],
};
// Pick a spotter line for a situation, rotating so it never repeats twice.
export function spotterLine(situation, count) {
  const lines = SPOTTER_CALLS[situation] || [];
  if (!lines.length) return '';
  return lines[count % lines.length];
}
