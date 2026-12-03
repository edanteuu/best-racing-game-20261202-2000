// shot-scenes.js — deterministic staged scenes for the entry screenshots.
// Cover: a zoomed noon battle at the Gantry Hairpin, six cars nose-to-tail
// with name tags, drift smoke, brake discs and the finish gantry ahead.
// Start: the full 16-car grid under three red lights. Garage: twelve
// silhouettes and twelve circuit shapes. Finish: the player crosses the
// line under the gantry with a compact top-5 strip and the pack behind.

import { pointAtLateral, trackProgressAt } from './track-geometry.js';
import { GAP_REFERENCE_SPEED } from './hud-readouts.js';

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

function finalHairpinZone(circuit) {
  let best = circuit.brakingZones[0] || { apexS: circuit.length - 320, number: 6, name: 'Gantry Hairpin' };
  for (const zone of circuit.brakingZones) {
    if (zone.apexS > best.apexS) best = zone;
  }
  return best;
}

function stageBattleField(game, leaderS, lap, playerPosition) {
  const circuit = game.circuit;
  // Standings gaps: the whole 16-car field inside 2.4s, carried by
  // totalProgress so the tower reads +0.18s steps. The cars themselves
  // sit in a clean two-lane pack with 76-96 units between consecutive
  // cars (a car body is ~84 units long), so no bodies intersect even
  // where the hairpin compresses the field; P14 holds the south lane
  // with P13 so the buggy clears the Gantry Bend boards, and P16 is
  // staged far enough back to sit off-frame on the north leg.
  const gapSeconds = [0, 0.18, 0.36, 0.54, 0.71, 0.89, 1.06, 1.22, 1.38, 1.53, 1.68, 1.82, 1.96, 2.1, 2.25, 2.4];
  const physicalSteps = [84, 84, 84, 84, 84, 84, 84, 76, 84, 84, 84, 84, 84, 84, 388];
  const laterals = [-28, 28, -28, 28, -28, 28, -28, 28, -28, 28, -28, 28, -28, -28, 28, -28];
  const slotS = [leaderS];
  for (let i = 1; i < 16; i++) slotS.push(slotS[i - 1] - physicalSteps[i - 1]);
  const rivalsInOrder = game.rivals.slice();
  for (let idx = 0; idx < 16; idx++) {
    const pos = idx + 1;
    const occupant = pos === playerPosition ? game.player : rivalsInOrder.shift();
    const speed = pos === playerPosition ? 339 : 336 - idx * 2;
    placeOnTrack(occupant, circuit, slotS[idx], laterals[idx], speed);
    occupant.lap = lap;
    occupant.position = pos;
    occupant.totalProgress = circuit.length * (lap - 1) + leaderS - gapSeconds[idx] * GAP_REFERENCE_SPEED;
    occupant.lastLap = 57.6 + idx * 0.18;
    occupant.bestLap = 57.2 + idx * 0.15;
    occupant.sectorTimes = [18.4, 19.8, 19.6];
    occupant.bestSectors = [18.2, 19.5, 19.3];
    occupant.sector = 2;
  }
}

function addDriftSmokeArc(game, circuit, s, lateral) {
  // Smoke trails behind the player along the road, the rear stepping
  // out toward the outside kerb; puffs stay modest so the arc reads
  // as a clean ribbon behind the car instead of a blob over the pack.
  for (let i = 0; i < 27; i++) {
    const back = 8 + i * 4.2;
    const lat = lateral - i * 0.55 + Math.sin(i * 0.7) * 2.5;
    const p = pointAtLateral(circuit, s - back, lat);
    game.effects.smoke.push({
      x: p.x, y: p.y, vx: 0, vy: 0,
      life: i * 0.016, maxLife: 1.0, size: 5.5 + i * 0.32,
    });
    if (i % 2 === 0) {
      const m = pointAtLateral(circuit, s - back * 0.9, lateral - 6);
      game.effects.marks.push({ x: m.x, y: m.y, life: i * 0.02, maxLife: 6 });
    }
  }
  // Scrape sparks burst from the front-outside corner at the kerb and
  // stream backward along the tangent.
  const origin = pointAtLateral(circuit, s + 14, lateral - 22);
  const a = origin.angle;
  for (let i = 0; i < 20; i++) {
    const backSpeed = 110 + i * 7;
    game.effects.sparks.push({
      x: origin.x + Math.sin(i * 2.1) * 4,
      y: origin.y + Math.cos(i * 1.7) * 4,
      vx: -Math.cos(a) * backSpeed + Math.sin(a) * 30 + Math.sin(i * 2.3) * 18,
      vy: -Math.sin(a) * backSpeed - Math.cos(a) * 30 + Math.cos(i * 1.9) * 18,
      life: i * 0.008, maxLife: 0.5,
    });
  }
}

