// main.js — TIDELINE GP boot, screens and the race loop.
// Title, car select with stat bars, circuit select, three modes, countdown
// lights, the grand prix itself, results and the championship ladder.
// Rendering is painterly dusk: gradient water, long shadows, lit landmarks.

import {
  makeCircuit, circuitCount, nearestTrackPoint, surfaceAtPoint, pointAtLateral,
  trackProgressAt, brakeBoardPositions, seededRandom, TRACK_WIDTH,
} from './track-geometry.js';
import { carByIndex, carCount, makeCarState, stepCarPhysics, applyWallScrape, statBars, speedKmh } from './car-handling.js';
import { makeRivalDriver, rivalInput, slipstreamFactor, RIVAL_NAMES } from './rival-pack-ai.js';
import {
  makeRaceState, updateCarProgress, awardApexBonus, updateRacePositions,
  gapToLeaderSeconds, formatRaceTime, formatGap,
} from './race-director.js';
import { buildBrakeTrials, makeTrialRun, scoreTrialMoment, trialMedal } from './braking-trials.js';
import {
  drawLapCounter, drawPositionReadout, drawSpeedReadout, drawMinimap, drawApexPopups, drawCentreBanner,
} from './hud-readouts.js';
import {
  makeEffectPool, emitDriftSmoke, emitScrapeSparks, stepEffects, drawSmokeArc,
  drawScrapeSparks, drawBoostFlame, drawSpeedStreaks, fovKickFor,
} from './drift-effects.js';
import {
  makeCupState, awardRacePoints, cupStandings, advanceCupRung, medalForResult,
  saveBestLap, loadBestLaps, loadGhost, saveGhost, ghostPoseAt, CUP_RUNGS, CUP_POINTS,
} from './championship-ladder.js';
import { makeAudioEngine, startAudio, updateEngineSound, playCountdownBeep, playApexChime, playFinishJingle, toggleMute } from './audio-synth.js';
import { makeInputState, attachInput, readDriveInput, consumePress, clearPresses, menuDirection, confirmPressed } from './input-controls.js';
import { parseShotRequest, stageShotScene } from './shot-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;

const input = makeInputState();
attachInput(input, canvas);
const audio = makeAudioEngine();

const game = {
  screen: 'title',
  circuitIndex: 5, // Cape Beacon: the fastest, most memorable shape
  circuit: null,
  carIndex: 2, // Canopy GT: strongest brakes, the apex car
  mode: 'grandprix',
  modeIndex: 0,
  menuCursor: 0,
  player: null, rivals: [], drivers: [], allCars: [],
  race: makeRaceState(3),
  camera: { x: 0, y: 0 },
  countdown: 0, countdownStage: 0,
  effects: makeEffectPool(),
  cup: makeCupState(),
  trials: [], trialIndex: 0, trialRun: null, trialScores: [],
  ghostFrames: [], ghostReplay: null, ghostTimer: 0,
  showResults: false, resultsOrder: [], awardedPoints: [],
  paused: false, timeNow: 0, rng: seededRandom(20261202),
  shotMode: null, frozenShot: false, shotGap: null, banner: null,
  message: '', messageUntil: 0,
  placeGrid: null,
};
game.circuit = makeCircuit(game.circuitIndex);

function allCarsList() { return [game.player, ...game.rivals]; }

game.placeGrid = function placeGridOnStartLine() {
  const circuit = game.circuit;
  const order = allCarsList();
  order.forEach((car, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const s = circuit.length - 40 - row * 52;
    const lateral = col === 0 ? -26 : 26;
    const p = pointAtLateral(circuit, s, lateral);
    car.x = p.x; car.y = p.y; car.angle = p.angle;
    car.vx = 0; car.vy = 0; car.speed = 0; car.boostTime = 0; car.driftCharge = 0;
    car.progress = ((s % circuit.length) + circuit.length) % circuit.length;
    car.totalProgress = -40 - row * 52;
    car.lap = 1; car.lapStart = 0; car.bestLap = Infinity; car.lastLap = 0;
    car.finished = false; car.finishTime = 0; car.nextCheckpoint = 1; car.apexBonuses = 0;
    car.position = i + 1; car.trackIndex = 0; car.lateral = lateral;
  });
  game.camera.x = game.player.x; game.camera.y = game.player.y;
};

function buildField() {
  const playerDef = carByIndex(game.carIndex);
  game.player = makeCarState(playerDef, 0, 0, 0, true);
  game.player.name = 'YOU · ' + playerDef.name;
  game.rivals = [];
  game.drivers = [];
  for (let i = 0; i < 11; i++) {
    const def = carByIndex(game.carIndex + 1 + i);
    const car = makeCarState(def, 0, 0, 0, false);
    car.name = RIVAL_NAMES[i] + ' · ' + def.name;
    game.rivals.push(car);
    game.drivers.push(makeRivalDriver(i));
  }
  game.allCars = allCarsList();
}

