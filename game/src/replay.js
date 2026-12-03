// Race replay: the last race is recorded as keyframes (player and rival
// positions, speed, lap, position) ten times a second. The replay viewer steps
// through them with play, pause and 0.5x / 1x / 2x speed, so a finish can be
// watched again from the data — no video file, no extra asset.
export function createReplay() {
  const frames = []; // {t, player:{x,z,speed,lap,pos}, rivals:[{x,z,speed,name}], weather}
  let recording = false;
  let startTime = 0;
  function start(time) {
    recording = true;
    frames.length = 0;
    startTime = time;
  }
  function record(state) {
    if (!recording) return;
    frames.push({
      t: state.time - startTime,
      player: { x: state.player.x, z: state.player.z, speed: state.player.speed, lap: state.player.lap, pos: state.position },
      rivals: state.cars.filter((c) => !c.isPlayer && !c.isGhost).map((c) => ({ x: c.x, z: c.z, speed: c.speed, name: c.rival.name, color: c.rival.color })),
      weather: state.weatherKey,
    });
    if (frames.length > 12000) frames.splice(0, 1000);
  }
  function stop() { recording = false; }
  function duration() { return frames.length ? frames[frames.length - 1].t : 0; }
  function frameAt(time) {
    if (!frames.length) return null;
    if (time <= 0) return frames[0];
    if (time >= frames[frames.length - 1].t) return frames[frames.length - 1];
    let lo = 0; let hi = frames.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (frames[mid].t <= time) lo = mid; else hi = mid;
    }
    return frames[lo];
  }
  // Key moments: every overtake and every lap, as timestamps for the viewer.
  function keyMoments() {
    const moments = [];
    let lastPos = 8;
    let lastLap = 1;
    for (const f of frames) {
      if (f.player.pos < lastPos) { moments.push({ t: f.t, label: `P${f.player.pos} — OVERTAKE` }); lastPos = f.player.pos; }
      if (f.player.lap > lastLap) { moments.push({ t: f.t, label: `LAP ${f.player.lap}` }); lastLap = f.player.lap; }
    }
    return moments;
  }
  function summary() {
    if (!frames.length) return ['NO REPLAY YET', 'Finish a race and the replay records itself.', ''];
    const last = frames[frames.length - 1];
    const top = Math.max(...frames.map((f) => f.player.speed * 3.6));
    return [
      `REPLAY — ${duration().toFixed(1)}s, ${frames.length} FRAMES`,
      `TOP SPEED ${Math.round(top)} km/h · FINISH P${last.player.pos}`,
      `${keyMoments().length} KEY MOMENTS MARKED`,
    ];
  }
  return {
    start, record, stop, duration, frameAt, keyMoments, summary,
    get frameCount() { return frames.length; },
    get recording() { return recording; },
  };
}
// Replay viewer state: playhead, speed, playing flag.
export function createReplayViewer(replay) {
  const view = { t: 0, speed: 1, playing: false };
  function step(dt) {
    if (!view.playing) return;
    view.t += dt * view.speed;
    if (view.t >= replay.duration()) { view.t = replay.duration(); view.playing = false; }
  }
  function seek(t) { view.t = Math.max(0, Math.min(replay.duration(), t)); }
  function toggle() { view.playing = !view.playing; }
  function setSpeed(s) { view.speed = s; }
  function jumpToMoment(i) {
    const moments = replay.keyMoments();
    if (moments[i]) seek(moments[i].t);
  }
  return { view, step, seek, toggle, setSpeed, jumpToMoment };
}
