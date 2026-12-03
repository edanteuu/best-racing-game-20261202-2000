// hud-readouts.js — every readout lives at a screen edge, never on the road.
// A full timing bar across the top (lap, position, gap, race time, last and
// best lap, circuit name), a live standings tower on the right showing the
// gap in seconds behind the leader for every car plus how close the whole
// field is, sector splits bottom-left, and speed with gear, boost and tyre
// wear bottom-right. Gaps are honest: total-progress difference divided by
// a reference speed, the same maths the race director uses.

import { formatGap, formatRaceTime } from './race-director.js';
import { speedKmh, gearForSpeed } from './car-handling.js';

const W = 1280, H = 720;

function panel(ctx, x, y, w, h, radius, alpha) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius || 10);
  ctx.fillStyle = 'rgba(8,14,28,' + (alpha == null ? 0.78 : alpha) + ')';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,165,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function timingCell(ctx, x, label, value, valueColor, big) {
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.fillText(label, x, 30);
  ctx.fillStyle = valueColor || '#ffffff';
  ctx.font = '800 ' + (big ? 30 : 21) + 'px Verdana, sans-serif';
  ctx.fillText(value, x, 60);
}

export function drawTimingBar(ctx, player, race, circuit, fieldSize, gapSeconds) {
  panel(ctx, 12, 10, W - 24, 66, 12, 0.82);
  timingCell(ctx, 30, 'LAP', Math.min(player.lap, race.totalLaps) + ' / ' + race.totalLaps, '#ffe14d', true);
  timingCell(ctx, 160, 'POSITION', player.position + ' / ' + fieldSize, '#ffffff', true);
  timingCell(ctx, 330, 'GAP AHEAD', formatGap(gapSeconds), player.position === 1 ? '#8dff9a' : '#9be7ff');
  timingCell(ctx, 500, 'RACE TIME', formatRaceTime(race.time));
  timingCell(ctx, 660, 'LAST LAP', player.lastLap > 0 ? formatRaceTime(player.lastLap) : '--:--.-');
  timingCell(ctx, 820, 'BEST LAP', isFinite(player.bestLap) ? formatRaceTime(player.bestLap) : '--:--.-', '#8dff9a');
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.fillText(circuit.name.toUpperCase(), 985, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px Verdana, sans-serif';
  ctx.fillText(circuit.km + ' · ' + circuit.corners.length + ' CORNERS · ' + circuit.weather.toUpperCase(), 985, 58);
}

export const GAP_REFERENCE_SPEED = 285;

export function gapBehindLeaderSeconds(car, leader) {
  if (!leader || car === leader) return 0;
  if (car.finished && leader.finished) return Math.max(0, car.finishTime - leader.finishTime);
  return Math.max(0, (leader.totalProgress - car.totalProgress) / GAP_REFERENCE_SPEED);
}

export function fieldSpreadSeconds(order) {
  if (!order || order.length < 2) return 0;
  return gapBehindLeaderSeconds(order[order.length - 1], order[0]);
}

export function formatStandingsGap(car, leader) {
  if (car.position === 1) return 'LEADER';
  if (car.eliminated) return 'OUT';
  if (car.finished && leader.finished) return '+' + gapBehindLeaderSeconds(car, leader).toFixed(2) + 's';
  return '+' + gapBehindLeaderSeconds(car, leader).toFixed(2) + 's';
}

export function drawStandingsTower(ctx, order, player, race) {
  const tx = W - 252, ty = 88, tw = 240;
  const rows = Math.min(9, order.length);
  const leader = order[0];
  panel(ctx, tx, ty, tw, 34 + rows * 24 + 30, 10, 0.8);
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '800 13px Verdana, sans-serif';
  ctx.fillText('LIVE STANDINGS · GAP', tx + 12, ty + 22);
  const shown = order.slice(0, 8);
  if (!shown.includes(player) && order.length > 8) shown.push(player);
  shown.forEach((car, i) => {
    const y = ty + 46 + i * 24;
    const short = car.isPlayer ? 'YOU' : car.name.split(' · ')[0].toUpperCase();
    ctx.fillStyle = car.def.color;
    ctx.fillRect(tx + 12, y - 10, 12, 12);
    ctx.fillStyle = car.isPlayer ? '#ffe14d' : '#e8eef7';
    ctx.font = '700 14px Verdana, sans-serif';
    ctx.fillText(car.position + '  ' + short, tx + 32, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = car.position === 1 ? '#8dff9a' : '#9be7ff';
    ctx.font = '700 13px Verdana, sans-serif';
    const note = car.finished && car.position > 1 && leader.finished ? formatStandingsGap(car, leader) : formatStandingsGap(car, leader);
    ctx.fillText(car.eliminated ? 'OUT' : note, tx + tw - 12, y);
    ctx.textAlign = 'left';
  });
  const spreadY = ty + 46 + rows * 24 + 4;
  ctx.fillStyle = '#ffe14d';
  ctx.font = '800 14px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(order.length + ' CARS WITHIN ' + fieldSpreadSeconds(order).toFixed(1) + 's', tx + tw / 2, spreadY);
  ctx.textAlign = 'left';
  void race;
}

export function drawSectorPanel(ctx, player, circuit) {
  const sx = 14, sy = H - 134;
  panel(ctx, sx, sy, 252, 104, 10, 0.8);
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '800 13px Verdana, sans-serif';
  ctx.fillText('SECTORS · ' + circuit.name.toUpperCase(), sx + 12, sy + 22);
  for (let i = 0; i < 3; i++) {
    const y = sy + 46 + i * 20;
    const t = player.sectorTimes[i];
    const best = player.bestSectors[i];
    const isBest = t > 0 && isFinite(best) && t <= best + 0.001;
    ctx.fillStyle = player.sector === i ? '#ffe14d' : '#cfe3ff';
    ctx.font = '700 14px Verdana, sans-serif';
    ctx.fillText('S' + (i + 1), sx + 12, y);
    ctx.fillStyle = isBest ? '#c99aff' : '#ffffff';
    ctx.fillText(t > 0 ? formatRaceTime(t) : '--:--.-', sx + 52, y);
    ctx.fillStyle = '#8dff9a';
    ctx.font = '600 12px Verdana, sans-serif';
    ctx.fillText(isFinite(best) ? 'best ' + formatRaceTime(best) : '', sx + 150, y);
  }
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.fillText('APEX BONUSES ×' + player.apexBonuses + ' · PIT STOPS ' + player.pitStops, sx + 12, sy + 100);
}

export function drawSpeedReadout(ctx, car) {
  const kmh = speedKmh(car);
  panel(ctx, W - 262, H - 128, 248, 114, 12, 0.82);
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.fillText('SPEED', W - 246, H - 100);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9be7ff';
  ctx.font = '800 15px Verdana, sans-serif';
  ctx.fillText('GEAR ' + gearForSpeed(kmh), W - 30, H - 100);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 56px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(kmh), W - 104, H - 52);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 19px Verdana, sans-serif';
  ctx.fillText('km/h', W - 94, H - 52);
  // boost meter
  const bx = W - 246, bw = 216;
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 11px Verdana, sans-serif';
  ctx.fillText(car.boostTime > 0 ? 'BOOST!' : 'DRIFT BOOST', bx, H - 40);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(bx, H - 34, bw, 9);
  const fill = car.boostTime > 0 ? 1 : car.driftCharge;
  ctx.fillStyle = car.boostTime > 0 ? '#8dff9a' : '#ffb35c';
  ctx.fillRect(bx, H - 34, bw * Math.max(0, Math.min(1, fill)), 9);
  // tyre wear meter
  ctx.fillStyle = '#ffd9a5';
  ctx.fillText('TYRES', bx + 150, H - 40);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(bx + 150, H - 34, 66, 9);
  ctx.fillStyle = car.tyreWear > 0.7 ? '#e8443a' : car.tyreWear > 0.4 ? '#ffb35c' : '#8dff9a';
  ctx.fillRect(bx + 150, H - 34, 66 * (1 - car.tyreWear), 9);
  if (car.slipstream > 0.25) {
    ctx.save();
    ctx.font = '800 15px Verdana, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(8,14,28,0.85)';
    ctx.strokeText('SLIPSTREAM!', bx, H - 138);
    ctx.fillStyle = '#9be7ff';
    ctx.fillText('SLIPSTREAM!', bx, H - 138);
    ctx.restore();
  }
}

export function drawModeBanner(ctx, title, subtitle) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 30px Verdana, sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(8,14,28,0.85)';
  ctx.strokeText(title, W / 2, 118);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, W / 2, 118);
  if (subtitle) {
    ctx.font = '700 17px Verdana, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeText(subtitle, W / 2, 146);
    ctx.fillStyle = '#ffd9a5';
    ctx.fillText(subtitle, W / 2, 146);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawApexPopups(ctx, popups, raceTime, view) {
  for (const p of popups) {
    const age = raceTime - p.t;
    if (age < 0 || age > 1.6) continue;
    const [sx, sy] = view.project(p.x, p.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
    ctx.font = '800 26px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(8,14,28,0.85)';
    ctx.strokeText(p.text, sx, sy - 58 - age * 36);
    ctx.fillStyle = '#8dff9a';
    ctx.fillText(p.text, sx, sy - 58 - age * 36);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}

export function drawCentreBanner(ctx, title, subtitle, topY, size) {
  const ty = topY || 150;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 ' + (size || 54) + 'px Verdana, sans-serif';
  ctx.lineWidth = 9;
  ctx.strokeStyle = 'rgba(8,14,28,0.8)';
  ctx.strokeText(title, 640, ty);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, 640, ty);
  if (subtitle) {
    ctx.font = '700 22px Verdana, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeText(subtitle, 640, ty + 38);
    ctx.fillStyle = '#ffd9a5';
    ctx.fillText(subtitle, 640, ty + 38);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawFinishStrip(ctx, order, awardedPoints, player, photoFinish) {
  const top = order.slice(0, 5);
  const leader = order[0];
  // Sit between the sector panel and the speed readout so the strip
  // never covers either panel.
  const sx = 272, sy = H - 122, sw = 696, sh = 108;
  panel(ctx, sx, sy, sw, sh, 12, 0.9);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 23px Verdana, sans-serif';
  ctx.fillText(photoFinish ? 'PHOTO FINISH! · TOP 5 · CUP POINTS' : (player.position === 1 ? 'FINISH — VICTORY! · TOP 5 · CUP POINTS' : 'FINISH — P' + player.position + ' · TOP 5 · CUP POINTS'), sx + sw / 2, sy + 30);
  top.forEach((car, i) => {
    const cx = sx + 76 + i * 136;
    const pts = awardedPoints && awardedPoints[i] ? awardedPoints[i].points : 0;
    ctx.fillStyle = car.def.color;
    ctx.fillRect(cx - 34, sy + 42, 12, 12);
    ctx.fillStyle = car.isPlayer ? '#ffe14d' : '#e8eef7';
    ctx.font = '800 15px Verdana, sans-serif';
    ctx.fillText((i + 1) + ' ' + (car.isPlayer ? 'YOU' : car.name.split(' · ')[0].toUpperCase()), cx + 8, sy + 53);
    ctx.fillStyle = '#9be7ff';
    ctx.font = '700 13px Verdana, sans-serif';
    ctx.fillText(formatStandingsGap(car, leader), cx, sy + 73);
    ctx.fillStyle = '#8dff9a';
    ctx.fillText('+' + pts + ' pts', cx, sy + 92);
  });
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawCornerCallout(ctx, text) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 20px Verdana, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(8,14,28,0.85)';
  ctx.strokeText(text, W / 2, H - 34);
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(text, W / 2, H - 34);
  ctx.restore();
  ctx.textAlign = 'left';
}
