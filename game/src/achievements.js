// Achievements: 24 medals across pace, racecraft, garage, school and season.
// Each has a checkable condition over the career record; the record is kept in
// localStorage so medals persist between visits. The select screen shows the
// count; the results screen announces new ones.
export const ACHIEVEMENTS = [
  { id: 'first-win', name: 'FIRST WIN', desc: 'Win any race.', test: (r) => r.wins >= 1 },
  { id: 'hat-trick', name: 'HAT-TRICK', desc: 'Win 3 races.', test: (r) => r.wins >= 3 },
  { id: 'clean-sweep', name: 'CLEAN SWEEP', desc: 'Win all 6 career rounds.', test: (r) => r.careerWins >= 6 },
  { id: 'champion', name: 'CHAMPION', desc: 'Win the Career Championship.', test: (r) => r.champion },
  { id: 'podium-5', name: 'PODIUM REGULAR', desc: 'Finish on the podium 5 times.', test: (r) => r.podiums >= 5 },
  { id: 'pole-pace', name: 'POLE PACE', desc: 'Set a fastest lap.', test: (r) => r.fastestLaps >= 1 },
  { id: 'fastest-5', name: 'FASTEST FIVE', desc: 'Set the fastest lap 5 times.', test: (r) => r.fastestLaps >= 5 },
  { id: 'speed-330', name: '330 CLUB', desc: 'Reach 330 km/h in a race.', test: (r) => r.topSpeed >= 330 },
  { id: 'speed-350', name: '350 CLUB', desc: 'Reach 350 km/h in a race.', test: (r) => r.topSpeed >= 350 },
  { id: 'overtake-50', name: 'PASS MASTER', desc: 'Overtake 50 rivals in total.', test: (r) => r.overtakes >= 50 },
  { id: 'draft-10k', name: 'SLIPSTREAM KING', desc: 'Draft for 10,000 m in total.', test: (r) => r.draftMetres >= 10000 },
  { id: 'drift-10k', name: 'DRIFT KING', desc: 'Score 10,000 drift points in total.', test: (r) => r.driftScore >= 10000 },
  { id: 'clean-3', name: 'CLEAN RACER', desc: 'Finish 3 races with no collisions.', test: (r) => r.cleanRaces >= 3 },
  { id: 'wet-win', name: 'RAIN MASTER', desc: 'Win a race in rain or snow.', test: (r) => r.wetWins >= 1 },
  { id: 'ghost-win', name: 'GHOST BUSTER', desc: 'Beat your own ghost lap.', test: (r) => r.ghostWins >= 1 },
  { id: 'school-6', name: 'HALF SCHOLAR', desc: 'Complete 6 Driving School trials.', test: (r) => r.trialsDone >= 6 },
  { id: 'school-12', name: 'GRADUATE', desc: 'Complete all 12 Driving School trials.', test: (r) => r.trialsDone >= 12 },
  { id: 'tuner-1', name: 'FIRST UPGRADE', desc: 'Fit any garage upgrade.', test: (r) => r.upgradesBought >= 1 },
  { id: 'tuner-6', name: 'FULLY TUNED', desc: 'Fit 6 upgrades.', test: (r) => r.upgradesBought >= 6 },
  { id: 'tuner-12', name: 'MAXED OUT', desc: 'Fit all 12 upgrades on one car.', test: (r) => r.upgradesBought >= 12 },
  { id: 'collector', name: 'COLLECTOR', desc: 'Own upgrades on 3 different cars.', test: (r) => r.carsTuned >= 3 },
  { id: 'rich', name: 'HIGH ROLLER', desc: 'Hold 10,000 credits at once.', test: (r) => r.maxCredits >= 10000 },
  { id: 'racer-10', name: 'TEN RACER', desc: 'Finish 10 races.', test: (r) => r.races >= 10 },
  { id: 'racer-25', name: 'VETERAN', desc: 'Finish 25 races.', test: (r) => r.races >= 25 },
];
export function createAchievementTracker(loadRecord) {
  const record = Object.assign({
    wins: 0, careerWins: 0, champion: false, podiums: 0, fastestLaps: 0,
    topSpeed: 0, overtakes: 0, draftMetres: 0, driftScore: 0, cleanRaces: 0,
    wetWins: 0, ghostWins: 0, trialsDone: 0, upgradesBought: 0, carsTuned: 0,
    maxCredits: 0, races: 0,
  }, loadRecord || {});
  const unlocked = {};
  // Check every achievement against the record; returns newly unlocked ones.
  function check() {
    const fresh = [];
    for (const a of ACHIEVEMENTS) {
      if (!unlocked[a.id] && a.test(record)) {
        unlocked[a.id] = true;
        fresh.push(a);
      }
    }
    return fresh;
  }
  function count() { return Object.keys(unlocked).length; }
  function list() {
    return ACHIEVEMENTS.map((a) => ({ ...a, unlocked: !!unlocked[a.id] }));
  }
  function loadUnlocked(ids) {
    for (const id of ids || []) unlocked[id] = true;
  }
  return {
    record, check, count, list, loadUnlocked,
    get unlockedIds() { return Object.keys(unlocked); },
  };
}
