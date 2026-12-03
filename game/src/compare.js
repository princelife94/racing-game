// Car comparison: side-by-side stat bars for any two cars, tuned or stock,
// with a verdict per stat and an overall pick. The garage "compare" view and
// the select screen both use it.
import { CARS, tunedCar } from './data.js';

export function compareCars(a, b, ownedA, ownedB) {
  const sa = tunedCar(a, ownedA);
  const sb = tunedCar(b, ownedB);
  const rows = [
    { name: 'TOP SPEED', a: sa.topSpeed, b: sb.topSpeed, unit: 'km/h', higherBetter: true },
    { name: 'ACCEL 0-100', a: sa.accel, b: sb.accel, unit: 's', higherBetter: false },
    { name: 'HANDLING', a: sa.handling, b: sb.handling, unit: '', higherBetter: true },
    { name: 'NITRO TANK', a: sa.nitro, b: sb.nitro, unit: '', higherBetter: true },
    { name: 'GRIP', a: sa.grip, b: sb.grip, unit: 'x', higherBetter: true },
  ];
  let winsA = 0; let winsB = 0;
  const scored = rows.map((row) => {
    const winner = row.a === row.b ? 'tie' : (row.higherBetter ? row.a > row.b : row.a < row.b) ? 'A' : 'B';
    if (winner === 'A') winsA += 1;
    if (winner === 'B') winsB += 1;
    return { ...row, winner };
  });
  const verdict = winsA > winsB ? `${a.name.toUpperCase()} WINS ${winsA}-${winsB} ON THE NUMBERS` :
    winsB > winsA ? `${b.name.toUpperCase()} WINS ${winsB}-${winsA} ON THE NUMBERS` :
    'DEAD EVEN — PICK THE ONE THAT FITS THE TRACK';
  return { a: a.name, b: b.name, rows: scored, winsA, winsB, verdict };
}
// Best car for a track, from the data: top speed matters on fast tracks,
// handling on twisty ones, wet grip in the rain.
export function bestCarForTrack(track) {
  const scores = CARS.map((car) => {
    let score = 0;
    if (track.curves >= 15) score += car.handling * 1.6 + car.topSpeed * 0.4;
    else if (track.lengthKm >= 5.5) score += car.topSpeed * 1.6 + car.nitro * 0.4;
    else score += car.topSpeed + car.handling;
    if (track.grip < 0.9) score += car.wetGrip * 400 + car.handling * 0.5;
    if (track.weather === 'snow') score += car.handling * 0.5;
    return { car, score };
  });
  scores.sort((x, y) => y.score - x.score);
  return scores.slice(0, 3).map((s, i) => ({
    rank: i + 1, name: s.car.name, score: Math.round(s.score),
    reason: i === 0 ? 'BEST PICK' : i === 1 ? 'STRONG PICK' : 'SOLID PICK',
  }));
}
// Tuning calculator: what each upgrade tier does to one car, in a table.
export function tuningTable(car) {
  const stock = tunedCar(car, { Engine: 0, Tires: 0, Aero: 0, Nitro: 0 });
  const table = [];
  const cats = [
    { cat: 'Engine', key: 'topSpeed', unit: 'km/h' },
    { cat: 'Tires', key: 'grip', unit: 'x' },
    { cat: 'Aero', key: 'handling', unit: '' },
    { cat: 'Nitro', key: 'nitro', unit: '' },
  ];
  for (const c of cats) {
    for (let tier = 1; tier <= 3; tier += 1) {
      const owned = { Engine: 0, Tires: 0, Aero: 0, Nitro: 0 };
      owned[c.cat] = tier;
      const tuned = tunedCar(car, owned);
      table.push({
        part: `${c.cat} Mk ${['I', 'II', 'III'][tier - 1]}`,
        stat: c.key, before: stock[c.key], after: tuned[c.key],
        gain: c.key === 'grip' ? `+${((tuned[c.key] - stock[c.key]) * 100).toFixed(0)}%` : `+${(tuned[c.key] - stock[c.key]).toFixed(1)}${c.unit}`,
      });
    }
  }
  return table;
}
