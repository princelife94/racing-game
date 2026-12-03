// Daily challenges: three seeded challenges per calendar day (Beijing date),
// each with a credit reward. The seed comes from the date, so every player
// gets the same three challenges on the same day and they change at midnight.
import { CARS, TRACKS } from './data.js';

export const CHALLENGE_POOL = [
  { id: 'win-any', name: 'WIN ANY RACE', desc: 'Win any race in any mode.', reward: 800, test: (s) => s.winsToday >= 1 },
  { id: 'podium-2', name: 'DOUBLE PODIUM', desc: 'Finish on the podium twice today.', reward: 1000, test: (s) => s.podiumsToday >= 2 },
  { id: 'draft-1000', name: 'SLIPSTREAM 1000m', desc: 'Draft for 1,000 m in one day.', reward: 600, test: (s) => s.draftToday >= 1000 },
  { id: 'drift-2000', name: 'DRIFT 2000 PTS', desc: 'Score 2,000 drift points in one day.', reward: 600, test: (s) => s.driftToday >= 2000 },
  { id: 'clean-2', name: 'CLEAN PAIR', desc: 'Finish 2 races with no collisions today.', reward: 700, test: (s) => s.cleanToday >= 2 },
  { id: 'nitro-save', name: 'NITRO MISER', desc: 'Finish a lap with over 60% nitro left.', reward: 500, test: (s) => s.nitroSaveToday >= 1 },
  { id: 'overtake-10', name: 'PASS 10', desc: 'Overtake 10 rivals in one day.', reward: 700, test: (s) => s.overtakesToday >= 10 },
  { id: 'top-300', name: '300 CLUB', desc: 'Reach 300 km/h in any race today.', reward: 500, test: (s) => s.topSpeedToday >= 300 },
  { id: 'wet-podium', name: 'WET PODIUM', desc: 'Finish on the podium in rain or snow.', reward: 900, test: (s) => s.wetPodiumsToday >= 1 },
  { id: 'trial-2', name: 'STUDENT', desc: 'Complete 2 Driving School trials today.', reward: 800, test: (s) => s.trialsToday >= 2 },
  { id: 'ghost-beat', name: 'BEAT THE GHOST', desc: 'Beat your own ghost lap.', reward: 1200, test: (s) => s.ghostWinsToday >= 1 },
  { id: 'three-tracks', name: 'TOURIST', desc: 'Race on 3 different tracks today.', reward: 700, test: (s) => s.tracksToday >= 3 },
];
function dateSeed() {
  const now = new Date();
  // Beijing date: UTC+8.
  const bj = new Date(now.getTime() + 8 * 3600 * 1000);
  const y = bj.getUTCFullYear(); const m = bj.getUTCMonth() + 1; const d = bj.getUTCDate();
  return y * 10000 + m * 100 + d;
}
function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function todaysChallenges() {
  const rng = mulberry(dateSeed());
  const pool = CHALLENGE_POOL.slice();
  const picked = [];
  for (let i = 0; i < 3; i += 1) {
    const idx = Math.floor(rng() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return { date: dateSeed(), challenges: picked };
}
export function createDailyProgress(load) {
  const stats = Object.assign({
    date: dateSeed(), winsToday: 0, podiumsToday: 0, draftToday: 0, driftToday: 0,
    cleanToday: 0, nitroSaveToday: 0, overtakesToday: 0, topSpeedToday: 0,
    wetPodiumsToday: 0, trialsToday: 0, ghostWinsToday: 0, tracksToday: 0,
    tracksSeen: [], claimed: [],
  }, load || {});
  if (stats.date !== dateSeed()) {
    // New day: reset the counters, keep nothing.
    for (const k of Object.keys(stats)) {
      if (typeof stats[k] === 'number' && k !== 'date') stats[k] = 0;
    }
    stats.date = dateSeed();
    stats.tracksSeen = [];
    stats.claimed = [];
  }
  function recordRace(result) {
    if (result.position === 1) stats.winsToday += 1;
    if (result.position <= 3) stats.podiumsToday += 1;
    if (result.position === 1 && (result.weather === 'rain' || result.weather === 'snow')) stats.wetPodiumsToday += 1;
    if (result.position <= 3 && (result.weather === 'rain' || result.weather === 'snow')) stats.wetPodiumsToday = Math.max(stats.wetPodiumsToday, 1);
    stats.draftToday += Math.round(result.draftMetres || 0);
    stats.driftToday += Math.round(result.driftScore || 0);
    stats.overtakesToday += result.overtakes || 0;
    stats.topSpeedToday = Math.max(stats.topSpeedToday, Math.round(result.topSpeed || 0));
    if ((result.collisions || 0) === 0) stats.cleanToday += 1;
    if (!stats.tracksSeen.includes(result.trackId)) stats.tracksSeen.push(result.trackId);
    stats.tracksToday = stats.tracksSeen.length;
  }
  function status() {
    const { challenges } = todaysChallenges();
    return challenges.map((c) => ({
      ...c, done: c.test(stats), claimed: stats.claimed.includes(c.id),
    }));
  }
  function claim(id) {
    const { challenges } = todaysChallenges();
    const c = challenges.find((x) => x.id === id);
    if (!c || stats.claimed.includes(id) || !c.test(stats)) return 0;
    stats.claimed.push(id);
    return c.reward;
  }
  function totalReward() {
    return status().filter((c) => c.done).reduce((sum, c) => sum + c.reward, 0);
  }
  return { stats, recordRace, status, claim, totalReward, get date() { return stats.date; } };
}

// --- WEEKLY CHALLENGE: one harder target per week, bigger reward. ---
export function weeklyChallenge(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 1);
  const week = Math.floor((date - start) / (7 * 24 * 3600 * 1000));
  const seed = week * 2654435761 % 2147483647;
  const rng = mulberry(seed);
  const pool = [
    { text: 'WIN A RACE ON CLOUD RIDGE IN THE FOG', reward: 500, key: 'win-cloud' },
    { text: 'SET A LAP UNDER 1:05 AT NEON HARBOR', reward: 400, key: 'lap-neon' },
    { text: 'WIN 3 RACES IN ONE SESSION', reward: 600, key: 'win-3' },
    { text: 'FINISH A RACE WITH NO DAMAGE', reward: 300, key: 'clean' },
    { text: 'OVERTAKE 10 RIVALS IN ONE RACE', reward: 350, key: 'overtake-10' },
    { text: 'WIN A RACE IN THE RAIN', reward: 450, key: 'win-rain' },
  ];
  const picked = pool[Math.floor(rng() * pool.length)];
  return { ...picked, week };
}

// --- STREAK BONUS: consecutive days of play pay extra credits. ---
export function streakBonus(streakDays) {
  if (streakDays <= 0) return 0;
  if (streakDays >= 7) return 500;
  if (streakDays >= 3) return 200;
  return 50;
}
export function streakText(streakDays) {
  if (streakDays <= 0) return 'PLAY TODAY TO START A STREAK.';
  if (streakDays >= 7) return `${streakDays}-DAY STREAK — +500 CR BONUS.`;
  if (streakDays >= 3) return `${streakDays}-DAY STREAK — +200 CR BONUS.`;
  return `${streakDays}-DAY STREAK — +50 CR BONUS. KEEP IT GOING.`;
}

// --- DAILY STREAK: consecutive days the player has opened the game. ---
export function dailyStreakKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}
export function updateStreak(stored, today = dailyStreakKey()) {
  // stored: {lastDay, streak}. Returns the new record.
  if (!stored || !stored.lastDay) return { lastDay: today, streak: 1 };
  if (stored.lastDay === today) return stored;
  const last = new Date(`${stored.lastDay}T00:00:00Z`);
  const now = new Date(`${today}T00:00:00Z`);
  const days = Math.round((now - last) / 86400000);
  if (days === 1) return { lastDay: today, streak: stored.streak + 1 };
  return { lastDay: today, streak: 1 };
}
export function streakMilestone(streak) {
  if (streak >= 30) return '30-DAY STREAK — LEGEND. THE GARAGE IS YOURS.';
  if (streak >= 14) return '14-DAY STREAK — TWO WEEKS OF RACING. KEEP IT GOING.';
  if (streak >= 7) return '7-DAY STREAK — A FULL WEEK. THE BONUS IS YOURS.';
  if (streak >= 3) return '3-DAY STREAK — THE HABIT IS FORMING.';
  return `${streak}-DAY STREAK.`;
}

