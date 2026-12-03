// elimination-director.js — last car standing: every 40 seconds the
// slowest car still racing is eliminated, so the pack fight never settles.
// Drift Attack lives here too: chain drifts to bank score before time out.

export const ELIMINATION_INTERVAL_SECONDS = 40;
export const DRIFT_ATTACK_SECONDS = 120;

export function makeEliminationState() {
  return { nextEliminationAt: ELIMINATION_INTERVAL_SECONDS, eliminatedCount: 0, lastEliminatedName: '' };
}

export function stepElimination(state, cars, raceTime) {
  if (raceTime < state.nextEliminationAt) return null;
  const alive = cars.filter((c) => !c.eliminated && !c.finished && c.x < 90000);
  if (alive.length <= 2) return null;
  const slowest = alive.slice().sort((a, b) => a.totalProgress - b.totalProgress)[0];
  slowest.eliminated = true;
  slowest.finished = true;
  slowest.finishTime = raceTime;
  state.eliminatedCount += 1;
  state.lastEliminatedName = slowest.name;
  state.nextEliminationAt = raceTime + ELIMINATION_INTERVAL_SECONDS;
  return slowest;
}

export function eliminationCountdown(state, raceTime) {
  return Math.max(0, state.nextEliminationAt - raceTime);
}

export function driftAttackVerdict(score) {
  if (score >= 900) return 'DRIFT LEGEND';
  if (score >= 600) return 'SMOKE ARTIST';
  if (score >= 350) return 'SLIDE STARTER';
  return 'KEEP SLIDING';
}

export function driftAttackMedal(score) {
  if (score >= 900) return 'GOLD';
  if (score >= 600) return 'SILVER';
  if (score >= 350) return 'BRONZE';
  return '—';
}
