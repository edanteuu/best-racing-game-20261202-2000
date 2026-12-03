// main.js — TIDELINE GP boot, screens and the race loop.
// Twelve cars, twelve circuits, 72 named corners, sixteen-racer packs,
// six modes: Grand Prix, Sprint photo-finish, Time Trial ghost, 48 Brake
// Trials, Elimination and Drift Attack. A battle camera can zoom to the
// fight while the minimap keeps the whole circuit shape on screen; the
// timing bar, gap standings, corner callouts and rival intel keep the
// race legible without covering the road.

import {
  makeCircuit, circuitCount, nearestTrackPoint, surfaceAtPoint, pointAtLateral,
  trackProgressAt, brakeBoardPositions, seededRandom, sectorAtProgress, TRACK_WIDTH,
} from './track-geometry.js';
import { carByIndex, carCount, makeCarState, stepCarPhysics, applyWallScrape, speedKmh } from './car-handling.js';
import { drawCarSilhouette } from './car-painter.js';
import { makeRivalDriver, rivalInput, slipstreamFactor, nearestRivalAhead, RIVAL_NAMES } from './rival-pack-ai.js';
import {
  makeRaceState, updateCarProgress, awardApexBonus, updateRacePositions,
  gapToLeaderSeconds, formatRaceTime, formatGap,
} from './race-director.js';
import { buildBrakeTrials, makeTrialRun, scoreTrialMoment, trialMedal, TRIAL_COUNT } from './braking-trials.js';
import {
  drawTimingBar, drawStandingsTower, drawSectorPanel, drawSpeedReadout,
  drawApexPopups, drawCentreBanner, drawModeBanner, drawFinishStrip,
  gapBehindLeaderSeconds,
} from './hud-readouts.js';
import { drawMinimap } from './minimap-readout.js';
import {
  drawNextCornerBanner, drawBrakingBanner, drawRivalIntelStrip, drawCarNameTags,
  nextCornerAhead, brakeBoardForMetres,
} from './corner-callouts.js';
import {
  makeEffectPool, emitDriftSmoke, emitScrapeSparks, stepEffects, drawSmokeArc,
  drawScrapeSparks, drawBoostFlame, drawSpeedStreaks, drawTyreMarks, fovKickFor,
} from './drift-effects.js';
import {
  makeCupState, awardRacePoints, cupStandings, advanceCupRung, medalForResult,
  saveBestLap, loadBestLaps, loadGhost, saveGhost, ghostPoseAt, CUP_RUNGS, CUP_POINTS,
} from './championship-ladder.js';
import { makeAudioEngine, startAudio, updateEngineSound, playCountdownBeep, playApexChime, playFinishJingle, toggleMute } from './audio-synth.js';
import { makeInputState, attachInput, readDriveInput, consumePress, clearPresses, menuDirection, confirmPressed } from './input-controls.js';
import { parseShotRequest, stageShotScene } from './shot-scenes.js';
import { paintTerrainTexture, paintLandmarks, paintFinishGrandstands } from './landmark-painter.js';
import { weatherGripFactor, weatherLabel, drawRainStreaks, drawSprayPlumes, drawHeadlightCones, drawNightVignette, drawSnowfall, drawFordSplashes } from './weather-and-surfaces.js';
import { drawGarageShowroom } from './garage-showroom.js';
import {
  makeEliminationState, stepElimination, eliminationCountdown,
  driftAttackVerdict, driftAttackMedal, DRIFT_ATTACK_SECONDS,
} from './elimination-director.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
const FIELD_SIZE = 16;

const input = makeInputState();
attachInput(input, canvas);
const audio = makeAudioEngine();

const MODES = [
  { id: 'grandprix', label: 'GRAND PRIX — 3 laps vs 15 rivals' },
  { id: 'sprint', label: 'SPRINT — 1 lap, photo finish or nothing' },
  { id: 'elimination', label: 'ELIMINATION — last car every 40s is out' },
  { id: 'driftattack', label: 'DRIFT ATTACK — 120s of chained slides' },
  { id: 'timetrial', label: 'TIME TRIAL — chase your ghost' },
  { id: 'trials', label: 'BRAKE TRIALS — 48 early-brake tests' },
  { id: 'garage', label: 'GARAGE — 12 cars · 12 circuits · 72 corners' },
];

const game = {
  screen: 'title',
  circuitIndex: 1, // Causeway Nine: nine bends, rain, the pack never rests
  circuit: null,
  carIndex: 2, // Canopy GT: strongest brakes, the apex car
  mode: 'grandprix',
  menuCursor: 0,
  player: null, rivals: [], drivers: [], allCars: [],
  race: makeRaceState(3),
  view: null, viewFocus: null, viewZoom: 1,
  countdown: 0, countdownStage: 0,
  effects: makeEffectPool(),
  cup: makeCupState(),
  trials: [], trialIndex: 0, trialRun: null, trialScores: [],
  elimination: makeEliminationState(),
  ghostFrames: [], ghostReplay: null, ghostTimer: 0,
  showResults: false, resultsOrder: [], awardedPoints: [],
  paused: false, timeNow: 0, rng: seededRandom(20261203),
  shotMode: null, frozenShot: false, shotGap: null, banner: null,
  message: '', messageUntil: 0, cornerCallout: '', cornerUntil: 0,
  pitTimer: 0, compactResults: false, finishFlag: false, photoFinish: false,
};
game.circuit = makeCircuit(game.circuitIndex);

