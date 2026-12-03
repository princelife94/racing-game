// Sound: everything is synthesized with WebAudio, no audio files, no network.
// Engine hum follows speed, nitro adds a filtered whoosh, collisions thud,
// the countdown beeps, and menu moves click. Audio starts only after the first
// user gesture (browser autoplay policy); a mute toggle lives on M.
export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let windGain = null;
  let windSrc = null;
  let muted = false;
  let started = false;
  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      // Engine: two detuned sawtooths through a low-pass filter.
      engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth';
      engineOsc2 = ctx.createOscillator(); engineOsc2.type = 'square';
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
      engineOsc.connect(filter); engineOsc2.connect(filter);
      filter.connect(engineGain); engineGain.connect(master);
      engineOsc.start(); engineOsc2.start();
      // Wind: looped noise buffer through a band-pass filter.
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      windSrc = ctx.createBufferSource(); windSrc.buffer = buffer; windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 500; windFilter.Q.value = 0.6;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      windSrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
      windSrc.start();
      started = true;
      return true;
    } catch {
      return false;
    }
  }
  function blip(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(); osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noiseBurst(dur, vol, freq) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq || 800;
    const gain = ctx.createGain(); gain.gain.value = vol || 0.3;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t);
  }
  return {
    get muted() { return muted; },
    get started() { return started; },
    // Call from any user gesture (click / keydown) so the context may resume.
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    // Per-frame engine + wind update. speedKmh 0-360, nitro true while boosting.
    update(speedKmh, nitro, offTrack, drifting) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      const rev = 55 + (speedKmh / 360) * 165 + (nitro ? 28 : 0);
      engineOsc.frequency.setTargetAtTime(rev, t, 0.06);
      engineOsc2.frequency.setTargetAtTime(rev * 1.5 + 3, t, 0.06);
      const target = speedKmh > 4 ? 0.05 + (speedKmh / 360) * 0.075 : 0;
      engineGain.gain.setTargetAtTime(offTrack ? target * 0.7 : target, t, 0.08);
      windGain.gain.setTargetAtTime((speedKmh / 360) * 0.11 + (drifting ? 0.03 : 0), t, 0.1);
    },
    // One-shot effects.
    click() { blip(660, 0.06, 'square', 0.08); },
    select() { blip(520, 0.09, 'sine', 0.16, 780); },
    back() { blip(420, 0.09, 'sine', 0.14, 280); },
    countBeep(final) {
      if (final) { blip(880, 0.35, 'sine', 0.3, 1320); }
      else blip(440, 0.14, 'sine', 0.22);
    },
    go() { blip(660, 0.4, 'sine', 0.3, 990); blip(1320, 0.25, 'sine', 0.12); },
    collision(hard) { noiseBurst(0.22, hard ? 0.5 : 0.3, hard ? 500 : 900); blip(90, 0.2, 'sine', 0.3, 45); },
    overtake() { blip(740, 0.1, 'triangle', 0.14, 990); },
    draft() { blip(980, 0.08, 'sine', 0.07); },
    driftStart() { noiseBurst(0.3, 0.14, 2400); },
    skid() { noiseBurst(0.18, 0.09, 3200); },
    // Countdown beeps: three short beeps and a long green-light tone.
    countdownBeep(n) {
      if (n > 0) blip(440, 0.12, 'square', 0.1, 880);
      else blip(880, 0.5, 'square', 0.12, 1320);
    },
    crowdCheer() {
      noiseBurst(1.2, 0.08, 1200);
      blip(523, 0.4, 'sine', 0.08, 660);
      blip(659, 0.4, 'sine', 0.08, 660);
      blip(784, 0.5, 'sine', 0.08, 660);
    },
    // Engine note: pitch follows speed. Delegates to the per-frame engine
    // update (two detuned oscillators + wind), so there is exactly one
    // engine voice. Kept as a named entry point for the race loop.
    engineNote(speedKmh, nitro) {
      this.update(speedKmh, !!nitro, false, false);
    },
    engineStart() { blip(120, 0.5, 'sawtooth', 0.12, 320); blip(240, 0.4, 'square', 0.06, 480); },
    trialComplete() { blip(660, 0.12, 'sine', 0.2); blip(880, 0.12, 'sine', 0.2); blip(1100, 0.22, 'sine', 0.22); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => blip(f, 0.3, 'triangle', 0.22), i * 130);
      });
    },
    lose() { blip(392, 0.3, 'sine', 0.18, 330); blip(330, 0.45, 'sine', 0.18, 262); },
    lap() { blip(784, 0.12, 'sine', 0.18); blip(1046, 0.18, 'sine', 0.18); },
    sectorBest() { blip(1046, 0.1, 'sine', 0.16); blip(1318, 0.16, 'sine', 0.16); },
    buy() { blip(880, 0.08, 'square', 0.1); blip(1174, 0.14, 'square', 0.1); },
    denied() { blip(220, 0.16, 'square', 0.12, 160); },
    nitro() { noiseBurst(0.5, 0.2, 3200); blip(300, 0.4, 'sawtooth', 0.08, 900); },
  };
}
