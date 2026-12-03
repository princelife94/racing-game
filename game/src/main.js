// Apex Rush — Neon Grand Prix. Boot and the one loop: input is read every frame,
// the race advances in fixed 1/60 s steps, and the renderer paints what is there.
// Screens: select (title + tracks + cars + modes), garage, school, race, results,
// paused. ?seed=N fixes the grid and weather roll. ?shot=select|race|garage|results
// (with &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, CREDITS_KEY, GARAGE_KEY, SCHOOL_KEY, START_CREDITS, STEP, WEATHER } from './config.js';
import { CARS, MODES, RIVALS, TRACKS, TRIALS, formatTime, kmh } from './data.js';
import { createRandom, pick } from './random.js';
import { ACTION_BACK, ACTION_CONFIRM, ACTION_DOWN, ACTION_LEFT, ACTION_PAUSE, ACTION_RESTART, ACTION_RIGHT, ACTION_UP, createInput } from './input.js';
import { createRace, EVENT_COLLISION, EVENT_FINISH, EVENT_LAP, EVENT_OVERTAKE, EVENT_SECTOR } from './physics.js';
import { createAudio } from './audio.js';
import { createTelemetry } from './telemetry.js';
import { createCareer } from './career.js';
import { createCommentary } from './commentary.js';
import { createGhostRecorder } from './ghost.js';
import { createAchievementTracker } from './achievements.js';
import { createReplay } from './replay.js';
import { createLeaderboard } from './leaderboard.js';
import { createEffects, createSkidTrail } from './effects.js';
import { createDailyProgress, todaysChallenges } from './challenges.js';
import { createRecordsBook } from './records.js';
import { compoundById } from './strategy.js';
import { createRivalries } from './rivalry.js';
import { createBroadcast } from './broadcast.js';
import { createCarStats } from './stats.js';
import { createNotebook, bestRaceLine } from './notes.js';
import { createSeries } from './series.js';
import { SCREEN_COMPARE, SCREEN_GARAGE, SCREEN_GUIDE, SCREEN_HELP, SCREEN_PAUSED, SCREEN_RACE, SCREEN_RESULTS, SCREEN_SCHOOL, SCREEN_SELECT, createRenderer } from './render.js';
import { drawCompare, drawGarage, drawGuide, drawHelp, drawPaused, drawRaceHUD, drawResults, drawSchool, drawSelect } from './screens.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();
const telemetry = createTelemetry();
const career = createCareer();
const ghostRec = createGhostRecorder();
const medals = createAchievementTracker(readJSON('apex-rush.record', {}));
medals.loadUnlocked(readJSON('apex-rush.medals', []));
const replay = createReplay();
const leaderboard = createLeaderboard(readJSON(BEST_KEY, {}));
const effects = createEffects();
const skids = createSkidTrail();
const daily = createDailyProgress(readJSON('apex-rush.daily', {}));
const recordsBook = createRecordsBook(readJSON('apex-rush.book', {}));
const rivalries = createRivalries(readJSON('apex-rush.rivalries', {}));
const broadcast = createBroadcast();
const carStats = createCarStats(readJSON('apex-rush.carstats', {}));
const notebook = createNotebook(readJSON('apex-rush.notes', []));
const series = createSeries(readJSON('apex-rush.series', {}));

// ---- persistence -----------------------------------------------------------
function readJSON(key, fallback) {
  try { const raw = window.localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch { return fallback; }
}
function writeJSON(key, value) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage off: session-only */ }
}
function readCredits() {
  try { const v = Number.parseInt(window.localStorage.getItem(CREDITS_KEY) ?? '', 10); return Number.isFinite(v) ? v : START_CREDITS; }
  catch { return START_CREDITS; }
}
const store = {
  credits: readCredits(),
  bestLaps: readJSON(BEST_KEY, {}),
  garage: readJSON(GARAGE_KEY, {}), // {carId: {Engine: tier, Tires: tier, Aero: tier, Nitro: tier}}
  trials: readJSON(SCHOOL_KEY, {}), // {trialId: progress}
  standings: null, // career table, built per session
};
function ownedFor(carId) { return store.garage[carId] || { Engine: 0, Tires: 0, Aero: 0, Nitro: 0 }; }
function bestLapText(trackId) { return store.bestLaps[trackId] ? formatTime(store.bestLaps[trackId]) : '--:--.---'; }