function startRace(mode) {
  game.mode = mode;
  game.circuit = makeCircuit(game.circuitIndex);
  buildField();
  game.race = makeRaceState(mode === 'timetrial' ? 3 : 3);
  game.effects = makeEffectPool();
  game.showResults = false;
  game.awardedPoints = [];
  game.ghostFrames = [];
  game.ghostTimer = 0;
  game.ghostReplay = mode === 'timetrial' ? loadGhost(game.circuit.id) : null;
  game.trials = buildBrakeTrials(game.circuit);
  game.trialRun = null;
  if (mode === 'trials') {
    game.trialIndex = 0;
    startTrial(0);
    game.screen = 'race';
    game.countdown = 0;
    game.race.started = true;
    return;
  }
  game.placeGrid();
  if (mode === 'timetrial') {
    game.rivals.forEach((c) => { c.x = 99999; c.y = 99999; c.totalProgress = -99999; });
  }
  game.screen = 'race';
  game.countdown = 3.6;
  game.countdownStage = 0;
  game.race.started = false;
  clearPresses(input);
}

function startTrial(index) {
  const trial = game.trials[index];
  if (!trial) return;
  game.trialRun = makeTrialRun(trial);
  const p = pointAtLateral(game.circuit, trial.startS, 0);
  const car = game.player;
  car.x = p.x; car.y = p.y; car.angle = p.angle;
  car.vx = Math.cos(p.angle) * 120; car.vy = Math.sin(p.angle) * 120; car.speed = 120;
  car.progress = trial.startS; car.totalProgress = trial.startS;
  car.lap = 1; car.finished = false; car.boostTime = 0; car.driftCharge = 0;
  game.rivals.forEach((c) => { c.x = 99999; c.y = 99999; });
  game.camera.x = car.x; game.camera.y = car.y;
  game.race.time = 0;
  showMessage(trial.title + ' — ' + trial.hint, 4.5);
}

function showMessage(text, seconds) {
  game.message = text;
  game.messageUntil = game.timeNow + (seconds || 3);
}

function finishRace() {
  const order = updateRacePositions(allCarsList());
  game.resultsOrder = order;
  game.showResults = true;
  game.race.finished = true;
  if (game.mode === 'grandprix') {
    game.awardedPoints = awardRacePoints(game.cup, order);
    if (isFinite(game.player.bestLap)) saveBestLap(game.circuit.id, game.player.bestLap);
  }
  if (game.mode === 'timetrial' && isFinite(game.player.bestLap)) {
    const improved = saveBestLap(game.circuit.id, game.player.bestLap);
    if (improved) saveGhost(game.circuit.id, game.ghostFrames);
  }
  playFinishJingle(audio);
}

// ---------- rendering helpers ----------

function worldToScreen(x, y) {
  return [x - game.camera.x + W / 2, y - game.camera.y + H / 2];
}

function drawDuskBackdrop() {
  const sky = game.circuit.sky;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, sky[0]); grad.addColorStop(0.55, sky[1]); grad.addColorStop(1, sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // water sheen bands drifting with the camera
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#bfe3ff';
  for (let i = 0; i < 9; i++) {
    const y = ((i * 97 - (game.camera.y * 0.25 % 97)) + H) % H;
    ctx.fillRect(0, y, W, 3);
  }
  ctx.restore();
}

