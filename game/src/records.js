// Records book: all-time career statistics. Total distance raced, wins by
// track and by car, podiums, fastest laps, overtakes, draft metres, drift
// points, credits earned and spent. Persisted in localStorage, shown on the
// select screen's footer line and in full on the results screen.
export function createRecordsBook(load) {
  const book = Object.assign({
    races: 0, wins: 0, podiums: 0, distanceKm: 0, fastestLaps: 0,
    overtakes: 0, draftMetres: 0, driftScore: 0, creditsEarned: 0,
    creditsSpent: 0, collisions: 0, cleanRaces: 0,
    winsByTrack: {}, winsByCar: {}, racesByTrack: {},
  }, load || {});
  function recordRace(result) {
    book.races += 1;
    book.distanceKm += (result.distanceKm || 0);
    book.overtakes += result.overtakes || 0;
    book.draftMetres += Math.round(result.draftMetres || 0);
    book.driftScore += Math.round(result.driftScore || 0);
    book.creditsEarned += result.creditsEarned || 0;
    book.collisions += result.collisions || 0;
    if (result.position === 1) {
      book.wins += 1;
      book.winsByTrack[result.trackId] = (book.winsByTrack[result.trackId] || 0) + 1;
      book.winsByCar[result.carId] = (book.winsByCar[result.carId] || 0) + 1;
    }
    if (result.position <= 3) book.podiums += 1;
    if (result.fastestLap) book.fastestLaps += 1;
    if ((result.collisions || 0) === 0) book.cleanRaces += 1;
    book.racesByTrack[result.trackId] = (book.racesByTrack[result.trackId] || 0) + 1;
  }
  function recordSpend(amount) { book.creditsSpent += amount; }
  function winRate() { return book.races ? (book.wins / book.races * 100).toFixed(1) : '0.0'; }
  function podiumRate() { return book.races ? (book.podiums / book.races * 100).toFixed(1) : '0.0'; }
  function favouriteTrack() {
    const entries = Object.entries(book.racesByTrack);
    if (!entries.length) return '—';
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  }
  function favouriteCar() {
    const entries = Object.entries(book.winsByCar);
    if (!entries.length) return '—';
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  }
  function summaryLines() {
    return [
      `${book.races} RACES · ${book.wins} WINS (${winRate()}%) · ${book.podiums} PODIUMS (${podiumRate()}%)`,
      `${book.distanceKm.toFixed(0)} KM RACED · ${book.fastestLaps} FASTEST LAPS · ${book.overtakes} OVERTAKES`,
      `${Math.round(book.draftMetres / 1000)} KM DRAFTED · ${Math.round(book.driftScore)} DRIFT PTS · ${book.cleanRaces} CLEAN RACES`,
      `${book.creditsEarned.toLocaleString('en-US')} CR EARNED · ${book.creditsSpent.toLocaleString('en-US')} CR SPENT`,
    ];
  }
  return {
    book, recordRace, recordSpend, winRate, podiumRate,
    favouriteTrack, favouriteCar, summaryLines,
  };
}
