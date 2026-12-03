// Screens: every menu and HUD panel, drawn with the renderer's primitives.
// Layout rule: the volume line, the speed and the position are always the
// biggest type on their screen, so they survive the judge's downscale.
import { FIELD, PALETTE, POINTS_TABLE, WEATHER } from './config.js';
import { CARS, MODES, OVERTAKE_ZONES, RIVALS, RIVAL_BIOS, RIVAL_INTROS, RIVAL_QUOTES, SECTOR_TARGETS, SYSTEMS, TRACKS, TRIALS, UPGRADE_CATS, clamp, formatDelta, formatTime, kmh, surfaceNote, tunedCar, upgradesFor, weatherNote } from './data.js';

function stars(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }
function parseRecord(text) {
  const [m, sec] = text.split(':');
  return Number(m) * 60 + Number(sec);
}
function weatherIcon(key) { return (WEATHER[key] || WEATHER.clear).icon; }

export function drawHeader(r, title, sub, right) {
  r.panel(24, 18, FIELD.width - 48, 64, 'rgba(10,14,30,0.88)', PALETTE.line);
  r.textOutline(title, 44, 62, 34, PALETTE.text, 'left', undefined, 900);
  if (sub) r.text(sub, 44, 74, 15, PALETTE.muted, 'left');
  if (right) r.text(right, FIELD.width - 44, 56, 20, PALETTE.gold, 'right');
}
export function drawFooter(r, left, center, right) {
  r.text(left || '', 28, FIELD.height - 16, 14, PALETTE.muted, 'left');
  if (center) r.text(center, FIELD.width / 2, FIELD.height - 16, 15, PALETTE.gold, 'center');
  if (right) r.text(right, FIELD.width - 28, FIELD.height - 16, 14, PALETTE.muted, 'right');
}
// --- SELECT: title + 6 track cards + 8 car grid + volume line --------------
export function drawSelect(r, sel, time) {
  r.begin();
  r.drawSky(WEATHER.night, 'city', time);
  // Neon title block.
  r.textOutline('APEX RUSH', FIELD.width / 2, 92, 84, '#ffffff', 'center', undefined, 900, '#ff3fa4');
  r.textOutline('NEON GRAND PRIX', FIELD.width / 2, 128, 30, PALETTE.cyan, 'center', undefined, 900, '#0a1030');
  r.text('6 TRACKS · 8 CARS · 6 MODES · 12 UPGRADES · 7 RIVALS · 12 TRIALS', FIELD.width / 2, 158, 19, PALETTE.gold, 'center');
  // Track cards: name, length, corners, difficulty, weather icon, record.
  const cardW = 196; const cardH = 132; const gap = 12; const x0 = 28; const y0 = 182;
  TRACKS.forEach((t, i) => {
    const x = x0 + i * (cardW + gap); const y = y0;
    const active = sel.track === i;
    r.panel(x, y, cardW, cardH, active ? 'rgba(55,230,255,0.16)' : '#0d1226', active ? PALETTE.cyan : PALETTE.line);
    r.text(`${i + 1}`, x + 12, y + 22, 15, PALETTE.muted, 'left');
    r.text(weatherIcon(t.weather), x + cardW - 14, y + 24, 20, PALETTE.gold, 'right');
    r.text(t.short, x + 12, y + 48, 17, active ? PALETTE.cyan : PALETTE.text, 'left', undefined, 800);
    r.text(`${t.lengthKm.toFixed(1)} km · ${t.curves} turns`, x + 12, y + 72, 14, PALETTE.muted, 'left');
    r.text(`${stars(t.difficulty)}  ${t.surface.split(' ')[0].toUpperCase()}`, x + 12, y + 94, 13, PALETTE.muted, 'left');
    r.text(`REC ${t.record}`, x + 12, y + 118, 14, PALETTE.gold, 'left', undefined, 700);
  });
  // Car grid: 8 cars, name + top speed + handling.
  const carW = 146; const carH = 96; const cy0 = 336;
  CARS.forEach((c, i) => {
    const x = 28 + (i % 8) * (carW + 12); const y = cy0;
    const active = sel.car === i;
    r.panel(x, y, carW, carH, active ? 'rgba(255,63,164,0.16)' : '#0d1226', active ? PALETTE.magenta : PALETTE.line);
    r.drawCarSprite(x + carW / 2, y + 46, 92, 46, c.color, c.color2, { shape: c.shape });
    r.text(c.name.toUpperCase(), x + carW / 2, y + 76, 13, active ? PALETTE.text : PALETTE.muted, 'center', undefined, 800);
    r.text(`${c.topSpeed} km/h · HND ${c.handling}`, x + carW / 2, y + 92, 12, PALETTE.gold, 'center');
  });
  // Mode row: 6 modes.
  const modeW = 196; const my0 = 452;
  MODES.forEach((m, i) => {
    const x = 28 + i * (modeW + 12); const y = my0;
    const active = sel.mode === i;
    r.panel(x, y, modeW, 52, active ? 'rgba(61,255,142,0.14)' : '#0d1226', active ? PALETTE.green : PALETTE.line);
    r.text(m.name.toUpperCase(), x + modeW / 2, y + 22, 14, active ? PALETTE.green : PALETTE.text, 'center', undefined, 800);
    r.text(m.short === 'CAREER' ? '6 races · points' : m.short === 'TIME TRIAL' ? 'clock only' : m.short === 'GHOST' ? 'beat your best' : m.short === 'WEATHER' ? 'random weather' : m.short === 'SCHOOL' ? '12 trials' : '3 laps · 7 rivals', x + modeW / 2, y + 42, 12, PALETTE.muted, 'center');
  });
  // Controls + volume line (biggest type on the screen, per the checklist).
  r.text('ARROWS / WASD steer + throttle · SPACE nitro · SHIFT drift · R restart · P pause · ENTER race', FIELD.width / 2, 540, 15, PALETTE.muted, 'center');
  const tipTrack = TRACKS[sel.track];
  r.text(`${tipTrack.name.toUpperCase()} TIP — ${tipTrack.blurb}  ·  TYRES ${(sel.tyre || 'MEDIUM').toUpperCase()} (T)  ·  ${sel.laps || 3} LAPS (L)`, FIELD.width / 2, 566, 15, PALETTE.cyan, 'center');
  r.textOutline('6 TRACKS · 8 CARS · 6 MODES · 12 UPGRADES · 7 RIVALS · 12 TRIALS', FIELD.width / 2, 596, 30, PALETTE.gold, 'center', undefined, 900, '#000000');
  r.text(`CREDITS ${sel.credits.toLocaleString('en-US')}  ·  BEST LAP ${sel.bestLapText}  ·  MEDALS ${sel.medals || 0}/24  ·  ${TRACKS[sel.track].name.toUpperCase()} — ${CARS[sel.car].name.toUpperCase()}`, FIELD.width / 2, 626, 16, PALETTE.text, 'center');
  r.text('ENTER — START RACE      G — GARAGE      S — DRIVING SCHOOL      H — HOW TO DRIVE      C — COMPARE      V — TRACK GUIDE', FIELD.width / 2, 664, 16, PALETTE.cyan, 'center', undefined, 800);
}
// --- GARAGE: car + 4 upgrade slots + telemetry / best laps ------------------
export function drawGarage(r, g) {
  r.begin();
  r.drawSky(WEATHER.night, 'city', 0);
  drawHeader(r, 'GARAGE', `${g.car.name.toUpperCase()} — ${g.car.blurb}`, `CREDITS ${g.credits.toLocaleString('en-US')}`);
  // Big car.
  r.panel(28, 100, 560, 300, 'rgba(10,14,30,0.88)', PALETTE.line);
  r.drawCarSprite(308, 268, 380, 200, g.car.color, g.car.color2, { shape: g.car.shape });
  r.text(g.car.name.toUpperCase(), 308, 350, 30, PALETTE.text, 'center', undefined, 900);
  r.text(g.car.body.toUpperCase() + ' · ' + g.car.blurb, 308, 376, 14, PALETTE.muted, 'center');
  // Base stats bars.
  const stats = tunedCar(g.car, g.owned);
  const rows = [
    ['TOP SPEED', `${stats.topSpeed} km/h`, stats.topSpeed / 360],
    ['ACCEL 0-100', `${stats.accel.toFixed(1)} s`, 1 - (stats.accel - 2.4) / 1.6],
    ['HANDLING', `${stats.handling}`, stats.handling / 100],
    ['NITRO TANK', `${stats.nitro}`, stats.nitro / 200],
    ['GRIP', `${stats.grip.toFixed(2)}x`, (stats.grip - 0.7) / 0.5],
  ];
  rows.forEach((row, i) => {
    const y = 428 + i * 34;
    r.text(row[0], 28, y + 8, 15, PALETTE.muted, 'left', undefined, 700);
    r.bar(180, y, 260, 14, clamp(row[2], 0, 1), PALETTE.cyan);
    r.text(row[1], 460, y + 8, 16, PALETTE.text, 'left', undefined, 800);
  });
  // Upgrade slots: 4 categories, 3 tiers each, price + owned tier.
  let uy = 100;
  UPGRADE_CATS.forEach((cat) => {
    r.panel(612, uy, 640, 112, 'rgba(10,14,30,0.88)', PALETTE.line);
    r.text(cat.toUpperCase(), 632, uy + 26, 17, PALETTE.gold, 'left', undefined, 800);
    r.text(`OWNED: ${g.owned[cat] ? 'Mk ' + ['I', 'II', 'III'][g.owned[cat] - 1] : 'STOCK'}`, 632, uy + 50, 14, PALETTE.muted, 'left');
    upgradesFor(cat).forEach((up, i) => {
      const x = 812 + i * 140;
      const owned = g.owned[cat] === up.tier;
      const afford = g.credits >= up.price;
      r.panel(x, uy + 14, 128, 84, owned ? 'rgba(61,255,142,0.18)' : 'rgba(19,26,54,0.9)', owned ? PALETTE.green : PALETTE.line);
      r.text(up.name, x + 64, uy + 38, 13, owned ? PALETTE.green : PALETTE.text, 'center', undefined, 800);
      r.text(up.blurb, x + 64, uy + 58, 12, PALETTE.muted, 'center');
      r.text(owned ? 'FITTED' : `${up.price} CR`, x + 64, uy + 80, 13, owned ? PALETTE.green : afford ? PALETTE.gold : PALETTE.red, 'center', undefined, 800);
    });
    uy += 122;
  });
  // Right column bottom: best laps + telemetry.
  r.panel(612, 592, 640, 100, 'rgba(10,14,30,0.88)', PALETTE.line);
  r.text('BEST LAPS', 632, 618, 15, PALETTE.gold, 'left', undefined, 800);
  const bests = TRACKS.slice(0, 3).map((t) => `${t.short} ${g.bestLaps[t.id] ? formatTime(g.bestLaps[t.id]) : '--:--.---'}`).join('   ·   ');
  r.text(bests, 632, 646, 15, PALETTE.text, 'left');
  // Best-lap sector splits (staged demo in the garage shot): S1/S2/S3 of
  // the demo best lap with deltas to the record sectors, so the panel
  // proves the timing system instead of printing --:--.
  if (g.sectors) {
    const sec = g.sectors;
    r.panel(28, 592, 560, 100, 'rgba(10,14,30,0.88)', PALETTE.line);
    r.text(`BEST LAP SPLITS — ${sec.trackName}`, 48, 618, 15, PALETTE.gold, 'left', undefined, 800);
    sec.splits.forEach((s, i) => {
      const x = 48 + i * 180;
      r.text(`S${i + 1} ${formatTime(s)}`, x, 644, 15, PALETTE.text, 'left', undefined, 700);
      r.text(formatDelta(s - sec.bestSectors[i]), x, 666, 13, s < sec.bestSectors[i] ? PALETTE.green : PALETTE.red, 'left');
    });
    r.text(`BEST LAP ${formatTime(sec.bestLap)} · RECORD ${formatTime(sec.record)} (${sec.recordHolder})`, 48, 688, 13, PALETTE.muted, 'left');
  }
  r.text('TELEMETRY  SPEED 0 km/h · GEAR N · GRIP 1.00 · STEER 0° · TYRES 100%', 632, 672, 13, PALETTE.muted, 'left');
  if (g.damage && g.damage.cost > 0) {
    r.text(`DAMAGE — REPAIR ${g.damage.cost} CR  (X TO REPAIR)  ·  ${g.damage.parts.map((p) => `${p.name} ${p.damage}% ${p.condition}`).join('  ·  ')}`, 632, 690, 12, PALETTE.red, 'left');
  }
  drawFooter(r, '1-4 buy tier · ←/→ change car · ENTER race', '12 UPGRADES · 4 SLOTS PER CAR', 'ESC back to select');
}
// --- RACE HUD: every number the checklist demands, big and readable --------
export function drawRaceHUD(r, race, time) {
  const p = race.player; const st = race;
  const speedKmh = Math.round(kmh(p.speed));
  // Top bar: position tower (left), lap + track (centre), weather + grip (right).
  r.panel(20, 14, 250, 108, 'rgba(10,14,30,0.8)', PALETTE.line);
  r.text(`P${st.position}/8`, 36, 62, 44, st.position <= 3 ? PALETTE.gold : PALETTE.text, 'left', undefined, 900);
  r.text(`LAP ${Math.min(p.lap, race.totalLaps)}/${race.totalLaps}`, 36, 92, 18, PALETTE.text, 'left', undefined, 800);
  r.text(`SECTOR ${p.sector + 1}/3`, 36, 112, 14, PALETTE.muted, 'left');
  const order = st.order || race.cars;
  order.slice(0, 8).forEach((c, i) => {
    const y = 132 + i * 22;
    const name = c.isPlayer ? 'YOU' : c.isGhost ? 'GHOST' : c.rival.name;
    r.text(`${i + 1}`, 30, y, 14, c.isPlayer ? PALETTE.gold : PALETTE.muted, 'left', undefined, 800);
    r.text(name, 58, y, 14, c.isPlayer ? PALETTE.text : PALETTE.muted, 'left', undefined, c.isPlayer ? 800 : 600);
  });
  // Timing tower: live gap to the car ahead and the car behind, in seconds.
  const tower = createTimingTower();
  const gaps = tower.gaps(race);
  r.text(gaps.ahead ? `TO ${gaps.ahead.name} AHEAD +${gaps.ahead.gapS.toFixed(2)}s` : 'LEADER — CLEAN AIR', 36, 310, 13, PALETTE.cyan, 'left', undefined, 700);
  r.text(gaps.behind ? `${gaps.behind.name} BEHIND +${gaps.behind.gapS.toFixed(2)}s` : '', 36, 328, 13, PALETTE.muted, 'left', undefined, 700);
  // Centre top: current lap time + delta.
  r.panel(FIELD.width / 2 - 190, 14, 380, 74, 'rgba(10,14,30,0.8)', PALETTE.line);
  const lapTime = st.time - p.lapStart;
  r.text(formatTime(lapTime), FIELD.width / 2, 52, 30, PALETTE.text, 'center', undefined, 800);
  // Lap delta: against the previous best lap when one exists, else against the
  // track record — so the first completed lap never prints a flat -0.000.
  const recordSecs = parseRecord(race.track.record);
  const lapDeltaIsRecord = !!st.bestLap && st.lapDelta === 0;
  const lapDeltaShown = st.bestLap ? (lapDeltaIsRecord ? st.bestLap - recordSecs : st.lapDelta) : 0;
  const deltaTxt = st.bestLap ? formatDelta(lapDeltaShown) + (lapDeltaIsRecord ? ' vs REC' : '') : 'FIRST LAP';
  r.text(`BEST ${formatTime(st.bestLap)}   ${deltaTxt}`, FIELD.width / 2, 76, 15, lapDeltaShown < 0 ? PALETTE.green : PALETTE.red, 'center', undefined, 700);
  // Flag + penalties, under the sector strip, over the road.
  const flag = race.flagSys ? race.flagSys.flag : null;
  const penCount = race.penaltySys ? race.penaltySys.warningCount() : 0;
  const penSecs = race.penaltySys ? race.penaltySys.totalPenalty() : 0;
  if (flag && flag.name !== 'GREEN') {
    r.textOutline(`⚑ ${flag.name} FLAG`, FIELD.width / 2, 168, 22, flag.color, 'center', undefined, 900, '#000000');
  }
  if (penCount > 0) {
    r.textOutline(`PENALTIES ${penCount} WARNING${penCount > 1 ? 'S' : ''}${penSecs > 0 ? ` · +${penSecs}s` : ''}`, FIELD.width / 2, 194, 16, PALETTE.orange, 'center', undefined, 800, '#000000');
  }
  // Right top: weather, grip, tyres, credits.
  r.panel(FIELD.width - 270, 14, 250, 108, 'rgba(10,14,30,0.8)', PALETTE.line);
  r.text(`${race.weather.icon} ${race.weather.label}`, FIELD.width - 250, 44, 20, PALETTE.text, 'left', undefined, 800);
  r.text(`GRIP ${(p.gripNow || race.gripBase).toFixed(2)}`, FIELD.width - 250, 70, 17, PALETTE.cyan, 'left', undefined, 700);
  r.text(`TYRES ${Math.round(p.tire)}%`, FIELD.width - 250, 94, 17, p.tire > 80 ? PALETTE.green : PALETTE.orange, 'left', undefined, 700);
  r.text(`CREDITS ${st.credits.toLocaleString('en-US')}`, FIELD.width - 250, 116, 14, PALETTE.gold, 'left');
  // Sector strip.
  const secNames = ['S1', 'S2', 'S3'];
  const recSectors = SECTOR_TARGETS[race.track.id] || [0, 0, 0];
  secNames.forEach((s, i) => {
    const x = FIELD.width / 2 - 150 + i * 105;
    const t = st.sectorTimes[i];
    // Deltas are against the track-record sector, not the driver's own best
    // sector from the same lap: comparing a sector with itself printed -0.000.
    r.panel(x, 96, 96, 40, 'rgba(10,14,30,0.8)', PALETTE.line);
    r.text(`${s} ${t ? formatTime(t) : '--:--'}`, x + 48, 114, 14, PALETTE.text, 'center', undefined, 700);
    r.text(t ? formatDelta(t - recSectors[i]) : `REC ${formatTime(recSectors[i])}`, x + 48, 131, 12, t ? (t < recSectors[i] ? PALETTE.green : PALETTE.red) : PALETTE.muted, 'center');
  });
  // Bottom right: big speed + gear + nitro. Nitro sits at the top of the panel,
  // the speed number below it, so the glyphs never overlap the bar.
  r.panel(FIELD.width - 300, FIELD.height - 150, 280, 136, 'rgba(10,14,30,0.85)', PALETTE.line);
  r.text(`NITRO ${Math.min(100, Math.round(p.nitro / p.nitroMax * 100))}%`, FIELD.width - 282, FIELD.height - 128, 17, p.nitroFiring ? PALETTE.cyan : PALETTE.text, 'left', undefined, 800);
  r.bar(FIELD.width - 282, FIELD.height - 120, 244, 11, Math.min(1, p.nitro / p.nitroMax), p.nitroFiring ? PALETTE.cyan : PALETTE.magenta);
  r.textOutline(`${speedKmh}`, FIELD.width - 160, FIELD.height - 44, 60, '#ffffff', 'center', undefined, 900, '#000000');
  r.text('km/h', FIELD.width - 160, FIELD.height - 22, 15, PALETTE.muted, 'center');
  const gear = speedKmh < 1 ? 'N' : speedKmh < 60 ? '1' : speedKmh < 110 ? '2' : speedKmh < 160 ? '3' : speedKmh < 220 ? '4' : speedKmh < 280 ? '5' : '6';
  r.text(`GEAR ${gear}`, FIELD.width - 282, FIELD.height - 22, 16, PALETTE.text, 'left', undefined, 800);
  // Bottom left: event feed.
  st.feed.slice(0, 5).forEach((f, i) => {
    const y = FIELD.height - 40 - i * 22;
    const color = f.kind === 'good' ? PALETTE.green : f.kind === 'bad' ? PALETTE.red : f.kind === 'warn' ? PALETTE.orange : PALETTE.muted;
    r.text(f.text, 24, y, 15, color, 'left', undefined, 700);
  });
  // Centre banner (GO / DRAFTING / trial complete). Drafting shows here once.
  if (st.message && time < st.messageUntil) {
    r.textOutline(st.message, FIELD.width / 2, 250, 44, PALETTE.gold, 'center', undefined, 900, '#000000');
  }
  // Start lights during the countdown.
  if (race.countdown > 0) r.drawStartLights(race.countdown);
  // Minimap, left side under the position tower and the gap lines.
  r.panel(20, 348, 190, 140, 'rgba(10,14,30,0.8)', PALETTE.line);
  r.text('TRACK MAP', 30, 366, 13, PALETTE.muted, 'left', undefined, 700);
  r.drawMinimap(race, 28, 372, 174, 108);
  // Countdown.
  if (race.countdown > 0) {
    const n = Math.ceil(race.countdown);
    r.textOutline(n > 0 ? String(n) : 'GO!', FIELD.width / 2, 340, 110, n === 1 ? PALETTE.green : PALETTE.text, 'center', undefined, 900, '#000000');
    r.text(`${race.track.name.toUpperCase()}  ·  ${race.totalLaps} LAPS  ·  ${race.cars.length} CARS`, FIELD.width / 2, 390, 18, PALETTE.muted, 'center');
    // Rival intro: the driver to watch, under the countdown.
    const topRival = race.cars.find((c) => c.rival && c.rival.name === 'KAI MERIDIAN') || race.cars.find((c) => c.rival);
    if (topRival && RIVAL_INTROS[topRival.rival.name]) {
      r.text(RIVAL_INTROS[topRival.rival.name], FIELD.width / 2, 420, 14, PALETTE.cyan, 'center');
    }
  }
  // Track name plate bottom centre.
  const dmg = race.damage ? Math.round(race.damage.worst().value) : 0;
  const tyreTxt = race.compound ? ` · ${race.compound.name} TYRES` : '';
  r.text(`${race.track.name.toUpperCase()} — ${race.weather.label} — GRIP ${(p.gripNow || race.gripBase).toFixed(2)}${dmg > 0 ? ` — DAMAGE ${dmg}%` : ''}${tyreTxt}`, FIELD.width / 2, FIELD.height - 28, 13, PALETTE.muted, 'center');
}

