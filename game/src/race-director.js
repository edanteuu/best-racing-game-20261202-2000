// race-director.js — laps, positions, checkpoints and the apex bonus.
// Brake early into a numbered zone, clip the apex, and the director pays
// you back three tenths of a second: the whole game in one rule.

export const APEX_BONUS_SECONDS = 0.3;

export function makeRaceState(totalLaps) {
  return {
    totalLaps: totalLaps || 3,
    time: 0, started: false, finished: false,
    order: [], popups: [], lastApexAt: -99,
  };
}

export function updateCarProgress(car, near, circuit, race) {
  const prev = car.progress;
  car.progress = near.s;
  car.trackIndex = near.index;
  car.lateral = near.lateral;
  let delta = near.s - prev;
  if (delta < -circuit.length / 2) delta += circuit.length;
  if (delta > circuit.length / 2) delta -= circuit.length;
  if (race.started && !car.finished) car.totalProgress += delta;

  const cpS = circuit.checkpoints[car.nextCheckpoint % circuit.checkpoints.length];
  let toCp = cpS - near.s;
  if (toCp < -circuit.length / 2) toCp += circuit.length;
  if (Math.abs(toCp) < 60 && delta > -5) {
    car.nextCheckpoint = (car.nextCheckpoint + 1) % circuit.checkpoints.length;
    if (car.nextCheckpoint === 1 && race.started && !car.finished) {
      const lapTime = race.time - car.lapStart;
      car.lastLap = lapTime;
      if (lapTime > 5 && lapTime < car.bestLap) car.bestLap = lapTime;
      car.lapStart = race.time;
      car.lap += 1;
      if (car.lap > race.totalLaps) {
        car.finished = true;
        car.finishTime = race.time;
      }
      return 'lap';
    }
  }
  return null;
}

export function awardApexBonus(car, circuit, near, wasBraking, race) {
  if (!wasBraking || car.finished) return 0;
  for (const zone of circuit.brakingZones) {
    let d = near.s - zone.apexS;
    if (d < -circuit.length / 2) d += circuit.length;
    if (d > circuit.length / 2) d -= circuit.length;
    const lineLat = -Math.sign(zone.strength) * 0; // apex line handled below
    void lineLat;
    if (Math.abs(d) < 42 && Math.abs(near.lateral) < 46) {
      const key = car.name + ':' + car.lap + ':' + Math.round(zone.apexS);
      if (race._apexSeen && race._apexSeen[key]) return 0;
      race._apexSeen = race._apexSeen || {};
      race._apexSeen[key] = true;
      car.apexBonuses += 1;
      car.boostTime = Math.max(car.boostTime, 0.55);
      if (car.isPlayer) {
        race.popups.push({ text: 'APEX +' + APEX_BONUS_SECONDS.toFixed(1) + 's', t: race.time, x: car.x, y: car.y });
        const board = car._brakeBoard || 100;
        race.brakeBanner = { text: 'BRAKED AT ' + board + ' → APEX +' + APEX_BONUS_SECONDS.toFixed(1) + 's · BOOST BANKED', t: race.time, board };
      }
      return APEX_BONUS_SECONDS;
    }
  }
  return 0;
}

export function updateRacePositions(cars) {
  const order = [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgress - a.totalProgress;
  });
  order.forEach((car, i) => { car.position = i + 1; });
  return order;
}

export function gapToLeaderSeconds(car, leader) {
  if (!leader || car === leader) return 0;
  if (car.finished && leader.finished) return car.finishTime - leader.finishTime;
  const dist = leader.totalProgress - car.totalProgress;
  return dist / Math.max(70, Math.abs(car.speed) || 130);
}

export function formatRaceTime(seconds) {
  if (!isFinite(seconds) || seconds == null) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}

export function formatGap(seconds) {
  if (!seconds) return 'LEADER';
  return '+' + seconds.toFixed(2) + 's';
}
