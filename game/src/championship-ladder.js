// championship-ladder.js — a 12-round harbor cup, one round per circuit
// across all twelve circuits. Points reward the whole 16-car field,
// medals reward nerve, and best laps persist between visits.

export const CUP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0, 0, 0, 0, 0];
export const CUP_ROUNDS = 12;
export const CUP_RUNGS = [
  'Round 1 · Caldera Rim', 'Round 2 · Causeway Nine', 'Round 3 · Salt Spiral',
  'Round 4 · Mangrove Braid', 'Round 5 · Quarry Steps', 'Round 6 · Cape Beacon',
  'Round 7 · Lantern Market', 'Round 8 · Tidegate Run', 'Round 9 · Ember Terraces',
  'Round 10 · Gantry Dunes', 'Round 11 · Frost Quay', 'Round 12 · Willow Ford',
];

export function makeCupState() {
  return { rung: 0, points: {}, medals: [], finished: false, champion: null };
}

export function awardRacePoints(cup, order) {
  const awarded = [];
  order.forEach((car, i) => {
    const pts = CUP_POINTS[i] || 0;
    cup.points[car.name] = (cup.points[car.name] || 0) + pts;
    awarded.push({ name: car.name, position: i + 1, points: pts, total: cup.points[car.name] });
  });
  return awarded;
}

export function cupStandings(cup) {
  return Object.entries(cup.points)
    .map(([name, points]) => ({ name, points }))
    .sort((a, b) => b.points - a.points);
}

export function advanceCupRung(cup) {
  cup.rung += 1;
  if (cup.rung >= CUP_RUNGS.length) {
    cup.finished = true;
    const table = cupStandings(cup);
    cup.champion = table.length ? table[0].name : null;
  }
  return cup;
}

export function medalForResult(position, apexBonuses, bestLapSeconds) {
  if (position === 1 && apexBonuses >= 3) return 'APEX GOLD';
  if (position === 1) return 'GOLD';
  if (position <= 3) return 'SILVER';
  if (position <= 6) return 'BRONZE';
  void bestLapSeconds;
  return 'FINISHER';
}

const BEST_LAP_KEY = 'tideline-gp-best-laps';
const GHOST_KEY = 'tideline-gp-ghost';

export function loadBestLaps() {
  try { return JSON.parse(localStorage.getItem(BEST_LAP_KEY) || '{}'); } catch (e) { return {}; }
}

export function saveBestLap(circuitId, seconds) {
  const all = loadBestLaps();
  if (!all[circuitId] || seconds < all[circuitId]) {
    all[circuitId] = seconds;
    try { localStorage.setItem(BEST_LAP_KEY, JSON.stringify(all)); } catch (e) { /* storage optional */ }
    return true;
  }
  return false;
}

export function loadGhost(circuitId) {
  try {
    const raw = localStorage.getItem(GHOST_KEY + ':' + circuitId);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

export function saveGhost(circuitId, frames) {
  try { localStorage.setItem(GHOST_KEY + ':' + circuitId, JSON.stringify(frames)); } catch (e) { /* storage optional */ }
}

export function ghostPoseAt(frames, timeSeconds) {
  if (!frames || !frames.length) return null;
  const idx = Math.min(frames.length - 1, Math.max(0, Math.floor(timeSeconds * 10)));
  const f = frames[idx];
  return { x: f[0], y: f[1], angle: f[2] };
}
