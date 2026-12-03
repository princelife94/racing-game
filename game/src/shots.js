// Screenshot scenes behind ?shot=select|race|garage|results. Each one plays the
// real rules forward from a fresh race for a fixed number of steps, steered by a
// simple autopilot (follow the racing line, brake for corners, nitro on
// straights, draft when a rival is ahead), so the frame is what a real race
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { TRACKS, SECTOR_TARGETS, clamp } from './data.js';
import { cornerAhead, racingLineOffset, segmentAt } from './trackgen.js';
import { kmh } from './data.js';

function parseRecord(text) {
  const [m, s] = text.split(':');
  return Number(m) * 60 + Number(s);
}
// Demo garage timing for the ?shot=garage scene: best laps just off record
// pace on the three tracks the panel lists, plus the sector splits of the
// best lap on Neon Harbor with deltas to the record sectors. Same fake-data
// convention as showResultsShot (main.js): staging only, never written to
// the player's stored best laps — garageView() lets real laps override it.
export function demoGarage() {
  const bestLaps = {};
  for (const t of TRACKS.slice(0, 3)) bestLaps[t.id] = +(parseRecord(t.record) * 1.02).toFixed(3);
  const t0 = TRACKS[0];
  const rec = parseRecord(t0.record);
  const best = bestLaps[t0.id];
  const splits = SECTOR_TARGETS[t0.id].map((s) => Math.round(s * best / rec * 1000) / 1000);
  const drift = Math.round((best - splits.reduce((a, b) => a + b, 0)) * 1000) / 1000;
  if (drift !== 0) splits[0] = Math.round((splits[0] + drift) * 1000) / 1000;
  return {
    bestLaps,
    sectors: {
      trackId: t0.id, trackName: t0.short, bestLap: best, record: rec,
      recordHolder: t0.bestDriver, splits, bestSectors: SECTOR_TARGETS[t0.id],
    },
  };
}

const RACE_SECONDS = 290; // race shot: mid-lap 2 on Rain Docks (lap 1 takes
// ~182 s at this pace, so 290 s is 52% through lap 2): lap 1 is banked, so
// BEST has a value, S1 holds a lap-2 time with a live delta, S2/S3 hold
// lap-1 times with deltas. The old 42 s was still in lap 1, sector 1 —
// every sector read --:-- and BEST was empty.
const SAMPLE = STEP;