function allCarsList() { return [game.player, ...game.rivals]; }

// The track view: fit the whole circuit into the play area left of the
// standings tower, or zoom to a focus point for the drift close-up.
function makeTrackView(circuit, focus, zoom) {
  const area = { x: 8, y: 84, w: 1004, h: 606 };
  const b = circuit.bounds;
  let scale = Math.min(area.w / (b.maxX - b.minX), area.h / (b.maxY - b.minY));
  let cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
  if (focus && zoom && zoom > 1) {
    scale *= zoom;
    cx = focus.x; cy = focus.y;
  }
  const ox = area.x + area.w / 2 - cx * scale;
  const oy = area.y + area.h / 2 - cy * scale;
  return {
    scale, ox, oy,
    project(x, y) { return [x * scale + ox, y * scale + oy]; },
  };
}

function refreshView() {
  game.view = makeTrackView(game.circuit, game.viewFocus, game.viewZoom);
}

game.placeGrid = function placeGridOnStartLine() {
  const circuit = game.circuit;
  const order = allCarsList();
  order.forEach((car, i) => {
    const row = Math.floor(i / 2), col = i % 2;
    const s = circuit.length - 40 - row * 80;
    const lateral = col === 0 ? -27 : 27;
    const p = pointAtLateral(circuit, s, lateral);
    car.x = p.x; car.y = p.y; car.angle = p.angle;
    car.vx = 0; car.vy = 0; car.speed = 0; car.boostTime = 0; car.driftCharge = 0;
    car.progress = ((s % circuit.length) + circuit.length) % circuit.length;
    car.totalProgress = -40 - row * 80;
    car.lap = 1; car.lapStart = 0; car.bestLap = Infinity; car.lastLap = 0;
    car.finished = false; car.finishTime = 0; car.nextCheckpoint = 1; car.apexBonuses = 0;
    car.position = i + 1; car.trackIndex = 0; car.lateral = lateral;
    car.tyreWear = 0; car.pitStops = 0; car.eliminated = false;
    car.sector = 0; car.sectorStart = 0; car.sectorTimes = [0, 0, 0];
    car.bestSectors = [Infinity, Infinity, Infinity];
    car.driftScore = 0; car.driftChain = 0; car.number = i + 1;
  });
};

function buildField() {
  const playerDef = carByIndex(game.carIndex);
  game.player = makeCarState(playerDef, 0, 0, 0, true);
  game.player.name = 'YOU · ' + playerDef.name;
  game.player.number = 7;
  game.rivals = [];
  game.drivers = [];
  for (let i = 0; i < FIELD_SIZE - 1; i++) {
    const def = carByIndex(game.carIndex + 1 + i);
    const car = makeCarState(def, 0, 0, 0, false);
    car.name = RIVAL_NAMES[i] + ' · ' + def.name;
    car.number = i + 1;
    game.rivals.push(car);
    game.drivers.push(makeRivalDriver(i));
  }
  game.allCars = allCarsList();
}

