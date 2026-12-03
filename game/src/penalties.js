// Race penalties: track limits, jump starts, corner cutting and collisions
// with rivals are policed. Warnings stack; three warnings become a 5-second
// time penalty added to the race time. The HUD shows the count live.
export const PENALTY_TYPES = {
  trackLimits: { name: 'TRACK LIMITS', desc: 'All four wheels off the asphalt.' },
  jumpStart: { name: 'JUMP START', desc: 'Moving before the green light.' },
  cornerCut: { name: 'CORNER CUT', desc: 'Gaining time by cutting a corner.' },
  contact: { name: 'CONTACT', desc: 'Causing a collision with a rival.' },
};
export function createPenaltySystem() {
  const warnings = []; // {type, lap, time, text}
  let timePenalty = 0; // seconds added to the race time
  let lastOffTrackStart = 0;
  function add(type, lap, time) {
    const def = PENALTY_TYPES[type];
    warnings.push({ type, name: def.name, lap, time, text: def.desc });
    if (warnings.length % 3 === 0) {
      timePenalty += 5;
      return { warning: def.name, penalty: true, total: timePenalty };
    }
    return { warning: def.name, penalty: false, total: timePenalty };
  }
  function trackLimitsOffTrack(isOffTrack, lap, time) {
    if (isOffTrack && !lastOffTrackStart) lastOffTrackStart = time;
    if (!isOffTrack && lastOffTrackStart) {
      const duration = time - lastOffTrackStart;
      lastOffTrackStart = 0;
      if (duration > 2.5) return add('trackLimits', lap, time);
    }
    return null;
  }
  function jumpStart(movedBeforeGreen) {
    if (movedBeforeGreen) return add('jumpStart', 1, 0);
    return null;
  }
  function contactPenalty(lap, time) {
    return add('contact', lap, time);
  }
  function cornerCut(gainedTime, lap, time) {
    if (gainedTime > 0.5) return add('cornerCut', lap, time);
    return null;
  }
  function totalPenalty() { return timePenalty; }
  function warningCount() { return warnings.length; }
  function summaryLines() {
    if (!warnings.length) return ['NO PENALTIES — a clean race, nothing for the stewards to write about.'];
    const lines = warnings.map((w) => `LAP ${w.lap} — ${w.name}: ${w.text}`);
    if (timePenalty > 0) lines.push(`TIME PENALTY +${timePenalty}s ADDED TO RACE TIME`);
    return lines;
  }
  function reset() {
    warnings.length = 0;
    timePenalty = 0;
    lastOffTrackStart = 0;
  }
  return {
    add, trackLimitsOffTrack, jumpStart, contactPenalty, cornerCut,
    totalPenalty, warningCount, summaryLines, reset,
    get warnings() { return warnings; },
  };
}
// Steward verdicts: one line per penalty, written like a decision document.
export function stewardVerdict(warning) {
  const table = {
    trackLimits: 'The stewards note the car left the track and gained an advantage. Warning.',
    jumpStart: 'The car moved before the green light. The start is under investigation.',
    cornerCut: 'The car cut the corner and gained time. The time is given back.',
    contact: 'Contact with another car. The stewards will review the incident.',
  };
  return table[warning.type] || 'Incident noted.';
}