// Autopilot input for one step of the race in `race` (a physics state object).
// The pilot follows the racing line, brakes for corners, takes the draft when
// a rival is ahead on a straight, and spends nitro on corner exits.
export function autopilotInput(race) {
  const p = race.player;
  const seg = segmentAt(race.built, p.z);
  const line = racingLineOffset(race.built, seg.index, 6);
  const ahead = cornerAhead(race.built, seg.index);
  const speedKmh = kmh(p.speed);
  // Steer toward the racing line, with a feed-forward term for the corner.
  // The gain has to stay hard (2.2): centrifugal push at speed needs full
  // lock to hold the line, and a soft gain runs the car wide off the
  // asphalt instead (28% off-track, laps 50 s slower). Sweeping across the
  // road came from the traffic override flipping sides every step, not from
  // this gain — so the traffic side is latched below, never re-picked
  // mid-overtake.
  let steer = clamp((line - p.x) * 2.2 - seg.curve * 0.12, -1, 1);
  if (Math.abs(steer) < 0.08) steer = 0;
  // Traffic: the pilot is faster than the pack on straights and must get
  // through it without contact — each hit is a steward warning plus damage,
  // and a sustained overlap used to re-fire every 1.2 s. Rule: pick the
  // nearest car ahead, commit to passing it on the side AWAY from it, and
  // hold that side until it is behind us or far ahead. Re-picking the side
  // every step made the pilot slalom through the pack and cross a rival's
  // nose every few seconds; a latched side lets the pilot go around. If
  // directly behind a slower car and about to touch it, lift until the
  // lateral gap opens. In a corner, do not dice: lift and hold position
  // until the corner opens out.
  let lift = false;
  let drafting = false;
  const signedGap = (c) => {
    const g = ((c.z - p.z) % race.built.lapLength + race.built.lapLength) % race.built.lapLength;
    return g > race.built.lapLength / 2 ? g - race.built.lapLength : g;
  };
  let nearest = null; let nearestGap = Infinity;
  for (const c of race.cars) {
    if (c === p || c.isGhost || c.finished) continue;
    const gap = signedGap(c);
    if (gap > 0 && gap < nearestGap) { nearestGap = gap; nearest = c; }
  }
  // Latched overtake target: keep it while it is ahead within 150 m or
  // alongside us; drop it once it is 40 m behind or 150 m ahead.
  if (p.passCar) {
    const g = signedGap(p.passCar);
    if (p.passCar.finished || g < -40 || g > 150) { p.passCar = null; p.passSide = 0; }
  }
  if (!p.passCar && nearest && nearestGap < 120) {
    p.passCar = nearest;
    p.passSide = nearest.x < 0 ? 1 : -1; // rival left of centre: pass right, else left
  }
  if (p.passCar && nearestGap < 150) {
    const target = p.passCar;
    const dx = target.x - p.x;
    const gapToTarget = signedGap(target);
    const closing = speedKmh > kmh(target.speed);
    if (Math.abs(seg.curve) < 1.5) {
      steer = clamp((p.passSide * 0.78 - p.x) * 2.2, -1, 1);
      drafting = true;
      if (gapToTarget > 0 && gapToTarget < 30 && Math.abs(dx) < 0.45 && closing) lift = true;
    } else if (gapToTarget > 0 && gapToTarget < 40 && Math.abs(dx) < 0.5 && kmh(target.speed) < speedKmh) {
      lift = true;
    }
  }
  // Brake when a hard corner is close and the car is fast.
  const brake = ahead.metres < 170 && Math.abs(ahead.curve) > 2.5 && speedKmh > 150;
  // Nitro on a straight, with a full-enough tank — or on a corner exit.
  const nitro = !brake && !lift && Math.abs(seg.curve) < 1 && speedKmh > 90 && p.nitro > 25;
  // Drift through medium corners at speed.
  const drift = !brake && !drafting && Math.abs(seg.curve) > 2 && speedKmh > 120 && Math.abs(steer) > 0.4;
  return { throttle: !brake && !lift, brake, steer, nitro, drift };
}
// Step a physics wrapper forward for `seconds` using the autopilot.
export function simulateRace(wrapper, seconds) {
  const input = { throttle: true, brake: false, steer: 0, nitro: false, drift: false };
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const next = autopilotInput(wrapper.state);
    input.throttle = next.throttle; input.brake = next.brake;
    input.steer = next.steer; input.nitro = next.nitro; input.drift = next.drift;
    wrapper.step(STEP, input);
    if (wrapper.state.finished) break;
  }
  return wrapper.state;
}
// Stage one named shot on the app harness. The harness is the object main.js
// builds: it can open select/garage/results screens and start races.
export function stageShot(name, app) {
  if (name === 'garage') {
    app.showGarage();
    app.stagedGarage = demoGarage();
    return { screen: 'garage' };
  }
  if (name === 'results') {
    app.showResultsShot();
    return { screen: 'results' };
  }
  if (name === 'race') {
    const wrapper = app.startRaceShot();
    simulateRace(wrapper, RACE_SECONDS);
    // Park the player mid-pack in the rain with a drafting banner up.
    const st = wrapper.state;
    st.message = 'DRAFTING +8% SPEED';
    st.messageUntil = 9999;
    st.player.drafting = true;
    return { screen: 'race', race: st };
  }
  app.showSelect();
  return { screen: 'select' };
}