// --- MONTHLY CHALLENGE: one target per calendar month, bigger reward. ---
export function monthlyChallenge(date = new Date()) {
  const month = date.getMonth();
  const year = date.getFullYear();
  const seed = (year * 12 + month) * 2654435761 % 2147483647;
  const rng = mulberry(seed);
  const pool = [
    { text: 'WIN THE CAREER CHAMPIONSHIP', reward: 2000, key: 'win-title' },
    { text: 'SET A TRACK RECORD ON ANY TRACK', reward: 1000, key: 'set-record' },
    { text: 'WIN 10 RACES', reward: 1500, key: 'win-10' },
    { text: 'COMPLETE ALL 12 SCHOOL TRIALS', reward: 800, key: 'school-all' },
    { text: 'WIN A RACE ON EVERY TRACK', reward: 1800, key: 'win-all-tracks' },
    { text: 'BEAT YOUR GHOST ON 3 TRACKS', reward: 1200, key: 'ghost-3' },
  ];
  const picked = pool[Math.floor(rng() * pool.length)];
  return { ...picked, month: `${year}-${String(month + 1).padStart(2, '0')}` };
}

// --- FIRST WIN BONUS: the first race win pays extra, once. ---
export function firstWinBonus(winsSoFar) {
  return winsSoFar === 0 ? 1000 : 0;
}
export function firstWinText(winsSoFar) {
  return winsSoFar === 0 ? 'FIRST WIN — +1,000 CR BONUS. THE FIRST ONE IS THE HARDEST.' : '';
}
