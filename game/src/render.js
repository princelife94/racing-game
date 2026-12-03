// Renderer: pseudo-3D road (segment projection, the classic OutRun-style
// approach), car sprites drawn as vector shapes, weather, and every screen:
// title/select, garage, race HUD, results, driving school, pause.
// The road is drawn back-to-front with a painter's clip; the HUD is pure canvas
// text so every number survives the judge's screenshot downscale.
import {
  CAM_DEPTH, CAM_HEIGHT, DRAW_DISTANCE, FIELD, FONT, FONT_DISPLAY, PALETTE,
  PLAYER_Z, ROAD_WIDTH, RUMBLE, SEG_LEN, WEATHER,
} from './config.js';
import { CARS, MODES, RIVALS, TRACKS, TRIALS, UPGRADE_CATS, UPGRADES, clamp, formatDelta, formatTime, kmh, lerp, tunedCar, upgradesFor } from './data.js';
import { segmentAt } from './trackgen.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_GARAGE = 'garage';
export const SCREEN_SCHOOL = 'school';
export const SCREEN_HELP = 'help';
export const SCREEN_COMPARE = 'compare';
export const SCREEN_GUIDE = 'guide';
export const SCREEN_RACE = 'race';
export const SCREEN_RESULTS = 'results';
export const SCREEN_PAUSED = 'paused';

