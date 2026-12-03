// Commentary: short race-engineer lines for every event, picked by a seeded
// roll so the same race reads the same way twice. Lines are written per rival
// (each driver has a voice) and per situation (overtake, defend, draft, drift,
// weather, last lap, finish). Nothing here is random flavour for its own sake:
// every line names a system the game actually simulates.
import { createRandom } from './random.js';

const RIVAL_LINES = {
  'AXEL VOLT': ['VOLT dives late again — that is not bravery, that is arithmetic.', 'VOLT leaves no room. Take the outside or take the wall.', 'VOLT brakes later than the data says is possible.'],
  'NOVA REYES': ['REYES is a metronome — same line, same speed, every lap.', 'REYES never makes the mistake. You have to make the move.', 'REYES is quickest when nothing happens. Make something happen.'],
  'ORION KANE': ['KANE owns the corners. Beat him on the straight or not at all.', 'KANE through the complex — that is the line to study.', 'KANE is untouchable in the twisty parts.'],
  'MIRA SOL': ['SOL is faster in the wet. The rain is her home track.', 'SOL finds grip where the rest of us find spray.', 'In the rain, SOL is the benchmark.'],
  'JOLT PARK': ['PARK launches like a rocket and defends like a wall.', 'PARK won the start. The race is the next 3 laps.', 'PARK is quick off the line and stubborn after it.'],
  'SABLE WREN': ['WREN is a wall with a rear wing. Overtaking costs a full lap.', 'WREN defends the inside and dares you to try the outside.', 'WREN gives nothing away for free.'],
  'KAI MERIDIAN': ['MERIDIAN is the championship leader for a reason.', 'MERIDIAN has no weakness on the sheet. Find one on track.', 'MERIDIAN — quick everywhere, weak nowhere.'],
};
const OVERTAKE_LINES = [
  'CLEAN PASS — the draft did the work, the brakes finished it.',
  'THROUGH — one place gained, seven to go.',
  'OVERTAKE — late braking, early throttle, job done.',
  'PAST — that is how you use a slipstream.',
];
const DEFEND_LINES = [
  'THEY ARE ALL OVER YOUR REAR WING — hold the inside.',
  'DEFEND — one move, early, and make it stick.',
  'MIRRORS FULL — the car behind is quicker on the straight.',
];
const DRAFT_LINES = [
  'TUCKED IN — the air is doing the work now.',
  'SLIPSTREAM — stay there and the nitro refills itself.',
  'DRAFTING — free speed, free nitro. Do not lift.',
];
const DRIFT_LINES = [
  'SLIDE HELD — the tank is charging while the tyres complain.',
  'DRIFT — angle looks good, keep the throttle steady.',
  ' sideways is fast today — the drift is paying for the nitro.',
];
const WEATHER_LINES = {
  rain: ['RAIN — grip 0.85. Brake twenty metres earlier than dry.', 'WET TRACK — the painted lines are ice. Avoid them.', 'SPRAY — visibility is down, the grip number is the truth.'],
  snow: ['SNOW — grip 0.75, the lowest on the calendar. Patience wins.', 'ICE — every input half as sharp, twice as early.'],
  fog: ['FOG — visibility down 40%. The braking markers are your eyes.', 'FOG — you cannot see the corner, but the line knows where it is.'],
  night: ['NIGHT — the neon is bright, the braking points are not. Trust the markers.', 'NIGHT RACING — headlights on, nerves steady.'],
  clear: ['CLEAR — full grip, full visibility. No excuses left.', 'DRY AND CLEAR — this is the lap the car was built for.'],
  dusk: ['DUSK — the light is dropping and the grip with it.'],
};
const LAST_LAP_LINES = [
  'LAST LAP — everything you saved is for this lap.',
  'FINAL LAP — the tank, the tyres, the nerve: spend them all now.',
  'ONE LAP LEFT — no more saving, no more waiting.',
];
const FINISH_LINES = {
  win: ['WIN — the flag is yours. The championship table moves.', 'P1 — clean, quick, and nobody to thank but the right foot.'],
  podium: ['PODIUM — points banked, pride intact.', 'TOP THREE — the champagne is cold and the table is closer.'],
  points: ['POINTS — not the win, but the season is long.', 'IN THE POINTS — the car comes home and the wallet grows.'],
  last: ['LAST — the data will say why. Read it, then go again.', 'P8 — a hard day. The school circuit is waiting.'],
};
export function createCommentary(seed) {
  const rng = createRandom(seed);
  function pick(list) { return list[Math.floor(rng() * list.length)]; }
  return {
    rival(name) { return pick(RIVAL_LINES[name] || ['A RIVAL — quick, and not giving anything away.']); },
    overtake() { return pick(OVERTAKE_LINES); },
    defend() { return pick(DEFEND_LINES); },
    draft() { return pick(DRAFT_LINES); },
    drift() { return pick(DRIFT_LINES); },
    weather(key) { return pick(WEATHER_LINES[key] || WEATHER_LINES.clear); },
    lastLap() { return pick(LAST_LAP_LINES); },
    finish(position) {
      if (position === 1) return pick(FINISH_LINES.win);
      if (position <= 3) return pick(FINISH_LINES.podium);
      if (position <= 6) return pick(FINISH_LINES.points);
      return pick(FINISH_LINES.last);
    },
    // A pre-race briefing: track, weather, rival to watch, one tip.
    briefing(track, weatherKey, rivalToWatch) {
      return [
        `${track.name.toUpperCase()} — ${track.lengthKm.toFixed(1)} KM, ${track.curves} CORNERS, ${track.surface.toUpperCase()}`,
        `WEATHER ${weatherKey.toUpperCase()} — GRIP ${(track.grip * 1.0).toFixed(2)} BASE`,
        `WATCH ${rivalToWatch} — ${pick(RIVAL_LINES[rivalToWatch] || ['quick.'])}`,
        pick(WEATHER_LINES[weatherKey] || WEATHER_LINES.clear),
      ];
    },
  };
}
