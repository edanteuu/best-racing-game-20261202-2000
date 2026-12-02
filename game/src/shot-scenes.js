// shot-scenes.js — deterministic staged scenes for the entry screenshots.
// Each scene freezes a real race moment: the pack mid-corner with the
// gantry ahead, the start grid under lights, a full-lock drift, and the
// finish crossing with the results table. Seeded, so renders repeat.

import { pointAtLateral, trackProgressAt } from './track-geometry.js';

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

export function stageCoverScene(game) {
  const circuit = game.circuit;
  // Sit just before the finish so the gantry, brake boards and the pack
  // share one frame: LAP 2/3, POS 4/12, close rivals either side.
  const baseS = circuit.length - 400;
  const player = game.player;
  placeOnTrack(player, circuit, baseS, -14, 301);
  player.lap = 2; player.position = 4; player.driftCharge = 0.42;
  player.totalProgress = circuit.length + baseS;
  const offsets = [
    { ds: 64, lat: 18, speed: 306 }, { ds: 38, lat: -30, speed: 298 },
    { ds: -30, lat: 24, speed: 312 }, { ds: -58, lat: -22, speed: 295 },
    { ds: 120, lat: 4, speed: 290 }, { ds: -130, lat: 8, speed: 288 },
    { ds: 210, lat: -10, speed: 285 }, { ds: -220, lat: 16, speed: 282 },
    { ds: 320, lat: 12, speed: 280 }, { ds: -330, lat: -6, speed: 278 },
    { ds: -450, lat: -18, speed: 276 },
  ];
  game.rivals.forEach((car, i) => {
    const o = offsets[i % offsets.length];
    placeOnTrack(car, circuit, baseS + o.ds, o.lat, o.speed);
    car.lap = 2;
    car.totalProgress = circuit.length + baseS + o.ds;
  });
  game.race.time = 96.4;
  game.race.popups = [{ text: 'APEX +0.3s', t: 96.1, x: player.x, y: player.y }];
  game.shotGap = 0.42;
  game.banner = null;
  game.camera.x = player.x + Math.cos(player.angle) * 8;
  game.camera.y = player.y + Math.sin(player.angle) * 8;
}

export function stageStartScene(game) {
  const circuit = game.circuit;
  game.placeGrid();
  game.countdown = 2.1; // two red lights lit, third about to join
  game.race.time = 0;
  game.banner = { title: circuit.name.toUpperCase(), subtitle: 'GRAND PRIX · 3 LAPS · 12 RACERS', topY: 84 };
  const p = trackProgressAt(circuit, circuit.length - 5);
  game.camera.x = p.x; game.camera.y = p.y;
}

export function stageDriftScene(game) {
  const circuit = game.circuit;
  const zone = circuit.brakingZones[0] || { apexS: circuit.length * 0.35 };
  const baseS = zone.apexS - 30;
  const player = game.player;
  placeOnTrack(player, circuit, baseS, 10, 268);
  player.angle += 0.52; // full-lock slide across the apex
  player.drifting = true; player.driftCharge = 0.86; player.boostTime = 0;
  player.scraping = true; player.lap = 1; player.position = 3;
  player.totalProgress = baseS;
  game.rivals.forEach((car, i) => {
    placeOnTrack(car, circuit, baseS + 90 + i * 55, (i % 3 - 1) * 26, 250 - i * 4);
    car.lap = 1; car.totalProgress = baseS + 90 + i * 55;
  });
  // Pre-fill a fat smoke arc curving behind the sliding car.
  for (let i = 0; i < 52; i++) {
    const back = i * 6.5;
    const curve = Math.sin(i * 0.09) * 46 + i * 0.9;
    const px = -Math.sin(player.angle), py = Math.cos(player.angle);
    game.effects.smoke.push({
      x: player.x - Math.cos(player.angle) * back + px * curve + Math.sin(i * 1.7) * 7,
      y: player.y - Math.sin(player.angle) * back + py * curve + Math.cos(i * 1.3) * 7,
      vx: 0, vy: 0, life: i * 0.011, maxLife: 1.15, size: 8 + i * 0.6,
    });
  }
  for (let i = 0; i < 40; i++) {
    game.effects.sparks.push({
      x: player.x + Math.cos(player.angle) * 16 - i * 3.1 + Math.sin(i * 2.3) * 6,
      y: player.y + Math.sin(player.angle) * 16 + Math.cos(i * 1.9) * 9,
      vx: -90 - i * 4, vy: 55 - i * 2.5, life: i * 0.006, maxLife: 0.55,
    });
  }
  game.race.time = 41.2;
  game.shotGap = 0.87;
  game.camera.x = player.x + Math.cos(player.angle) * 40;
  game.camera.y = player.y + Math.sin(player.angle) * 40;
}

export function stageFinishScene(game) {
  const circuit = game.circuit;
  const player = game.player;
  placeOnTrack(player, circuit, 165, -8, 292);
  player.lap = 3; player.position = 1; player.finished = true; player.finishTime = 178.4;
  player.bestLap = 57.9; player.lastLap = 59.2; player.apexBonuses = 5;
  player.totalProgress = circuit.length * 3 + 26;
  game.rivals.forEach((car, i) => {
    const back = 70 + i * 46;
    placeOnTrack(car, circuit, -back, (i % 3 - 1) * 24, 284 - i * 3);
    car.lap = 3; car.position = i + 2;
    car.totalProgress = circuit.length * 3 - back;
    car.bestLap = 58.6 + i * 0.7;
  });
  game.race.time = 178.4;
  game.race.finished = true;
  game.showResults = true;
  game.resultsOrder = [player, ...game.rivals];
  // Frame the crossing car on the left third; results panel sits right.
  game.camera.x = player.x + 300;
  game.camera.y = player.y + 40;
}

export function stageShotScene(game, request) {
  game.shotMode = request.shot;
  game.screen = 'race';
  game.race.started = request.shot !== 'start';
  if (request.shot === 'cover') stageCoverScene(game);
  else if (request.shot === 'start') stageStartScene(game);
  else if (request.shot === 'drift') stageDriftScene(game);
  else if (request.shot === 'finish') stageFinishScene(game);
  game.frozenShot = true;
}