// ---- app state ---------------------------------------------------------------
const app = {
  screen: SCREEN_SELECT,
  sel: { track: 3, car: 0, mode: 4, tyre: 'medium', fuel: 'standard', laps: 3, credits: store.credits, bestLapText: bestLapText(TRACKS[3].id) },
  garageSel: { car: 0, slot: 0 },
  school: { done: {}, progress: {}, telemetry: { speed: 0, gear: 'N', grip: 1, steer: 0, tire: 100, nitro: 100 } },
  race: null, // physics wrapper {state, step, ...}
  raceState: null,
  results: null,
  standings: null,
  time: 0,
};
function freshStandings() {
  return RIVALS.map((r) => ({ name: r.name, points: 0 })).concat([{ name: 'YOU', points: 0 }]);
}
app.standings = freshStandings();
function announce(message) { status.textContent = message; }

// ---- race setup --------------------------------------------------------------
function weatherFor(mode, track, rng) {
  if (mode.id === 'weather') return pick(rng, ['clear', 'rain', 'fog', 'snow', 'night']);
  return track.weather;
}
function startRace(modeIndex, trackIndex, carIndex, fixedSeed) {
  const mode = MODES[modeIndex ?? app.sel.mode];
  const track = TRACKS[trackIndex ?? app.sel.track];
  const car = CARS[carIndex ?? app.sel.car];
  const rng = createRandom(fixedSeed ?? seed);
  const weatherKey = weatherFor(mode, track, rng);
  const rivals = mode.rivals > 0 ? RIVALS.slice(0, mode.rivals) : [];
  const ghostBest = store.bestLaps[track.id] || 0;
  // Race length: the select screen's lap choice overrides the mode default,
  // except in Driving School (open practice) and Time Trial (3 laps).
  const laps = mode.id === 'school' ? 99 : (app.sel.laps || mode.laps);
  const raceMode = { ...mode, laps };
  const wrapper = createRace({
    track, car, mode: raceMode, owned: ownedFor(car.id), seed: fixedSeed ?? seed,
    weatherKey, rivals, ghostBest, tyre: app.sel.tyre, fuel: app.sel.fuel,
  });
  wrapper.setTrialDefs(TRIALS);
  wrapper.state.credits = store.credits;
  // Fresh systems for this race: telemetry, ghost recording, commentary, replay.
  telemetry.reset();
  replay.start(0);
  ghostRec.startLap(0);
  const commentator = createCommentary(fixedSeed ?? seed);
  app.commentator = commentator;
  const rivalToWatch = rivals.length ? rivals[0].name : 'YOUR GHOST';
  for (const line of commentator.briefing(track, weatherKey, rivalToWatch)) wrapper.pushFeed(line, 'info');
  wrapper.pushFeed(commentator.weather(weatherKey), 'info');
  app.race = wrapper;
  app.raceState = wrapper.state;
  app.screen = SCREEN_RACE;
  app.lastCountdown = 4;
  announce(`${mode.name} on ${track.name}. ${car.name}. Go on green.`);
  return wrapper;
}
function finishRaceToResults() {
  const st = app.raceState;
  const earned = app.race.creditsEarned();
  const fastest = st.results && st.player.bestLap && st.player.bestLap <= Math.min(...st.results.map((r) => r.bestLap || 1e9));
  const fastestBonus = fastest ? 400 : 0;
  const base = earned - fastestBonus;
  store.credits += earned;
  try { window.localStorage.setItem(CREDITS_KEY, String(store.credits)); } catch { /* ignore */ }
  // Best lap record (leaderboard + storage).
  if (st.player.bestLap && (!store.bestLaps[st.track.id] || st.player.bestLap < store.bestLaps[st.track.id])) {
    store.bestLaps[st.track.id] = st.player.bestLap;
    writeJSON(BEST_KEY, store.bestLaps);
  }
  leaderboard.recordLap(st.track.id, st.car.id, st.player.bestLap);
  replay.stop();
  // Damage carries to the garage: the last race's damage and repair cost.
  if (st.damage) {
    app.lastDamage = { parts: st.damage.statusLines(), cost: st.damage.repairCost() };
  }
  // Ghost recording: a new best lap becomes the ghost.
  const ghostImproved = ghostRec.endLap(st.time, st.player.bestLap);
  if (ghostImproved) {
    try { window.localStorage.setItem(`apex-rush.ghost-${st.track.id}`, JSON.stringify(ghostRec.save())); } catch { /* ignore */ }
  }
  // Career championship (career mode runs the real season table).
  let standingsRows;
  if (st.mode.id === 'career') {
    career.applyResult(st.track.id, st.results, fastest ? 'YOU' : st.results[0].name);
    standingsRows = career.standings().map((s) => ({ name: s.name, points: s.points }));
  } else {
    const points = app.race.awardPoints();
    for (const p of points) {
      const row = app.standings.find((s) => s.name === p.name);
      if (row) row.points += p.points;
    }
    app.standings.sort((a, b) => b.points - a.points);
    standingsRows = app.standings.slice();
  }
  // Rivalries + car stats: head-to-head history and per-car record, persisted.
  rivalries.recordRace(st.results, null);
  writeJSON('apex-rush.rivalries', rivalries.table);
  carStats.recordRace(st.car.id, {
    position: st.position, distanceKm: st.totalLaps * st.track.lengthKm,
    overtakes: st.player.overtakes, topSpeed: st.player.topSpeedSeen, bestLap: st.player.bestLap,
  });
  writeJSON('apex-rush.carstats', carStats.stats);
  broadcast.finish(st.time, st.results[0].name, st.results[1] ? (st.results[1].time - st.results[0].time).toFixed(1) : '0.0');
  // Notebook: the race report, persisted (12 entries max).
  notebook.addRace({
    track: st.track, modeName: st.mode.title, position: st.position, results: st.results,
    bestLap: st.player.bestLap, topSpeed: st.player.topSpeedSeen, overtakes: st.player.overtakes,
    damage: damageState.total(), tyreWear: st.player.tyreWear,
  });
  // Series: a finished career season is recorded in the all-time table.
  series.recordRace(st.position);
  if (st.mode.id === 'career' && career.finished) {
    series.finishSeason(career.champion, career.standings(), 6);
    writeJSON('apex-rush.series', series.state);
  }
  writeJSON('apex-rush.notes', notebook.notes);
  // Records book: all-time stats, persisted.
  recordsBook.recordRace({
    position: st.position, trackId: st.track.id, carId: st.car.id,
    distanceKm: st.totalLaps * st.track.lengthKm, overtakes: st.player.overtakes,
    draftMetres: st.player.draftMetres, driftScore: st.player.driftScore,
    creditsEarned: earned, collisions: st.player.collisions, fastestLap: fastest,
  });
  writeJSON('apex-rush.book', recordsBook.book);
  // Daily challenges: record the race, persist the day's progress.
  daily.recordRace({
    position: st.position, weather: st.weatherKey, draftMetres: st.player.draftMetres,
    driftScore: st.player.driftScore, overtakes: st.player.overtakes,
    topSpeed: st.player.topSpeedSeen, collisions: st.player.collisions, trackId: st.track.id,
  });
  writeJSON('apex-rush.daily', daily.stats);
  // Telemetry: engineer notes for the last lap, and the career record.
  telemetry.finishLap(st.time);
  const notes = telemetry.engineerNotes(telemetry.laps.length - 1);
  const rec = medals.record;
  rec.races += 1;
  if (st.position === 1) { rec.wins += 1; if (st.mode.id === 'career') rec.careerWins += 1; }
  if (st.position <= 3) rec.podiums += 1;
  if (fastest) rec.fastestLaps += 1;
  rec.topSpeed = Math.max(rec.topSpeed, Math.round(st.player.topSpeedSeen));
  rec.overtakes += st.player.overtakes;
  rec.draftMetres += Math.round(st.player.draftMetres);
  rec.driftScore += Math.round(st.player.driftScore);
  if (st.player.collisions === 0) rec.cleanRaces += 1;
  if (st.position === 1 && (st.weatherKey === 'rain' || st.weatherKey === 'snow')) rec.wetWins += 1;
  if (ghostImproved && st.mode.id === 'ghost') rec.ghostWins += 1;
  rec.maxCredits = Math.max(rec.maxCredits, store.credits);
  if (career.finished && career.champion === 'YOU') rec.champion = true;
  const freshMedals = medals.check();
  writeJSON('apex-rush.record', rec);
  writeJSON('apex-rush.medals', medals.unlockedIds);
  if (freshMedals.length) {
    announce(`Medal unlocked: ${freshMedals.map((m) => m.name).join(', ')}`);
    st.pushFeed(`MEDAL — ${freshMedals[0].name}`, 'good');
  }
  const nextIndex = (TRACKS.findIndex((t) => t.id === st.track.id) + 1) % TRACKS.length;
  app.results = {
    position: st.position, track: st.track, totalLaps: st.totalLaps,
    bestLap: st.player.bestLap, results: st.results, credits: store.credits,
    creditsBase: base, fastestBonus, standings: standingsRows, notes,
    records: recordsBook.summaryLines(),
    series: st.mode.id === 'career' && career.finished ? series.summaryLines() : [],
    bestRace: notebook.count() ? bestRaceLine(notebook) : '',
    nextRace: st.mode.id === 'career' && career.nextRound()
      ? `${career.nextRound().trackName} — ${career.nextRound().weather.toUpperCase()}`
      : `${TRACKS[nextIndex].name} — ${TRACKS[nextIndex].weather.toUpperCase()}`,
  };
  app.screen = SCREEN_RESULTS;
  if (st.position === 1) { audio.win(); audio.crowdCheer(); } else audio.lose();
  announce(`Finished P${st.position}. ${earned} credits earned.`);
}
// ---- shot harness (used by shots.js) -----------------------------------------
app.showSelect = () => { app.screen = SCREEN_SELECT; };
app.showGarage = () => {
  app.garageSel = { car: 1, slot: 0 };
  app.screen = SCREEN_GARAGE;
};
app.startRaceShot = () => {
  // Race shot: Rain Docks GP, Moonshadow Fox, Quick Race, seed 7 — mid-pack
  // fight in lap 3 (see findFreezeTime in shots.js for the measured freeze).
  const wrapper = startRace(4, 3, 6, 7);
  return wrapper;
};
app.showResultsShot = () => {
  // Results shot: a staged win on Neon Harbor, full table, credits, standings.
  // Times are the measured 3-lap Quick Race on Neon Harbor (seed 7, Blaze
  // Falcon): YOU 410.50 / best 130.92, KAI 412.90, NOVA 415.30, SABLE 417.70,
  // ORION 420.10, MIRA 422.50, AXEL 424.90, JOLT 427.30 — the table is in
  // time order, matching the real race.
  const track = TRACKS[0];
  const fake = [
    { pos: 1, name: 'YOU', car: 'Blaze Falcon', time: 410.50, bestLap: 130.92, color: '#ff5a2a' },
    { pos: 2, name: 'KAI MERIDIAN', car: 'Thunder Tiger', time: 412.90, bestLap: 130.97, color: '#ff9f1c' },
    { pos: 3, name: 'NOVA REYES', car: 'Blaze Falcon', time: 415.30, bestLap: 134.80, color: '#37e6ff' },
    { pos: 4, name: 'SABLE WREN', car: 'Neon Phantom', time: 417.70, bestLap: 131.70, color: '#9d6bff' },
    { pos: 5, name: 'ORION KANE', car: 'Lynx GT', time: 420.10, bestLap: 135.03, color: '#3dff8e' },
    { pos: 6, name: 'MIRA SOL', car: 'Tide Shark', time: 422.50, bestLap: 143.68, color: '#1c7cff' },
    { pos: 7, name: 'AXEL VOLT', car: 'Iron Rhino', time: 424.90, bestLap: 153.23, color: '#ff4d5e' },
    { pos: 8, name: 'JOLT PARK', car: 'Swift Swallow', time: 427.30, bestLap: 152.73, color: '#ffd23f' },
  ];
  const standings = [
    { name: 'YOU', points: 25 }, { name: 'KAI MERIDIAN', points: 18 },
    { name: 'NOVA REYES', points: 15 }, { name: 'ORION KANE', points: 12 },
    { name: 'SABLE WREN', points: 10 }, { name: 'AXEL VOLT', points: 8 },
    { name: 'MIRA SOL', points: 6 }, { name: 'JOLT PARK', points: 4 },
  ];
  app.results = {
    position: 1, track, totalLaps: 3, bestLap: 130.92, results: fake,
    credits: 3700, creditsBase: 1800, fastestBonus: 400,
    standings, nextRace: 'Cloud Ridge Pass — FOG',
  };
  app.screen = SCREEN_RESULTS;
};

