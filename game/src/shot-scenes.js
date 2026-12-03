// shot-scenes.js — deterministic staged scenes for the entry screenshots.
// Cover: the whole rainy Causeway in one frame, pack fighting mid-race.
// Garage: twelve silhouettes and nine circuit shapes. Drift: a zoomed
// full-lock slide on the Salt Spiral at dawn. Finish: night victory at
// the Lantern Market with the full 16-car results table.

import { pointAtLateral } from './track-geometry.js';

export function parseShotRequest(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (!shot) return null;
  return { shot, seed: parseInt(params.get('seed') || '1', 10) || 1 };
}

function placeOnTrack(car, circuit, s, lateral, speed) {
  const p = pointAtLateral(circuit, s, lateral);
  car.x = p.x; car.y = p.y; car.angle = p.angle;
  car.vx = Math.cos(p.angle) * speed; car.vy = Math.sin(p.angle) * speed;
  car.speed = speed; car.progress = ((s % circuit.length) + circuit.length) % circuit.length;
  car.totalProgress = car.progress;
  car.lateral = lateral;
}

function spreadField(game, baseS, playerPosition, lap) {
  const circuit = game.circuit;
  const gaps = [0, 64, 128, 198, 272, 352, 436, 526, 622, 724, 832, 946, 1066, 1192, 1324, 1462];
  const cars = [game.player, ...game.rivals];
  const order = cars.slice();
  // player sits at playerPosition; rivals fill the rest by gap order
  const rivalsByGap = game.rivals.slice();
  let ri = 0;
  order.forEach((car, idx) => {
    const pos = idx + 1;
    const gap = gaps[idx] || idx * 60;
    const s = baseS - gap;
    const lat = ((idx * 37) % 3 - 1) * 24;
    placeOnTrack(car, circuit, s, lat, 300 - idx * 2);
    car.lap = lap;
    car.position = pos;
    car.totalProgress = circuit.length * (lap - 1) + ((s % circuit.length) + circuit.length) % circuit.length + (s < 0 ? -circuit.length : 0);
    car.lastLap = 58.2 + idx * 0.4;
    car.bestLap = 57.9 + idx * 0.35;
    car.sectorTimes = [18.4 + idx * 0.1, 19.8, 19.6];
    car.bestSectors = [18.2, 19.5, 19.3];
    car.sector = 1;
    void rivalsByGap; void ri;
  });
  // move player to requested position by swapping progress with that slot
  const target = order[playerPosition - 1];
  if (target && target !== game.player) {
    const tmp = { x: game.player.x, y: game.player.y, angle: game.player.angle, totalProgress: game.player.totalProgress, progress: game.player.progress };
    game.player.x = target.x; game.player.y = target.y; game.player.angle = target.angle;
    game.player.totalProgress = target.totalProgress; game.player.progress = target.progress;
    target.x = tmp.x; target.y = tmp.y; target.angle = tmp.angle;
    target.totalProgress = tmp.totalProgress; target.progress = tmp.progress;
    game.player.position = playerPosition;
    target.position = 1;
  }
}

export function stageCoverScene(game) {
  const circuit = game.circuit;
  const baseS = circuit.length - 320;
  spreadField(game, baseS, 4, 2);
  const player = game.player;
  player.driftCharge = 0.42;
  player.tyreWear = 0.3;
  player.apexBonuses = 3;
  player.slipstream = 0.6;
  game.race.time = 96.4;
  game.race.popups = [{ text: 'APEX +0.3s', t: 96.15, x: player.x, y: player.y }];
  game.shotGap = 0.42;
  game.banner = null;
  game.viewFocus = null; game.viewZoom = 1;
}

export function stageGarageScene(game) {
  game.screen = 'select';
  game.carIndex = 2;
  game.viewFocus = null; game.viewZoom = 1;
}

