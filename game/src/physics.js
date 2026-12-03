// Race physics and AI. One fixed-step update per frame.
// Player: arcade model — acceleration from the tuned car, steering scaled by
// speed and grip, nitro boost, drift slide, off-track drag, collisions.
// Rivals: each follows the racing line with a skill-based target speed, brakes
// for corners, burns nitro on straights, and defends when the player is close.
// The race keeps: lap + sector times, live delta to best, position tower,
// tyre wear, nitro, drafting, drift score, event feed, championship points.
import {
  CAM_HEIGHT, COLLISION_SLOW, BARRIER_SLOW, DRAFT_RANGE, DRAFT_RECHARGE,
  DRAFT_SPEED, DRIFT_CHARGE, DRIFT_MIN_SPEED, MAX_SPEED_MS, NITRO_BOOST,
  NITRO_DRAIN, OFFROAD_LIMIT, POINTS_TABLE, RACE_LAPS, ROAD_LIMIT, SEG_LEN,
  STEP, TIRE_GRIP_FLOOR, TIRE_WEAR_PER_LAP, WEATHER,
} from './config.js';
import { CARS, RIVALS, clamp, formatDelta, kmh, msFromKmh, tunedCar } from './data.js';
import { buildTrack, cornerAhead, racingLineOffset, sectorAt, segmentAt } from './trackgen.js';
import { createRandom, range } from './random.js';
import { createWeatherSystem, weatherAdvice } from './weather.js';
import { createDamage } from './damage.js';
import { createPenaltySystem } from './penalties.js';
import { createFlagSystem } from './flags.js';
import { createSpotter } from './spotter.js';
import { compoundById, fuelById } from './strategy.js';
import { defendTarget, mistakeCost, mistakeRate, wantsNitro } from './ai.js';

export const EVENT_COLLISION = 1;
export const EVENT_OVERTAKE = 2;
export const EVENT_LAP = 4;
export const EVENT_FINISH = 8;
export const EVENT_SECTOR = 16;
export const EVENT_DRIFT = 32;

function rivalTargetSpeed(rival, car, segCurve, grip, rng) {
  // Base pace from the rival's car top speed, trimmed by cornering skill in bends.
  // Corner penalty is deliberately heavy: rivals must brake for hard corners
  // the way the player has to (centrifugal push forces the player down to
  // ~150 km/h), otherwise the AI walks away by ~25 s a lap.
  const cornerPenalty = Math.min(0.50, Math.abs(segCurve) * 0.15 * (1.15 - rival.corner / 100));
  const base = msFromKmh(car.topSpeed) * (0.80 + rival.corner / 900) * grip;
  const skillJitter = 1 + (rng() - 0.5) * 0.02;
  return base * (1 - cornerPenalty) * skillJitter;
}

