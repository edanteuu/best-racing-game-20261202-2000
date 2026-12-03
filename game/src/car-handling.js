// car-handling.js — twelve harbor racers told apart by silhouette and stat.
// The wedge is fast and nervous, the buggy grips through mud, the fin car
// drifts forever, the hover skiff floats over shoulders: pick the shape
// that matches the circuit. Tyres wear with drift and scrapes; pit to reset.

export const CAR_DEFS = [
  { id: 'wedge', name: 'Dart Wedge', silhouette: 'wedge', color: '#e8443a', accent: '#ffd9d4',
    blurb: 'Knife nose, huge top speed, twitchy in the wet.',
    topSpeed: 96, accel: 62, grip: 58, brake: 64, drift: 52 },
  { id: 'fin', name: 'Finback', silhouette: 'fin', color: '#2e9be6', accent: '#d4f0ff',
    blurb: 'Tall rear fin — drifts long and charges boost fast.',
    topSpeed: 84, accel: 70, grip: 66, brake: 68, drift: 94 },
  { id: 'canopy', name: 'Canopy GT', silhouette: 'canopy', color: '#f2a81d', accent: '#fff0c9',
    blurb: 'Bubble canopy all-rounder with the strongest brakes.',
    topSpeed: 86, accel: 68, grip: 76, brake: 95, drift: 60 },
  { id: 'buggy', name: 'Mud Buggy', silhouette: 'buggy', color: '#57b24a', accent: '#e2ffd9',
    blurb: 'Exposed wheels shrug off shoulders and mud.',
    topSpeed: 76, accel: 74, grip: 92, brake: 72, drift: 70 },
  { id: 'twin', name: 'Twin Boom', silhouette: 'twin', color: '#9b5de5', accent: '#ecd9ff',
    blurb: 'Twin tail booms — launch like a slingshot.',
    topSpeed: 88, accel: 94, grip: 62, brake: 66, drift: 58 },
  { id: 'barge', name: 'Harbor Barge', silhouette: 'barge', color: '#3ec6b8', accent: '#d9fffa',
    blurb: 'Heavy and unshakeable — contact barely moves it.',
    topSpeed: 80, accel: 60, grip: 84, brake: 78, drift: 44 },
  { id: 'needle', name: 'Needle', silhouette: 'needle', color: '#f15bb5', accent: '#ffd9f0',
    blurb: 'Featherweight needle — turns on a coin, brakes late.',
    topSpeed: 90, accel: 80, grip: 70, brake: 84, drift: 78 },
  { id: 'hauler', name: 'Crane Hauler', silhouette: 'hauler', color: '#e8e3d9', accent: '#3a3f4a',
    blurb: 'Dockyard hauler with a crane arm — slow, planted, kind.',
    topSpeed: 72, accel: 56, grip: 88, brake: 90, drift: 40 },
  { id: 'kart', name: 'Dock Kart', silhouette: 'kart', color: '#ffd23c', accent: '#5e4a12',
    blurb: 'Tiny kart, giant nerve — brakes latest of all.',
    topSpeed: 78, accel: 86, grip: 74, brake: 92, drift: 82 },
  { id: 'trike', name: 'Tide Trike', silhouette: 'trike', color: '#4ad2ff', accent: '#0c3a4e',
    blurb: 'Three wheels, one plan: slide every flooded bend.',
    topSpeed: 82, accel: 78, grip: 60, brake: 70, drift: 90 },
  { id: 'hover', name: 'Hover Skiff', silhouette: 'hover', color: '#8dff9a', accent: '#123a22',
    blurb: 'Floats over shoulders — grip everywhere, drifts nowhere.',
    topSpeed: 88, accel: 72, grip: 96, brake: 74, drift: 30 },
  { id: 'lantern', name: 'Lantern Racer', silhouette: 'lantern', color: '#ff8c42', accent: '#ffe9c9',
    blurb: 'Lantern-lit night special — balanced and brave.',
    topSpeed: 85, accel: 76, grip: 72, brake: 80, drift: 68 },
];

export function carCount() { return CAR_DEFS.length; }
export function carByIndex(i) { return CAR_DEFS[((i % CAR_DEFS.length) + CAR_DEFS.length) % CAR_DEFS.length]; }

export function makeCarState(def, x, y, angle, isPlayer) {
  return {
    def, x, y, angle, vx: 0, vy: 0, speed: 0,
    steerVisual: 0, driftCharge: 0, boostTime: 0, drifting: false,
    slipstream: 0, scraping: false, isPlayer: !!isPlayer,
    trackIndex: 0, progress: 0, totalProgress: 0, lap: 1,
    lapStart: 0, bestLap: Infinity, lastLap: 0, finished: false, finishTime: 0,
    nextCheckpoint: 1, apexBonuses: 0, name: def.name, position: 1,
    tyreWear: 0, pitStops: 0, eliminated: false,
    sector: 0, sectorStart: 0, sectorTimes: [0, 0, 0], bestSectors: [Infinity, Infinity, Infinity],
    driftScore: 0, driftChain: 0,
  };
}

