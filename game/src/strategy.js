// Race strategy: tyre compounds and fuel load, chosen before the green light.
// Softs are quickest but wear fastest; hards last the race but give up grip;
// mediums split the difference. A heavy fuel load costs acceleration early
// and burns off. The choice is made on the select screen (T cycles compound)
// and shown in the HUD.
export const TYRE_COMPOUNDS = [
  { id: 'soft', name: 'SOFT', grip: 1.06, wear: 1.6, desc: 'Fastest over one lap. Wears out: grip falls twice as fast.' },
  { id: 'medium', name: 'MEDIUM', grip: 1.0, wear: 1.0, desc: 'The balanced tyre. The default for a 3-lap race.' },
  { id: 'hard', name: 'HARD', grip: 0.96, wear: 0.6, desc: 'Slowest over one lap, strongest over three. Grip barely falls.' },
  { id: 'wet', name: 'WET', grip: 1.0, wear: 0.8, desc: 'Rain tyre. On a dry track it overheats; in the wet it is the only tyre.' },
];
export const FUEL_LOADS = [
  { id: 'light', name: 'LIGHT', laps: 3, accelBonus: 0.06, desc: 'Just enough fuel for 3 laps. Quickest off the line.' },
  { id: 'standard', name: 'STANDARD', laps: 4, accelBonus: 0, desc: 'Fuel for 4 laps. The default.' },
  { id: 'heavy', name: 'HEAVY', laps: 6, accelBonus: -0.05, desc: 'Fuel for 6 laps. Slower early, no stop needed ever.' },
];
export function compoundById(id) {
  return TYRE_COMPOUNDS.find((c) => c.id === id) || TYRE_COMPOUNDS[1];
}
export function fuelById(id) {
  return FUEL_LOADS.find((f) => f.id === id) || FUEL_LOADS[1];
}
// Recommended compound for a track + weather pair.
export function recommendedCompound(track, weatherKey) {
  if (weatherKey === 'rain' || weatherKey === 'snow') return 'wet';
  if (track.curves >= 15) return 'soft';
  if (track.lengthKm >= 5.5) return 'hard';
  return 'medium';
}
// Strategy verdict: one line for the select screen.
export function strategyLine(track, weatherKey, compoundId) {
  const rec = recommendedCompound(track, weatherKey);
  const compound = compoundById(compoundId);
  if (compoundId === rec) return `TYRES ${compound.name} — the recommended compound for ${track.name.toUpperCase()} in ${weatherKey.toUpperCase()}.`;
  return `TYRES ${compound.name} — recommended here is ${rec.toUpperCase()}. ${compound.desc}`;
}
