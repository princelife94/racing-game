// Track guide: everything about one circuit on one screen — corners, sectors,
// setup, facts, forecast, best cars and the record. The guide screen (V from
// the select screen) is the place a driver studies before the green light.
import { CORNERS, SECTOR_GUIDES, SECTOR_TARGETS, SETUPS, TRACK_FACTS, TRACK_FORECAST, TRACK_WATCH } from './data.js';
import { bestCarForTrack } from './compare.js';
import { presetCost, presetFor } from './leaderboard.js';
import { formatTime } from './data.js';

export function trackGuide(track) {
  const corners = CORNERS[track.id] || [];
  const sectors = SECTOR_GUIDES[track.id] || [];
  const facts = TRACK_FACTS[track.id] || [];
  const setup = SETUPS.find((s) => s.car === track.recommended) || SETUPS[0];
  const preset = presetFor(track.id);
  return {
    track,
    corners: corners.map((c) => ({
      name: c.name, type: c.type, speed: c.speed, tip: c.tip,
    })),
    sectors: sectors.map((s, i) => ({
      sector: s.sector, name: s.name, note: s.note,
      target: (SECTOR_TARGETS[track.id] || [0, 0, 0])[i] || 0,
      targetText: formatTime((SECTOR_TARGETS[track.id] || [0, 0, 0])[i] || 0),
    })),
    facts,
    watch: TRACK_WATCH[track.id] || '',
    recommendedCar: track.recommended,
    setup,
    preset: { name: preset.name, cost: presetCost(preset), note: preset.note },
    forecast: (TRACK_FORECAST[track.id] || ['clear']).join(' → ').toUpperCase(),
    bestCars: bestCarForTrack(track),
    record: track.record,
    recordHolder: track.bestDriver,
  };
}
// One-line guide summary for the select screen's tip rotation.
export function guideSummary(track) {
  const g = trackGuide(track);
  return [
    `${track.name.toUpperCase()} — ${track.lengthKm.toFixed(1)} KM · ${track.curves} TURNS · RECORD ${track.record} (${track.bestDriver})`,
    `BEST CAR: ${g.recommendedCar.toUpperCase()} · SETUP: ${g.preset.name} (${g.preset.cost} CR)`,
    `WATCH: ${g.watch}`,
    `FORECAST: ${g.forecast}`,
  ];
}
// The full guide as printable lines, for the dossier and the help screen.
export function guideLines(track) {
  const g = trackGuide(track);
  const lines = guideSummary(track);
  lines.push('CORNERS:');
  for (const c of g.corners) lines.push(`  ${c.name} (${c.type}, ${c.speed} km/h) — ${c.tip}`);
  lines.push('SECTORS:');
  for (const s of g.sectors) lines.push(`  S${s.sector} ${s.name} — target ${s.targetText}. ${s.note}`);
  lines.push('FACTS:');
  for (const f of g.facts) lines.push(`  ${f}`);
  return lines;
}
