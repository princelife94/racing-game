// Keyboard + mouse input. Keys are read every frame; actions are edge-triggered
// (pressed once) so menus never double-step. Touch: left/right halves steer, tap
// centre fires nitro; kept minimal because this is a keyboard-first desktop game.
export const ACTION_CONFIRM = 1;
export const ACTION_BACK = 2;
export const ACTION_PAUSE = 4;
export const ACTION_NITRO = 8;
export const ACTION_DRIFT = 16;
export const ACTION_RESTART = 32;
export const ACTION_UP = 64;
export const ACTION_DOWN = 128;
export const ACTION_LEFT = 256;
export const ACTION_RIGHT = 512;
const KEY_ACTIONS = {
  Enter: ACTION_CONFIRM, Space: ACTION_CONFIRM, KeyW: ACTION_UP, ArrowUp: ACTION_UP,
  KeyS: ACTION_DOWN, ArrowDown: ACTION_DOWN, KeyA: ACTION_LEFT, ArrowLeft: ACTION_LEFT,
  KeyD: ACTION_RIGHT, ArrowRight: ACTION_RIGHT, Escape: ACTION_BACK, KeyP: ACTION_PAUSE,
  KeyR: ACTION_RESTART, ShiftLeft: ACTION_DRIFT, ShiftRight: ACTION_DRIFT,
};
const HELD_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight']);
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let touchSteer = 0;
  let touchNitro = false;
  // Gamepad: standard mapping — left stick steers, right trigger (button 7)
  // throttles, left trigger (button 6) brakes, A (0) is nitro, X (2) drifts.
  // The game is keyboard-first; the pad is a bonus, polled every frame.
  function gamepad() {
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (pad && pad.connected) return pad;
      }
    } catch { /* no gamepad API */ }
    return null;
  }
  function padSteer() {
    const pad = gamepad();
    if (!pad) return 0;
    const axis = pad.axes[0] || 0;
    if (Math.abs(axis) < 0.15) return 0;
    return axis;
  }
  function padButton(i) {
    const pad = gamepad();
    return !!pad && !!pad.buttons[i] && pad.buttons[i].pressed;
  }
  function onKeyDown(event) {
    if (HELD_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  }
  function onKeyUp(event) { held.delete(event.code); }
  function onTouchStart(event) {
    const rect = canvas.getBoundingClientRect();
    for (const touch of event.changedTouches) {
      const x = (touch.clientX - rect.left) / rect.width;
      if (x < 0.4) touchSteer = -1;
      else if (x > 0.6) touchSteer = 1;
      else touchNitro = true;
    }
    event.preventDefault();
  }
  function onTouchEnd() { touchSteer = 0; touchNitro = false; }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd);
  canvas.addEventListener('touchcancel', onTouchEnd);
  function codeActions(codes) {
    let actions = 0;
    for (const code of codes) actions |= KEY_ACTIONS[code] || 0;
    return actions;
  }
  return {
    // -1 left, 0 straight, +1 right. Arrow keys / WASD / touch halves / pad stick.
    steer() {
      const pad = padSteer();
      if (pad !== 0) return pad;
      if (touchSteer !== 0) return touchSteer;
      const left = held.has('ArrowLeft') || held.has('KeyA');
      const right = held.has('ArrowRight') || held.has('KeyD');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    throttle() { return held.has('ArrowUp') || held.has('KeyW') || touchSteer !== 0 || padButton(7); },
    brake() { return held.has('ArrowDown') || held.has('KeyS') || padButton(6); },
    nitro() { return held.has('Space') || touchNitro || padButton(0); },
    drift() { return held.has('ShiftLeft') || held.has('ShiftRight') || padButton(2); },
    takeActions() {
      const actions = codeActions(pressed) | (touchNitro ? ACTION_NITRO : 0);
      pressed.clear();
      return actions;
    },
    anyKey() { return pressed.size > 0; },
  };
}

// --- KEY MAP: every action and its keys, for the help screen and remapping. ---
export const KEY_MAP = [
  { action: 'steer', keys: ['ArrowLeft', 'ArrowRight', 'A', 'D'], label: 'STEER' },
  { action: 'throttle', keys: ['ArrowUp', 'W'], label: 'THROTTLE' },
  { action: 'brake', keys: ['ArrowDown', 'S'], label: 'BRAKE' },
  { action: 'nitro', keys: ['Space'], label: 'NITRO' },
  { action: 'drift', keys: ['ShiftLeft', 'ShiftRight'], label: 'DRIFT' },
  { action: 'restart', keys: ['R'], label: 'RESTART RACE' },
  { action: 'pause', keys: ['P', 'Escape'], label: 'PAUSE' },
  { action: 'garage', keys: ['G'], label: 'GARAGE' },
  { action: 'school', keys: ['S'], label: 'DRIVING SCHOOL' },
  { action: 'help', keys: ['H'], label: 'HOW TO DRIVE' },
  { action: 'compare', keys: ['C'], label: 'COMPARE CARS' },
  { action: 'guide', keys: ['V'], label: 'TRACK GUIDE' },
  { action: 'tyres', keys: ['T'], label: 'CYCLE TYRES' },
  { action: 'laps', keys: ['L'], label: 'CYCLE RACE LENGTH' },
  { action: 'mute', keys: ['M'], label: 'MUTE' },
  { action: 'repair', keys: ['X'], label: 'REPAIR (IN GARAGE)' },
  { action: 'buy', keys: ['1', '2', '3', '4'], label: 'BUY UPGRADE TIER' },
];
// Keys for one action, as a readable string.
export function keysFor(action) {
  const entry = KEY_MAP.find((k) => k.action === action);
  return entry ? entry.keys.join(' / ') : '—';
}

// --- TOUCH CONTROLS: the on-screen layout for phones and tablets. ---
// Left half steers (touch left/right of centre), right half is throttle;
// a dedicated nitro button sits bottom-right. The layout is drawn by the
// renderer when a touch device is detected; the input module reads it here.
export const TOUCH_LAYOUT = {
  steerLeft: { x: 0, y: 0.5, w: 0.25, h: 0.5, label: '◀ STEER' },
  steerRight: { x: 0.25, y: 0.5, w: 0.25, h: 0.5, label: 'STEER ▶' },
  throttle: { x: 0.5, y: 0.5, w: 0.5, h: 0.5, label: 'THROTTLE' },
  nitro: { x: 0.82, y: 0.72, w: 0.16, h: 0.2, label: 'NITRO' },
};
export function touchZoneAt(nx, ny) {
  for (const [key, z] of Object.entries(TOUCH_LAYOUT)) {
    if (nx >= z.x && nx < z.x + z.w && ny >= z.y && ny < z.y + z.h) return key;
  }
  return null;
}