function startRace(mode) {
  game.mode = mode;
  game.circuit = makeCircuit(game.circuitIndex);
  buildField();
  const laps = mode === 'elimination' ? 99 : mode === 'sprint' ? 1 : 3;
  game.race = makeRaceState(laps);
  game.compactResults = false;
  game.finishFlag = false;
  game.photoFinish = false;
  game.effects = makeEffectPool();
  game.elimination = makeEliminationState();
  game.showResults = false;
  game.awardedPoints = [];
  game.ghostFrames = [];
  game.ghostTimer = 0;
  game.pitTimer = 0;
  game.viewFocus = null; game.viewZoom = 1;
  refreshView();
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
  if (game.mode === 'sprint' && order.length > 1) {
    const margin = gapBehindLeaderSeconds(order[1], order[0]);
    game.photoFinish = margin < 0.2;
    if (game.photoFinish) game.banner = { title: 'PHOTO FINISH', subtitle: 'Won by ' + margin.toFixed(2) + 's — one lap, no mercy', topY: 190 };
  }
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

// ---------- rendering ----------

function drawBackdrop() {
  const sky = game.circuit.sky;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, sky[0]); grad.addColorStop(0.55, sky[1]); grad.addColorStop(1, sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // ground slab under the circuit so terrain texture has a home
  const b = game.circuit.bounds;
  const [gx, gy] = game.view.project(b.minX, b.minY);
  const [gx2, gy2] = game.view.project(b.maxX, b.maxY);
  ctx.fillStyle = game.circuit.ground;
  ctx.beginPath(); ctx.roundRect(gx, gy, gx2 - gx, gy2 - gy, 26); ctx.fill();
  ctx.fillStyle = game.circuit.water;
  ctx.globalAlpha = 0.5;
  ctx.beginPath(); ctx.roundRect(gx, gy, gx2 - gx, (gy2 - gy) * 0.32, 26); ctx.fill();
  ctx.globalAlpha = 1;
}

function trackPath() {
  ctx.beginPath();
  game.circuit.samples.forEach((p, i) => {
    const [x, y] = game.view.project(p.x, p.y);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function drawTrackRibbon() {
  const tw = TRACK_WIDTH * game.view.scale;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  trackPath(); ctx.strokeStyle = game.circuit.land; ctx.lineWidth = tw + 34; ctx.stroke();
  trackPath(); ctx.strokeStyle = '#e8eef7'; ctx.lineWidth = tw + 7; ctx.stroke();
  trackPath(); ctx.strokeStyle = '#c23b2e'; ctx.lineWidth = tw + 3; ctx.setLineDash([16, 16]); ctx.stroke();
  ctx.setLineDash([]);
  trackPath(); ctx.strokeStyle = '#2b3448'; ctx.lineWidth = tw; ctx.stroke();
  trackPath(); ctx.strokeStyle = 'rgba(255,214,165,0.13)'; ctx.lineWidth = tw * 0.8; ctx.stroke();
  ctx.strokeStyle = 'rgba(240,244,250,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([12, 14]);
  trackPath(); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}

function drawPitLane() {
  const circuit = game.circuit;
  const s = game.view.scale;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const p = pointAtLateral(circuit, -160 + i * 14, TRACK_WIDTH / 2 + 44);
    const [x, y] = game.view.project(p.x, p.y);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#3d4a63'; ctx.lineWidth = 30 * s; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,165,0.7)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.stroke();
  ctx.setLineDash([]);
  const mid = pointAtLateral(circuit, 0, TRACK_WIDTH / 2 + 44);
  const [mx, my] = game.view.project(mid.x, mid.y);
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '800 13px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PIT', mx, my + 4);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawStartGantry() {
  const circuit = game.circuit;
  const s = game.view.scale;
  const a = pointAtLateral(circuit, 0, -TRACK_WIDTH / 2 - 14);
  const b = pointAtLateral(circuit, 0, TRACK_WIDTH / 2 + 14);
  const [ax, ay] = game.view.project(a.x, a.y);
  const [bx, by] = game.view.project(b.x, b.y);
  const steps = 8;
  for (let i = 0; i < steps; i++) {
    const x0 = ax + (bx - ax) * (i / steps), y0 = ay + (by - ay) * (i / steps);
    const x1 = ax + (bx - ax) * ((i + 1) / steps), y1 = ay + (by - ay) * ((i + 1) / steps);
    ctx.strokeStyle = i % 2 ? '#f2f2f2' : '#14181f';
    ctx.lineWidth = 10 * s + 3;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.strokeStyle = '#d9d4c8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay - 44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 44); ctx.lineTo(bx, by - 44); ctx.stroke();
  const mx = (ax + bx) / 2, my = (ay + by) / 2 - 44;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(Math.atan2(by - ay, bx - ax));
  ctx.fillStyle = '#123a6e'; ctx.fillRect(-64, -13, 128, 23);
  ctx.strokeStyle = '#ffd9a5'; ctx.lineWidth = 2; ctx.strokeRect(-64, -13, 128, 23);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 15px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('FINISH', 0, 4);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawCornerKerbs() {
  const circuit = game.circuit;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const zone of circuit.brakingZones) {
    for (const side of [1, -1]) {
      for (let step = 0; step < 6; step++) {
        const s0 = zone.apexS - 84 + step * 28;
        const a = pointAtLateral(circuit, s0, side * (TRACK_WIDTH / 2 + 4));
        const b = pointAtLateral(circuit, s0 + 26, side * (TRACK_WIDTH / 2 + 4));
        const [ax, ay] = game.view.project(a.x, a.y);
        const [bx, by] = game.view.project(b.x, b.y);
        if (ax < -60 && bx < -60) continue;
        if (ax > W + 60 && bx > W + 60) continue;
        ctx.strokeStyle = step % 2 ? '#f2f2f2' : '#c23b2e';
        ctx.lineWidth = Math.max(3, 9 * game.view.scale);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawTyreStacks() {
  const circuit = game.circuit;
  const s = game.view.scale;
  for (const zone of circuit.brakingZones) {
    const apex = trackProgressAt(circuit, zone.apexS);
    const outside = (apex.curve >= 0 ? -1 : 1) * (TRACK_WIDTH / 2 + 22);
    const p = pointAtLateral(circuit, zone.apexS, outside);
    const [x, y] = game.view.project(p.x, p.y);
    if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
    const r = Math.max(5, 11 * s * 1.6);
    ctx.save();
    ctx.fillStyle = 'rgba(10,10,26,0.35)';
    ctx.beginPath(); ctx.ellipse(x + 4, y + 5, r * 1.7, r * 0.6, 0.4, 0, Math.PI * 2); ctx.fill();
    const stack = [[-r, 0, '#14181f'], [r, 0, '#f2f2f2'], [0, -r * 0.9, '#c23b2e'], [0, r * 0.85, '#14181f']];
    for (const [dx, dy, colour] of stack) {
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(x + dx, y + dy, r * 0.38, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawChequeredFlagAndConfetti() {
  if (!game.finishFlag) return;
  const circuit = game.circuit;
  const post = pointAtLateral(circuit, 96, -(TRACK_WIDTH / 2 + 24));
  const [px, py] = game.view.project(post.x, post.y);
  const s = Math.max(0.8, game.view.scale * 1.5);
  ctx.save();
  ctx.strokeStyle = '#d9d4c8'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 74 * s); ctx.stroke();
  const wave = Math.sin(game.timeNow * 6) * 4;
  const cell = 6.5 * s;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#14181f' : '#f2f2f2';
      ctx.fillRect(px + col * cell, py - 74 * s + row * cell + Math.sin(col * 0.9) * wave * 0.4, cell, cell);
    }
  }
  const confettiColours = ['#e8443a', '#ffd23c', '#4ad2ff', '#8dff9a', '#ff8c42'];
  const rng = seededRandom(9917);
  for (let i = 0; i < 70; i++) {
    const cx = px - 130 + rng() * 320;
    const cy = py - 150 + rng() * 190;
    ctx.fillStyle = confettiColours[Math.floor(rng() * confettiColours.length)];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rng() * Math.PI);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
  ctx.restore();
}

function drawBrakeBoardsAndCorners() {
  const circuit = game.circuit;
  const s = game.view.scale;
  for (const zone of circuit.brakingZones) {
    for (const board of brakeBoardPositions(circuit, zone)) {
      const [x, y] = game.view.project(board.x, board.y);
      if (x < -50 || x > W + 50 || y < -50 || y > H + 50) continue;
      const r = Math.max(13, 20 * s * 1.18);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(10,10,26,0.35)';
      ctx.beginPath(); ctx.ellipse(5, 6, r, r * 0.38, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4f6fa';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c23b2e'; ctx.lineWidth = Math.max(2.5, r * 0.16);
      ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#14181f';
      ctx.font = '800 ' + Math.round(r * 0.82) + 'px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(board.metres), 0, r * 0.3);
      ctx.restore();
    }
    const apex = pointAtLateral(circuit, zone.apexS, 0);
    const [ax, ay] = game.view.project(apex.x, apex.y);
    ctx.save();
    ctx.translate(ax, ay); ctx.rotate(apex.angle);
    ctx.strokeStyle = 'rgba(141,255,154,0.92)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-9 * s * 2, -12 * s * 2); ctx.lineTo(6 * s * 2, 0); ctx.lineTo(-9 * s * 2, 12 * s * 2); ctx.stroke();
    ctx.restore();
    // corner number badge beside the apex
    const badge = pointAtLateral(circuit, zone.apexS, -(TRACK_WIDTH / 2 + 22));
    const [nx, ny] = game.view.project(badge.x, badge.y);
    ctx.save();
    ctx.fillStyle = '#14181f';
    ctx.beginPath(); ctx.arc(nx, ny, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd9a5'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffe14d'; ctx.font = '800 12px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(zone.number), nx, ny + 4);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}

function drawCars() {
  const sorted = [...allCarsList()].sort((a, b) => a.y - b.y);
  const carScale = game.view.scale * 1.02;
  for (const car of sorted) {
    if (car.x > 90000) continue;
    const [x, y] = game.view.project(car.x, car.y);
    if (x < -80 || x > W + 80 || y < -80 || y > H + 80) continue;
    drawBoostFlame(ctx, car, game.view, game.timeNow);
    drawCarSilhouette(ctx, car, x, y, carScale * (car.isPlayer ? 1.14 : 1), false);
    if (car.eliminated) {
      ctx.save();
      ctx.fillStyle = 'rgba(8,14,28,0.55)';
      ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8443a'; ctx.font = '800 11px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('OUT', x, y + 4);
      ctx.restore();
    }
    if (car.isPlayer) {
      ctx.save();
      ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.stroke();
      if (game.view.scale < 0.62) {
        ctx.fillStyle = '#ffe14d'; ctx.font = '800 12px Verdana, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('YOU', x, y - 30);
      }
      ctx.restore();
    }
  }
  ctx.textAlign = 'left';
  if (game.mode === 'timetrial' && game.ghostReplay && game.race.started) {
    const pose = ghostPoseAt(game.ghostReplay, game.race.time);
    if (pose) {
      const [x, y] = game.view.project(pose.x, pose.y);
      drawCarSilhouette(ctx, { def: game.player.def, angle: pose.angle, number: 7 }, x, y, carScale, true);
    }
  }
}

function drawStartLights() {
  if (game.countdown <= 0) return;
  const lit = game.countdown > 2.6 ? 1 : game.countdown > 1.7 ? 2 : game.countdown > 0.8 ? 3 : 0;
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,28,0.85)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 120, 128, 240, 86, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,165,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(W / 2 - 62 + i * 62, 171, 24, 0, Math.PI * 2);
    ctx.fillStyle = game.countdown <= 0.8 ? '#39d353' : (i < lit ? '#e8443a' : '#3a4256');
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

function drawResultsTable() {
  const order = game.resultsOrder.length ? game.resultsOrder : updateRacePositions(allCarsList());
  const cx = 520;
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,28,0.88)';
  ctx.beginPath(); ctx.roundRect(cx - 310, 104, 620, 492, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,165,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = '800 34px Verdana, sans-serif';
  let headline;
  if (game.mode === 'sprint' && game.photoFinish) headline = 'PHOTO FINISH — P' + game.player.position;
  else if (game.mode === 'driftattack') headline = driftAttackVerdict(game.player.driftScore) + ' — ' + Math.round(game.player.driftScore) + ' pts';
  else if (game.mode === 'elimination') headline = game.player.eliminated ? 'ELIMINATED — P' + game.player.position : 'LAST CAR STANDING!';
  else headline = game.player.position === 1 ? 'VICTORY — FINISH!' : 'FINISH — P' + game.player.position;
  ctx.fillText(headline, cx, 152);
  ctx.fillStyle = '#ffd9a5'; ctx.font = '700 16px Verdana, sans-serif';
  const sub = game.mode === 'driftattack'
    ? game.circuit.name + ' · Drift score ' + Math.round(game.player.driftScore) + ' · ' + driftAttackMedal(game.player.driftScore)
    : game.circuit.name + ' · Best lap ' + formatRaceTime(game.player.bestLap) + ' · Apex bonuses ×' + game.player.apexBonuses + ' · ' + medalForResult(game.player.position, game.player.apexBonuses, game.player.bestLap);
  ctx.fillText(sub, cx, 178);
  ctx.textAlign = 'left';
  ctx.font = '700 16px Verdana, sans-serif';
  order.slice(0, 16).forEach((car, i) => {
    const y = 210 + i * 23;
    const pts = game.mode === 'grandprix' ? (CUP_POINTS[i] || 0) : 0;
    ctx.fillStyle = car.isPlayer ? '#ffe14d' : '#e8eef7';
    ctx.fillText((i + 1) + '.', cx - 308, y);
    ctx.fillText(car.name, cx - 270, y);
    ctx.fillText(car.eliminated ? 'OUT' : 'Best ' + formatRaceTime(car.bestLap), cx + 80, y);
    if (game.mode === 'grandprix') ctx.fillText('+' + pts + ' pts', cx + 230, y);
    if (game.mode === 'driftattack') ctx.fillText(Math.round(car.driftScore) + ' drift pts', cx + 200, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfe3ff'; ctx.font = '600 15px Verdana, sans-serif';
  ctx.fillText('ENTER — next cup race · R — rematch · ESC — menu', cx, 574);
  ctx.restore();
  ctx.textAlign = 'left';
}

function drawRaceScene() {
  refreshView();
  drawBackdrop();
  paintTerrainTexture(ctx, game.circuit, game.view);
  paintLandmarks(ctx, game.circuit, game.view, game.timeNow);
  paintFinishGrandstands(ctx, game.circuit, game.view);
  drawTrackRibbon();
  drawCornerKerbs();
  drawPitLane();
  drawTyreMarks(ctx, game.effects, game.view);
  drawBrakeBoardsAndCorners();
  drawTyreStacks();
  drawStartGantry();
  drawSmokeArc(ctx, game.effects, game.view);
  drawCars();
  drawCarNameTags(ctx, allCarsList(), game.view);
  drawScrapeSparks(ctx, game.effects, game.view);
  drawChequeredFlagAndConfetti();
  if (game.circuit.weather === 'rain') {
    drawSprayPlumes(ctx, allCarsList(), game.view, 'rain');
    drawRainStreaks(ctx, game.view, game.timeNow, 1);
  }
  if (game.circuit.weather === 'snow') {
    drawSprayPlumes(ctx, allCarsList(), game.view, 'snow');
    drawSnowfall(ctx, game.timeNow, 1);
  }
  if (game.circuit.terrain === 'willow') drawFordSplashes(ctx, allCarsList(), game.view, game.circuit);
  if (game.circuit.weather === 'night') drawHeadlightCones(ctx, allCarsList(), game.view);
  drawNightVignette(ctx, game.circuit.weather);
  drawSpeedStreaks(ctx, game.player, game.timeNow);

  const order = game.frozenShot ? allCarsList().slice().sort((a, b) => a.position - b.position) : updateRacePositions(allCarsList());
  const leader = order[0];
  const gap = game.shotGap != null ? game.shotGap : gapToLeaderSeconds(game.player, leader);
  if (game.mode !== 'trials') {
    drawTimingBar(ctx, game.player, game.race, game.circuit, FIELD_SIZE, gap);
    drawStandingsTower(ctx, order, game.player, game.race);
    drawSectorPanel(ctx, game.player, game.circuit);
    drawMinimap(ctx, game.circuit, allCarsList(), game.player);
  } else if (game.trialRun) {
    const t = game.trialRun.trial;
    drawModeBanner(ctx, t.title.toUpperCase(), t.hint + '  ·  Target ' + Math.round(t.targetSpeed * 0.62) + ' km/h');
    drawTimingBar(ctx, game.player, game.race, game.circuit, FIELD_SIZE, 0);
    drawMinimap(ctx, game.circuit, allCarsList(), game.player);
  }
  if (game.mode === 'elimination' && game.race.started && !game.showResults) {
    drawModeBanner(ctx, 'ELIMINATION', 'Next out in ' + eliminationCountdown(game.elimination, game.race.time).toFixed(1) + 's · ' + game.elimination.eliminatedCount + ' eliminated');
  }
  if (game.mode === 'driftattack' && game.race.started && !game.showResults) {
    drawModeBanner(ctx, 'DRIFT ATTACK — ' + Math.round(game.player.driftScore) + ' pts', 'Time left ' + Math.max(0, DRIFT_ATTACK_SECONDS - game.race.time).toFixed(1) + 's · chain ' + game.player.driftChain.toFixed(1) + 's');
  }
  if (game.mode === 'sprint' && game.race.started && !game.showResults && game.race.time < 4) {
    drawModeBanner(ctx, 'SPRINT — 1 LAP', 'Tight pack, photo finish: gaps under 0.20s decide it');
  }
  drawSpeedReadout(ctx, game.player);
  drawApexPopups(ctx, game.race.popups, game.race.time, game.view);
  if (game.race.started && game.countdown <= 0 && !game.showResults) {
    const bannerShift = (game.mode === 'elimination' || game.mode === 'driftattack' || (game.mode === 'sprint' && game.race.time < 4)) ? 58 : 0;
    drawNextCornerBanner(ctx, game.circuit, game.player.progress, 104 + bannerShift);
    drawBrakingBanner(ctx, game.race.brakeBanner, game.race.time, 138 + bannerShift);
    const intelRival = nearestRivalAhead(game.player, game.rivals);
    const intelDriver = intelRival ? game.drivers[game.rivals.indexOf(intelRival)] : null;
    drawRivalIntelStrip(ctx, intelRival, intelDriver);
  }
  drawStartLights();
  if (game.banner) drawCentreBanner(ctx, game.banner.title, game.banner.subtitle, game.banner.topY, game.banner.size);
  if (game.showResults && game.compactResults) drawFinishStrip(ctx, order, game.awardedPoints, game.player, game.photoFinish);
  else if (game.showResults) drawResultsTable();
  if (game.message && game.timeNow < game.messageUntil && !game.frozenShot) {
    ctx.save(); ctx.textAlign = 'center';
    ctx.font = '700 19px Verdana, sans-serif'; ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(8,14,28,0.85)';
    ctx.strokeText(game.message, W / 2, 182);
    ctx.fillStyle = '#ffffff'; ctx.fillText(game.message, W / 2, 182);
    ctx.restore(); ctx.textAlign = 'left';
  }
  if (game.paused) drawCentreBanner(ctx, 'PAUSED', 'P — resume · R — restart · ESC — menu');
  ctx.save();
  ctx.font = '600 13px Verdana, sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(8,14,28,0.75)';
  const hintText = 'W accelerate · S brake · A/D steer · SPACE drift→boost · Brake at 150/100/50, clip the green apex · PIT lane resets tyres';
  ctx.strokeText(hintText, 284, H - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(hintText, 284, H - 8);
  ctx.restore();
}

// ---------- menu screens ----------

function drawTitleScreen() {
  game.viewFocus = null; game.viewZoom = 1;
  refreshView();
  drawBackdrop();
  paintTerrainTexture(ctx, game.circuit, game.view);
  paintLandmarks(ctx, game.circuit, game.view, game.timeNow);
  drawTrackRibbon();
  drawStartGantry();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 80px Verdana, sans-serif'; ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(8,14,28,0.75)'; ctx.strokeText('TIDELINE GP', W / 2, 168);
  ctx.fillStyle = '#ffffff'; ctx.fillText('TIDELINE GP', W / 2, 168);
  ctx.font = '800 25px Verdana, sans-serif'; ctx.lineWidth = 6;
  ctx.strokeText('BRAKE EARLY. WIN THE APEX.', W / 2, 210);
  ctx.fillStyle = '#ffd9a5'; ctx.fillText('BRAKE EARLY. WIN THE APEX.', W / 2, 210);
  ctx.font = '700 19px Verdana, sans-serif';
  ctx.fillStyle = '#e8eef7';
  ctx.fillText('12 cars · 12 circuits · 72 named corners · 48 Brake Trials · 12-round cup', W / 2, 242);
  MODES.forEach((mode, i) => {
    const y = 284 + i * 46;
    ctx.fillStyle = i === game.menuCursor ? '#123a6e' : 'rgba(8,14,28,0.7)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 340, y - 31, 680, 43, 10); ctx.fill();
    ctx.strokeStyle = i === game.menuCursor ? '#ffd9a5' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = i === game.menuCursor ? '#ffffff' : '#cfe3ff';
    ctx.font = '700 18px Verdana, sans-serif';
    ctx.fillText(mode.label, W / 2, y - 3);
  });
  ctx.font = '600 15px Verdana, sans-serif'; ctx.fillStyle = '#cfe3ff';
  ctx.fillText('Arrows / WASD + ENTER · Car: ' + carByIndex(game.carIndex).name + ' · Circuit: ' + game.circuit.name + ' · ' + weatherLabel(game.circuit.weather) + ' · Cup round ' + Math.min(game.cup.rung + 1, 12) + '/12', W / 2, 622);
  ctx.restore(); ctx.textAlign = 'left';
}

function drawSelectScreen() {
  refreshView();
  drawBackdrop();
  drawGarageShowroom(ctx, game);
}

function drawCupScreen() {
  refreshView();
  drawBackdrop();
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = '800 42px Verdana, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('CHAMPIONSHIP CUP', W / 2, 96);
  ctx.font = '700 18px Verdana, sans-serif'; ctx.fillStyle = '#ffd9a5';
  ctx.fillText(game.cup.finished ? 'Champion: ' + game.cup.champion : CUP_RUNGS[game.cup.rung] + ' of 12 rounds', W / 2, 130);
  ctx.textAlign = 'left';
  const table = cupStandings(game.cup);
  table.slice(0, 16).forEach((row, i) => {
    const y = 176 + i * 27;
    ctx.fillStyle = row.name.startsWith('YOU') ? '#ffe14d' : '#e8eef7';
    ctx.font = '700 18px Verdana, sans-serif';
    ctx.fillText((i + 1) + '. ' + row.name, W / 2 - 300, y);
    ctx.fillText(row.points + ' pts', W / 2 + 200, y);
  });
  const best = loadBestLaps();
  ctx.fillStyle = '#cfe3ff'; ctx.font = '600 15px Verdana, sans-serif'; ctx.textAlign = 'center';
  const bestText = Object.entries(best).map(([k, v]) => k + ' ' + formatRaceTime(v)).join(' · ');
  ctx.fillText(bestText ? 'Best laps: ' + bestText : 'No best laps yet — set one in Time Trial.', W / 2, 640);
  ctx.fillText('ENTER — next race · ESC — title', W / 2, 672);
  ctx.restore(); ctx.textAlign = 'left';
}

// ---------- simulation ----------

function updateSectorTiming(car) {
  const sector = sectorAtProgress(game.circuit, car.progress);
  if (sector !== car.sector) {
    const t = game.race.time - car.sectorStart;
    if (t > 1) {
      car.sectorTimes[car.sector] = t;
      if (t < car.bestSectors[car.sector]) car.bestSectors[car.sector] = t;
    }
    car.sector = sector;
    car.sectorStart = game.race.time;
  }
}

function updatePitStop(dt) {
  const car = game.player;
  const near = nearestTrackPoint(game.circuit, car.x, car.y, car.trackIndex);
  let sDist = Math.abs(((near.s + game.circuit.length / 2) % game.circuit.length) - game.circuit.length / 2);
  sDist = Math.min(sDist, Math.abs(near.s), Math.abs(near.s - game.circuit.length));
  const inPit = near.lateral > TRACK_WIDTH / 2 + 20 && near.lateral < TRACK_WIDTH / 2 + 70 && sDist < 170;
  if (inPit && Math.abs(car.speed) < 60) {
    game.pitTimer += dt;
    if (game.pitTimer > 1.6 && car.tyreWear > 0.05) {
      car.tyreWear = 0;
      car.pitStops += 1;
      game.pitTimer = 0;
      showMessage('PIT STOP — fresh tyres!', 2.4);
    }
  } else {
    game.pitTimer = 0;
  }
}

function updateCornerCallout() {
  const car = game.player;
  for (const zone of game.circuit.brakingZones) {
    let d = zone.apexS - car.progress;
    if (d < -game.circuit.length / 2) d += game.circuit.length;
    if (d > 0 && d < 320) {
      const text = 'TURN ' + zone.number + ' — ' + zone.name.toUpperCase() + ' · brake 150/100/50';
      if (text !== game.cornerCallout) {
        game.cornerCallout = text;
        game.cornerUntil = game.timeNow + 2.2;
      }
      return;
    }
  }
}

function stepRace(dt) {
  if (game.countdown > 0) {
    const prev = game.countdown;
    game.countdown -= dt;
    const stage = game.countdown > 2.6 ? 1 : game.countdown > 1.7 ? 2 : game.countdown > 0.8 ? 3 : 4;
    if (stage !== game.countdownStage) { game.countdownStage = stage; playCountdownBeep(audio, stage === 4); }
    if (prev > 0 && game.countdown <= 0) {
      game.race.started = true;
      game.race.time = 0;
      allCarsList().forEach((c) => { c.lapStart = 0; c.sectorStart = 0; });
      showMessage('GO! Brake at the boards — 150, 100, 50.', 2.6);
    }
    return;
  }
  if (!game.race.started || game.paused) return;
  game.race.time += dt;
  const circuit = game.circuit;
  const cars = allCarsList();
  const playerInput = readDriveInput(input);
  const wGrip = weatherGripFactor(circuit.weather);

  for (const car of cars) {
    if (car.x > 90000) continue;
    const near = nearestTrackPoint(circuit, car.x, car.y, car.trackIndex || null);
    car.trackIndex = near.index;
    const surface = surfaceAtPoint(circuit, car.x, car.y, near.index);
    let drive;
    if (car.isPlayer) {
      drive = playerInput;
      if (drive.brake > 0 && car.speed > 60) {
        if (game.race.time - (car._brakeLatch || -99) > 0.6) {
          const next = nextCornerAhead(circuit, car.progress);
          car._brakeBoard = next ? brakeBoardForMetres(next.metres) : 100;
        }
        car._brakeLatch = game.race.time;
      }
    } else {
      const idx = game.rivals.indexOf(car);
      drive = rivalInput(game.drivers[idx], circuit, car, cars, game.player.totalProgress, dt, game.rng, game.mode === 'sprint');
      if (drive.brake > 0.2) car._brakeLatch = game.race.time;
    }
    car.slipstream = slipstreamFactor(car, cars);
    if (!car.finished) stepCarPhysics(car, drive, dt, surface, wGrip);
    else stepCarPhysics(car, { steer: drive.steer, throttle: 0.4, brake: 0, drift: false }, dt, surface, wGrip);
    const near2 = nearestTrackPoint(circuit, car.x, car.y, car.trackIndex);
    applyWallScrape(car, near2, TRACK_WIDTH / 2);
    const event = updateCarProgress(car, near2, circuit, game.race);
    if (event === 'lap' && car.isPlayer) {
      if (car.finished) showMessage('FINISH! ' + formatRaceTime(car.finishTime), 4);
      else showMessage('LAP ' + car.lap + '/' + game.race.totalLaps + ' — last ' + formatRaceTime(car.lastLap), 2.4);
    }
    updateSectorTiming(car);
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
  updatePitStop(dt);
  updateCornerCallout();

  if (game.mode === 'elimination') {
    const out = stepElimination(game.elimination, cars, game.race.time);
    if (out) showMessage(out.name + ' ELIMINATED!', 3);
    const alive = cars.filter((c) => !c.eliminated && c.x < 90000);
    if (game.player.eliminated || alive.length <= 1) finishRace();
  }
  if (game.mode === 'driftattack' && game.race.time >= DRIFT_ATTACK_SECONDS && !game.showResults) {
    finishRace();
  }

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

  updateEngineSound(audio, game.player, true);

  if (game.mode !== 'trials' && game.mode !== 'elimination' && game.mode !== 'driftattack' && game.player.finished && !game.showResults) {
    finishRace();
  }
  if (game.mode === 'grandprix' && !game.showResults) {
    const allDone = cars.filter((c) => c.x < 90000).every((c) => c.finished);
    if (allDone) finishRace();
  }
}

// ---------- input / screens flow ----------

function handleKeys() {
  if (consumePress(input, 'm')) { startAudio(audio); toggleMute(audio); }
  if (game.screen === 'title') {
    const dir = menuDirection(input);
    if (dir === 2 || dir === 1) game.menuCursor = (game.menuCursor + 1) % MODES.length;
    if (dir === -2 || dir === -1) game.menuCursor = (game.menuCursor + MODES.length - 1) % MODES.length;
    if (confirmPressed(input)) {
      startAudio(audio);
      const mode = MODES[game.menuCursor].id;
      if (mode === 'garage') game.screen = 'select';
      else startRace(mode);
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
        showMessage('All ' + TRIAL_COUNT + ' Brake Trials done — total ' + Math.round(total) + '/' + TRIAL_COUNT * 100 + '. ESC for menu.', 8);
        game.screen = 'title';
      } else startTrial(game.trialIndex);
    }
    if (game.showResults && confirmPressed(input)) {
      if (game.mode === 'grandprix') {
        advanceCupRung(game.cup);
        game.circuitIndex = (game.circuitIndex + 1) % circuitCount();
        game.circuit = makeCircuit(game.circuitIndex);
        game.screen = 'cup';
      } else startRace(game.mode);
    }
  }
  clearPresses(input);
}

// ---------- boot + loop ----------

buildField();
game.placeGrid();
refreshView();
window.__tidelineGame = game;

const shotRequest = parseShotRequest(window.location.search);
if (shotRequest) {
  stageShotScene(game, shotRequest, { makeCircuit, buildField, refreshView, awardRacePoints, makeCupState });
  if (shotRequest.shot === 'garage') drawSelectScreen();
  else drawRaceScene();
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

export { game, speedKmh, formatGap, makeTrackView };
