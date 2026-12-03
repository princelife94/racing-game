// Rival AI personalities: each driver has a driving function, not just four
// numbers. The functions decide braking points, nitro use, defence and
// mistakes, so the seven rivals genuinely drive differently and the field
// stays close without feeling scripted.
import { clamp } from './data.js';

// How early a rival brakes for a corner, in metres before the corner.
// Aggressive drivers brake later; steady drivers brake earlier.
export function brakeDistance(rival, curveSeverity, speedKmh) {
  const base = 90 + (speedKmh - 120) * 0.55;
  const style = {
    Aggressive: 0.78, Steady: 1.12, Cornering: 0.95, 'Rain ace': 1.05,
    Launch: 0.9, Defensive: 1.0, 'All-round': 0.95,
  }[rival.style] || 1.0;
  const skill = 1.1 - rival.corner / 500;
  return base * style * skill * (1 + Math.abs(curveSeverity) * 0.06);
}
// Nitro policy: when does this rival burn the tank?
export function wantsNitro(rival, curveAhead, speedKmh, nitro) {
  if (nitro < 15) return false;
  if (Math.abs(curveAhead) > 1) return false;
  if (speedKmh < 120) return false;
  // Nitro-happy drivers (high nitro skill) burn earlier and more often.
  const threshold = 150 - rival.nitro * 0.5;
  return speedKmh > threshold;
}
// Defence: how hard a rival defends when the player closes in.
// Returns the lateral target: the rival covers the inside line.
export function defendTarget(rival, playerX, playerGapM) {
  if (playerGapM > 120 || rival.defence < 60) return null;
  const cover = clamp(playerX, -0.7, 0.7);
  // Strong defenders mirror the attacker; weak ones leave a gap.
  const strength = rival.defence / 100;
  return cover * (0.5 + strength * 0.5);
}
// Mistake profile: how often a rival misses a braking point or runs wide,
// and how much it costs. Low-defence, high-aggression drivers err more.
export function mistakeRate(rival, weatherGrip) {
  const base = 0.004;
  const aggression = rival.style === 'Aggressive' ? 1.6 : rival.style === 'Steady' ? 0.5 : 1.0;
  const wet = weatherGrip < 0.9 ? 1.8 : 1.0;
  const defence = 1.4 - rival.defence / 100;
  return base * aggression * wet * defence;
}
export function mistakeCost(rival) {
  return rival.style === 'Aggressive' ? 1.8 : rival.style === 'Steady' ? 1.0 : 1.4;
}
// Overtake decision: does this rival go for a pass on the car ahead?
export function wantsOvertake(rival, gapM, straightAhead, speedKmh) {
  if (gapM > 60 || !straightAhead || speedKmh < 140) return false;
  const aggression = rival.style === 'Aggressive' ? 0.9 : rival.style === 'Steady' ? 0.3 : 0.6;
  return Math.random() < aggression * 0.12;
}
// Cornering line: where on the road a rival apexes, by style.
export function apexOffset(rival, curve) {
  // Cornering specialists apex later and tighter; aggressive drivers apex early.
  const base = -curve * 0.09;
  if (rival.style === 'Cornering') return base * 1.15;
  if (rival.style === 'Aggressive') return base * 0.8;
  return base;
}
// Launch: standing-start performance from the launch skill, 0-1.
export function launchFactor(rival) {
  return 0.85 + (rival.launch / 100) * 0.3;
}
// Pace target on a straight, as a fraction of the car's top speed.
export function straightPace(rival) {
  return 0.9 + (rival.corner + rival.nitro) / 1400;
}
// One-line driving report per rival, for the results screen.
export function rivalReport(rival, laps, bestLap, overtakes) {
  const styleLine = {
    Aggressive: 'dived late, braked latest, and paid for it twice.',
    Steady: 'ran a metronome pace and never put a wheel wrong.',
    Cornering: 'was untouchable through the corners and gave it away on the straights.',
    'Rain ace': 'found grip where the rest of us found spray.',
    Launch: 'won the start and spent three laps defending it.',
    Defensive: 'was a wall with a rear wing all race.',
    'All-round': 'had no weakness on the sheet, and none on track either.',
  }[rival.style] || 'drove a solid race.';
  return `${rival.name} ${styleLine} Best lap ${bestLap}, ${overtakes} overtakes over ${laps} laps.`;
}