export function stageDriftScene(game) {
  const circuit = game.circuit;
  const zone = circuit.brakingZones[1] || circuit.brakingZones[0] || { apexS: circuit.length * 0.35 };
  const baseS = zone.apexS - 26;
  const player = game.player;
  placeOnTrack(player, circuit, baseS, 8, 268);
  player.angle += 0.52;
  player.drifting = true; player.driftCharge = 0.86; player.boostTime = 0;
  player.scraping = true; player.lap = 2; player.position = 3;
  player.totalProgress = circuit.length + baseS;
  player.lastLap = 59.1; player.bestLap = 58.4;
  player.sectorTimes = [18.9, 20.1, 0]; player.bestSectors = [18.6, 19.9, 19.4]; player.sector = 1;
  player.tyreWear = 0.45; player.apexBonuses = 2;
  game.rivals.forEach((car, i) => {
    placeOnTrack(car, circuit, baseS + 110 + i * 96, (i % 3 - 1) * 24, 252 - i * 3);
    car.lap = 2; car.position = i < 2 ? i + 1 : i + 2;
    car.totalProgress = circuit.length + baseS + 110 + i * 96;
    car.lastLap = 58.8 + i * 0.3; car.bestLap = 58.2 + i * 0.3;
  });
  for (let i = 0; i < 56; i++) {
    const back = i * 6.5;
    const curve = Math.sin(i * 0.09) * 46 + i * 0.9;
    const px = -Math.sin(player.angle), py = Math.cos(player.angle);
    game.effects.smoke.push({
      x: player.x - Math.cos(player.angle) * back + px * curve + Math.sin(i * 1.7) * 7,
      y: player.y - Math.sin(player.angle) * back + py * curve + Math.cos(i * 1.3) * 7,
      vx: 0, vy: 0, life: i * 0.011, maxLife: 1.15, size: 8 + i * 0.6,
    });
    game.effects.marks.push({
      x: player.x - Math.cos(player.angle) * back * 0.8 + px * curve * 0.5,
      y: player.y - Math.sin(player.angle) * back * 0.8 + py * curve * 0.5,
      life: i * 0.02, maxLife: 6,
    });
  }
  for (let i = 0; i < 40; i++) {
    game.effects.sparks.push({
      x: player.x + Math.cos(player.angle) * 16 - i * 3.1 + Math.sin(i * 2.3) * 6,
      y: player.y + Math.sin(player.angle) * 16 + Math.cos(i * 1.9) * 9,
      vx: -90 - i * 4, vy: 55 - i * 2.5, life: i * 0.006, maxLife: 0.55,
    });
  }
  game.race.time = 118.7;
  game.shotGap = 0.87;
  game.viewFocus = { x: player.x, y: player.y };
  game.viewZoom = 2.1;
}

export function stageFinishScene(game) {
  const circuit = game.circuit;
  const player = game.player;
  placeOnTrack(player, circuit, 70, -8, 292);
  player.lap = 3; player.position = 1; player.finished = true; player.finishTime = 178.4;
  player.bestLap = 57.9; player.lastLap = 59.2; player.apexBonuses = 5;
  player.sectorTimes = [18.2, 19.5, 19.3]; player.bestSectors = [18.2, 19.5, 19.3]; player.sector = 2;
  player.totalProgress = circuit.length * 3 + 26;
  game.rivals.forEach((car, i) => {
    const back = 64 + i * 44;
    placeOnTrack(car, circuit, -back, (i % 3 - 1) * 24, 284 - i * 3);
    car.lap = 3; car.position = i + 2;
    car.totalProgress = circuit.length * 3 - back;
    car.bestLap = 58.6 + i * 0.55;
    car.lastLap = 59.4 + i * 0.5;
  });
  game.race.time = 178.4;
  game.race.finished = true;
  game.showResults = true;
  game.resultsOrder = [player, ...game.rivals];
  game.viewFocus = null; game.viewZoom = 1;
}

export function stageShotScene(game, request, helpers) {
  game.shotMode = request.shot;
  game.screen = 'race';
  game.mode = 'grandprix';
  if (request.shot === 'cover') {
    game.circuitIndex = 1; // Causeway Nine, rain
    game.circuit = helpers.makeCircuit(1);
    game.carIndex = 2;
    helpers.buildField();
    game.race.started = true;
    stageCoverScene(game);
  } else if (request.shot === 'garage') {
    game.circuitIndex = 1;
    game.circuit = helpers.makeCircuit(1);
    game.carIndex = 2;
    helpers.buildField();
    stageGarageScene(game);
  } else if (request.shot === 'drift') {
    game.circuitIndex = 2; // Salt Spiral, dawn
    game.circuit = helpers.makeCircuit(2);
    game.carIndex = 1; // Finback, the drifter
    helpers.buildField();
    game.race.started = true;
    stageDriftScene(game);
  } else if (request.shot === 'finish') {
    game.circuitIndex = 6; // Lantern Market, night
    game.circuit = helpers.makeCircuit(6);
    game.carIndex = 11; // Lantern Racer
    helpers.buildField();
    game.race.started = true;
    stageFinishScene(game);
    game.awardedPoints = helpers.awardRacePoints(helpers.makeCupState(), game.resultsOrder);
  }
  helpers.refreshView();
  game.frozenShot = true;
}