export function stageCoverScene(game) {
  const circuit = game.circuit;
  const hairpin = finalHairpinZone(circuit);
  const leaderS = hairpin.apexS + 194;
  stageBattleField(game, leaderS, 2, 3);
  const player = game.player;
  const playerS = leaderS - 168;
  player.angle += 0.31; // ~18 degrees of slip, mid-drift at the apex
  player.drifting = true;
  player.scraping = true;
  player.driftCharge = 0.86;
  player.boostTime = 0;
  player.tyreWear = 0.32;
  player.apexBonuses = 4;
  player.slipstream = 0.6;
  addDriftSmokeArc(game, circuit, playerS, -28);
  game.race.time = 96.4;
  // The APEX popup anchors on the infield north of the pack so its
  // text floats clear above the cars and name tags.
  const popupAnchor = pointAtLateral(circuit, playerS + 30, 95);
  game.race.popups = [{ text: 'APEX +0.3s', t: 96.25, x: popupAnchor.x, y: popupAnchor.y }];
  game.race.brakeBanner = { text: 'BRAKED AT 100 → APEX +0.3s · BOOST BANKED', t: 96.2, board: 100 };
  game.shotGap = 0.36;
  game.banner = null;
  // Frame the whole battle: gantry at the left edge, the pack and the
  // hairpin 150/100/50 discs clear of the right-hand panels.
  const anchor = trackProgressAt(circuit, hairpin.apexS - 640);
  game.viewFocus = { x: anchor.x - 503.5, y: anchor.y + 16.5 };
  game.viewZoom = 1.516;
}

export function stageStartScene(game) {
  const circuit = game.circuit;
  const cars = [game.player, ...game.rivals];
  cars.forEach((car, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    // Rows sit 140 units apart in lanes 62 units wide so no bodies
    // touch even where the grid wraps the hairpin exit curve; the
    // standings gaps keep the tighter 96-unit grid measure.
    const s = circuit.length - 46 - row * 140 - col * 10;
    placeOnTrack(car, circuit, s, col === 0 ? -31 : 31, 0);
    car.vx = 0; car.vy = 0; car.speed = 0;
    car.lap = 1;
    car.position = i + 1;
    car.totalProgress = -46 - row * 96 - col * 12;
    car.lastLap = 0; car.bestLap = Infinity;
    car.sectorTimes = [0, 0, 0];
    car.bestSectors = [Infinity, Infinity, Infinity];
    car.sector = 0;
    car.apexBonuses = 0;
    car.tyreWear = 0;
  });
  // Player starts fifth: swap grid slots with the car placed there.
  const slotFive = cars[4];
  if (slotFive && slotFive !== game.player) {
    const keep = { x: game.player.x, y: game.player.y, angle: game.player.angle, progress: game.player.progress, totalProgress: game.player.totalProgress, lateral: game.player.lateral };
    game.player.x = slotFive.x; game.player.y = slotFive.y; game.player.angle = slotFive.angle;
    game.player.progress = slotFive.progress; game.player.totalProgress = slotFive.totalProgress; game.player.lateral = slotFive.lateral;
    slotFive.x = keep.x; slotFive.y = keep.y; slotFive.angle = keep.angle;
    slotFive.progress = keep.progress; slotFive.totalProgress = keep.totalProgress; slotFive.lateral = keep.lateral;
    game.player.position = 5;
    slotFive.position = 1;
  }
  game.race.time = 0;
  game.race.started = false;
  game.countdown = 1.2;
  game.countdownStage = 3;
  game.shotGap = 0.58;
  game.banner = { title: 'ROUND 7 · ' + circuit.name.toUpperCase() + ' · 3 LAPS', subtitle: null, topY: 104, size: 25 };
  const anchor = trackProgressAt(circuit, circuit.length - 430);
  game.viewFocus = { x: anchor.x + 154.6, y: anchor.y - 12.4 };
  game.viewZoom = 1.61;
}