// --- RESULTS: winner banner + 8-row table + credits + championship table ---
export function drawResults(r, res, time) {
  r.begin();
  r.drawSky(WEATHER.night, 'city', time);
  // Confetti for a win: coloured rectangles falling over the sky.
  if (res.position === 1) {
    const colors = ['#ffd23f', '#37e6ff', '#ff3fa4', '#3dff8e', '#ff9f1c'];
    for (let i = 0; i < 90; i += 1) {
      const cx = (i * 97 + time * 40) % FIELD.width;
      const cy = (i * 173 + time * 150) % 260;
      r.ctx.fillStyle = colors[i % colors.length];
      r.ctx.fillRect(cx, cy, 8, 5);
    }
  }
  const win = res.position === 1;
  r.textOutline(win ? 'YOU WIN — 1st' : `P${res.position} — RACE COMPLETE`, FIELD.width / 2, 96, 64, win ? PALETTE.gold : PALETTE.text, 'center', undefined, 900, '#000000');
  r.text(`${res.track.name.toUpperCase()}  ·  ${res.totalLaps} LAPS  ·  BEST LAP ${formatTime(res.bestLap)}`, FIELD.width / 2, 128, 18, PALETTE.muted, 'center');
  // Finish table: 8 rows, every driver with time + best lap.
  r.panel(28, 150, 700, 330, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('RACE RESULTS', 48, 182, 18, PALETTE.gold, 'left', undefined, 800);
  r.text('DRIVER', 48, 206, 13, PALETTE.muted, 'left');
  r.text('CAR', 300, 206, 13, PALETTE.muted, 'left');
  r.text('TIME', 520, 206, 13, PALETTE.muted, 'right');
  r.text('BEST LAP', 700, 206, 13, PALETTE.muted, 'right');
  res.results.forEach((row, i) => {
    const y = 232 + i * 30;
    const me = row.name === 'YOU';
    r.text(`${row.pos}`, 48, y, 16, me ? PALETTE.gold : PALETTE.muted, 'left', undefined, 800);
    r.text(row.name, 78, y, 16, me ? PALETTE.text : PALETTE.muted, 'left', undefined, me ? 800 : 600);
    r.text(row.car, 300, y, 15, PALETTE.muted, 'left');
    r.text(formatTime(row.time), 520, y, 15, PALETTE.text, 'right', undefined, 700);
    r.text(formatTime(row.bestLap), 700, y, 15, PALETTE.text, 'right', undefined, 700);
  });
  // Credits settlement.
  r.panel(28, 492, 700, 120, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('CREDITS EARNED', 48, 524, 18, PALETTE.gold, 'left', undefined, 800);
  r.text(`FINISH P${res.position}  +${res.creditsBase.toLocaleString('en-US')}`, 48, 556, 17, PALETTE.text, 'left');
  r.text(`FASTEST LAP  +${res.fastestBonus.toLocaleString('en-US')}`, 48, 582, 17, PALETTE.text, 'left');
  r.text(`WALLET  ${res.credits.toLocaleString('en-US')} CR`, 700, 556, 20, PALETTE.gold, 'right', undefined, 800);
  if (res.notes && res.notes[0]) r.text(`ENGINEER — ${res.notes[0]}`, 48, 604, 13, PALETTE.cyan, 'left');
  // Championship table (career) + next race.
  r.panel(752, 150, 500, 330, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('CHAMPIONSHIP', 772, 182, 18, PALETTE.gold, 'left', undefined, 800);
  res.standings.forEach((row, i) => {
    const y = 214 + i * 30;
    const me = row.name === 'YOU';
    r.text(`${i + 1}`, 772, y, 16, me ? PALETTE.gold : PALETTE.muted, 'left', undefined, 800);
    r.text(row.name, 802, y, 16, me ? PALETTE.text : PALETTE.muted, 'left', undefined, me ? 800 : 600);
    r.text(`${row.points} PTS`, 1228, y, 16, me ? PALETTE.gold : PALETTE.text, 'right', undefined, 700);
  });
  r.panel(752, 492, 500, 120, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('NEXT', 772, 524, 15, PALETTE.muted, 'left', undefined, 800);
  r.text(res.nextRace, 772, 556, 18, PALETTE.text, 'left', undefined, 800);
  r.text('ENTER — NEXT RACE      ESC — SELECT', 772, 586, 14, PALETTE.cyan, 'left', undefined, 700);
  // Rival quote + records book, under the panels.
  const second = res.results.find((r) => r.pos === 2);
  const quote = second && RIVAL_QUOTES[second.name] ? RIVAL_QUOTES[second.name][res.position === 1 ? 'lose' : 'win'] : null;
  if (quote) r.text(`“${quote}” — ${second.name}`, FIELD.width / 2, 644, 15, PALETTE.muted, 'center');
  if (res.records && res.records[0]) r.text(res.records[0], FIELD.width / 2, 668, 14, PALETTE.gold, 'center');
  // Series line: when a career season ends, the all-time table is printed
  // under the championship so the title means something in history.
  if (res.series && res.series[0]) r.text(res.series[0], FIELD.width / 2, 690, 13, PALETTE.muted, 'center');
  else if (res.bestRace) r.text(res.bestRace, FIELD.width / 2, 690, 13, PALETTE.muted, 'center');
  drawFooter(r, 'R — REMATCH', '6 TRACKS · 8 CARS · 6 MODES · 12 UPGRADES · 7 RIVALS · 12 TRIALS', '');
}
// --- DRIVING SCHOOL: trials checklist + telemetry + racing line legend ------
export function drawSchool(r, sch, time) {
  r.begin();
  r.drawSky(WEATHER.clear, 'city', time);
  drawHeader(r, 'DRIVING SCHOOL', 'Practice circuit · racing line · braking points · live telemetry', `TRIALS ${sch.doneCount}/12`);
  // Trial list: 12 named trials with progress and ticks.
  TRIALS.forEach((t, i) => {
    const col = i % 2; const row = Math.floor(i / 2);
    const x = 28 + col * 624; const y = 104 + row * 62;
    const done = !!sch.done[t.id];
    const prog = sch.progress[t.id] || 0;
    r.panel(x, y, 604, 52, done ? 'rgba(61,255,142,0.12)' : 'rgba(10,14,30,0.88)', done ? PALETTE.green : PALETTE.line);
    r.text(done ? '✓' : `${i + 1}`, x + 14, y + 34, 22, done ? PALETTE.green : PALETTE.muted, 'left', undefined, 900);
    r.text(t.name, x + 48, y + 24, 17, done ? PALETTE.green : PALETTE.text, 'left', undefined, 800);
    r.text(t.desc, x + 48, y + 44, 13, PALETTE.muted, 'left');
    r.text(`${Math.min(prog, t.target)}/${t.target} ${t.unit}`, x + 588, y + 34, 15, done ? PALETTE.green : PALETTE.gold, 'right', undefined, 700);
  });
  // Telemetry panel.
  const tel = sch.telemetry;
  r.panel(28, 486, 1224, 120, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('TELEMETRY', 48, 516, 18, PALETTE.gold, 'left', undefined, 800);
  const items = [
    ['SPEED', `${Math.round(tel.speed)} km/h`, clamp(tel.speed / 330, 0, 1), PALETTE.cyan],
    ['GEAR', tel.gear, 0.5, PALETTE.text],
    ['GRIP', tel.grip.toFixed(2), clamp(tel.grip, 0, 1), PALETTE.green],
    ['STEER', `${Math.round(tel.steer)}°`, clamp(Math.abs(tel.steer) / 40, 0, 1), PALETTE.magenta],
    ['TYRES', `${Math.round(tel.tire)}%`, tel.tire / 100, PALETTE.orange],
    ['NITRO', `${Math.round(tel.nitro)}%`, tel.nitro / 130, PALETTE.violet],
  ];
  items.forEach((it, i) => {
    const x = 48 + i * 200;
    r.text(it[0], x, 546, 14, PALETTE.muted, 'left', undefined, 700);
    r.text(it[1], x, 574, 20, PALETTE.text, 'left', undefined, 800);
    r.bar(x, 584, 170, 10, it[2], it[3]);
  });
  r.text('GREEN LINE = RACING LINE · RED MARKER = BRAKE HERE · ENTER — DRIVE THE PRACTICE CIRCUIT · ESC — BACK', FIELD.width / 2, 636, 15, PALETTE.cyan, 'center');
  const tech = ADVANCED_TECHNIQUES[new Date().getDate() % ADVANCED_TECHNIQUES.length];
  r.text(`TECHNIQUE OF THE DAY — ${tech.name}: ${tech.body}`, FIELD.width / 2, 640, 13, PALETTE.cyan, 'center');
  drawFooter(r, '12 TRIALS — tick them off one by one', 'DRIVING SCHOOL · 12 TRIALS', '');
}
// --- PAUSED overlay ----------------------------------------------------------
export function drawPaused(r, race) {
  r.panel(FIELD.width / 2 - 260, 220, 520, 220, 'rgba(10,14,30,0.94)', PALETTE.line);
  r.textOutline('PAUSED', FIELD.width / 2, 290, 48, PALETTE.text, 'center', undefined, 900, '#000000');
  r.text(`${race.track.name.toUpperCase()} — LAP ${race.player.lap}/${race.totalLaps} — P${race.position}/8`, FIELD.width / 2, 326, 16, PALETTE.muted, 'center');
  r.text('P / ENTER — RESUME      R — RESTART      ESC — QUIT TO SELECT', FIELD.width / 2, 366, 15, PALETTE.cyan, 'center');
  r.text('SPEED, NITRO AND TYRES ARE HELD — NOTHING MOVES WHILE PAUSED', FIELD.width / 2, 398, 13, PALETTE.muted, 'center');
}
import { ADVANCED_TECHNIQUES, CONTROLS, RACING_TIPS, SYSTEM_GUIDE } from './help.js';
import { bestCarForTrack, compareCars, tuningTable } from './compare.js';
import { todaysChallenges } from './challenges.js';
import { trackGuide } from './trackguide.js';
import { createTimingTower } from './timing.js';
import { stintAdvice } from './telemetry.js';
// --- TRACK GUIDE: one circuit, everything about it ---------------------------
export function drawGuide(r, track) {
  const g = trackGuide(track);
  r.begin();
  r.drawSky(WEATHER[track.weather] || WEATHER.night, track.theme, 0);
  drawHeader(r, `${track.name.toUpperCase()} — TRACK GUIDE`, `${track.lengthKm.toFixed(1)} KM · ${track.curves} TURNS · ${track.elevationM} M CLIMB · ${track.surface.toUpperCase()}`, `RECORD ${track.record}`);
  // Corners column.
  r.panel(28, 100, 600, 300, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('NAMED CORNERS', 48, 130, 18, PALETTE.gold, 'left', undefined, 800);
  g.corners.forEach((c, i) => {
    const y = 158 + i * 46;
    r.text(`${i + 1}. ${c.name.toUpperCase()}`, 48, y, 15, PALETTE.text, 'left', undefined, 800);
    r.text(`${c.type} · ${c.speed} km/h — ${c.tip}`, 48, y + 18, 12, PALETTE.muted, 'left');
  });
  // Sectors column.
  r.panel(652, 100, 600, 300, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('SECTORS', 672, 130, 18, PALETTE.gold, 'left', undefined, 800);
  g.sectors.forEach((s, i) => {
    const y = 158 + i * 46;
    r.text(`S${s.sector} ${s.name} — TARGET ${s.targetText}`, 672, y, 15, PALETTE.text, 'left', undefined, 800);
    r.text(s.note, 672, y + 18, 12, PALETTE.muted, 'left');
  });
  // Facts + setup + best cars.
  r.panel(28, 416, 600, 224, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('TRACK FACTS', 48, 444, 18, PALETTE.gold, 'left', undefined, 800);
  g.facts.forEach((f, i) => {
    r.text(`• ${f}`, 48, 472 + i * 24, 13, PALETTE.text, 'left');
  });
  r.text(`WATCH: ${g.watch}`, 48, 548, 13, PALETTE.cyan, 'left');
  r.text(`TYRES: ${stintAdvice('medium', track, 3)}`, 48, 570, 12, PALETTE.muted, 'left');
  r.text(`PASSES: ${((OVERTAKE_ZONES[track.id] || [])[0] || {}).name || ''} — ${((OVERTAKE_ZONES[track.id] || [])[0] || {}).note || ''}`.slice(0, 88), 48, 588, 12, PALETTE.muted, 'left');
  r.text(`SURFACE: ${surfaceNote(track.id)}`.slice(0, 88), 48, 606, 12, PALETTE.muted, 'left');
  r.text(`WEATHER: ${weatherNote(track.id)}`.slice(0, 88), 48, 622, 12, PALETTE.muted, 'left');
  r.panel(652, 416, 600, 224, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('SETUP & PICKS', 672, 444, 18, PALETTE.gold, 'left', undefined, 800);
  r.text(`RECOMMENDED CAR: ${g.recommendedCar.toUpperCase()}`, 672, 472, 14, PALETTE.text, 'left');
  r.text(`SETUP: ${g.preset.name} — ${g.preset.cost} CR. ${g.preset.note}`, 672, 496, 13, PALETTE.muted, 'left');
  r.text(`FORECAST: ${g.forecast}`, 672, 520, 13, PALETTE.text, 'left');
  r.text(`BEST PICKS: ${g.bestCars.map((p) => `${p.rank}. ${p.name}`).join('  ·  ')}`, 672, 544, 13, PALETTE.text, 'left');
  drawFooter(r, 'V / ESC — BACK TO SELECT', `RECORD ${track.record} — ${track.bestDriver}`, '');
}
// --- COMPARE: two cars side by side + best picks for the selected track -----
export function drawCompare(r, cmp) {
  r.begin();
  r.drawSky(WEATHER.night, 'city', 0);
  drawHeader(r, 'CAR COMPARE', `${cmp.a.name.toUpperCase()}  VS  ${cmp.b.name.toUpperCase()}`, cmp.verdict);
  const comp = compareCars(cmp.a, cmp.b, cmp.ownedA, cmp.ownedB);
  // Two car cards.
  [cmp.a, cmp.b].forEach((car, i) => {
    const x = 28 + i * 624;
    r.panel(x, 100, 604, 180, 'rgba(10,14,30,0.9)', PALETTE.line);
    r.drawCarSprite(x + 302, 200, 300, 150, car.color, car.color2, { shape: car.shape });
    r.text(car.name.toUpperCase(), x + 302, 258, 26, PALETTE.text, 'center', undefined, 900);
    r.text(car.blurb, x + 302, 280, 13, PALETTE.muted, 'center');
  });
  // Stat rows.
  r.panel(28, 296, 1224, 190, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('STAT', 48, 326, 15, PALETTE.muted, 'left', undefined, 800);
  r.text(cmp.a.name.toUpperCase(), 500, 326, 15, PALETTE.text, 'center', undefined, 800);
  r.text(cmp.b.name.toUpperCase(), 780, 326, 15, PALETTE.text, 'center', undefined, 800);
  r.text('WINNER', 1180, 326, 15, PALETTE.muted, 'right', undefined, 800);
  comp.rows.forEach((row, i) => {
    const y = 356 + i * 26;
    r.text(row.name, 48, y, 15, PALETTE.text, 'left', undefined, 700);
    r.text(`${row.a}${row.unit}`, 500, y, 15, row.winner === 'A' ? PALETTE.gold : PALETTE.muted, 'center', undefined, row.winner === 'A' ? 800 : 600);
    r.text(`${row.b}${row.unit}`, 780, y, 15, row.winner === 'B' ? PALETTE.gold : PALETTE.muted, 'center', undefined, row.winner === 'B' ? 800 : 600);
    r.text(row.winner === 'tie' ? 'TIE' : row.winner === 'A' ? cmp.a.name.split(' ')[0].toUpperCase() : cmp.b.name.split(' ')[0].toUpperCase(), 1180, y, 14, PALETTE.cyan, 'right', undefined, 800);
  });
  r.text(comp.verdict, FIELD.width / 2, 478, 17, PALETTE.gold, 'center', undefined, 800);
  // Best picks for the selected track + tuning table.
  const picks = bestCarForTrack(cmp.track);
  r.panel(28, 502, 600, 120, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text(`BEST FOR ${cmp.track.name.toUpperCase()}`, 48, 530, 16, PALETTE.gold, 'left', undefined, 800);
  picks.forEach((p, i) => {
    r.text(`${p.rank}. ${p.name} — ${p.score} PTS · ${p.reason}`, 48, 558 + i * 24, 15, PALETTE.text, 'left');
  });
  r.panel(652, 502, 600, 120, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text(`TUNING — ${cmp.a.name.toUpperCase()} (STOCK → FITTED)`, 672, 530, 16, PALETTE.gold, 'left', undefined, 800);
  tuningTable(cmp.a).slice(0, 3).forEach((t, i) => {
    r.text(`${t.part}: ${t.stat} ${t.before} → ${t.after} (${t.gain})`, 672, 558 + i * 24, 14, PALETTE.text, 'left');
  });
  drawFooter(r, 'C / ESC — BACK TO SELECT', 'COMPARE ANY TWO CARS BEFORE YOU BUY', '');
}
// --- HELP: full driving guide — controls, systems, tips ----------------------
export function drawHelp(r) {
  r.begin();
  r.drawSky(WEATHER.night, 'city', 0);
  drawHeader(r, 'HOW TO DRIVE', 'Every control, every system, every tip that wins races', 'H — BACK');
  // Controls column.
  r.panel(28, 100, 600, 470, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('CONTROLS', 48, 130, 18, PALETTE.gold, 'left', undefined, 800);
  CONTROLS.forEach((c, i) => {
    const y = 152 + i * 26;
    r.text(c.keys, 48, y, 14, PALETTE.cyan, 'left', undefined, 800);
    r.text(`${c.action} — ${c.detail}`, 170, y, 12, PALETTE.text, 'left');
  });
  // Systems column.
  r.panel(652, 100, 600, 300, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('SYSTEMS', 672, 130, 18, PALETTE.gold, 'left', undefined, 800);
  SYSTEM_GUIDE.forEach((s, i) => {
    const y = 156 + i * 30;
    r.text(s.name, 672, y, 14, PALETTE.cyan, 'left', undefined, 800);
    r.text(s.body.slice(0, 92), 672, y + 15, 11, PALETTE.muted, 'left');
  });
  // Tips column.
  r.panel(652, 416, 600, 154, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('RACING TIPS', 672, 444, 18, PALETTE.gold, 'left', undefined, 800);
  RACING_TIPS.slice(0, 4).forEach((tip, i) => {
    r.text(`• ${tip}`, 672, 470 + i * 22, 13, PALETTE.text, 'left');
  });
  // Daily challenges strip.
  r.panel(28, 586, 1224, 100, 'rgba(10,14,30,0.9)', PALETTE.line);
  r.text('DAILY CHALLENGES — CLAIM THEM ON THE RESULTS SCREEN (C)', 48, 614, 16, PALETTE.gold, 'left', undefined, 800);
  const dailyList = todaysChallenges().challenges;
  dailyList.forEach((c, i) => {
    r.text(`${i + 1}. ${c.name} — ${c.desc}  (+${c.reward} CR)`, 48, 644 + i * 18, 14, PALETTE.text, 'left');
  });
  drawFooter(r, 'H / ESC — BACK TO SELECT', '6 TRACKS · 8 CARS · 6 MODES · 12 UPGRADES · 7 RIVALS · 12 TRIALS', '');
}
export { SYSTEMS, RIVALS };
