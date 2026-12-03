// Track builder: turns a TRACKS entry's sections into the segment list the
// renderer walks. Each segment is 100 m; curves ease in and out so no corner
// starts at full lock, hills accumulate into elevation, and the lap closes into
// a loop (last segment links back to the first). Sector boundaries split the lap
// into 3 equal timed sectors; the start/finish sits on segment 0.
import { SEG_LEN } from './config.js';
import { easeIn, easeInOut, easeOut } from './data.js';

export function buildTrack(track) {
  const segments = [];
  let y = 0; // elevation at the current segment, in world units
  let totalCurve = 0;
  for (const section of track.sections) {
    const n = section.len;
    const startY = y;
    const endY = y + section.hill * n;
    for (let i = 0; i < n; i += 1) {
      const t = n === 1 ? 1 : i / (n - 1);
      // Curve ramps in over the first third, holds, ramps out over the last third.
      let curve = section.curve;
      if (t < 0.33) curve = easeIn(0, section.curve, t / 0.33);
      else if (t > 0.67) curve = easeOut(section.curve, 0, (t - 0.67) / 0.33);
      const segY = easeInOut(startY, endY, t);
      segments.push({
        index: segments.length, curve, y: segY,
        worldY: segY, // elevation, used for hills in projection
        dy: 0, // filled below: slope to the next segment
        fog: 0, clip: 0, // filled by the renderer each frame
        p1: null, p2: null, // screen projections, filled by the renderer
        color: null, // 'light' | 'dark' band, filled by the renderer
        cars: [], // rivals standing on this segment this frame
      });
      totalCurve += Math.abs(section.curve);
    }
    y = endY;
  }
  // Close the loop: elevation must return to the start height, so the last
  // segments blend back down (or up) to zero over the final straight.
  const last = segments[segments.length - 1];
  const drift = last.y;
  if (Math.abs(drift) > 1) {
    const blend = Math.min(20, segments.length);
    for (let i = 0; i < blend; i += 1) {
      const seg = segments[segments.length - blend + i];
      seg.y -= drift * (i / blend);
    }
  }
  for (let i = 0; i < segments.length; i += 1) {
    const next = segments[(i + 1) % segments.length];
    segments[i].dy = next.y - segments[i].y;
  }
  const lapLength = segments.length * SEG_LEN;
  const sectorLen = Math.floor(segments.length / 3);
  return {
    track, segments, lapLength, sectorLen,
    sectorBounds: [0, sectorLen, sectorLen * 2, segments.length],
    totalCurve, segmentCount: segments.length,
  };
}
// Segment index for a distance along the lap (wraps).
export function segmentAt(built, distance) {
  const n = built.segments.length;
  const d = ((distance % built.lapLength) + built.lapLength) % built.lapLength;
  return built.segments[Math.floor(d / SEG_LEN) % n];
}
// Which sector (0-2) a distance sits in, and how far through it.
export function sectorAt(built, distance) {
  const idx = Math.floor((((distance % built.lapLength) + built.lapLength) % built.lapLength) / SEG_LEN);
  if (idx < built.sectorBounds[1]) return { sector: 0, progress: idx / built.sectorBounds[1] };
  if (idx < built.sectorBounds[2]) return { sector: 1, progress: (idx - built.sectorBounds[1]) / (built.sectorBounds[2] - built.sectorBounds[1]) };
  return { sector: 2, progress: (idx - built.sectorBounds[2]) / (built.segments.length - built.sectorBounds[2]) };
}
// The racing line: lateral offset the ideal line takes through each segment.
// Corners pull the line to the outside on entry, the apex inside, the outside
// on exit; straights keep it centred. Used by School mode and the AI.
export function racingLineOffset(built, segIndex, lookahead) {
  const seg = built.segments[((segIndex + lookahead) % built.segments.length + built.segments.length) % built.segments.length];
  const next = built.segments[(segIndex + lookahead + 6) % built.segments.length];
  const curve = seg.curve + next.curve * 0.5;
  return Math.max(-0.62, Math.min(0.62, -curve * 0.09));
}
// A corner's severity ahead of the player, for braking-point markers.
export function cornerAhead(built, segIndex) {
  let worst = 0; let worstAt = -1;
  for (let i = 1; i <= 24; i += 1) {
    const seg = built.segments[(segIndex + i) % built.segments.length];
    if (Math.abs(seg.curve) > Math.abs(worst)) { worst = seg.curve; worstAt = i; }
  }
  return { curve: worst, segmentsAhead: worstAt, metres: worstAt * SEG_LEN };
}