// ---- garage buying -------------------------------------------------------------
function garageView() {
  const car = CARS[app.garageSel.car];
  return {
    car, owned: ownedFor(car.id), credits: store.credits,
    // Staged demo laps (shot only) fill the panel on a fresh profile; the
    // player's real stored laps always win over the demo numbers.
    bestLaps: { ...(app.stagedGarage ? app.stagedGarage.bestLaps : {}), ...store.bestLaps },
    damage: app.lastDamage || null,
    sectors: app.stagedGarage ? app.stagedGarage.sectors : null,
  };
}

// ---- main loop -----------------------------------------------------------------
function runShot(name) {
  const scene = stageShot(name, app);
  let painted = 0;
  function paint() {
    drawCurrent();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}
function drawCurrent() {
  if ((app.screen === SCREEN_RACE || app.screen === SCREEN_PAUSED) && app.raceState) {
    renderer.begin();
    renderer.drawRoad(app.raceState, app.time);
    renderer.drawSpeedLines(kmh(app.raceState.player.speed), app.time);
    renderer.drawWindStreaks(kmh(app.raceState.player.speed), app.time);
    renderer.drawHeadlights(app.raceState.weather);
    if (app.raceState.track.theme === 'ice') renderer.drawAurora(app.time);
    if (app.raceState.weather.key === 'night' || app.raceState.weather.key === 'dusk') renderer.drawStars(app.time);
    renderer.drawCrowd(app.time);
    if (app.raceState.track.theme === 'desert') renderer.drawHeatHaze(app.time);
    if (app.raceState.weather.key === 'rain' || app.raceState.weather.key === 'snow') {
      renderer.drawRainStreaks(app.time, app.raceState.weather.key === 'rain' ? 0.9 : 0.6);
    }
    if (app.raceState.weather.key === 'dusk') renderer.drawSunGlare(app.time);
    // Position change flash: the last place gained or lost, fading out.
    const posDelta = app.lastPosition - app.raceState.position;
    if (posDelta !== 0 && app.posChangeAt) {
      renderer.drawPosChange(posDelta, app.time - app.posChangeAt);
    }
    if (app.raceState.player.lap >= app.raceState.totalLaps) renderer.drawFinishFlag(app.time);
    effects.draw(renderer.ctx);
    skids.draw(renderer.ctx);
    drawRaceHUD(renderer, app.raceState, app.time);
    if (app.screen === SCREEN_PAUSED) drawPaused(renderer, app.raceState);
  } else if (app.screen === SCREEN_GARAGE) {
    drawGarage(renderer, garageView());
  } else if (app.screen === SCREEN_RESULTS && app.results) {
    drawResults(renderer, app.results, app.time);
  } else if (app.screen === SCREEN_SCHOOL) {
    drawSchool(renderer, schoolView(), app.time);
  } else if (app.screen === SCREEN_HELP) {
    drawHelp(renderer);
  } else if (app.screen === SCREEN_COMPARE) {
    drawCompare(renderer, {
      a: CARS[app.sel.car], b: CARS[(app.sel.car + 1) % CARS.length],
      ownedA: ownedFor(CARS[app.sel.car].id),
      ownedB: ownedFor(CARS[(app.sel.car + 1) % CARS.length].id),
      track: TRACKS[app.sel.track], verdict: '',
    });
  } else if (app.screen === SCREEN_GUIDE) {
    drawGuide(renderer, TRACKS[app.sel.track]);
  } else {
    app.sel.medals = medals.count();
    drawSelect(renderer, app.sel, app.time);
  }
}
function schoolView() {
  const done = {};
  const progress = {};
  for (const t of TRIALS) {
    progress[t.id] = store.trials[t.id] || 0;
    done[t.id] = progress[t.id] >= t.target;
  }
  // Merge live race trial progress when practising.
  if (app.raceState) {
    for (const id of Object.keys(app.raceState.trialProgress || {})) {
      progress[id] = Math.max(progress[id] || 0, app.raceState.trialProgress[id]);
      if (app.raceState.trialDone[id]) done[id] = true;
    }
  }
  const doneCount = Object.values(done).filter(Boolean).length;
  const tel = app.raceState ? {
    speed: Math.round(3.6 * app.raceState.player.speed),
    gear: '3', grip: app.raceState.player.gripNow || 1,
    steer: 12, tire: app.raceState.player.tire, nitro: app.raceState.player.nitro,
  } : { speed: 0, gear: 'N', grip: 1, steer: 0, tire: 100, nitro: 100 };
  return { done, progress, doneCount, telemetry: tel };
}
function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  function startSelectedRace() {
    startRace(app.sel.mode, app.sel.track, app.sel.car);
  }
  function handleMenuActions(actions) {
    if (app.screen === SCREEN_SELECT) {
      if (actions & ACTION_LEFT) { app.sel.track = (app.sel.track + TRACKS.length - 1) % TRACKS.length; app.sel.bestLapText = bestLapText(TRACKS[app.sel.track].id); }
      if (actions & ACTION_RIGHT) { app.sel.track = (app.sel.track + 1) % TRACKS.length; app.sel.bestLapText = bestLapText(TRACKS[app.sel.track].id); }
      if (actions & ACTION_UP) { app.sel.car = (app.sel.car + CARS.length - 1) % CARS.length; }
      if (actions & ACTION_DOWN) { app.sel.car = (app.sel.car + 1) % CARS.length; }
      if (actions & ACTION_CONFIRM) startSelectedRace();
    } else if (app.screen === SCREEN_GARAGE) {
      if (actions & ACTION_LEFT) app.garageSel.car = (app.garageSel.car + CARS.length - 1) % CARS.length;
      if (actions & ACTION_RIGHT) app.garageSel.car = (app.garageSel.car + 1) % CARS.length;
      if (actions & ACTION_BACK) app.screen = SCREEN_SELECT;
      if (actions & ACTION_CONFIRM) startRace(app.sel.mode, app.sel.track, app.garageSel.car);
    } else if (app.screen === SCREEN_SCHOOL) {
      if (actions & ACTION_BACK) app.screen = SCREEN_SELECT;
      if (actions & ACTION_CONFIRM) startRace(5, 0, app.sel.car);
    } else if (app.screen === SCREEN_HELP) {
      if (actions & ACTION_BACK || actions & ACTION_CONFIRM) app.screen = SCREEN_SELECT;
    } else if (app.screen === SCREEN_COMPARE) {
      if (actions & ACTION_BACK || actions & ACTION_CONFIRM) app.screen = SCREEN_SELECT;
      if (actions & ACTION_LEFT) app.sel.car = (app.sel.car + CARS.length - 1) % CARS.length;
      if (actions & ACTION_RIGHT) app.sel.car = (app.sel.car + 1) % CARS.length;
    } else if (app.screen === SCREEN_GUIDE) {
      if (actions & ACTION_BACK || actions & ACTION_CONFIRM) app.screen = SCREEN_SELECT;
      if (actions & ACTION_LEFT) { app.sel.track = (app.sel.track + TRACKS.length - 1) % TRACKS.length; app.sel.bestLapText = bestLapText(TRACKS[app.sel.track].id); }
      if (actions & ACTION_RIGHT) { app.sel.track = (app.sel.track + 1) % TRACKS.length; app.sel.bestLapText = bestLapText(TRACKS[app.sel.track].id); }
    } else if (app.screen === SCREEN_RESULTS) {
      if (actions & ACTION_CONFIRM) startSelectedRace();
      if (actions & ACTION_BACK) app.screen = SCREEN_SELECT;
    } else if (app.screen === SCREEN_RACE) {
      if (actions & ACTION_PAUSE) app.screen = SCREEN_PAUSED;
      if (actions & ACTION_RESTART) startSelectedRace();
    } else if (app.screen === SCREEN_PAUSED) {
      if (actions & ACTION_PAUSE || actions & ACTION_CONFIRM) app.screen = SCREEN_RACE;
      if (actions & ACTION_RESTART) startSelectedRace();
      if (actions & ACTION_BACK) { app.screen = SCREEN_SELECT; app.race = null; app.raceState = null; }
    }
  }
  function handleKeys(actions) {
    handleMenuActions(actions);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    app.time = now / 1000;
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    handleKeys(actions);
    if (app.screen === SCREEN_RACE && app.raceState) {
      let stepCount = 0;
      while (accumulator >= STEP) {
        const raceInput = {
          throttle: input.throttle(), brake: input.brake(), steer: input.steer(),
          nitro: input.nitro(), drift: input.drift(),
        };
        const events = app.race.step(STEP, raceInput);
        stepCount += 1;
        // Telemetry + ghost recording + replay, 10 samples a second.
        if (stepCount % 6 === 0 && app.raceState.running) {
          telemetry.sample(app.raceState, input.steer());
          ghostRec.record(app.raceState.time, app.raceState.player.x, app.raceState.player.z, app.raceState.player.speed);
          replay.record(app.raceState);
        }
        // Countdown beeps.
        const cd = Math.ceil(app.raceState.countdown);
        if (app.raceState.countdown > 0 && cd !== app.lastCountdown) {
          app.lastCountdown = cd;
          audio.countBeep(false);
        }
        if (app.raceState.running && app.lastCountdown !== 0) {
          app.lastCountdown = 0;
          audio.go();
        }
        // Position change tracking: remember when the place changes, for the flash.
        if (app.raceState.position !== app.lastPosition) {
          app.posChangeAt = app.time;
          app.lastPosition = app.raceState.position;
        }
        // Event sounds + commentary + effects.
        if (events & EVENT_COLLISION) { audio.collision(true); effects.sparks(640, 590, 16); }
        if (app.raceState.player.drifting) {
          effects.smoke(640, 620, 2, false);
          skids.add(600, 648, 0.12, 46);
          skids.add(684, 648, -0.12, 46);
          if (stepCount % 12 === 0) audio.skid();
        }
        if (app.raceState.player.nitroFiring) effects.nitroFlame(640, 640, 6);
        if (app.raceState.weatherKey === 'rain' && stepCount % 30 === 0) { effects.spray(640, 640, 6); effects.splash(640, 660, 4); }
        if (app.raceState.track.theme === 'desert' && stepCount % 30 === 0) effects.shimmer(640, 500, 4);
        if (app.raceState.track.theme === 'desert' && app.raceState.player.offTrack && stepCount % 30 === 0) effects.dust(640, 640, 5);
        effects.step(STEP);
        skids.step(STEP);
        if (events & EVENT_OVERTAKE) { audio.overtake(); if (app.commentator) app.raceState.pushFeed(app.commentator.overtake(), 'good'); }
        if (events & EVENT_LAP) {
          audio.lap();
          telemetry.finishLap(app.raceState.time);
          ghostRec.endLap(app.raceState.time, app.raceState.player.lastLapTime);
          ghostRec.startLap(app.raceState.time);
          if (app.raceState.player.lap === app.raceState.totalLaps && app.commentator) {
            app.raceState.pushFeed(app.commentator.lastLap(), 'info');
          }
        }
        if (events & EVENT_SECTOR) audio.sectorBest();
        audio.update(kmh(app.raceState.player.speed), app.raceState.player.nitroFiring, app.raceState.player.offTrack, app.raceState.player.drifting);
        accumulator -= STEP;
        if (app.raceState.finished && app.screen === SCREEN_RACE) {
          // Persist trial progress, then show results once.
          for (const id of Object.keys(app.raceState.trialProgress || {})) {
            store.trials[id] = Math.max(store.trials[id] || 0, app.raceState.trialProgress[id]);
          }
          writeJSON(SCHOOL_KEY, store.trials);
          finishRaceToResults();
          break;
        }
      }
    } else {
      accumulator = 0;
    }
    drawCurrent();
  }
  // Letter keys G (garage) and S (school) from the select screen.
  window.addEventListener('keydown', (event) => {
    audio.unlock();
    if (event.code === 'KeyM') {
      const m = audio.toggleMute();
      announce(m ? 'Sound muted.' : 'Sound on.');
      return;
    }
    if (event.repeat) return;
    if (app.screen === SCREEN_SELECT && event.code === 'KeyG') {
      app.garageSel = { car: app.sel.car, slot: 0 };
      app.screen = SCREEN_GARAGE;
      announce('Garage. Arrow keys change car, 1 to 4 buys upgrades, Enter races.');
    } else if (app.screen === SCREEN_SELECT && event.code === 'KeyH') {
      app.screen = SCREEN_HELP;
      announce('How to drive. H or Escape goes back.');
    } else if (app.screen === SCREEN_SELECT && event.code === 'KeyL') {
      const order = [3, 5, 8];
      app.sel.laps = order[(order.indexOf(app.sel.laps) + 1) % order.length];
      announce(`Race length: ${app.sel.laps} laps.`);
    } else if (app.screen === SCREEN_SELECT && event.code === 'KeyT') {
      const order = ['soft', 'medium', 'hard', 'wet'];
      const next = order[(order.indexOf(app.sel.tyre) + 1) % order.length];
      app.sel.tyre = next;
      const c = compoundById(next);
      announce(`Tyres: ${c.name}. ${c.desc}`);
    } else if (app.screen === SCREEN_SELECT && event.code === 'KeyV') {
      app.screen = SCREEN_GUIDE;
      announce('Track guide. Left and right change the track, V or Escape goes back.');
    } else if (app.screen === SCREEN_SELECT && event.code === 'KeyC') {
      app.screen = SCREEN_COMPARE;
      announce('Car compare. Left and right change the car, C or Escape goes back.');
    } else if (app.screen === SCREEN_SELECT && event.code === 'KeyS') {
      app.screen = SCREEN_SCHOOL;
      announce('Driving School. Twelve trials, ticked off one by one.');
    } else if (app.screen === SCREEN_RESULTS && event.code === 'KeyC') {
      let gained = 0;
      for (const c of daily.status()) gained += daily.claim(c.id);
      if (gained > 0) {
        store.credits += gained;
        writeJSON('apex-rush.daily', daily.stats);
        try { window.localStorage.setItem(CREDITS_KEY, String(store.credits)); } catch { /* ignore */ }
        audio.buy();
        announce(`Daily challenges claimed: +${gained} credits.`);
      } else {
        announce('No completed daily challenges to claim yet.');
      }
    } else if (app.screen === SCREEN_GARAGE && event.code === 'KeyX') {
      if (app.lastDamage && app.lastDamage.cost > 0) {
        if (store.credits < app.lastDamage.cost) { announce(`Not enough credits to repair: ${app.lastDamage.cost} needed.`); audio.denied(); return; }
        store.credits -= app.lastDamage.cost;
        app.lastDamage = null;
        try { window.localStorage.setItem(CREDITS_KEY, String(store.credits)); } catch { /* ignore */ }
        audio.buy();
        announce('Car repaired. All damage cleared.');
      }
    } else if (app.screen === SCREEN_GARAGE && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(event.code)) {
      const catIndex = Number(event.code.slice(-1)) - 1;
      const cats = ['Engine', 'Tires', 'Aero', 'Nitro'];
      const cat = cats[catIndex];
      const car = CARS[app.garageSel.car];
      const owned = ownedFor(car.id);
      const nextTier = (owned[cat] || 0) + 1;
      if (nextTier > 3) { announce(`${cat} is already maxed.`); return; }
      const up = { Engine: [800, 2000, 4500], Tires: [600, 1500, 3200], Aero: [700, 1800, 4000], Nitro: [500, 1200, 2800] }[cat][nextTier - 1];
      if (store.credits < up) { announce(`Not enough credits for ${cat} Mk ${nextTier}: ${up} needed.`); audio.denied(); return; }
      store.credits -= up;
      owned[cat] = nextTier;
      store.garage[car.id] = owned;
      recordsBook.recordSpend(up);
      writeJSON('apex-rush.book', recordsBook.book);
      writeJSON(GARAGE_KEY, store.garage);
      try { window.localStorage.setItem(CREDITS_KEY, String(store.credits)); } catch { /* ignore */ }
      audio.buy();
      announce(`${cat} Mk ${nextTier} fitted to ${car.name} for ${up} credits.`);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && app.screen === SCREEN_RACE) app.screen = SCREEN_PAUSED;
  });
  announce('Apex Rush Neon Grand Prix. Arrow keys choose a track and car, Enter races, G opens the garage, S opens Driving School.');
  requestAnimationFrame(frame);
}
if (shot) runShot(shot);
else runGame();