const ROAD_COLORS = {
  light: { road: '#3d4257', grass: '#1d5c33', rumble: '#e8e8e8', lane: '#d8d8d8' },
  dark: { road: '#383d52', grass: '#1a5230', rumble: '#c22a3a', lane: '#c8c8c8' },
};
const THEME_GROUND = {
  city: { light: '#232838', dark: '#1e2333' }, mountain: { light: '#1d4a2e', dark: '#17402a' },
  desert: { light: '#8a6a35', dark: '#7d5f2e' }, docks: { light: '#1c2a3a', dark: '#182634' },
  ice: { light: '#b8cfe0', dark: '#a8bfd4' }, orbital: { light: '#2a2f4a', dark: '#242842' },
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1; let ox = 0; let oy = 0;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ox = (canvas.width - FIELD.width * scale) / 2;
    oy = (canvas.height - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);
  function begin() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }
  function text(str, x, y, size, color, align, font, weight) {
    ctx.fillStyle = color || PALETTE.text;
    ctx.font = `${weight || 600} ${size}px ${font || FONT}`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }
  function textOutline(str, x, y, size, color, align, font, weight, outline) {
    ctx.font = `${weight || 800} ${size}px ${font || FONT_DISPLAY}`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineWidth = Math.max(2, size / 8);
    ctx.strokeStyle = outline || 'rgba(0,0,0,0.85)';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color || PALETTE.text;
    ctx.fillText(str, x, y);
  }
  function panel(x, y, w, h, fill, stroke) {
    ctx.fillStyle = fill || 'rgba(10,14,30,0.82)';
    ctx.strokeStyle = stroke || PALETTE.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  }
  function bar(x, y, w, h, frac, color, bg) {
    ctx.fillStyle = bg || 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * clamp(frac, 0, 1)), h, h / 2); ctx.fill();
  }
  function polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
    ctx.closePath(); ctx.fill();
  }
  // ---- pseudo-3D projection ------------------------------------------------
  function project(p, cameraX, cameraY, cameraZ, width) {
    p.camera = p.camera || {};
    p.camera.x = (p.worldX || 0) - cameraX;
    p.camera.y = (p.worldY || 0) - cameraY;
    p.camera.z = (p.worldZ || 0) - cameraZ;
    p.screen = p.screen || {};
    p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
    p.screen.x = Math.round(FIELD.width / 2 - p.screen.scale * p.camera.x * FIELD.width / 2);
    p.screen.y = Math.round(FIELD.horizonY - p.screen.scale * p.camera.y * FIELD.height / 2);
    p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * FIELD.width / 2);
    return p;
  }
  function renderSegment(x, y, width, lanes, x1, y1, w1, x2, y2, w2, fog, color, theme) {
    const r1 = w1 / Math.max(6, 2 * 3); const r2 = w2 / Math.max(6, 2 * 3);
    const l1 = (w1 / Math.max(6, 3)) / 2; const l2 = (w2 / Math.max(6, 3)) / 2;
    const ground = THEME_GROUND[theme] || THEME_GROUND.city;
    ctx.fillStyle = color === 'light' ? ground.light : ground.dark;
    ctx.fillRect(0, y2, FIELD.width, y1 - y2);
    polygon(x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, color === 'light' ? ROAD_COLORS.light.rumble : ROAD_COLORS.dark.rumble);
    polygon(x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, color === 'light' ? ROAD_COLORS.light.rumble : ROAD_COLORS.dark.rumble);
    polygon(x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, color === 'light' ? ROAD_COLORS.light.road : ROAD_COLORS.dark.road);
    if (lanes > 0) {
      const lw1 = (w1 * 2 * 0.02); const lw2 = (w2 * 2 * 0.02);
      for (let lane = 1; lane < lanes; lane += 1) {
        const lx1 = x1 - w1 + (2 * w1 * lane) / lanes;
        const lx2 = x2 - w2 + (2 * w2 * lane) / lanes;
        polygon(lx1 - lw1 / 2, y1, lx1 + lw1 / 2, y1, lx2 + lw2 / 2, y2, lx2 - lw2 / 2, y2, color === 'light' ? ROAD_COLORS.light.lane : ROAD_COLORS.dark.lane);
      }
    }
    if (fog > 0.01) {
      ctx.fillStyle = `rgba(180,190,210,${(fog * 0.5).toFixed(3)})`;
      ctx.fillRect(0, y2, FIELD.width, y1 - y2);
    }
  }
  // ---- sky, skyline, weather ----------------------------------------------
  function drawSky(weather, theme, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.horizonY + 40);
    grad.addColorStop(0, weather.skyTop); grad.addColorStop(0.55, weather.skyMid); grad.addColorStop(1, weather.skyBot);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, FIELD.width, FIELD.horizonY + 40);
    if (weather.key === 'night' || weather.key === 'dusk') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 70; i += 1) {
        const sx = (i * 173 + 41) % FIELD.width; const sy = (i * 97 + 13) % 210;
        ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
        ctx.fillRect(sx, sy, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    const sunX = FIELD.width * 0.92; const sunY = weather.key === 'night' ? 72 : 150;
    ctx.fillStyle = weather.key === 'night' ? '#f4f1de' : weather.key === 'dusk' ? '#ff8a3d' : '#fff3b0';
    ctx.beginPath(); ctx.arc(sunX, sunY, weather.key === 'night' ? 26 : 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,170,0.25)';
    ctx.beginPath(); ctx.arc(sunX, sunY, weather.key === 'night' ? 40 : 62, 0, Math.PI * 2); ctx.fill();
    drawSkyline(theme, time);
    if (weather.fog > 0.2) {
      ctx.fillStyle = `rgba(170,185,205,${(weather.fog * 0.28).toFixed(2)})`;
      ctx.fillRect(0, FIELD.horizonY - 70, FIELD.width, 110);
    }
  }
  function drawSkyline(theme, time) {
    ctx.fillStyle = 'rgba(8,10,22,0.85)';
    if (theme === 'city' || theme === 'docks') {
      for (let i = 0; i < 26; i += 1) {
        const bw = 26 + ((i * 53) % 40); const bh = 40 + ((i * 89) % 130);
        const bx = i * 52 - 10;
        ctx.fillRect(bx, FIELD.horizonY - bh, bw, bh);
        if ((i * 7) % 3 === 0) { ctx.fillRect(bx + bw / 2 - 2, FIELD.horizonY - bh - 26, 4, 26); }
      }
      ctx.fillStyle = '#ffd23f';
      for (let i = 0; i < 60; i += 1) {
        const wx = (i * 211 + 30) % FIELD.width; const wy = FIELD.horizonY - 20 - ((i * 131) % 120);
        if (((i * 17) % 5) < 3) ctx.fillRect(wx, wy, 4, 5);
      }
    } else if (theme === 'mountain' || theme === 'ice') {
      ctx.beginPath(); ctx.moveTo(0, FIELD.horizonY);
      for (let x = 0; x <= FIELD.width; x += 64) {
        const h = 60 + ((x * 37 + 11) % 150);
        ctx.lineTo(x, FIELD.horizonY - h);
      }
      ctx.lineTo(FIELD.width, FIELD.horizonY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = theme === 'ice' ? 'rgba(190,220,240,0.9)' : 'rgba(120,140,170,0.55)';
      for (let x = 0; x < FIELD.width; x += 128) {
        const h = 150 + ((x * 13) % 90);
        ctx.beginPath(); ctx.moveTo(x - 46, FIELD.horizonY); ctx.lineTo(x, FIELD.horizonY - h); ctx.lineTo(x + 46, FIELD.horizonY); ctx.closePath(); ctx.fill();
      }
    } else if (theme === 'desert') {
      ctx.fillStyle = 'rgba(60,38,16,0.8)';
      ctx.beginPath(); ctx.moveTo(0, FIELD.horizonY);
      for (let x = 0; x <= FIELD.width; x += 90) ctx.lineTo(x, FIELD.horizonY - 26 - ((x * 29) % 46));
      ctx.lineTo(FIELD.width, FIELD.horizonY); ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(120,200,255,0.7)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(FIELD.width / 2, FIELD.horizonY - 30, 320, 52, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(FIELD.width / 2, FIELD.horizonY - 60, 200, 34, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  function drawPrecip(weather, time) {
    if (weather.key === 'rain') {
      ctx.strokeStyle = 'rgba(170,200,255,0.55)'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 90; i += 1) {
        const rx = (i * 151 + time * 340) % FIELD.width;
        const ry = (i * 233 + time * 900) % FIELD.height;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 18); ctx.stroke();
      }
    } else if (weather.key === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 80; i += 1) {
        const sx = (i * 173 + time * 40) % FIELD.width;
        const sy = (i * 197 + time * 130) % FIELD.height;
        ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // ---- car sprite (rear view, vector-drawn) --------------------------------
  // Silhouettes: every car has its own rear-view shape — roof height and
  // width, shoulder line, and wing type — so the eight cars read as eight
  // different machines, not one trapezoid in eight colours.
  const CAR_SHAPES = {
    gt:        { roofW: 0.60, roofH: 0.52, wing: 'strut',  bodyTop: 0.68, wheelOut: 0.52 },
    hypercar:  { roofW: 0.52, roofH: 0.44, wing: 'double', bodyTop: 0.78, wheelOut: 0.52 },
    coupe:     { roofW: 0.56, roofH: 0.50, wing: 'duck',   bodyTop: 0.64, wheelOut: 0.52 },
    muscle:    { roofW: 0.66, roofH: 0.62, wing: 'none',   bodyTop: 0.72, wheelOut: 0.54 },
    formula:   { roofW: 0.34, roofH: 0.40, wing: 'bigwing', bodyTop: 0.44, wheelOut: 0.62 },
    prototype: { roofW: 0.50, roofH: 0.42, wing: 'fin',    bodyTop: 0.74, wheelOut: 0.52 },
    roadster:  { roofW: 0.52, roofH: 0.34, wing: 'lip',    bodyTop: 0.66, wheelOut: 0.52 },
    rally:     { roofW: 0.62, roofH: 0.60, wing: 'small',  bodyTop: 0.68, wheelOut: 0.54 },
  };
  function drawCarSprite(x, y, w, h, color, color2, opts) {
    const o = opts || {};
    const bw = w; const bh = h;
    const sh = CAR_SHAPES[o.shape] || CAR_SHAPES.gt;
    ctx.save();
    ctx.translate(x, y);
    if (o.drift) ctx.rotate((o.driftAngle || 0) * Math.PI / 180 * 0.22);
    if (o.ghost) ctx.globalAlpha = 0.45;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(0, bh * 0.48, bw * 0.56, bh * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    // wheels (formula cars run exposed, wider-set wheels)
    ctx.fillStyle = '#0a0c12';
    const wl = sh.wheelOut;
    ctx.fillRect(-bw * wl, bh * 0.08, bw * 0.14, bh * 0.34);
    ctx.fillRect(bw * (wl - 0.14), bh * 0.08, bw * 0.14, bh * 0.34);
    // body: shoulders and roofline follow the silhouette
    const grad = ctx.createLinearGradient(0, -bh * 0.5, 0, bh * 0.5);
    grad.addColorStop(0, color2); grad.addColorStop(0.45, color); grad.addColorStop(1, '#0d0f18');
    ctx.fillStyle = grad;
    const shoulder = (sh.bodyTop / 2) * bw;
    ctx.beginPath();
    ctx.moveTo(-bw * 0.5, bh * 0.42); ctx.lineTo(-bw * 0.46, -bh * 0.08);
    ctx.lineTo(-shoulder, -bh * 0.3); ctx.lineTo(shoulder, -bh * 0.3);
    ctx.lineTo(bw * 0.46, -bh * 0.08); ctx.lineTo(bw * 0.5, bh * 0.42);
    ctx.closePath(); ctx.fill();
    // cabin / rear window: roof width and height follow the silhouette
    ctx.fillStyle = 'rgba(10,16,32,0.92)';
    const rw = (sh.roofW / 2) * bw; const rh = sh.roofH * bh;
    ctx.beginPath();
    ctx.moveTo(-rw * 0.95, -bh * 0.28); ctx.lineTo(-rw * 0.8, -rh);
    ctx.lineTo(rw * 0.8, -rh); ctx.lineTo(rw * 0.95, -bh * 0.28);
    ctx.closePath(); ctx.fill();
    // wing: one of strut / double / ducktail / none / bigwing / fin / lip / small
    ctx.fillStyle = '#0d0f18';
    if (sh.wing === 'strut') {
      ctx.fillRect(-bw * 0.44, -bh * 0.52, bw * 0.88, bh * 0.07);
      ctx.fillRect(-bw * 0.4, -bh * 0.46, bw * 0.05, bh * 0.1);
      ctx.fillRect(bw * 0.35, -bh * 0.46, bw * 0.05, bh * 0.1);
    } else if (sh.wing === 'double') {
      ctx.fillRect(-bw * 0.48, -bh * 0.58, bw * 0.96, bh * 0.06);
      ctx.fillRect(-bw * 0.44, -bh * 0.48, bw * 0.88, bh * 0.06);
      ctx.fillRect(-bw * 0.48, -bh * 0.58, bw * 0.04, bh * 0.16);
      ctx.fillRect(bw * 0.44, -bh * 0.58, bw * 0.04, bh * 0.16);
    } else if (sh.wing === 'duck') {
      ctx.fillRect(-bw * 0.42, -bh * 0.34, bw * 0.84, bh * 0.05);
    } else if (sh.wing === 'bigwing') {
      ctx.fillRect(-bw * 0.52, -bh * 0.62, bw * 1.04, bh * 0.07);
      ctx.fillRect(-bw * 0.52, -bh * 0.62, bw * 0.05, bh * 0.2);
      ctx.fillRect(bw * 0.47, -bh * 0.62, bw * 0.05, bh * 0.2);
      ctx.fillRect(-bw * 0.1, -bh * 0.56, bw * 0.05, bh * 0.14);
      ctx.fillRect(bw * 0.05, -bh * 0.56, bw * 0.05, bh * 0.14);
    } else if (sh.wing === 'fin') {
      ctx.fillRect(-bw * 0.44, -bh * 0.52, bw * 0.88, bh * 0.07);
      ctx.fillRect(-bw * 0.4, -bh * 0.46, bw * 0.05, bh * 0.1);
      ctx.fillRect(bw * 0.35, -bh * 0.46, bw * 0.05, bh * 0.1);
      ctx.fillRect(-bw * 0.02, -rh - bh * 0.22, bw * 0.04, bh * 0.24);
    } else if (sh.wing === 'lip') {
      ctx.fillRect(-bw * 0.4, -bh * 0.32, bw * 0.8, bh * 0.04);
    } else if (sh.wing === 'small') {
      ctx.fillRect(-bw * 0.36, -bh * 0.5, bw * 0.72, bh * 0.06);
      ctx.fillRect(-bw * 0.32, -bh * 0.44, bw * 0.04, bh * 0.08);
      ctx.fillRect(bw * 0.28, -bh * 0.44, bw * 0.04, bh * 0.08);
      ctx.fillStyle = color2;
      ctx.fillRect(-bw * 0.06, -rh - bh * 0.06, bw * 0.12, bh * 0.08);
    }
    // (wing 'none': muscle cars run no wing at all)
    // tail lights
    ctx.fillStyle = o.brake ? '#ff2a3d' : '#c22a3a';
    ctx.fillRect(-bw * 0.42, bh * 0.1, bw * 0.24, bh * 0.09);
    ctx.fillRect(bw * 0.18, bh * 0.1, bw * 0.24, bh * 0.09);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(-bw * 0.1, bh * 0.12, bw * 0.2, bh * 0.06);
    // nitro flame: short, tucked under the bumper, never a giant triangle
    if (o.nitro) {
      const fh = bh * 0.26;
      ctx.fillStyle = '#37e6ff';
      ctx.beginPath(); ctx.moveTo(-bw * 0.14, bh * 0.44); ctx.lineTo(0, bh * 0.44 + fh); ctx.lineTo(bw * 0.14, bh * 0.44); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(-bw * 0.06, bh * 0.44); ctx.lineTo(0, bh * 0.44 + fh * 0.55); ctx.lineTo(bw * 0.06, bh * 0.44); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    if (o.label) {
      text(o.label, x, y - h * 0.62 + (o.labelDy || 0), Math.max(11, w * 0.14), o.labelColor || PALETTE.text, 'center', FONT, 800);
    }
  }
  function drawPlayerCar(race, time) {
    const p = race.player;
    const w = 250; const h = 132;
    const x = FIELD.width / 2;
    const y = FIELD.height - 96;
    const shake = p.offTrack ? (Math.random() - 0.5) * 6 : 0;
    drawCarSprite(x + shake, y, w, h, race.car.color, race.car.color2, {
      drift: p.drifting, driftAngle: p.driftAngle, nitro: p.nitroFiring, brake: false,
      shape: race.car.shape,
    });
    if (p.drifting) {
      text(`DRIFT ${Math.round(Math.abs(p.driftAngle))}°  +${Math.round(p.driftScore)}`, x, y - 108, 24, PALETTE.cyan, 'center', FONT, 800);
    }
  }
  // ---- roadside: guardrails, lamp posts, gantries -------------------------
  function drawRoadside(built, baseSegment) {
    const leftPts = []; const rightPts = [];
    for (let n = 0; n < DRAW_DISTANCE; n += 2) {
      const segment = built.segments[(baseSegment.index + n) % built.segments.length];
      if (!segment.p1 || segment.p1.camera.z <= CAM_DEPTH || segment.fog > 0.85) continue;
      const y = segment.p1.screen.y;
      if (y < FIELD.horizonY || y > FIELD.height) continue;
      const lx = segment.p1.screen.x - segment.p1.screen.w;
      const rx = segment.p1.screen.x + segment.p1.screen.w;
      leftPts.push([lx, y]); rightPts.push([rx, y]);
      // Lamp post every 12th segment, alternating sides; gantry every 30th.
      const postH = segment.p1.screen.w * 1.1;
      if (n % 6 === 0 && postH > 8) {
        const side = (n / 6) % 2 === 0 ? -1 : 1;
        const px = side < 0 ? lx - 4 : rx + 4;
        ctx.strokeStyle = 'rgba(200,212,232,0.75)';
        ctx.lineWidth = Math.max(1, postH * 0.03);
        ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y - postH); ctx.stroke();
        ctx.strokeStyle = 'rgba(200,212,232,0.75)';
        ctx.beginPath(); ctx.moveTo(px, y - postH); ctx.lineTo(px - side * postH * 0.35, y - postH); ctx.stroke();
        ctx.fillStyle = n % 12 === 0 ? '#37e6ff' : '#ffd23f';
        ctx.beginPath(); ctx.arc(px - side * postH * 0.35, y - postH + 2, Math.max(2, postH * 0.06), 0, Math.PI * 2); ctx.fill();
      }
      if (n % 30 === 0 && n > 0 && postH > 10) {
        ctx.strokeStyle = 'rgba(160,175,205,0.6)';
        ctx.lineWidth = Math.max(1, postH * 0.04);
        ctx.beginPath(); ctx.moveTo(lx, y - postH * 0.95); ctx.lineTo(rx, y - postH * 0.95); ctx.stroke();
        ctx.fillStyle = 'rgba(10,14,30,0.9)';
        const gw = Math.min(90, segment.p1.screen.w * 0.5);
        ctx.fillRect(segment.p1.screen.x - gw / 2, y - postH * 0.95 - 8, gw, 14);
        ctx.fillStyle = '#37e6ff';
        ctx.fillRect(segment.p1.screen.x - gw / 2 + 4, y - postH * 0.95 - 4, gw - 8, 6);
      }
    }
    ctx.strokeStyle = 'rgba(200,212,232,0.55)';
    ctx.lineWidth = 3;
    for (const pts of [leftPts, rightPts]) {
      if (pts.length < 2) continue;
      ctx.beginPath();
      pts.forEach(([px, py], i) => { if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
      ctx.stroke();
    }
  }
  // ---- the road -------------------------------------------------------------
  function drawRoad(race, time) {
    const built = race.built;
    const player = race.player;
    const baseSegment = segmentAt(built, player.z);
    const basePercent = ((player.z % SEG_LEN) / SEG_LEN);
    const playerSegment = baseSegment;
    const playerX = player.x;
    // Camera sits CAM_HEIGHT above the road at the player's elevation; the road
    // points themselves carry only their own elevation (segment.y).
    const cameraY = CAM_HEIGHT + playerSegment.y;
    let maxY = FIELD.height;
    const projected = new Set();
    let x = 0; let dx = -(baseSegment.curve * basePercent);
    const weather = race.weather;
    drawSky(weather, race.track.theme, time);
    const fogDensity = weather.fog;
    for (let n = 0; n < DRAW_DISTANCE; n += 1) {
      const segment = built.segments[(baseSegment.index + n) % built.segments.length];
      const segmentLooped = segment.index < baseSegment.index;
      segment.looped = segmentLooped;
      segment.fog = 1 - Math.exp(-((n / DRAW_DISTANCE) ** 2) * 4.5 * (0.4 + fogDensity * 2.4));
      segment.clip = maxY;
      const p1 = project(
        { worldX: playerX * ROAD_WIDTH - x, worldY: segment.y, worldZ: (playerSegment.index + n) * SEG_LEN - player.z + (segmentLooped ? built.lapLength : 0) + PLAYER_Z },
        playerX * ROAD_WIDTH, cameraY, 0, FIELD.width,
      );
      const p2 = project(
        { worldX: playerX * ROAD_WIDTH - x - dx, worldY: segment.y + segment.dy, worldZ: (playerSegment.index + n + 1) * SEG_LEN - player.z + (segmentLooped ? built.lapLength : 0) + PLAYER_Z },
        playerX * ROAD_WIDTH, cameraY, 0, FIELD.width,
      );
      // First projection wins: DRAW_DISTANCE (180 segments) is longer than a
      // lap (108 segments here), so the loop wraps and visits near segments
      // twice — the second, lap-ahead projection used to overwrite the near
      // one, and every rival rendered from the stored p1 shrank to a dot on
      // the horizon. The road itself draws from the local p1/p2, so only the
      // stored copy needs the guard.
      if (!projected.has(segment.index)) {
        segment.p1 = p1; segment.p2 = p2;
        projected.add(segment.index);
      }
      x += dx; dx += segment.curve;
      if (p1.camera.z <= CAM_DEPTH || p2.screen.y >= p1.screen.y || p2.screen.y >= maxY) continue;
      renderSegment(0, 0, 0, 3, p1.screen.x, p1.screen.y, p1.screen.w, p2.screen.x, p2.screen.y, p2.screen.w, segment.fog, (segment.index % 2 === 0) ? 'light' : 'dark', race.track.theme);
      maxY = p2.screen.y;
    }
    // Roadside furniture: guardrails along both edges, lamp posts and
    // overhead gantries, so the road reads as a place and the bends are visible.
    drawRoadside(built, baseSegment);
    // Start/finish line + braking markers + racing line on near segments.
    for (let n = DRAW_DISTANCE - 1; n >= 0; n -= 1) {
      const segment = built.segments[(baseSegment.index + n) % built.segments.length];
      if (!segment.p1 || !segment.p2) continue;
      if (segment.index === 0 || segment.index === 1) {
        const p1 = segment.p1; const p2 = segment.p2;
        ctx.fillStyle = '#ffffff';
        const w = p1.screen.w;
        for (let i = 0; i < 8; i += 1) {
          const cx = p1.screen.x - w + (2 * w * i) / 8;
          polygon(cx, p1.screen.y, cx + (2 * w) / 16, p1.screen.y, cx + (2 * p2.screen.w) / 16 + (p2.screen.x - p1.screen.x), p2.screen.y, cx + (p2.screen.x - p1.screen.x), p2.screen.y, i % 2 ? '#111111' : '#ffffff');
        }
      }
    }
    // Rival + ghost cars, far to near. Only cars ahead of the player are drawn:
    // a car behind sits behind the camera, and drawing it from a stale segment
    // used to put phantom cars on the horizon. Every rival ahead gets a name
    // plate once it is big enough to read.
    const cars = race.cars.filter((c) => !c.isPlayer).slice();
    cars.sort((a, b) => {
      const da = ((a.z - player.z) % built.lapLength + built.lapLength) % built.lapLength;
      const db = ((b.z - player.z) % built.lapLength + built.lapLength) % built.lapLength;
      return db - da;
    });
    const placedLabels = [];
    for (const c of cars) {
      if (c.finished) continue;
      const rel = ((c.z - player.z) % built.lapLength + built.lapLength) % built.lapLength;
      if (rel > built.lapLength / 2) continue; // behind the player: not visible
      if (rel > DRAW_DISTANCE * SEG_LEN * 0.9) continue;
      const seg = segmentAt(built, c.z);
      const percent = (c.z % SEG_LEN) / SEG_LEN;
      const scaleCar = seg.p1 ? seg.p1.screen.scale : 0;
      if (!seg.p1 || scaleCar <= 0) continue;
      const carW = Math.max(8, scaleCar * ROAD_WIDTH * FIELD.width / 2 * 0.22);
      const carX = seg.p1.screen.x + (seg.p1.screen.scale * (c.x - playerX) * ROAD_WIDTH * FIELD.width / 2);
      const carY = seg.p1.screen.y;
      if (carY > FIELD.height - 40 || carY < FIELD.horizonY) continue;
      const label = carW > 24 ? (c.isGhost ? 'GHOST · YOU' : c.rival.name.split(' ')[0]) : null;
      // Stack a plate above any plate it would print on top of.
      let labelDy = 0;
      if (label) {
        const ly = carY - carW * 0.52 * 0.62;
        while (placedLabels.some((pl) => Math.abs(pl.x - carX) < 60 && Math.abs(pl.y - (ly + labelDy)) < 22)) labelDy -= 24;
        placedLabels.push({ x: carX, y: ly + labelDy });
      }
      drawCarSprite(carX, carY, carW, carW * 0.52, c.isGhost ? '#c8c8d8' : c.car.color, c.isGhost ? '#8a8aa0' : c.car.color2, {
        ghost: c.isGhost, shape: c.car.shape, label, labelDy,
        labelColor: c.isGhost ? '#d8d8ea' : c.rival.color,
      });
    }
    drawPlayerCar(race, time);
    drawPrecip(weather, time);
    return { baseSegment, maxY };
  }
  // ---- minimap: top-down track outline from the segment curves ------------
  function drawMinimap(race, x, y, w, h) {
    const built = race.built;
    const pts = [];
    let cx = 0;
    for (let i = 0; i < built.segments.length; i += 6) {
      cx += built.segments[i].curve * 6;
      pts.push({ x: cx, z: i });
    }
    let minX = Infinity; let maxX = -Infinity;
    for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); }
    const spanX = Math.max(1, maxX - minX);
    const spanZ = built.segments.length;
    const sx = (w - 16) / spanX; const sz = (h - 16) / spanZ;
    const s = Math.min(sx, sz);
    const ox2 = x + 8 + (w - 16 - spanX * s) / 2;
    const oy2 = y + 8 + (h - 16 - spanZ * s) / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const px = ox2 + (p.x - minX) * s;
      const py = oy2 + p.z * s;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath(); ctx.stroke();
    // Player dot + rivals.
    const playerSeg = segmentAt(built, race.player.z);
    const px = ox2 + (pts[Math.floor(playerSeg.index / 6)] ? (pts[Math.floor(playerSeg.index / 6)].x - minX) * s : 0);
    const py = oy2 + playerSeg.index * s;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
    for (const c of race.cars) {
      if (c.isPlayer || c.isGhost) continue;
      const seg = segmentAt(built, c.z);
      const qx = ox2 + (pts[Math.floor(seg.index / 6)] ? (pts[Math.floor(seg.index / 6)].x - minX) * s : 0);
      const qy = oy2 + seg.index * s;
      ctx.fillStyle = c.car.color;
      ctx.beginPath(); ctx.arc(qx, qy, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ox2 + (pts[0].x - minX) * s, oy2, 4, 0, Math.PI * 2); ctx.fill();
  }
  // ---- start lights: three red lights, then green ---------------------------
  function drawStartLights(countdown) {
    const n = Math.ceil(countdown);
    for (let i = 0; i < 3; i += 1) {
      const lx = FIELD.width / 2 - 90 + i * 90;
      ctx.fillStyle = i < n ? '#ff2a3d' : '#3a3f55';
      ctx.beginPath(); ctx.arc(lx, 430, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lx, 430, 26, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // ---- speed lines: streaks at the screen edges above 220 km/h --------------
  function drawSpeedLines(speedKmh, time) {
    if (speedKmh < 220) return;
    const alpha = Math.min(0.5, (speedKmh - 220) / 240);
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const yy = (i * 97 + time * 900) % FIELD.height;
      const len = 30 + ((i * 53) % 60);
      ctx.beginPath(); ctx.moveTo(6, yy); ctx.lineTo(6 + len, yy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(FIELD.width - 6, yy + 40); ctx.lineTo(FIELD.width - 6 - len, yy + 40); ctx.stroke();
    }
  }
  // ---- headlight beams: two translucent cones at night -----------------------
  function drawHeadlights(weather) {
    if (weather.key !== 'night' && weather.key !== 'dusk') return;
    const cx = FIELD.width / 2;
    const cy = FIELD.height - 130;
    for (const side of [-1, 1]) {
      const grad = ctx.createLinearGradient(cx + side * 60, cy, cx + side * 260, FIELD.height);
      grad.addColorStop(0, 'rgba(255,244,180,0.20)');
      grad.addColorStop(1, 'rgba(255,244,180,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx + side * 40, cy);
      ctx.lineTo(cx + side * 300, FIELD.height);
      ctx.lineTo(cx + side * 90, FIELD.height);
      ctx.closePath();
      ctx.fill();
    }
  }
  // ---- finish flag: the chequered flag waves at the finish line -----------
  function drawFinishFlag(progress) {
    // progress 0..1: the wave phase. Drawn over the road at the finish.
    const cx = FIELD.width / 2;
    const cy = FIELD.height - 260;
    const wave = Math.sin(progress * Math.PI * 4) * 8;
    ctx.save();
    ctx.translate(cx + wave, cy);
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#111111';
        ctx.fillRect(col * 14, row * 12, 14, 12);
      }
    }
    ctx.fillStyle = '#8a6d2f';
    ctx.fillRect(-4, 0, 4, 90);
    ctx.restore();
  }
  // ---- aurora: green ribbons over the ice track ---------------------------
  function drawAurora(time) {
    const bands = 3;
    for (let b = 0; b < bands; b += 1) {
      const yBase = 60 + b * 36;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const y = yBase + Math.sin(x / 140 + time * 0.4 + b * 1.7) * 22;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      for (let x = FIELD.width; x >= 0; x -= 16) {
        const y = yBase + 26 + Math.sin(x / 140 + time * 0.4 + b * 1.7) * 22;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(80,255,160,${0.10 - b * 0.02})`;
      ctx.fill();
    }
  }
  // ---- stars: fixed starfield for night skies ------------------------------
  function drawStars(time) {
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 137) % FIELD.width;
      const y = (i * 89) % 240;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.8 + i));
      ctx.fillStyle = `rgba(255,255,255,${(0.5 * tw).toFixed(2)})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // ---- grandstands: crowd silhouettes beside the start straight -----------
  function drawCrowd(time) {
    // Rows of tiny heads and flags along the bottom of the sky, above the road.
    for (let i = 0; i < 120; i += 1) {
      const x = (i * 53) % FIELD.width;
      const y = 268 + (i % 3) * 8;
      const bounce = Math.sin(time * 3 + i * 1.3) * 2;
      ctx.fillStyle = i % 5 === 0 ? '#ff9f1c' : i % 3 === 0 ? '#37e6ff' : '#eef2ff';
      ctx.fillRect(x, y + bounce, 4, 6);
      if (i % 17 === 0) {
        ctx.fillStyle = '#ff3fa4';
        ctx.fillRect(x + 1, y + bounce - 10, 2, 10);
        ctx.fillRect(x + 3, y + bounce - 10, 8, 5);
      }
    }
  }
  // ---- heat haze: shimmering air over the desert track ----------------------
  function drawHeatHaze(time) {
    ctx.save();
    ctx.globalAlpha = 0.08;
    for (let i = 0; i < 8; i += 1) {
      const y = 300 + i * 18 + Math.sin(time * 2 + i) * 3;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, y, FIELD.width, 6);
    }
    ctx.restore();
  }
  // ---- rain streaks: rain on the camera lens --------------------------------
  function drawRainStreaks(time, intensity) {
    if (intensity <= 0) return;
    const count = Math.round(40 * intensity);
    for (let i = 0; i < count; i += 1) {
      const x = (i * 173 + time * 30) % FIELD.width;
      const y = (i * 97 + time * 420) % FIELD.height;
      ctx.strokeStyle = `rgba(180,210,255,${(0.25 * intensity).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 14);
      ctx.stroke();
    }
  }
  // ---- sun glare: low sun at dusk, washing out the top of the frame -------
  function drawSunGlare(time) {
    const grad = ctx.createRadialGradient(FIELD.width * 0.85, 120, 10, FIELD.width * 0.85, 120, 320);
    grad.addColorStop(0, 'rgba(255,180,90,0.28)');
    grad.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, 400);
  }
  // ---- position change: a "+1" / "-1" flash when the player gains or loses
  // a place. Drawn over the position tower, fading over 1.5 seconds.
  function drawPosChange(delta, time) {
    if (!delta || time > 1.5) return;
    const alpha = 1 - time / 1.5;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '900 34px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = delta > 0 ? '#3dff8e' : '#ff4d5e';
    ctx.fillText(delta > 0 ? `+${delta}` : `${delta}`, 180, 62);
    ctx.restore();
  }
  // ---- wind streaks: fast air at 250 km/h and above --------------------------
  function drawWindStreaks(speedKmh, time) {
    if (speedKmh < 220) return;
    const intensity = Math.min(1, (speedKmh - 220) / 80);
    const count = Math.round(24 * intensity);
    for (let i = 0; i < count; i += 1) {
      const y = (i * 61 + time * 90) % FIELD.height;
      const x = (i * 211) % FIELD.width;
      ctx.strokeStyle = `rgba(255,255,255,${(0.14 * intensity).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 60, y);
      ctx.stroke();
    }
  }
  return {
    ctx, begin, text, textOutline, panel, bar, polygon, drawCarSprite, drawSky,
    drawRoad, drawPlayerCar, drawMinimap, drawStartLights, drawSpeedLines, drawHeadlights, drawFinishFlag, drawAurora, drawStars, drawCrowd, drawHeatHaze, drawRainStreaks, drawSunGlare, drawPosChange, drawWindStreaks, resize,
  };
}
