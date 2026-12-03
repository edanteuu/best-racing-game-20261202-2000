// rival-pack-ai.js — fifteen rivals that keep the 16-car field close all
// race. Rubber-band pacing, racing-line choice and slipstream drafting
// mean the pack stays within a second or two: every corner is a fight.

import { pointAtLateral, racingLineLateral, trackProgressAt, TRACK_WIDTH } from './track-geometry.js';

export const RIVAL_NAMES = ['Vex', 'Marina', 'Kite', 'Bors', 'Lumen', 'Tack', 'Sable', 'Odo', 'Pru', 'Hale', 'Ines', 'Rook', 'Tide', 'Moss', 'Fenn'];

export const RIVAL_TENDENCIES = [
  { tendency: 'brakes late', counter: 'let him run wide, cut back inside' },
  { tendency: 'defends inside', counter: 'feint inside, pass round the outside' },
  { tendency: 'strong on exits', counter: 'brake earlier, win the apex instead' },
  { tendency: 'drifts the hairpins', counter: 'stay tidy — his slide costs him the exit' },
  { tendency: 'brakes early', counter: 'out-brake him at the 50 board' },
  { tendency: 'weaves on straights', counter: 'hold your line, take the slipstream' },
  { tendency: 'hugs the kerbs', counter: 'leave room, beat him on the straight' },
  { tendency: 'fades late-race', counter: 'pressure him — his tyres go first' },
];

export function rivalTendency(driver) {
  return RIVAL_TENDENCIES[(driver ? driver.index : 0) % RIVAL_TENDENCIES.length];
}

export function makeRivalDriver(index, skill) {
  const profile = RIVAL_TENDENCIES[index % RIVAL_TENDENCIES.length];
  return {
    index,
    skill: skill != null ? skill : 0.86 + (index % 5) * 0.035,
    aggression: 0.35 + ((index * 37) % 10) / 18,
    lateralBias: ((index * 53) % 11 - 5) * 4.2,
    mistakeTimer: 4 + (index * 1.7) % 9,
    wobble: 0,
    targetLateral: 0,
    tendency: profile.tendency,
    counter: profile.counter,
  };
}

export function updateRubberBandGap(driver, gapSeconds, dt, tight) {
  // Positive gap = rival is ahead of the player. Behind rivals get help,
  // runaway leaders ease off: the field breathes around the player.
  // Sprint mode pulls the band tighter so one lap ends in a photo finish.
  let factor = 1;
  const slack = tight ? 0.55 : 1.2;
  const helpRate = tight ? 0.05 : 0.028;
  const helpCap = tight ? 0.22 : 0.16;
  if (gapSeconds < -slack) factor = 1 + Math.min(helpCap, (-gapSeconds - slack) * helpRate);
  else if (gapSeconds > (tight ? 1.1 : 2.2)) factor = 1 - Math.min(tight ? 0.18 : 0.12, (gapSeconds - (tight ? 1.1 : 2.2)) * (tight ? 0.04 : 0.02));
  driver.rubberFactor = factor;
  return factor;
}

export function nearestRivalAhead(player, rivals) {
  let best = null, bestDist = Infinity;
  for (const rival of rivals) {
    if (rival.x > 90000 || rival.eliminated) continue;
    const dist = rival.totalProgress - player.totalProgress;
    if (dist > 0 && dist < bestDist) { bestDist = dist; best = rival; }
  }
  if (!best) {
    for (const rival of rivals) {
      if (rival.x > 90000 || rival.eliminated) continue;
      const dist = Math.abs(rival.totalProgress - player.totalProgress);
      if (dist < bestDist) { bestDist = dist; best = rival; }
    }
  }
  return best;
}

export function chooseRacingLine(driver, circuit, car, traffic, dt) {
  const line = racingLineLateral(circuit, car.progress);
  let target = line + driver.lateralBias * 0.35;
  for (const other of traffic) {
    if (other === car) continue;
    const ds = other.totalProgress - car.totalProgress;
    if (ds > 0 && ds < 95) {
      const theirLat = other.lateral || 0;
      if (Math.abs(theirLat - target) < 26) {
        target = theirLat + (target >= theirLat ? 30 : -30) * (0.5 + driver.aggression);
      }
    }
  }
  const limit = TRACK_WIDTH / 2 - 14;
  target = Math.max(-limit, Math.min(limit, target));
  driver.targetLateral += (target - driver.targetLateral) * Math.min(1, dt * 2.4);
  return driver.targetLateral;
}

export function slipstreamFactor(car, traffic) {
  let best = 0;
  for (const other of traffic) {
    if (other === car) continue;
    const dx = other.x - car.x, dy = other.y - car.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 12 || dist > 120) continue;
    const fx = Math.cos(car.angle), fy = Math.sin(car.angle);
    const ahead = (dx * fx + dy * fy) / dist;
    const side = Math.abs(-dx * fy + dy * fx);
    if (ahead > 0.86 && side < 20) best = Math.max(best, 1 - dist / 130);
  }
  return best;
}

export function rivalInput(driver, circuit, car, traffic, playerProgress, dt, rng, tightRubber) {
  const gapSeconds = (car.totalProgress - playerProgress) / Math.max(60, Math.abs(car.speed) || 120);
  const rubber = updateRubberBandGap(driver, gapSeconds, dt, tightRubber);
  const targetLat = chooseRacingLine(driver, circuit, car, traffic, dt);

  const lookAhead = 70 + Math.abs(car.speed) * 0.55;
  const aim = pointAtLateral(circuit, car.progress + lookAhead, targetLat);
  const dx = aim.x - car.x, dy = aim.y - car.y;
  const desired = Math.atan2(dy, dx);
  let diff = desired - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.6));

  const cornerAhead = trackProgressAt(circuit, car.progress + 150);
  const bend = Math.abs(cornerAhead.curve);
  const cornerSpeed = 330 - bend * 330 * (1.12 - driver.skill * 0.25);
  let throttle = 1, brake = 0;
  if (car.speed > cornerSpeed * rubber) { brake = Math.min(1, (car.speed - cornerSpeed) / 90); throttle = 0.15; }
  if (bend > 0.42 && car.speed > 170 && driver.aggression > 0.62) {
    // Confident rivals flick the tail out on the tightest bends.
    return { steer, throttle: 0.7, brake: 0, drift: Math.abs(diff) > 0.2 };
  }

  driver.mistakeTimer -= dt;
  if (driver.mistakeTimer <= 0) {
    driver.wobble = (rng() - 0.5) * 0.5;
    driver.mistakeTimer = 5 + rng() * 8;
  }
  driver.wobble *= Math.exp(-dt * 1.6);

  return { steer: Math.max(-1, Math.min(1, steer + driver.wobble)), throttle: throttle * rubber, brake, drift: false };
}

export function packSpreadSeconds(cars) {
  if (!cars.length) return 0;
  const sorted = [...cars].sort((a, b) => b.totalProgress - a.totalProgress);
  const leader = sorted[0], tail = sorted[sorted.length - 1];
  return (leader.totalProgress - tail.totalProgress) / Math.max(80, Math.abs(leader.speed) || 140);
}