export function stageGarageScene(game) {
  game.screen = 'select';
  game.carIndex = 2;
  game.viewFocus = null; game.viewZoom = 1;
}

export function stageFinishScene(game) {
  const circuit = game.circuit;
  const player = game.player;
  // The player has just crossed under the gantry; the first eight
  // rivals stream in behind in clean two-lane spacing while the rest
  // of the field is still on the north leg, off-frame. Standings gaps
  // ride on totalProgress, so the tower and results strip keep their
  // +0.42s steps.
  placeOnTrack(player, circuit, 22, -6, 318);
  player.lap = 3; player.position = 1; player.finished = true; player.finishTime = 176.8;
  player.bestLap = 57.2; player.lastLap = 58.1; player.apexBonuses = 6;
  player.sectorTimes = [18.2, 19.5, 19.3]; player.bestSectors = [18.2, 19.5, 19.3]; player.sector = 2;
  player.tyreWear = 0.48;
  player.totalProgress = circuit.length * 3 + 22;
  const backGaps = [0.42, 0.9, 1.35, 1.8, 2.2, 2.6, 3.0, 3.4, 3.8, 4.2, 4.6, 5.0, 5.4, 5.8, 6.2];
  const physicalBacks = [95, 215, 335, 455, 575, 695, 815, 935, 1900, 2050, 2200, 2350, 2500, 2650, 2800];
  game.rivals.forEach((car, i) => {
    placeOnTrack(car, circuit, 22 - physicalBacks[i], i % 2 === 0 ? -24 : 18, 310 - i * 3);
    car.lap = 3; car.position = i + 2;
    car.totalProgress = circuit.length * 3 + 22 - backGaps[i] * GAP_REFERENCE_SPEED;
    car.bestLap = 57.8 + i * 0.4;
    car.lastLap = 58.4 + i * 0.35;
    car.finished = false;
    car.finishTime = 0;
  });
  game.race.time = 176.8;
  game.race.finished = true;
  game.showResults = true;
  game.compactResults = true;
  game.finishFlag = true;
  game.photoFinish = false;
  game.resultsOrder = [player, ...game.rivals];
  game.shotGap = 0;
  // Centre on the finish straight with the hairpin and grandstands
  // filling the frame; only the hairpin brake discs are prominent.
  const anchor = trackProgressAt(circuit, 150);
  game.viewFocus = { x: anchor.x + 466.4, y: anchor.y + 267.3 };
  game.viewZoom = 1.705;
}

export function stageShotScene(game, request, helpers) {
  game.shotMode = request.shot;
  game.screen = 'race';
  game.mode = 'grandprix';
  if (request.shot === 'cover') {
    game.circuitIndex = 9; // Gantry Dunes, noon
    game.circuit = helpers.makeCircuit(9);
    game.carIndex = 2; // Canopy GT, the apex car
    helpers.buildField();
    game.race.started = true;
    stageCoverScene(game);
  } else if (request.shot === 'start') {
    game.circuitIndex = 9;
    game.circuit = helpers.makeCircuit(9);
    game.carIndex = 2;
    helpers.buildField();
    stageStartScene(game);
  } else if (request.shot === 'garage') {
    game.circuitIndex = 9;
    game.circuit = helpers.makeCircuit(9);
    game.carIndex = 2;
    helpers.buildField();
    stageGarageScene(game);
  } else if (request.shot === 'finish') {
    game.circuitIndex = 9;
    game.circuit = helpers.makeCircuit(9);
    game.carIndex = 2;
    helpers.buildField();
    game.race.started = true;
    stageFinishScene(game);
    game.awardedPoints = helpers.awardRacePoints(helpers.makeCupState(), game.resultsOrder);
  }
  helpers.refreshView();
  game.frozenShot = true;
}
