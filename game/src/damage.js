// Damage model: collisions do not just cost speed, they cost the car.
// Aero, engine, suspension and tyres each take damage; damage trims top speed
// and handling until the car is repaired in the garage. Repairs cost credits,
// so a wild race has a wallet consequence the next race inherits.
export const DAMAGE_PARTS = [
  { id: 'aero', name: 'AERODYNAMICS', max: 100, topSpeedLoss: 12, handlingLoss: 8, repairPerPoint: 6, desc: 'Spoiler, diffuser and wing. Contact bends them; bent aero costs top speed.' },
  { id: 'engine', name: 'ENGINE', max: 100, topSpeedLoss: 18, handlingLoss: 0, repairPerPoint: 9, desc: 'Barrier hits shock the engine. A hurt engine loses straight-line speed.' },
  { id: 'suspension', name: 'SUSPENSION', max: 100, topSpeedLoss: 4, handlingLoss: 14, repairPerPoint: 7, desc: 'Kerbs and off-track excursions bend the suspension. Steering goes vague.' },
  { id: 'tyres', name: 'TYRES', max: 100, topSpeedLoss: 6, handlingLoss: 10, repairPerPoint: 4, desc: 'Flat spots and wear. Worn tyres lose grip every lap already; damage adds to it.' },
];
export function createDamage() {
  const parts = {};
  for (const p of DAMAGE_PARTS) parts[p.id] = 0; // 0 = perfect, 100 = wrecked
  function hit(kind, severity) {
    // kind: 'barrier' | 'rival' | 'offtrack' | 'kerb'
    const table = {
      barrier: { aero: 14, engine: 10, suspension: 8, tyres: 4 },
      rival: { aero: 9, engine: 4, suspension: 6, tyres: 6 },
      offtrack: { aero: 1, engine: 0, suspension: 7, tyres: 9 },
      kerb: { aero: 0, engine: 0, suspension: 3, tyres: 4 },
    };
    const amounts = table[kind] || table.rival;
    for (const id of Object.keys(amounts)) {
      parts[id] = Math.min(100, parts[id] + amounts[id] * severity);
    }
    return worst();
  }
  function worst() {
    let worstPart = null; let worstValue = 0;
    for (const p of DAMAGE_PARTS) {
      if (parts[p.id] > worstValue) { worstValue = parts[p.id]; worstPart = p; }
    }
    return { part: worstPart, value: worstValue };
  }
  function topSpeedPenalty() {
    let loss = 0;
    for (const p of DAMAGE_PARTS) loss += (parts[p.id] / 100) * p.topSpeedLoss;
    return loss; // km/h lost
  }
  function handlingPenalty() {
    let loss = 0;
    for (const p of DAMAGE_PARTS) loss += (parts[p.id] / 100) * p.handlingLoss;
    return loss; // handling points lost
  }
  function repairCost() {
    let cost = 0;
    for (const p of DAMAGE_PARTS) cost += Math.ceil(parts[p.id]) * p.repairPerPoint;
    return cost;
  }
  function repairAll() {
    const cost = repairCost();
    for (const p of DAMAGE_PARTS) parts[p.id] = 0;
    return cost;
  }
  function repairPart(id) {
    const part = DAMAGE_PARTS.find((p) => p.id === id);
    if (!part) return 0;
    const cost = Math.ceil(parts[id]) * part.repairPerPoint;
    parts[id] = 0;
    return cost;
  }
  function statusLines() {
    return DAMAGE_PARTS.map((p) => ({
      name: p.name, damage: Math.round(parts[p.id]),
      condition: parts[p.id] < 10 ? 'PERFECT' : parts[p.id] < 35 ? 'WORN' : parts[p.id] < 65 ? 'DAMAGED' : 'CRITICAL',
    }));
  }
  function isWrecked() { return worst().value >= 85; }
  return {
    parts, hit, worst, topSpeedPenalty, handlingPenalty, repairCost,
    repairAll, repairPart, statusLines, isWrecked,
  };
}
// Crash verdicts: what the engineer says after a heavy hit.
export function crashVerdict(kind, speedLost) {
  if (speedLost > 100) return 'BIG HIT — the car will not be the same this race. Repair it in the garage.';
  if (kind === 'barrier') return 'BARRIER — aero damage. The top speed number will tell you how much.';
  if (kind === 'rival') return 'CONTACT — suspension took it. The steering will feel vague.';
  return 'OFF-TRACK — tyres and suspension. Stay on the black stuff.';
}