function rotateToward(current, target, maxStep) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  if (d > maxStep) d = maxStep;
  if (d < -maxStep) d = -maxStep;
  return current + d;
}

export function gearForSpeed(kmh) {
  if (kmh <= 0) return 'N';
  return String(Math.min(7, 1 + Math.floor(kmh / 38)));
}

export function tyreGripFactor(car) {
  return 1 - Math.min(0.38, car.tyreWear * 0.38);
}

export function stepCarPhysics(car, input, dt, surface, weatherGrip) {
  const def = car.def;
  const topSpeed = def.topSpeed * 3.4 * (car.boostTime > 0 ? 1.28 : 1) * (1 + car.slipstream * 0.09);
  const accelRate = def.accel * 3.1;
  const brakeRate = def.brake * 4.6;
  const gripBase = (0.55 + def.grip / 140) * (surface ? surface.grip : 1) * tyreGripFactor(car) * (weatherGrip || 1);

  const forwardX = Math.cos(car.angle), forwardY = Math.sin(car.angle);
  let forwardSpeed = car.vx * forwardX + car.vy * forwardY;
  let lateralSpeed = -car.vx * forwardY + car.vy * forwardX;

  const wantDrift = input.drift && Math.abs(input.steer) > 0.15 && forwardSpeed > 90;
  car.drifting = wantDrift;
  if (wantDrift) {
    car.driftCharge = Math.min(1, car.driftCharge + dt * (0.35 + def.drift / 130));
    car.driftChain += dt;
    car.driftScore += dt * Math.abs(forwardSpeed) * 0.06 * (1 + car.driftChain * 0.15);
    car.tyreWear = Math.min(1, car.tyreWear + dt * 0.022);
  } else if (car.driftCharge > 0.25) {
    car.boostTime = Math.max(car.boostTime, car.driftCharge * 1.1);
    car.driftCharge = 0;
    car.driftChain = 0;
  } else {
    car.driftCharge = Math.max(0, car.driftCharge - dt * 0.8);
    car.driftChain = 0;
  }
  if (car.boostTime > 0) car.boostTime -= dt;
  if (car.scraping) car.tyreWear = Math.min(1, car.tyreWear + dt * 0.05);

  if (input.throttle > 0) forwardSpeed += accelRate * input.throttle * dt;
  if (input.brake > 0) {
    if (forwardSpeed > 8) forwardSpeed -= brakeRate * input.brake * dt;
    else forwardSpeed = Math.max(-70, forwardSpeed - accelRate * 0.55 * input.brake * dt);
  }

  const steerAuthority = 2.35 * (0.6 + def.grip / 160) * (wantDrift ? 1.45 : 1) * tyreGripFactor(car);
  const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 130);
  car.angle += input.steer * steerAuthority * speedFactor * dt * (forwardSpeed < 0 ? -1 : 1);
  car.steerVisual = rotateToward(car.steerVisual, input.steer * 0.5, dt * 6);

  const gripKill = wantDrift ? gripBase * 2.2 : gripBase * 7.5;
  lateralSpeed *= Math.exp(-gripKill * dt);
  if (wantDrift) lateralSpeed += input.steer * forwardSpeed * 0.22 * dt * 4;

  const drag = 0.35 + (surface ? surface.drag / Math.max(1, Math.abs(forwardSpeed)) : 0);
  forwardSpeed -= forwardSpeed * Math.min(0.9, drag * dt);
  if (forwardSpeed > topSpeed) forwardSpeed += (topSpeed - forwardSpeed) * Math.min(1, dt * 2.2);

  const nfX = Math.cos(car.angle), nfY = Math.sin(car.angle);
  car.vx = nfX * forwardSpeed - nfY * lateralSpeed;
  car.vy = nfY * forwardSpeed + nfX * lateralSpeed;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = forwardSpeed;
  car.lateralSpeed = lateralSpeed;
  return car;
}

export function applyWallScrape(car, near, trackHalfWidth) {
  const limit = trackHalfWidth + 10;
  if (Math.abs(near.lateral) <= limit) { car.scraping = false; return false; }
  const sign = Math.sign(near.lateral);
  const push = Math.abs(near.lateral) - limit;
  car.x += Math.sin(near.angle) * sign * push;
  car.y -= Math.cos(near.angle) * sign * push;
  car.vx *= 0.82; car.vy *= 0.82;
  car.speed *= 0.86;
  car.scraping = true;
  return true;
}

export function speedKmh(car) { return Math.round(Math.abs(car.speed) * 0.62); }

export function statBars(def) {
  return [
    ['SPEED', def.topSpeed], ['ACCEL', def.accel], ['GRIP', def.grip],
    ['BRAKE', def.brake], ['DRIFT', def.drift],
  ];
}