function drawLandAndWater() {
  const circuit = game.circuit;
  // landmass: a fat ribbon under the track in the circuit land colour
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  circuit.samples.forEach((p, i) => {
    const [x, y] = worldToScreen(p.x, p.y);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.strokeStyle = circuit.land;
  ctx.lineWidth = TRACK_WIDTH + 190;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,196,130,0.20)';
  ctx.lineWidth = TRACK_WIDTH + 206;
  ctx.stroke();
  ctx.restore();
  drawLandmarks();
}

function drawLandmarks() {
  const circuit = game.circuit;
  const kind = circuit.landmark;
  const spots = [0.08, 0.3, 0.52, 0.74, 0.92];
  for (const f of spots) {
    const c = trackProgressAt(circuit, circuit.length * f);
    const out = pointAtLateral(circuit, circuit.length * f, TRACK_WIDTH / 2 + 120);
    const [x, y] = worldToScreen(out.x, out.y);
    if (x < -160 || x > W + 160 || y < -160 || y > H + 160) continue;
    ctx.save();
    ctx.translate(x, y);
    // long dusk shadow
    ctx.fillStyle = 'rgba(10,10,26,0.35)';
    ctx.beginPath(); ctx.ellipse(16, 12, 30, 9, 0.5, 0, Math.PI * 2); ctx.fill();
    if (kind === 'lighthouse') {
      ctx.fillStyle = '#f4ead8'; ctx.fillRect(-7, -34, 14, 44);
      ctx.fillStyle = '#e8443a'; ctx.fillRect(-7, -34, 14, 9); ctx.fillRect(-7, -16, 14, 9);
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(0, -38, 6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.2; ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(90, -58); ctx.lineTo(90, -18); ctx.closePath(); ctx.fill();
    } else if (kind === 'caldera') {
      ctx.fillStyle = '#5c3a4a'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a3c'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'cranes') {
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-16, 16); ctx.lineTo(-16, -30); ctx.lineTo(24, -30); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(16, -30); ctx.lineTo(16, -8); ctx.stroke();
      ctx.fillStyle = '#b5523c'; ctx.fillRect(8, -8, 16, 10);
    } else if (kind === 'mangroves') {
      ctx.fillStyle = '#2e6e4a';
      for (const [dx, dy, r] of [[-14, 4, 15], [8, -6, 18], [16, 10, 12]]) {
        ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#57b24a'; ctx.beginPath(); ctx.arc(6, -8, 9, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 'quarry') {
      ctx.fillStyle = '#8a6a4a'; ctx.fillRect(-26, -6, 52, 14);
      ctx.fillStyle = '#a8845c'; ctx.fillRect(-19, -18, 38, 12);
      ctx.fillStyle = '#c4a06e'; ctx.fillRect(-12, -28, 24, 10);
    } else {
      ctx.fillStyle = '#e8dcc8'; ctx.fillRect(-24, -8, 48, 14);
      ctx.fillStyle = '#c9b896'; ctx.fillRect(-17, -18, 34, 10);
    }
    ctx.restore();
    void c;
  }
}

function drawTrackRibbon() {
  const circuit = game.circuit;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = () => {
    ctx.beginPath();
    circuit.samples.forEach((p, i) => {
      const [x, y] = worldToScreen(p.x, p.y);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
  };
  path(); ctx.strokeStyle = '#e8eef7'; ctx.lineWidth = TRACK_WIDTH + 10; ctx.stroke();
  path(); ctx.strokeStyle = '#c23b2e'; ctx.lineWidth = TRACK_WIDTH + 4; ctx.setLineDash([26, 26]); ctx.stroke();
  ctx.setLineDash([]);
  path(); ctx.strokeStyle = '#2b3448'; ctx.lineWidth = TRACK_WIDTH; ctx.stroke();
  path(); ctx.strokeStyle = 'rgba(255,214,165,0.14)'; ctx.lineWidth = TRACK_WIDTH - 22; ctx.stroke();
  // centre dashes
  ctx.strokeStyle = 'rgba(240,244,250,0.5)'; ctx.lineWidth = 3; ctx.setLineDash([18, 22]);
  path(); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}

function drawStartGantry() {
  const circuit = game.circuit;
  const a = pointAtLateral(circuit, 0, -TRACK_WIDTH / 2 - 14);
  const b = pointAtLateral(circuit, 0, TRACK_WIDTH / 2 + 14);
  const [ax, ay] = worldToScreen(a.x, a.y);
  const [bx, by] = worldToScreen(b.x, b.y);
  if (ax < -200 && bx < -200) return;
  // chequered line
  const steps = 8;
  for (let i = 0; i < steps; i++) {
    const x0 = ax + (bx - ax) * (i / steps), y0 = ay + (by - ay) * (i / steps);
    const x1 = ax + (bx - ax) * ((i + 1) / steps), y1 = ay + (by - ay) * ((i + 1) / steps);
    ctx.strokeStyle = i % 2 ? '#f2f2f2' : '#14181f';
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  // gantry posts + banner
  ctx.strokeStyle = '#d9d4c8'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay - 58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 58); ctx.lineTo(bx, by - 58); ctx.stroke();
  const mx = (ax + bx) / 2, my = (ay + by) / 2 - 58;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(Math.atan2(by - ay, bx - ax));
  ctx.fillStyle = '#123a6e'; ctx.fillRect(-86, -17, 172, 30);
  ctx.strokeStyle = '#ffd9a5'; ctx.lineWidth = 2; ctx.strokeRect(-86, -17, 172, 30);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 19px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('FINISH', 0, 5);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawBrakeBoards() {
  const circuit = game.circuit;
  for (const zone of circuit.brakingZones) {
    for (const board of brakeBoardPositions(circuit, zone)) {
      const [x, y] = worldToScreen(board.x, board.y);
      if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(10,10,26,0.35)';
      ctx.beginPath(); ctx.ellipse(7, 6, 17, 6, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4f6fa'; ctx.fillRect(-16, -15, 32, 30);
      ctx.strokeStyle = '#c23b2e'; ctx.lineWidth = 3; ctx.strokeRect(-16, -15, 32, 30);
      ctx.fillStyle = '#14181f'; ctx.font = '800 17px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(board.metres), 0, 7);
      ctx.restore();
    }
    // apex marker: glowing chevron on the racing line
    const apex = pointAtLateral(circuit, zone.apexS, 0);
    const [ax, ay] = worldToScreen(apex.x, apex.y);
    if (ax > -60 && ax < W + 60 && ay > -60 && ay < H + 60) {
      ctx.save();
      ctx.translate(ax, ay); ctx.rotate(apex.angle);
      ctx.strokeStyle = 'rgba(141,255,154,0.9)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(8, 0); ctx.lineTo(-12, 16); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.textAlign = 'left';
}

function drawCarSilhouette(ctx2, car, sx, sy, scale, ghost) {
  const def = car.def;
  ctx2.save();
  ctx2.translate(sx, sy);
  ctx2.rotate(car.angle);
  ctx2.scale(scale || 1, scale || 1);
  if (ghost) ctx2.globalAlpha = 0.42;
  // long shadow
  ctx2.fillStyle = 'rgba(8,10,24,0.4)';
  ctx2.beginPath(); ctx2.ellipse(7, 8, 22, 11, 0, 0, Math.PI * 2); ctx2.fill();
  ctx2.fillStyle = ghost ? '#cfe8ff' : def.color;
  ctx2.strokeStyle = 'rgba(10,12,20,0.55)'; ctx2.lineWidth = 1.6;
  const body = (pts) => {
    ctx2.beginPath();
    pts.forEach(([x, y], i) => { if (i === 0) ctx2.moveTo(x, y); else ctx2.lineTo(x, y); });
    ctx2.closePath(); ctx2.fill(); ctx2.stroke();
  };
  // wheels
  ctx2.fillStyle = '#14181f';
  const wheel = (x, y) => { ctx2.beginPath(); ctx2.arc(x, y, 5.2, 0, Math.PI * 2); ctx2.fill(); };
  if (def.silhouette === 'buggy') { wheel(15, -13); wheel(15, 13); wheel(-14, -13); wheel(-14, 13); }
  else { wheel(13, -11); wheel(13, 11); wheel(-13, -11); wheel(-13, 11); }
  ctx2.fillStyle = ghost ? '#cfe8ff' : def.color;
  if (def.silhouette === 'wedge') body([[24, 0], [6, -10], [-18, -12], [-18, 12], [6, 10]]);
  else if (def.silhouette === 'needle') body([[26, 0], [2, -7], [-20, -8], [-20, 8], [2, 7]]);
  else if (def.silhouette === 'barge') body([[18, -11], [20, 0], [18, 11], [-19, 13], [-19, -13]]);
  else if (def.silhouette === 'hauler') body([[20, -10], [20, 10], [-16, 11], [-16, -11]]);
  else body([[20, -9], [22, 0], [20, 9], [-18, 11], [-18, -11]]);
  // silhouette tell-tales
  ctx2.fillStyle = ghost ? '#eaf6ff' : def.accent;
  if (def.silhouette === 'fin') { ctx2.fillRect(-20, -2.5, 14, 5); ctx2.fillRect(-20, -11, 5, 22); }
  else if (def.silhouette === 'canopy') { ctx2.beginPath(); ctx2.ellipse(1, 0, 11, 7.5, 0, 0, Math.PI * 2); ctx2.fill(); }
  else if (def.silhouette === 'twin') { ctx2.fillRect(-22, -11, 9, 5); ctx2.fillRect(-22, 6, 9, 5); ctx2.beginPath(); ctx2.arc(2, 0, 6, 0, Math.PI * 2); ctx2.fill(); }
  else if (def.silhouette === 'hauler') { ctx2.fillRect(-4, -3, 20, 6); ctx2.fillRect(12, -3, 4, 12); }
  else if (def.silhouette === 'buggy') { ctx2.fillRect(-8, -6, 14, 12); }
  else if (def.silhouette === 'barge') { ctx2.fillRect(-12, -8, 18, 16); }
  else { ctx2.beginPath(); ctx2.ellipse(0, 0, 8, 5.5, 0, 0, Math.PI * 2); ctx2.fill(); }
  // nose stripe
  ctx2.fillStyle = 'rgba(255,255,255,0.85)';
  ctx2.fillRect(14, -2, 8, 4);
  ctx2.restore();
}

function drawCars() {
  const sorted = [...allCarsList()].sort((a, b) => a.y - b.y);
  for (const car of sorted) {
    if (car.x > 90000) continue;
    const [x, y] = worldToScreen(car.x, car.y);
    if (x < -80 || x > W + 80 || y < -80 || y > H + 80) continue;
    drawBoostFlame(ctx, car, game.camera, game.timeNow);
    drawCarSilhouette(ctx, car, x, y, car.isPlayer ? 1.12 : 1, false);
    if (car.isPlayer) {
      ctx.save();
      ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, 27, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffe14d'; ctx.font = '800 13px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('YOU', x, y - 34);
      ctx.restore();
    }
  }
  ctx.textAlign = 'left';
  if (game.mode === 'timetrial' && game.ghostReplay && game.race.started) {
    const pose = ghostPoseAt(game.ghostReplay, game.race.time);
    if (pose) {
      const [x, y] = worldToScreen(pose.x, pose.y);
      drawCarSilhouette(ctx, { def: game.player.def, angle: pose.angle }, x, y, 1, true);
    }
  }
}

function drawStartLights() {
  if (game.countdown <= 0) return;
  const lit = game.countdown > 2.6 ? 1 : game.countdown > 1.7 ? 2 : game.countdown > 0.8 ? 3 : 0;
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 120, 178, 240, 86, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,165,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(W / 2 - 62 + i * 62, 221, 24, 0, Math.PI * 2);
    ctx.fillStyle = game.countdown <= 0.8 ? '#39d353' : (i < lit ? '#e8443a' : '#3a4256');
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

function drawResultsTable() {
  const order = game.resultsOrder.length ? game.resultsOrder : updateRacePositions(allCarsList());
  const cx = W / 2 + 150; // shifted right so the finish crossing stays visible
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,28,0.9)';
  ctx.beginPath(); ctx.roundRect(cx - 330, 118, 660, 452, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,165,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '800 34px Verdana, sans-serif';
  ctx.fillText(game.player.position === 1 ? 'VICTORY — FINISH!' : 'FINISH — P' + game.player.position, cx, 166);
  ctx.fillStyle = '#ffd9a5'; ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillText(game.circuit.name + ' · Best lap ' + formatRaceTime(game.player.bestLap) + ' · Apex bonuses ×' + game.player.apexBonuses + ' · ' + medalForResult(game.player.position, game.player.apexBonuses, game.player.bestLap), cx, 192);
  ctx.textAlign = 'left';
  ctx.font = '700 17px Verdana, sans-serif';
  order.slice(0, 12).forEach((car, i) => {
    const y = 226 + i * 27;
    const pts = game.mode === 'grandprix' ? (CUP_POINTS[i] || 0) : 0;
    ctx.fillStyle = car.isPlayer ? '#ffe14d' : '#e8eef7';
    ctx.fillText((i + 1) + '.', cx - 300, y);
    ctx.fillText(car.name, cx - 262, y);
    ctx.fillText('Best ' + formatRaceTime(car.bestLap), cx + 60, y);
    if (game.mode === 'grandprix') ctx.fillText('+' + pts + ' pts', cx + 220, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfe3ff'; ctx.font = '600 15px Verdana, sans-serif';
  ctx.fillText('ENTER — next cup race · R — rematch · ESC — menu', cx, 548);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawRaceScene() {
  drawDuskBackdrop();
  const kick = game.player ? fovKickFor(game.player) : 0;
  ctx.save();
  if (kick > 0.003 && !game.frozenShot) {
    ctx.translate(W / 2, H / 2); ctx.scale(1 + kick, 1 + kick); ctx.translate(-W / 2, -H / 2);
  }
  drawLandAndWater();
  drawTrackRibbon();
  drawBrakeBoards();
  drawStartGantry();
  drawSmokeArc(ctx, game.effects, game.camera);
  drawCars();
  drawScrapeSparks(ctx, game.effects, game.camera);
  ctx.restore();

  drawSpeedStreaks(ctx, game.player, game.timeNow);

  const order = game.frozenShot && game.shotMode !== 'finish' ? null : updateRacePositions(allCarsList());
  void order;
  const leader = game.resultsOrder[0] || allCarsList().slice().sort((a, b) => b.totalProgress - a.totalProgress)[0];
  const gap = game.shotGap != null ? game.shotGap : gapToLeaderSeconds(game.player, leader);
  if (game.mode !== 'trials') {
    drawLapCounter(ctx, game.player, game.race.totalLaps);
    drawPositionReadout(ctx, game.player, 12, gap, game.race.time);
  } else if (game.trialRun) {
    const t = game.trialRun.trial;
    drawCentreBanner(ctx, t.title.toUpperCase(), t.hint + '  ·  Target ' + Math.round(t.targetSpeed * 0.62) + ' km/h');
  }
  drawSpeedReadout(ctx, game.player);
  drawMinimap(ctx, game.circuit, allCarsList().filter((c) => c.x < 90000), game.player);
  drawApexPopups(ctx, game.race.popups, game.race.time, game.camera);
  drawStartLights();
  if (game.banner) drawCentreBanner(ctx, game.banner.title, game.banner.subtitle, game.banner.topY);
  if (game.showResults) drawResultsTable();
  if (game.message && game.timeNow < game.messageUntil && !game.frozenShot) {
    ctx.save(); ctx.textAlign = 'center';
    ctx.font = '700 19px Verdana, sans-serif'; ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(8,14,28,0.85)';
    ctx.strokeText(game.message, W / 2, 96);
    ctx.fillStyle = '#ffffff'; ctx.fillText(game.message, W / 2, 96);
    ctx.restore(); ctx.textAlign = 'left';
  }
  if (game.paused) drawCentreBanner(ctx, 'PAUSED', 'P — resume · R — restart · ESC — menu');
  // controls footer, small and at the edge
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '600 13px Verdana, sans-serif';
  ctx.fillText('W accelerate · S brake · A/D steer · SPACE drift→boost · Brake at 150/100/50, clip the green apex', 18, H - 10);
}

// ---------- menu screens ----------

function drawTitleScreen() {
  drawDuskBackdrop();
  game.camera.x = Math.cos(game.timeNow * 0.05) * 60;
  game.camera.y = Math.sin(game.timeNow * 0.04) * 40;
  drawLandAndWater();
  drawTrackRibbon();
  drawStartGantry();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 84px Verdana, sans-serif'; ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(8,14,28,0.75)'; ctx.strokeText('TIDELINE GP', W / 2, 190);
  ctx.fillStyle = '#ffffff'; ctx.fillText('TIDELINE GP', W / 2, 190);
  ctx.font = '800 26px Verdana, sans-serif'; ctx.lineWidth = 6;
  ctx.strokeText('BRAKE EARLY. WIN THE APEX.', W / 2, 236);
  ctx.fillStyle = '#ffd9a5'; ctx.fillText('BRAKE EARLY. WIN THE APEX.', W / 2, 236);
  ctx.font = '700 19px Verdana, sans-serif';
  ctx.fillStyle = '#e8eef7';
  ctx.fillText('8 cars · 6 circuits · 12-racer pack · 24 Brake Trials · 8-rung cup', W / 2, 272);
  const items = ['GRAND PRIX — 3 laps vs 11 rivals', 'TIME TRIAL — chase your ghost', 'BRAKE TRIALS — 24 early-brake tests', 'CHOOSE CAR + CIRCUIT'];
  items.forEach((label, i) => {
    const y = 348 + i * 52;
    ctx.fillStyle = i === game.menuCursor ? '#123a6e' : 'rgba(8,14,28,0.66)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 320, y - 32, 640, 44, 10); ctx.fill();
    ctx.strokeStyle = i === game.menuCursor ? '#ffd9a5' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = i === game.menuCursor ? '#ffffff' : '#cfe3ff';
    ctx.font = '700 19px Verdana, sans-serif';
    ctx.fillText(label, W / 2, y - 3);
  });
  ctx.font = '600 15px Verdana, sans-serif'; ctx.fillStyle = '#cfe3ff';
  ctx.fillText('Arrows / WASD + ENTER · Car: ' + carByIndex(game.carIndex).name + ' · Circuit: ' + game.circuit.name + ' · Cup rung ' + Math.min(game.cup.rung + 1, 8) + '/8', W / 2, 600);
  ctx.restore(); ctx.textAlign = 'left';
}

function drawSelectScreen() {
  drawDuskBackdrop();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 40px Verdana, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('CHOOSE YOUR RACER', W / 2, 66);
  ctx.restore(); ctx.textAlign = 'left';
  // car grid
  for (let i = 0; i < carCount(); i++) {
    const def = carByIndex(i);
    const col = i % 4, row = Math.floor(i / 4);
    const x = 70 + col * 300, y = 96 + row * 196;
    ctx.fillStyle = i === game.carIndex ? 'rgba(18,58,110,0.92)' : 'rgba(8,14,28,0.72)';
    ctx.beginPath(); ctx.roundRect(x, y, 272, 178, 12); ctx.fill();
    ctx.strokeStyle = i === game.carIndex ? '#ffd9a5' : 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; ctx.stroke();
    drawCarSilhouette(ctx, { def, angle: -0.25 }, x + 60, y + 52, 1.5, false);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 19px Verdana, sans-serif';
    ctx.fillText(def.name, x + 112, y + 46);
    ctx.fillStyle = '#cfe3ff'; ctx.font = '600 12px Verdana, sans-serif';
    ctx.fillText(def.blurb, x + 112, y + 66);
    statBars(def).forEach(([label, value], j) => {
      const by = y + 92 + j * 16;
      ctx.fillStyle = '#ffd9a5'; ctx.font = '700 11px Verdana, sans-serif';
      ctx.fillText(label, x + 14, by + 4);
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x + 74, by - 5, 150, 9);
      ctx.fillStyle = def.color; ctx.fillRect(x + 74, by - 5, 150 * value / 100, 9);
      ctx.fillStyle = '#ffffff'; ctx.fillText(String(value), x + 232, by + 4);
    });
  }
  // circuit strip with mini shapes
  ctx.fillStyle = '#ffffff'; ctx.font = '800 24px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CIRCUIT — ' + game.circuit.name.toUpperCase() + '  (← → to change)', W / 2, 530);
  ctx.font = '600 15px Verdana, sans-serif'; ctx.fillStyle = '#ffd9a5';
  ctx.fillText(game.circuit.tagline + ' · ' + game.circuit.surface, W / 2, 554);
  ctx.textAlign = 'left';
  for (let i = 0; i < circuitCount(); i++) {
    const c = makeCircuit(i);
    const x = 130 + i * 180, y = 572;
    ctx.fillStyle = i === game.circuitIndex ? 'rgba(18,58,110,0.92)' : 'rgba(8,14,28,0.66)';
    ctx.beginPath(); ctx.roundRect(x - 70, y, 150, 104, 10); ctx.fill();
    ctx.strokeStyle = i === game.circuitIndex ? '#ffd9a5' : 'rgba(255,255,255,0.22)'; ctx.stroke();
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    c.samples.forEach((p) => { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); });
    const sc = Math.min(120 / (maxX - minX), 66 / (maxY - minY));
    ctx.beginPath();
    c.samples.forEach((p, j) => {
      const px = x + 5 + (p.x - (minX + maxX) / 2) * sc, py = y + 42 + (p.y - (minY + maxY) / 2) * sc;
      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath(); ctx.strokeStyle = '#e8eef7'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '700 12px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(c.name, x + 5, y + 92);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#cfe3ff'; ctx.font = '600 15px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('↑↓ choose car · ←→ circuit · ENTER race · ESC back', W / 2, 706);
  ctx.textAlign = 'left';
}

function drawCupScreen() {
  drawDuskBackdrop();
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '800 42px Verdana, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('CHAMPIONSHIP CUP', W / 2, 96);
  ctx.font = '700 18px Verdana, sans-serif'; ctx.fillStyle = '#ffd9a5';
  ctx.fillText(game.cup.finished ? 'Champion: ' + game.cup.champion : 'Rung ' + (game.cup.rung + 1) + '/8 — ' + CUP_RUNGS[game.cup.rung], W / 2, 130);
  ctx.textAlign = 'left';
  const table = cupStandings(game.cup);
  table.slice(0, 12).forEach((row, i) => {
    const y = 190 + i * 34;
    ctx.fillStyle = row.name.startsWith('YOU') ? '#ffe14d' : '#e8eef7';
    ctx.font = '700 20px Verdana, sans-serif';
    ctx.fillText((i + 1) + '. ' + row.name, W / 2 - 280, y);
    ctx.fillText(row.points + ' pts', W / 2 + 190, y);
  });
  const best = loadBestLaps();
  ctx.fillStyle = '#cfe3ff'; ctx.font = '600 15px Verdana, sans-serif'; ctx.textAlign = 'center';
  const bestText = Object.entries(best).map(([k, v]) => k + ' ' + formatRaceTime(v)).join(' · ');
  ctx.fillText(bestText ? 'Best laps: ' + bestText : 'No best laps yet — set one in Time Trial.', W / 2, 640);
  ctx.fillText('ENTER — next race · ESC — title', W / 2, 676);
  ctx.restore(); ctx.textAlign = 'left';
}

// ---------- simulation ----------

function stepRace(dt) {
  if (game.countdown > 0) {
    const prev = game.countdown;
    game.countdown -= dt;
    const stage = game.countdown > 2.6 ? 1 : game.countdown > 1.7 ? 2 : game.countdown > 0.8 ? 3 : 4;
    if (stage !== game.countdownStage) { game.countdownStage = stage; playCountdownBeep(audio, stage === 4); }
    if (prev > 0 && game.countdown <= 0) {
      game.race.started = true;
      game.race.time = 0;
      allCarsList().forEach((c) => { c.lapStart = 0; });
      showMessage('GO! Brake at the boards — 150, 100, 50.', 2.6);
    }
    game.camera.x = game.player.x; game.camera.y = game.player.y;
    return;
  }
  if (!game.race.started || game.paused) return;
  game.race.time += dt;
  const circuit = game.circuit;
  const cars = allCarsList();
  const playerInput = readDriveInput(input);

  for (const car of cars) {
    if (car.x > 90000) continue;
    const near = nearestTrackPoint(circuit, car.x, car.y, car.trackIndex || null);
    car.trackIndex = near.index;
    const surface = surfaceAtPoint(circuit, car.x, car.y, near.index);
    let drive;
    if (car.isPlayer) {
      drive = playerInput;
      car._wasBraking = drive.brake > 0 && car.speed > 60;
      if (drive.brake > 0 && car.speed > 60) car._brakeLatch = game.race.time;
    } else {
      const idx = game.rivals.indexOf(car);
      drive = rivalInput(game.drivers[idx], circuit, car, cars, game.player.totalProgress, dt, game.rng);
      car._wasBraking = drive.brake > 0.2;
      if (drive.brake > 0.2) car._brakeLatch = game.race.time;
    }
    car.slipstream = slipstreamFactor(car, cars);
    if (!car.finished) stepCarPhysics(car, drive, dt, surface);
    else stepCarPhysics(car, { steer: drive.steer, throttle: 0.4, brake: 0, drift: false }, dt, surface);
    const near2 = nearestTrackPoint(circuit, car.x, car.y, car.trackIndex);
    applyWallScrape(car, near2, TRACK_WIDTH / 2);
    const event = updateCarProgress(car, near2, circuit, game.race);
    if (event === 'lap' && car.isPlayer) {
      if (car.finished) showMessage('FINISH! ' + formatRaceTime(car.finishTime), 4);
      else showMessage('LAP ' + car.lap + '/' + game.race.totalLaps + ' — last ' + formatRaceTime(car.lastLap), 2.4);
    }
    const brakedRecently = game.race.time - (car._brakeLatch || -99) < 1.1;
    if (brakedRecently) {
      const bonus = awardApexBonus(car, circuit, near2, true, game.race);
      if (bonus && car.isPlayer) playApexChime(audio);
    }
    emitDriftSmoke(game.effects, car, dt);
    emitScrapeSparks(game.effects, car);
  }
  stepEffects(game.effects, dt);
  updateRacePositions(cars);

  // ghost recording at 10 Hz
  game.ghostTimer += dt;
  if (game.mode === 'timetrial' && game.ghostTimer >= 0.1) {
    game.ghostTimer = 0;
    game.ghostFrames.push([Math.round(game.player.x), Math.round(game.player.y), Math.round(game.player.angle * 100) / 100]);
    if (game.ghostFrames.length > 3600) game.ghostFrames.shift();
  }

  if (game.mode === 'trials' && game.trialRun && !game.trialRun.done) {
    scoreTrialMoment(game.trialRun, game.player, circuit);
    if (game.trialRun.done) {
      game.trialScores[game.trialIndex] = game.trialRun.score;
      showMessage(game.trialRun.verdict + ' · Score ' + Math.round(game.trialRun.score) + ' (' + trialMedal(game.trialRun.score) + ') — ENTER for next trial', 6);
    }
  }

  // camera: follow with lookahead
  const look = 0.55;
  const tx = game.player.x + game.player.vx * look * 0.35;
  const ty = game.player.y + game.player.vy * look * 0.35;
  game.camera.x += (tx - game.camera.x) * Math.min(1, dt * 5);
  game.camera.y += (ty - game.camera.y) * Math.min(1, dt * 5);

  updateEngineSound(audio, game.player, true);

  if (game.mode !== 'trials' && game.player.finished && !game.showResults) {
    finishRace();
  }
  if (game.mode !== 'trials' && !game.showResults) {
    const allDone = cars.filter((c) => c.x < 90000).every((c) => c.finished);
    if (allDone) finishRace();
  }
}

// ---------- input / screens flow ----------

function handleKeys() {
  if (consumePress(input, 'm')) { startAudio(audio); toggleMute(audio); }
  if (game.screen === 'title') {
    const dir = menuDirection(input);
    if (dir === 2 || dir === 1) game.menuCursor = (game.menuCursor + 1) % 4;
    if (dir === -2 || dir === -1) game.menuCursor = (game.menuCursor + 3) % 4;
    if (confirmPressed(input)) {
      startAudio(audio);
      if (game.menuCursor === 0) startRace('grandprix');
      else if (game.menuCursor === 1) startRace('timetrial');
      else if (game.menuCursor === 2) startRace('trials');
      else game.screen = 'select';
    }
  } else if (game.screen === 'select') {
    const dir = menuDirection(input);
    if (dir === 1) { game.circuitIndex = (game.circuitIndex + 1) % circuitCount(); game.circuit = makeCircuit(game.circuitIndex); }
    if (dir === -1) { game.circuitIndex = (game.circuitIndex + circuitCount() - 1) % circuitCount(); game.circuit = makeCircuit(game.circuitIndex); }
    if (dir === 2) game.carIndex = (game.carIndex + 1) % carCount();
    if (dir === -2) game.carIndex = (game.carIndex + carCount() - 1) % carCount();
    if (confirmPressed(input)) { startAudio(audio); startRace('grandprix'); }
    if (consumePress(input, 'escape')) game.screen = 'title';
  } else if (game.screen === 'cup') {
    if (confirmPressed(input)) {
      if (game.cup.finished) { game.cup = makeCupState(); game.screen = 'title'; }
      else startRace('grandprix');
    }
    if (consumePress(input, 'escape')) game.screen = 'title';
  } else if (game.screen === 'race') {
    if (consumePress(input, 'p')) game.paused = !game.paused;
    if (consumePress(input, 'r')) startRace(game.mode);
    if (consumePress(input, 'escape')) { game.screen = 'title'; game.paused = false; }
    if (game.mode === 'trials' && game.trialRun && game.trialRun.done && confirmPressed(input)) {
      game.trialIndex += 1;
      if (game.trialIndex >= game.trials.length) {
        const total = game.trialScores.reduce((a, b) => a + (b || 0), 0);
        showMessage('All 24 Brake Trials done — total ' + Math.round(total) + '/2400. ESC for menu.', 8);
        game.screen = 'title';
      } else startTrial(game.trialIndex);
    }
    if (game.showResults && confirmPressed(input)) {
      if (game.mode === 'grandprix') {
        advanceCupRung(game.cup);
        game.circuitIndex = (game.circuitIndex + 1) % circuitCount();
        game.screen = 'cup';
      } else startRace(game.mode);
    }
  }
  clearPresses(input);
}

// ---------- boot + loop ----------

buildField();
game.placeGrid();

const shotRequest = parseShotRequest(window.location.search);
if (shotRequest) {
  game.circuitIndex = 5;
  game.circuit = makeCircuit(5);
  game.carIndex = 2;
  buildField();
  game.race = makeRaceState(3);
  game.effects = makeEffectPool();
  stageShotScene(game, shotRequest);
  if (shotRequest.shot === 'finish') {
    game.awardedPoints = awardRacePoints(makeCupState(), game.resultsOrder);
  }
  drawRaceScene();
  window.__tidelineReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.timeNow += dt;
    handleKeys();
    if (game.screen === 'race') { stepRace(dt); drawRaceScene(); }
    else if (game.screen === 'select') drawSelectScreen();
    else if (game.screen === 'cup') drawCupScreen();
    else drawTitleScreen();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

export { game, speedKmh, formatGap };
