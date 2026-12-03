// Driving guide: the full how-to-play, written as data so the help screen,
// the select screen tips and the school panel all read the same words.
// Every control, every system and every track tip lives here.
export const CONTROLS = [
  { keys: '↑ / W', action: 'Throttle', detail: 'Hold to accelerate. Full throttle on straights, never in a corner.' },
  { keys: '↓ / S', action: 'Brake', detail: 'Brake in a straight line before the corner, not through it.' },
  { keys: '← → / A D', action: 'Steer', detail: 'Steering authority falls as speed rises. Small inputs at 300 km/h.' },
  { keys: 'SPACE', action: 'Nitro', detail: 'Burns the tank for +34% speed. Best spent on corner exits and long straights.' },
  { keys: 'SHIFT', action: 'Drift', detail: 'Hold through a corner to slide. Drifting charges +14 nitro per second.' },
  { keys: 'R', action: 'Restart race', detail: 'Back to the grid. Championship points are not kept for a restarted race.' },
  { keys: 'P', action: 'Pause', detail: 'Speed, nitro and tyres are held. Nothing moves while paused.' },
  { keys: 'ESC', action: 'Back', detail: 'Quit to the select screen from a race or a menu.' },
  { keys: 'G', action: 'Garage', detail: 'From the select screen. Buy upgrades with race credits.' },
  { keys: 'S', action: 'Driving School', detail: 'From the select screen. Twelve trials, telemetry, racing line.' },
  { keys: 'M', action: 'Mute', detail: 'Toggle the synthesized engine and effects sound.' },
  { keys: 'T', action: 'Cycle tyres', detail: 'From the select screen. Soft / Medium / Hard / Wet, with a stint note.' },
  { keys: 'L', action: 'Race length', detail: 'From the select screen. 3, 5 or 8 laps. Longer races reward the hard tyre.' },
  { keys: 'V', action: 'Track guide', detail: 'From the select screen. Corners, sectors, setup and the record for one track.' },
  { keys: 'C', action: 'Compare cars', detail: 'From the select screen. Two cars side by side, stats and best picks.' },
  { keys: '1–4', action: 'Buy upgrade', detail: 'In the garage: Engine, Tires, Aero, Nitro, next tier.' },
];
export const SYSTEM_GUIDE = [
  { name: 'NITRO', body: 'Hold SPACE above 40 km/h. The tank drains 26 points a second and adds 34% speed. Drafting refills 9 a second; drifting charges 14 a second. An empty tank is a slow car.' },
  { name: 'DRAFTING', body: 'Sit within 0.5 seconds behind a rival and the HUD shows DRAFTING: +8% speed and nitro refills. The tow is strongest on long straights — Zenith Orbital Ring and Dune Mirage.' },
  { name: 'DRIFTING', body: 'SHIFT plus steering above 55 km/h slides the car. The drift angle and points show live. A slide over 30 degrees held for 2 seconds completes a school trial and charges the tank.' },
  { name: 'BRAKING POINTS', body: 'Every corner has a braking marker in School mode. Brake in a straight line, turn in late, power out early. The car that brakes latest wins the corner; the car that brakes too late wins the barrier.' },
  { name: 'TYRE WEAR', body: 'Tyres wear every lap: 100% down to about 78% over 3 laps, and grip falls with them. A worn tyre is a slow tyre — the HUD shows the percentage live.' },
  { name: 'WEATHER GRIP', body: 'Rain grip 0.85, snow 0.75, fog cuts visibility 40%. The HUD prints the live grip factor. Wet-weather tyres and the Tide Shark help; nothing helps as much as braking earlier.' },
  { name: 'SECTORS', body: 'Every track has 3 sectors. Each sector shows its time and the delta to your best, green or red. Sectors are won on corner exits, not entries.' },
  { name: 'OFF-TRACK', body: 'Grass and sand slow the car 40% and shake the wheel. The racing line is free; everything else costs speed and suspension.' },
];
export const RACING_TIPS = [
  'Slow in, fast out: the corner exit decides the straight, and the straight decides the lap.',
  'Draft on the straight, pass under braking. Never pass mid-corner.',
  'Nitro on the exit, never in the corner. Boost while the wheel is straight.',
  'Watch the grip number, not the weather. 0.85 means brake twenty metres earlier.',
  'The racing line is the fastest way round. The school paints it green for a reason.',
  'Tyres at 78% are not the tyres you started with. Brake a touch earlier on lap 3.',
  'A rival mistake is a free overtake. KAI MERIDIAN rarely makes one; JOLT PARK does.',
  'One clean lap beats three wild ones. The ghost only remembers your best.',
];
export function controlLine(keys) {
  const c = CONTROLS.find((x) => x.keys === keys);
  return c ? `${c.keys} — ${c.action}: ${c.detail}` : '';
}
export function systemNames() { return SYSTEM_GUIDE.map((s) => s.name); }

export const ADVANCED_TECHNIQUES = [
  { name: 'TRAIL BRAKING', body: 'Carry the brake into the corner entry, easing off as you turn in. The front tyres load up and the car rotates. Too much and the rear steps out.' },
  { name: 'EARLY APEX VS LATE APEX', body: 'Early apex for a corner that opens onto a straight; late apex for a corner that tightens. The exit decides the straight, and the straight decides the lap.' },
  { name: 'NITRO STACKING', body: 'Draft to refill, drift to charge, then spend it all on the longest straight. A full tank at the start of the straight is worth a second a lap.' },
  { name: 'THE SWITCHBACK', body: 'When a rival defends the inside, fake inside, then take the outside. The defender has already committed. The outside is yours.' },
  { name: 'TYRE MANAGEMENT', body: 'Softs are a qualifying tyre. In a 3-lap race, mediums are the same speed by lap 3 and you have not given the win away on worn rubber.' },
  { name: 'WET LINES', body: 'In the rain, the racing line is the wettest part of the track. Drive a metre off it, where the rubber has not polished the asphalt to glass.' },
];

// --- PIT STRATEGY: when to change tyres and what it costs. ---
// This game has no pit lane — the strategy is chosen before the race, on the
// select screen (T cycles compounds, F cycles fuel). The guide below is the
// reasoning behind those two keys, so the choice is a decision, not a guess.
export const PIT_GUIDE = [
  { name: 'SOFT — THE QUALIFYING TYRE', body: 'Fastest for one lap, gone by lap three. Take softs only for Time Trial or a 3-lap sprint you plan to win at the start. In a 5-lap race the softs will give the win away on lap four.' },
  { name: 'MEDIUM — THE RACE TYRE', body: 'The default for a reason: quick enough to win, durable enough to last. In a 3-lap race the medium is the same speed as the soft by lap three, and you have not given anything away.' },
  { name: 'HARD — THE LONG RACE TYRE', body: 'Slower for the first two laps, fastest from lap four. In an 8-lap race the hard wins: the softs are gone, the mediums are fading, and the hard is still at full grip.' },
  { name: 'WET — THE RAIN TYRE', body: 'The only tyre that grips in the rain. In the wet, a wet tyre is worth two seconds a lap over a medium. In the dry, it is worth nothing — it overheats in one lap.' },
  { name: 'FUEL — LIGHT, STANDARD, HEAVY', body: 'Light fuel is quickest off the line and fastest for three laps. Standard is the safe choice for five. Heavy is for eight laps: accept the slower launch, win the long race.' },
  { name: 'THE STOP THAT IS NOT THERE', body: 'There is no pit lane in this game, so the strategy is chosen before the green light. Pick the compound for the race you are about to run, not the race you wish you were running.' },
];
