// Dynamic weather: in Weather Master mode the sky changes during the race.
// Each lap the forecast rolls again; transitions blend grip and visibility
// over 10 seconds so the change reads on the HUD instead of snapping. Rain can
// start mid-race, fog can roll in over the mountain, snow can clear to dusk.
import { WEATHER } from './config.js';
import { createRandom } from './random.js';

export const WEATHER_KEYS = ['clear', 'night', 'dusk', 'fog', 'rain', 'snow'];
// What each weather can turn into next lap (plausible transitions only).
const TRANSITIONS = {
  clear: ['clear', 'clear', 'dusk', 'fog'],
  night: ['night', 'night', 'fog', 'rain'],
  dusk: ['dusk', 'night', 'clear', 'rain'],
  fog: ['fog', 'clear', 'rain', 'dusk'],
  rain: ['rain', 'rain', 'fog', 'clear'],
  snow: ['snow', 'snow', 'fog', 'clear'],
};
export function createWeatherSystem(startKey, seed, laps) {
  const rng = createRandom(seed);
  const forecast = [startKey];
  for (let i = 1; i < laps; i += 1) {
    const options = TRANSITIONS[forecast[i - 1]] || ['clear'];
    forecast.push(options[Math.floor(rng() * options.length)]);
  }
  const state = {
    current: startKey, next: forecast[1] || startKey, lap: 1,
    transition: 0, // 0 = settled, 1 = fully changed; blends over 10 s
    transitioning: false, forecast,
  };
  function weatherAt() {
    const a = WEATHER[state.current];
    const b = WEATHER[state.next];
    const t = state.transition;
    return {
      key: t > 0.5 ? state.next : state.current,
      label: t > 0.5 ? b.label : a.label,
      icon: t > 0.5 ? b.icon : a.icon,
      grip: a.grip + (b.grip - a.grip) * t,
      visibility: a.visibility + (b.visibility - a.visibility) * t,
      skyTop: t > 0.5 ? b.skyTop : a.skyTop,
      skyMid: t > 0.5 ? b.skyMid : a.skyMid,
      skyBot: t > 0.5 ? b.skyBot : a.skyBot,
      fog: a.fog + (b.fog - a.fog) * t,
    };
  }
  function onLap(lap) {
    if (lap === state.lap) return null;
    state.lap = lap;
    const nextKey = forecast[lap - 1] || state.current;
    if (nextKey === state.current) return null;
    state.next = nextKey;
    state.transitioning = true;
    state.transition = 0;
    return { from: state.current, to: nextKey };
  }
  function step(dt) {
    if (!state.transitioning) return;
    state.transition = Math.min(1, state.transition + dt / 10);
    if (state.transition >= 1) {
      state.current = state.next;
      state.transitioning = false;
      state.transition = 0;
    }
  }
  function forecastText() {
    return state.forecast.map((k, i) => `LAP ${i + 1}: ${WEATHER[k].label}`).join('  ·  ');
  }
  function gripNow() { return weatherAt().grip; }
  return {
    state, weatherAt, onLap, step, forecastText, gripNow,
    get current() { return state.current; },
    get transitioning() { return state.transitioning; },
  };
}
// Rain intensity by grip: how hard the rain streaks fall on screen.
export function rainIntensity(weather) {
  if (weather.key === 'rain') return 0.9;
  if (weather.key === 'snow') return 0.7;
  if (weather.key === 'fog') return 0.25;
  return 0;
}
// What the driver should do when the weather changes, per transition.
export function weatherAdvice(from, to) {
  const table = {
    'clear->rain': 'RAIN INCOMING — brake 20 m earlier, grip falls to 0.85.',
    'clear->fog': 'FOG ROLLING IN — visibility down 40%. Trust the markers.',
    'rain->clear': 'TRACK DRYING — grip is coming back. Push again.',
    'fog->clear': 'FOG LIFTING — the corners are visible again.',
    'rain->fog': 'RAIN TO FOG — wet and blind. Slow in, tidy out.',
    'snow->clear': 'SNOW CLEARING — grip returns, but the cold tyres stay slick.',
    'night->rain': 'RAIN AT NIGHT — the worst combination. Brake early, stay patient.',
    'dusk->night': 'DARKNESS — headlights on, braking points by memory.',
  };
  return table[`${from}->${to}`] || `WEATHER CHANGE — ${from.toUpperCase()} TO ${to.toUpperCase()}. CHECK THE GRIP NUMBER.`;
}

// Forecast summary: the whole race's weather in one line, for the countdown.
export function forecastSummary(system) {
  return system.state.forecast.map((k, i) => `L${i + 1} ${WEATHER[k].label}`).join(' → ');
}
// Is the race going to get worse? Used by the strategy line on the select screen.
export function forecastWorsens(system) {
  const grips = system.state.forecast.map((k) => WEATHER[k].grip);
  return grips[grips.length - 1] < grips[0];
}
export function forecastAdvice(system) {
  if (forecastWorsens(system)) {
    return 'WEATHER GETS WORSE — take the wet tyres, the grip will fall.';
  }
  return 'WEATHER HOLDS OR IMPROVES — the medium tyre is the safe pick.';
}
// Visibility in metres, for the HUD. Fog is the worst, clear the best.
export function visibilityMetres(weather) {
  return Math.round(weather.visibility * 400);
}

// Typical weather by track, for the select screen's forecast line.
export const TRACK_WEATHER = {
  'neon-harbor': ['night', 'night', 'clear'],
  'cloud-ridge': ['fog', 'fog', 'clear'],
  'dune-mirage': ['clear', 'clear', 'clear'],
  'rain-docks': ['rain', 'rain', 'fog'],
  'aurora-ice': ['snow', 'snow', 'night'],
  'zenith-orbital': ['clear', 'dusk', 'clear'],
};
export function trackWeatherLine(trackId) {
  const keys = TRACK_WEATHER[trackId] || ['clear'];
  return `USUAL WEATHER — ${keys.map((k) => WEATHER[k].label).join(' / ')}`;
}

// Visibility advice: what the driver should do at this visibility.
export function visibilityAdvice(weather) {
  if (weather.visibility >= 0.9) return 'VISIBILITY GOOD — brake at the boards.';
  if (weather.visibility >= 0.7) return 'VISIBILITY REDUCED — brake a touch earlier.';
  return 'VISIBILITY POOR — trust the markers, not your eyes.';
}