export function createRace(opts) {
  const { track, car, mode, owned, seed, weatherKey, rivals, ghostBest } = opts;
  const rng = createRandom(seed);
  const built = buildTrack(track);
  const stats = tunedCar(car, owned);
  const weather = WEATHER[weatherKey || track.weather] || WEATHER.clear;
  // Strategy: tyre compound and fuel load, chosen on the select screen.
  const compound = compoundById(opts.tyre || 'medium');
  const fuel = fuelById(opts.fuel || 'standard');
  const wetPenalty = compound.id === 'wet' && weatherKey !== 'rain' && weatherKey !== 'snow' ? 0.92 : 1;
  let gripBase = track.grip * weather.grip * stats.grip * compound.grip * wetPenalty;
  // Weather Master: the forecast rolls every lap, grip and visibility blend.
  const weatherSys = mode && mode.id === 'weather'
    ? createWeatherSystem(weatherKey || track.weather, seed, totalLaps) : null;
  // Damage: collisions hurt the car until the garage repairs it.
  const damage = createDamage();
  // Stewards: track limits, contact and jump starts are policed.
  const penaltySys = createPenaltySystem();
  // Flags: yellow after a heavy crash, chequered at the finish.
  const flagSys = createFlagSystem();
  const spotter = createSpotter();
  const playerTop = msFromKmh(stats.topSpeed) * gripBase;
  const accelRate = (msFromKmh(100) / Math.max(1.6, stats.accel)) * (1 + fuel.accelBonus); // m/s^2 to 100 km/h
  const steerRate = 2.1 + stats.handling / 55; // lateral speed factor
  const totalLaps = mode && mode.laps ? mode.laps : RACE_LAPS;
  const useGhost = !!(mode && mode.ghost && ghostBest);
  // Grid: rivals take slots around the player's grid position (from
  // qualifying, or last by default). Slot 1 is the front of the grid.
  const playerSlot = opts.gridPos || 7 + 1;
  let slot = 1;
  const grid = (rivals || []).map((rival, i) => {
    if (slot === playerSlot) slot += 1;
    const mySlot = slot; slot += 1;
    const rcar = CARS.find((c) => c.name === rival.car) || CARS[0];
    return {
      rival, car: rcar, isPlayer: false, isGhost: false,
      z: built.lapLength - mySlot * 55, x: (rng() - 0.5) * 1.1,
      speed: 0, lap: 1, finished: false, finishTime: 0, bestLap: 0,
      lapStart: 0, sectorStart: 0, sector: 0, nitro: rcar.nitro,
      targetX: 0, wobble: rng() * Math.PI * 2, lapsDone: 0,
      lapTimes: [], sectorTimes: [[], [], []], lastLapTime: 0,
    };
  });
  const player = {
    rival: null, car, isPlayer: true, isGhost: false,
    z: built.lapLength - playerSlot * 55, x: 0, speed: 0, lap: 1,
    finished: false, finishTime: 0, bestLap: 0, lapStart: 0, sectorStart: 0,
    sector: 0, nitro: stats.nitro, nitroMax: stats.nitro, targetX: 0,
    lapTimes: [], sectorTimes: [[], [], []], lastLapTime: 0, lapsDone: 0,
    driftAngle: 0, driftScore: 0, driftTime: 0, drafting: false, draftMetres: 0,
    offTrack: false, tire: 100, collisions: 0, overtakes: 0, topSpeedSeen: 0,
    nitroUsed: 0, sectorBest: [0, 0, 0], raceTime: 0,
  };
  const ghost = useGhost ? {
    rival: null, car, isPlayer: false, isGhost: true, z: built.lapLength - 60, x: 0,
    speed: 0, lap: 1, finished: false, finishTime: 0, bestLap: ghostBest, lapStart: 0,
    sectorStart: 0, sector: 0, nitro: 0, targetX: 0, lapTimes: [], sectorTimes: [[], [], []],
    lastLapTime: 0, lapsDone: 0, pace: built.lapLength / ghostBest,
  } : null;
  const cars = ghost ? [...grid, ghost, player] : [...grid, player];
  // The grid sits just behind the start line (z near the lap end). The first
  // wrap past the line starts lap 1 — it must not count as a completed lap —
  // and the starting sector is sector 3, not sector 1.
  for (const c of cars) {
    c.started = false;
    c.sector = sectorAt(built, c.z).sector;
  }
  const state = {
    built, track, car, stats, mode, weather, weatherKey: weatherKey || track.weather, gripBase, playerTop, accelRate, steerRate,
    compound, fuel,
    cars, player, ghost, grid, rng, totalLaps, time: 0, countdown: 3.2, running: false,
    finished: false, results: null, feed: [], position: cars.length, lastPosition: cars.length,
    lapDelta: 0, sectorDelta: 0, sectorTimes: [0, 0, 0], bestLap: ghostBest || 0,
    championship: null, paused: false, events: 0, message: '', messageUntil: 0,
    trialProgress: {}, trialDone: {}, schoolLine: 0, flatOutTime: 0, cleanLap: true,
    draftStreak: 0, brakeLateCount: 0, nitroExitCount: 0, lineTime: 0,
    weatherSys, damage, gripBaseMutable: gripBase, lastLapChecked: 1,
    penaltySys, flagSys, spotter,
  };
  function pushFeed(text, kind) {
    // The same line twice on screen reads as a copy error (rival-vs-rival
    // passes re-fire legitimately); skip it while it is still showing.
    if (state.feed.some((f) => f.text === text)) return;
    state.feed.unshift({ text, kind: kind || 'info', t: state.time });
    if (state.feed.length > 6) state.feed.pop();
  }
  function banner(text, seconds) {
    state.message = text; state.messageUntil = state.time + (seconds || 2.2);
  }
  function lapProgress(c) {
    return (c.lap - 1) * built.lapLength + (c.z >= built.lapLength ? built.lapLength : c.z);
  }
  function computePositions() {
    const order = cars.slice().sort((a, b) => lapProgress(b) - lapProgress(a));
    const pos = new Map(order.map((c, i) => [c, i + 1]));
    state.position = pos.get(player) || cars.length;
    if (state.position < state.lastPosition) {
      player.overtakes += 1;
      pushFeed(`OVERTAKE — P${state.position} of ${cars.length}`, 'good');
      state.events |= EVENT_OVERTAKE;
    }
    state.lastPosition = state.position;
    state.order = order;
    return order;
  }
  // Final order: finished cars by finish time (ascending), then cars still
  // racing by track progress. Live positions during the race still come from
  // lapProgress (computePositions), but the result must rank by when each car
  // actually crossed the line: a finished car frozen just past the line sits
  // at z≈0, so lapProgress would rank it by a metre of post-finish drift
  // instead of its time. Cars with no finishTime (not finished, or the ghost,
  // which never records one) stay in the still-racing group.
  function finishOrder() {
    const done = cars.filter((c) => c.finished && c.finishTime > 0)
      .sort((a, b) => a.finishTime - b.finishTime);
    const racing = cars.filter((c) => !(c.finished && c.finishTime > 0))
      .sort((a, b) => lapProgress(b) - lapProgress(a));
    return [...done, ...racing];
  }
  function finishCar(c) {
    c.finished = true;
    // Time penalties from the stewards are added to the race time.
    c.finishTime = (c.raceTime || state.time) + (c.isPlayer ? penaltySys.totalPenalty() : 0);
    if (c.isPlayer) {
      flagSys.onFinish(state.time);
      state.finished = true; state.events |= EVENT_FINISH;
      const order = finishOrder();
      state.order = order;
      state.position = order.indexOf(player) + 1;
      // Cars still racing get a projected time strictly after every finished
      // time: the old state.time + i*2.4 projection could land below the
      // player's own penalised finish time, so the table was not in time
      // order at all (a car shown behind the player with a faster time).
      const finishedTimes = order.filter((o) => o.finishTime > 0).map((o) => o.finishTime);
      const floor = finishedTimes.length ? Math.max(...finishedTimes) : state.time;
      let extra = 0;
      const results = order.map((o, i) => {
        let t = o.finishTime;
        if (!t) { extra += 2.4; t = floor + extra; }
        return {
          pos: i + 1, name: o.isPlayer ? 'YOU' : o.isGhost ? 'GHOST' : o.rival.name,
          car: o.car.name, time: t,
          bestLap: o.bestLap || o.lastLapTime, color: o.isPlayer ? car.color : o.isGhost ? '#aaaaaa' : o.rival.color,
        };
      });
      state.results = results;
      banner(state.position === 1 ? 'YOU WIN — P1' : `FINISHED P${state.position}`, 4);
      pushFeed(`RACE OVER — P${state.position} of ${cars.length}`, state.position === 1 ? 'good' : 'info');
    }
  }
  function crossLap(c, isPlayer) {
    if (!c.started) {
      // First wrap: crossing the start line from the grid. Lap 1 starts here.
      c.started = true;
      c.lapStart = state.time; c.sectorStart = state.time; c.sector = 0;
      return;
    }
    const lapTime = state.time - c.lapStart;
    c.lapTimes.push(lapTime);
    c.lastLapTime = lapTime;
    if (lapTime > 0 && (!c.bestLap || lapTime < c.bestLap)) c.bestLap = lapTime;
    // Sector 3 ends at the line: record it here, the same way crossSector
    // records sectors 1-2. The old code reset the sector without recording,
    // so S3 was --:-- in every race and its best never existed.
    const s3Time = state.time - c.sectorStart;
    c.sectorTimes[2].push(s3Time);
    if (isPlayer) {
      state.sectorTimes[2] = s3Time;
      const s3Prev = c.sectorBest[2];
      state.sectorDelta = s3Prev ? s3Time - s3Prev : 0;
      if (!s3Prev || s3Time < s3Prev) c.sectorBest[2] = s3Time;
      state.events |= EVENT_SECTOR;
      pushFeed(`SECTOR 3 — ${s3Time.toFixed(3)}s ${s3Prev ? formatDelta(s3Time - s3Prev) : ''}`, s3Prev && s3Time < s3Prev ? 'good' : 'info');
      if (c.sectorBest.filter((s) => s > 0).length === 3) completeTrial('sector-green', 3);
    }
    c.lapStart = state.time; c.sectorStart = state.time; c.sector = 0;
    c.lapsDone += 1;
    if (isPlayer) {
      state.events |= EVENT_LAP;
      const prevBest = state.bestLap;
      state.lapDelta = prevBest ? lapTime - prevBest : 0;
      if (!prevBest || lapTime < prevBest) state.bestLap = lapTime;
      pushFeed(`LAP ${c.lap - 1} — ${lapTime.toFixed(3)}s ${prevBest ? formatDelta(lapTime - prevBest) : ''}`, lapTime < prevBest ? 'good' : 'info');
      // Tyre wear: one lap costs grip. Softs wear 1.6x, hards 0.6x.
      player.tire = Math.max(58, player.tire - TIRE_WEAR_PER_LAP * compound.wear);
      if (player.tire <= 78 && player.tire + TIRE_WEAR_PER_LAP * compound.wear > 78) pushFeed('TYRES 78% — GRIP FALLING', 'warn');
      // School trial: clean lap.
      if (state.cleanLap) completeTrial('clean-lap', 1);
      state.cleanLap = true;
      if (player.nitro > player.nitroMax * 0.6) completeTrial('nitro-save', 1);
    }
    if (c.lapsDone >= totalLaps) finishCar(c);
    else c.lap += 1;
  }
  function crossSector(c, isPlayer) {
    const t = state.time - c.sectorStart;
    c.sectorTimes[c.sector].push(t);
    if (isPlayer) {
      state.sectorTimes[c.sector] = t;
      const prev = c.sectorBest[c.sector];
      state.sectorDelta = prev ? t - prev : 0;
      if (!prev || t < prev) c.sectorBest[c.sector] = t;
      state.events |= EVENT_SECTOR;
      pushFeed(`SECTOR ${c.sector + 1} — ${t.toFixed(3)}s ${prev ? formatDelta(t - prev) : ''}`, prev && t < prev ? 'good' : 'info');
      if (c.sectorBest.filter((s) => s > 0).length === 3) completeTrial('sector-green', 3);
    }
    c.sectorStart = state.time; c.sector += 1;
  }
  function completeTrial(id, value) {
    state.trialProgress[id] = Math.max(state.trialProgress[id] || 0, value);
    const trial = state.trialDefs ? state.trialDefs.find((t) => t.id === id) : null;
    if (trial && state.trialProgress[id] >= trial.target && !state.trialDone[id]) {
      state.trialDone[id] = true;
      pushFeed(`TRIAL COMPLETE — ${trial.name}`, 'good');
      banner(`TRIAL COMPLETE — ${trial.name}`, 2.5);
    }
  }
  state.completeTrial = completeTrial;
  state.pushFeed = pushFeed;
  state.banner = banner;

  function stepPlayer(dt, input) {
    const p = player;
    const seg = segmentAt(built, p.z);
    const curve = seg.curve;
    const grip = gripBase * (TIRE_GRIP_FLOOR + (1 - TIRE_GRIP_FLOOR) * (p.tire / 100)) * (p.offTrack ? 0.6 : 1);
    p.gripNow = grip;
    const speedKmh = kmh(p.speed);
    // Throttle / brake. Launch boost applies for 2 s after the green light.
    const launch = state.time - (state.goTime || 0) < 2 ? (state.launchBoost || 1) : 1;
    if (input.throttle) p.speed += accelRate * launch * dt * (p.speed < playerTop ? 1 : 0.15);
    else p.speed -= accelRate * 0.35 * dt;
    if (input.brake) p.speed -= accelRate * 1.9 * dt;
    // Drag and rolling resistance grow with speed.
    p.speed -= p.speed * 0.12 * dt + 0.4 * dt;
    // Nitro: SPACE burns the tank for a big multiplier; empty tank = no boost.
    p.nitroFiring = false;
    if (input.nitro && p.nitro > 0 && speedKmh > 40) {
      p.nitroFiring = true;
      p.speed += accelRate * 1.15 * dt;
      p.nitro = Math.max(0, p.nitro - NITRO_DRAIN * dt);
      p.nitroUsed += NITRO_DRAIN * dt;
    }
    if (p.speed > playerTop * (p.nitroFiring ? NITRO_BOOST : 1)) p.speed = playerTop * (p.nitroFiring ? NITRO_BOOST : 1);
    if (p.speed > MAX_SPEED_MS) p.speed = MAX_SPEED_MS;
    if (p.speed < 0) p.speed = 0;
    // Damage trims the top speed: a hurt car cannot reach its stock maximum.
    const effectiveTop = Math.max(msFromKmh(120), playerTop - msFromKmh(damage.topSpeedPenalty()));
    if (p.speed > effectiveTop * (p.nitroFiring ? NITRO_BOOST : 1)) p.speed = effectiveTop * (p.nitroFiring ? NITRO_BOOST : 1);
    // Steering: full lock only at low speed; grip and drift shape the turn.
    const steer = input.steer;
    const speedFactor = clamp(speedKmh / 120, 0.25, 1);
    const steerAuthority = steerRate * (1.15 - speedFactor * 0.55) * grip;
    p.x += steer * steerAuthority * dt * (0.45 + speedKmh / 220);
    // Centrifugal push: corners shove the car outward.
    p.x -= curve * dt * (speedKmh / 300) * 0.55 * (2 - grip);
    // Drift: SHIFT + steer at speed slides the car and charges nitro.
    p.drifting = false;
    if (input.drift && speedKmh > DRIFT_MIN_SPEED && steer !== 0) {
      p.drifting = true;
      p.driftAngle = clamp(p.driftAngle + steer * 38 * dt, -52, 52);
      p.driftTime += dt;
      p.driftScore += Math.abs(p.driftAngle) * dt * 2.2;
      p.nitro = Math.min(p.nitroMax, p.nitro + DRIFT_CHARGE * dt);
      p.x += steer * 0.55 * dt;
      if (Math.abs(p.driftAngle) > 30 && p.driftTime > 2) completeTrial('drift-30', 2);
      if (p.driftTime > 0.4 && Math.floor(p.driftScore / 120) > Math.floor((p.driftScore - Math.abs(p.driftAngle) * dt * 2.2) / 120)) {
        pushFeed(`DRIFT +${Math.round(p.driftScore)}`, 'good');
        state.events |= EVENT_DRIFT;
      }
    } else {
      p.driftAngle *= Math.max(0, 1 - 6 * dt);
      if (Math.abs(p.driftAngle) < 2) { p.driftAngle = 0; p.driftTime = 0; }
    }
    // Off-track: beyond the asphalt the car drags hard.
    p.offTrack = Math.abs(p.x) > ROAD_LIMIT;
    if (p.offTrack) {
      p.speed *= Math.max(0, 1 - 0.55 * dt);
      if (Math.abs(p.x) > OFFROAD_LIMIT) p.speed *= Math.max(0, 1 - 0.4 * dt);
      state.cleanLap = false;
      // Sustained off-track running damages suspension and tyres.
      if (!p.lastDamageT || state.time - p.lastDamageT > 2) {
        damage.hit('offtrack', 0.6);
        p.lastDamageT = state.time;
      }
      // Track limits: more than 2.5 s off the asphalt earns a warning.
      const pen = penaltySys.trackLimitsOffTrack(true, p.lap, state.time);
      if (pen) pushFeed(`STEWARDS — ${pen.warning}${pen.penalty ? ' · +5s PENALTY' : ''}`, 'warn');
    } else {
      penaltySys.trackLimitsOffTrack(false, p.lap, state.time);
    }
    // Barriers: the road edge is a wall.
    if (Math.abs(p.x) > 2.1) {
      p.x = Math.sign(p.x) * 2.1;
      if (p.speed > 8) {
        const loss = kmh(p.speed) * (1 - BARRIER_SLOW);
        p.speed *= BARRIER_SLOW;
        pushFeed(`BARRIER HIT -${Math.round(loss)} km/h`, 'bad');
        damage.hit('barrier', 1);
        const pen = penaltySys.contactPenalty(p.lap, state.time);
        if (pen) pushFeed(`STEWARDS — ${pen.warning}${pen.penalty ? ' · +5s PENALTY' : ''}`, 'warn');
        if (loss > 80) { flagSys.onHeavyCrash(state.time); pushFeed('YELLOW FLAG — NO OVERTAKING', 'warn'); }
        p.collisions += 1; state.cleanLap = false; state.events |= EVENT_COLLISION;
      }
    }
    // Jump start: throttle before the green light is a warning from the
    // stewards (three warnings become a 5-second penalty). The countdown
    // is 3.2 seconds — patience wins the start.
    if (state.countdown > 0 && input.throttle && !p.jumpStartCounted) {
      p.jumpStartCounted = true;
      const pen = penaltySys.jumpStart(true);
      if (pen) pushFeed(`JUMP START — ${pen.warning}${pen.penalty ? ' · +5s PENALTY' : ' · WARNING'}`, 'bad');
      state.cleanLap = false;
    }
    p.drafting = false;
    let nearestAhead = null; let nearestGap = Infinity;
    for (const c of cars) {
      if (c === p || c.isGhost || c.finished) continue;
      const gap = ((c.z - p.z) % built.lapLength + built.lapLength) % built.lapLength;
      if (gap > 0 && gap < DRAFT_RANGE && gap < nearestGap) { nearestGap = gap; nearestAhead = c; }
    }
    if (nearestAhead && nearestGap / Math.max(1, p.speed) < 0.6) {
      p.drafting = true;
      p.speed = Math.min(p.speed * (1 + 0.06 * dt * 10), playerTop * DRAFT_SPEED);
      p.nitro = Math.min(p.nitroMax, p.nitro + DRAFT_RECHARGE * dt);
      p.draftMetres += p.speed * dt;
      p.draftStreak += dt;
      if (p.draftMetres > 200) completeTrial('draft-200', 200);
      if (!p.draftBannerUntil || state.time > p.draftBannerUntil) {
        banner('DRAFTING +8% SPEED', 1.4); p.draftBannerUntil = state.time + 1.4;
      }
    } else if (ghost && ghost.z > p.z) {
      // Slipstream behind the ghost: the ghost is a car too, and its tow is
      // worth the same as a rival's. Ghost Challenge players use it to stay
      // with their best lap through the straights.
      const ghostGap = ((ghost.z - p.z) % built.lapLength + built.lapLength) % built.lapLength;
      if (ghostGap > 0 && ghostGap < DRAFT_RANGE && ghostGap / Math.max(1, p.speed) < 0.6) {
        p.drafting = true;
        p.speed = Math.min(p.speed * (1 + 0.06 * dt * 10), playerTop * DRAFT_SPEED);
        p.nitro = Math.min(p.nitroMax, p.nitro + DRAFT_RECHARGE * dt);
      } else p.draftStreak = 0;
    } else p.draftStreak = 0;
    // Clean air: the leader, with no car ahead, gets a small speed bonus —
    // the air is clean and the tyres stay cool. The chaser pays for the tow.
    if (!p.drafting && state.position === 1 && p.speed > msFromKmh(120)) {
      p.speed = Math.min(p.speed * (1 + 0.004 * dt * 10), playerTop * 1.01);
    }
    // Nitro exit trial: firing nitro just after a corner.
    if (p.nitroFiring && Math.abs(curve) < 1 && p.prevCurveAbs > 2.5) {
      p.nitroExitCount = (p.nitroExitCount || 0) + 1;
      if (p.nitroExitCount >= 3) completeTrial('nitro-exit', 3);
      else pushFeed(`NITRO EXIT ${p.nitroExitCount}/3`, 'good');
    }
    p.prevCurveAbs = Math.abs(curve);
    // Tyre temperature: hard driving heats the tyres and grip rises to a
    // sweet spot, then falls off when they overheat. Gentle driving cools them.
    // Cold tyres (under 60°C) grip at 94%, the window (60–115°C) is full grip,
    // overheated tyres (over 115°C) fall to 93%.
    p.tyreTemp = p.tyreTemp === undefined ? 80 : p.tyreTemp;
    const heatRate = p.drifting ? 6 : (p.speed > msFromKmh(200) ? 2 : 0.5);
    const coolRate = p.offTrack ? 4 : 1.5;
    p.tyreTemp = clamp(p.tyreTemp + (heatRate - coolRate) * dt, 40, 130);
    const tempFactor = p.tyreTemp < 60 ? 0.94 : p.tyreTemp > 115 ? 0.93 : 1.0;
    p.gripNow = grip * tempFactor;
    // Off-track rumble: the car shakes and slows on grass and sand, and the
    // suspension takes damage if the driver stays out there.
    if (p.offTrack) {
      p.offTrackTime = (p.offTrackTime || 0) + dt;
      if (p.offTrackTime > 5) {
        p.offTrackTime = 0;
        damage.hit('offtrack', 0.3);
        pushFeed('SUSPENSION DAMAGE — STAY ON THE ASPHALT', 'warn');
      }
    } else {
      p.offTrackTime = 0;
    }
    // Braking point trial: hard braking inside 80 m of a corner.
    const ahead = cornerAhead(built, seg.index);
    if (input.brake && ahead.metres < 80 && Math.abs(ahead.curve) > 3 && speedKmh > 140) {
      if (!p.brakeCounted || state.time - p.brakeCounted > 3) {
        p.brakeCounted = state.time;
        p.brakeLate = (p.brakeLate || 0) + 1;
        if (p.brakeLate >= 3) completeTrial('brake-late', 3);
      }
    }
    // Racing-line trial (school): stay near the line.
    const line = racingLineOffset(built, seg.index, 4);
    if (Math.abs(p.x - line) < 0.3) {
      p.lineTime = (p.lineTime || 0) + dt;
      if (p.lineTime >= 20) completeTrial('hold-line', 20);
    }
    // Flat-out trial: full throttle 15 s.
    if (input.throttle && !input.brake && speedKmh > 200) {
      p.flatOut = (p.flatOut || 0) + dt;
      if (p.flatOut >= 15) completeTrial('no-brake-straight', 15);
    } else p.flatOut = 0;
    // Advance.
    p.z += p.speed * dt;
    p.raceTime = state.time;
    if (speedKmh > p.topSpeedSeen) p.topSpeedSeen = speedKmh;
    // Lap / sector crossings.
    if (p.z >= built.lapLength) { p.z -= built.lapLength; crossLap(p, true); }
    const s = sectorAt(built, p.z);
    if (s.sector !== p.sector) crossSector(p, true);
    // Collisions with rivals: overlap in z and x. One hit per overlap
    // episode: an episode ends only when the pair has really separated
    // (40 m apart in z or 0.6 across), so a side-by-side duel is one rub,
    // not a fresh crash every step — the old per-step check re-fired
    // through a whole duel (~300 warnings a race, ~500 s of penalties,
    // which no driver could race around). And the stewards only blame the
    // player for driving INTO a car ahead: when a rival sits on the
    // player's tail or rubs alongside, the rival loses speed and no
    // warning is filed against the player.
    p.contactWith = p.contactWith || new Map();
    for (const c of cars) {
      if (c === p || c.isGhost || c.finished) continue;
      const dzWrapped = ((c.z - p.z) % built.lapLength + built.lapLength) % built.lapLength;
      const dz = dzWrapped > built.lapLength / 2 ? dzWrapped - built.lapLength : dzWrapped; // + rival ahead
      const dx = Math.abs(c.x - p.x);
      const overlapping = Math.abs(dz) < 26 && dx < 0.32;
      const separated = Math.abs(dz) > 40 || dx > 0.6;
      if (p.contactWith.get(c)) {
        if (separated) p.contactWith.set(c, false);
        continue;
      }
      if (!overlapping) continue;
      p.contactWith.set(c, true);
      const atFault = dz > 0 && p.speed > c.speed; // player closed into the car ahead
      if (atFault) {
        const loss = kmh(p.speed) * (1 - COLLISION_SLOW);
        p.speed *= COLLISION_SLOW;
        c.speed *= 0.92;
        pushFeed(`CONTACT -${Math.round(loss)} km/h`, 'bad');
        damage.hit('rival', 1);
        const pen = penaltySys.contactPenalty(p.lap, state.time);
        if (pen) pushFeed(`STEWARDS — ${pen.warning}${pen.penalty ? ' · +5s PENALTY' : ''}`, 'warn');
        if (loss > 80) { flagSys.onHeavyCrash(state.time); pushFeed('YELLOW FLAG — NO OVERTAKING', 'warn'); }
        p.collisions += 1; state.cleanLap = false; state.events |= EVENT_COLLISION;
        // Shove both cars apart.
        p.x += p.x < c.x ? -0.2 : 0.2;
      } else {
        // Racing incident: the rival drove into us or rubbed alongside.
        // The rival loses speed, we keep ours, no steward warning.
        c.speed *= 0.85;
        p.x += p.x < c.x ? -0.2 : 0.2;
        state.events |= EVENT_COLLISION;
      }
    }
  }
  function stepRival(c, dt) {
    const seg = segmentAt(built, c.z);
    const segAhead = segmentAt(built, c.z + 220);
    const target = rivalTargetSpeed(c.rival, c.car, segAhead.curve, gripBase, rng);
    // Rubber-banding: the field stays close for a whole race. A rival more
    // than 300 m ahead loses 10% pace; one more than 300 m behind gains 10%.
    const gapToPlayer = ((player.z - c.z) % built.lapLength + built.lapLength) % built.lapLength;
    // gapToPlayer near 0: rival just behind the player; near lapLength: just ahead.
    const band = gapToPlayer < 300 ? 0.10 : gapToPlayer > built.lapLength - 300 ? -0.10 : 0;
    // Nitro policy and mistakes come from the rival's personality (ai.js).
    const nitroNow = wantsNitro(c.rival, segAhead.curve, kmh(c.speed), c.nitro);
    // Rival mistakes: low-defence drivers occasionally miss a braking point.
    // A mistake costs 1.5 s at 60% pace and prints in the feed.
    if (!c.mistakeUntil) c.mistakeUntil = 0;
    if (state.time > c.mistakeUntil && rng() < dt * mistakeRate(c.rival, gripBase)) {
      c.mistakeUntil = state.time + 1.5 * mistakeCost(c.rival);
      pushFeed(`${c.rival.name} MISSES THE BRAKING POINT`, 'good');
    }
    const mistakeFactor = state.time < c.mistakeUntil ? 0.6 : 1;
    if (nitroNow) { c.speed += accelRate * 0.9 * dt; c.nitro = Math.max(0, c.nitro - NITRO_DRAIN * dt); }
    else if (c.speed < target * (1 + band) * mistakeFactor) c.speed += accelRate * 0.85 * dt;
    else if (c.speed > target * (1 + band) * mistakeFactor) c.speed -= accelRate * 1.4 * dt;
    // Speed cap: nitro is a straight-line boost, never a licence to ignore
    // the corner target. Without this the nitro branch (which has no cap of
    // its own) lets rivals cruise at topSpeed x 1.08 through hairpins and
    // the corner penalty above never bites.
    const speedCap = target * (1 + band) * mistakeFactor * (nitroNow ? 1.15 : 1.0);
    if (c.speed > speedCap) c.speed = speedCap;
    // Follow the racing line with a skill wobble; defend when the player is close.
    const line = racingLineOffset(built, seg.index, 8);
    let want = line + Math.sin(state.time * 0.7 + c.wobble) * 0.12;
    const playerGap = ((player.z - c.z) % built.lapLength + built.lapLength) % built.lapLength;
    const defend = defendTarget(c.rival, player.x, playerGap);
    if (defend !== null) want = defend;
    c.x += clamp(want - c.x, -1, 1) * 1.6 * dt;
    c.x = clamp(c.x, -0.95, 0.95);
    c.z += c.speed * dt;
    c.raceTime = state.time;
    // Rivals draft each other too: a rival tucked behind another gains speed —
    // but only on a straight, and never above the corner target (x the draft
    // bonus). The old version pinned the whole pack at topSpeed x 1.08 even
    // through hairpins, which is why the corner penalty never showed up.
    for (const other of grid) {
      if (other === c || other.finished) continue;
      const gapAhead = ((other.z - c.z) % built.lapLength + built.lapLength) % built.lapLength;
      if (gapAhead > 0 && gapAhead < DRAFT_RANGE && c.speed > msFromKmh(100) && Math.abs(segAhead.curve) < 1) {
        c.speed = Math.min(c.speed * (1 + 0.02 * dt * 10), target * (1 + band) * mistakeFactor * DRAFT_SPEED);
        c.nitro = Math.min(c.car.nitro, c.nitro + DRAFT_RECHARGE * dt * 0.5);
      }
    }
    for (const other of grid) {
      if (other === c || other.finished) continue;
      const gap = ((other.z - c.z) % built.lapLength + built.lapLength) % built.lapLength;
      // A "pass" only counts when c actually crosses other: the gap wraps
      // from just ahead (small positive) to just behind (near lapLength).
      // The old check fired on closing speed alone, so it announced passes
      // that never happened — e.g. "KAI PASSES SABLE" while Sable stayed P1
      // in the tower, because the contact slowed Kai before he got by.
      const prevGap = (c._gapTo || {})[other.rival.id];
      c._gapTo = c._gapTo || {};
      c._gapTo[other.rival.id] = gap;
      const crossed = prevGap !== undefined && prevGap > 0 && prevGap < 50 && gap > built.lapLength - 50;
      // No curve/speed gate on a genuine crossing: a pass in a corner or a
      // slow re-pass is still a pass, and gating it left the feed claiming
      // "KAI PASSES SABLE" while Sable had already taken P1 back. The 8 s
      // cooldown below is the only spam guard.
      if (crossed) {
        if (!c.rivalPassCooldown || state.time > c.rivalPassCooldown) {
          c.rivalPassCooldown = state.time + 8;
          pushFeed(`${c.rival.name} PASSES ${other.rival.name}`, 'info');
          other.speed *= 0.97;
        }
      }
    }
    if (c.z >= built.lapLength) { c.z -= built.lapLength; crossLap(c, false); }
    const s = sectorAt(built, c.z);
    if (s.sector !== c.sector) crossSector(c, false);
  }
  function stepGhost(dt) {
    const g = ghost;
    if (!g) return;
    g.z += g.pace * dt;
    const seg = segmentAt(built, g.z);
    g.x = racingLineOffset(built, seg.index, 4);
    if (g.z >= built.lapLength) {
      g.z -= built.lapLength;
      if (!g.started) { g.started = true; return; }
      g.lapsDone += 1; if (g.lapsDone >= totalLaps) g.finished = true;
    }
  }
  function step(dt, input) {
    if (state.paused) return 0;
    state.time += dt;
    if (state.countdown > 0) {
      state.countdown -= dt;
      if (state.countdown <= 0) {
        state.running = true;
        state.goTime = state.time;
        // Launch control: holding the throttle at the green light gives a
        // launch boost; rivals launch on their launch skill instead.
        state.launchBoost = input.throttle ? 1.18 : 1.0;
        for (const c of cars) { c.lapStart = state.time; c.sectorStart = state.time; }
        banner('GO!', 1.2); pushFeed('GREEN LIGHT — GO', 'good');
      }
      return 0;
    }
    if (state.finished) return 0;
    const events = state.events; state.events = 0;
    stepPlayer(dt, input);
    for (const c of grid) if (!c.finished) stepRival(c, dt);
    stepGhost(dt);
    // Flags: a yellow clears itself after 8 seconds.
    flagSys.update(state.time);
    // Spotter: gap calls, at most one a second.
    const spotLine = spotter.call(state);
    if (spotLine) pushFeed(`SPOTTER — ${spotLine}`, 'info');
    const blue = spotter.blueFlag(state);
    if (blue && !state.blueShown) { state.blueShown = true; pushFeed(`SPOTTER — ${blue}`, 'warn'); }
    // Weather Master: the forecast rolls every lap; grip blends over 10 s.
    if (weatherSys) {
      weatherSys.step(dt);
      if (player.lap !== state.lastLapChecked) {
        state.lastLapChecked = player.lap;
        const change = weatherSys.onLap(player.lap);
        if (change) {
          pushFeed(weatherAdvice(change.from, change.to), 'warn');
          banner(`WEATHER — ${change.to.toUpperCase()}`, 2.5);
        }
      }
      const w = weatherSys.weatherAt();
      state.weather = w;
      gripBase = track.grip * w.grip * stats.grip;
      state.gripBase = gripBase;
    }
    // Once the player has finished, the result order is by finish time
    // (finishOrder, set in finishCar). Re-sorting by lapProgress here would
    // overwrite the corrected position with the frozen post-finish z values.
    if (!state.finished) computePositions();
    // Comeback trial: win after being last.
    if (state.position === 8 && !state.wasLast) state.wasLast = true;
    if (state.finished && state.position === 1 && state.wasLast) completeTrial('comeback', 1);
    if (state.finished && state.position === 1 && weatherKey && (weatherKey === 'rain' || weatherKey === 'snow')) completeTrial('wet-win', 1);
    return events;
  }
  // Championship points for the finished race (career mode).
  function awardPoints() {
    if (!state.results) return [];
    return state.results.map((r) => ({ name: r.name, points: POINTS_TABLE[r.pos - 1] || 0 }));
  }
  function creditsEarned() {
    if (!state.results) return 0;
    const pos = state.position;
    const base = [1800, 1200, 900, 700, 550, 450, 350, 250][pos - 1] || 250;
    const fastest = state.results[0].bestLap && player.bestLap && player.bestLap <= Math.min(...state.results.map((r) => r.bestLap || 1e9));
    return base + (fastest ? 400 : 0);
  }
  return {
    state, step, computePositions, awardPoints, creditsEarned, pushFeed, banner,
    setTrialDefs(defs) { state.trialDefs = defs; },
  };
}
export { RIVALS };
