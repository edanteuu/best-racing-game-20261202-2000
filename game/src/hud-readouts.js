// hud-readouts.js — every readout lives at a screen edge, never on the road.
// Lap counter top-left, speed bottom-right, position and gap top-right,
// the full circuit shape on the minimap bottom-left: the road stays clear.

import { formatGap, formatRaceTime } from './race-director.js';
import { speedKmh } from './car-handling.js';

function panel(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius || 10);
  ctx.fillStyle = 'rgba(8,14,28,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,165,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawLapCounter(ctx, car, totalLaps) {
  panel(ctx, 18, 16, 196, 74);
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.fillText('LAP', 34, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px Verdana, sans-serif';
  ctx.fillText(Math.min(car.lap, totalLaps) + '/' + totalLaps, 86, 76);
}

export function drawPositionReadout(ctx, car, fieldSize, gapSeconds, raceTime) {
  panel(ctx, 1280 - 246, 16, 228, 104);
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 15px Verdana, sans-serif';
  ctx.fillText('POS', 1280 - 228, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 42px Verdana, sans-serif';
  ctx.fillText(car.position + '/' + fieldSize, 1280 - 178, 80);
  ctx.font = '700 18px Verdana, sans-serif';
  ctx.fillStyle = car.position === 1 ? '#8dff9a' : '#ffd9a5';
  ctx.fillText('GAP ' + formatGap(gapSeconds), 1280 - 228, 108);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '600 14px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(formatRaceTime(raceTime), 1280 - 36, 108);
  ctx.textAlign = 'left';
}

export function drawSpeedReadout(ctx, car) {
  const kmh = speedKmh(car);
  panel(ctx, 1280 - 250, 720 - 128, 232, 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 58px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(kmh), 1280 - 108, 720 - 62);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 20px Verdana, sans-serif';
  ctx.fillText('km/h', 1280 - 98, 720 - 62);
  // boost meter
  const bx = 1280 - 232, by = 720 - 44, bw = 196;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(bx, by, bw, 12);
  const fill = car.boostTime > 0 ? 1 : car.driftCharge;
  ctx.fillStyle = car.boostTime > 0 ? '#8dff9a' : '#ffb35c';
  ctx.fillRect(bx, by, bw * Math.max(0, Math.min(1, fill)), 12);
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.fillText(car.boostTime > 0 ? 'BOOST!' : 'DRIFT BOOST', bx, by - 6);
  if (car.slipstream > 0.25) {
    ctx.fillStyle = '#9be7ff';
    ctx.font = '800 15px Verdana, sans-serif';
    ctx.fillText('SLIPSTREAM', bx, 720 - 112);
  }
}

export function drawMinimap(ctx, circuit, cars, player) {
  const mx = 18, my = 720 - 196, mw = 200, mh = 178;
  panel(ctx, mx, my, mw, mh);
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.fillText(circuit.name.toUpperCase(), mx + 12, my + 20);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of circuit.samples) {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
  }
  const scale = Math.min((mw - 24) / (maxX - minX), (mh - 44) / (maxY - minY));
  const ox = mx + mw / 2 - ((minX + maxX) / 2) * scale;
  const oy = my + 30 + (mh - 44) / 2 - ((minY + maxY) / 2) * scale;
  ctx.beginPath();
  circuit.samples.forEach((p, i) => {
    const x = ox + p.x * scale, y = oy + p.y * scale;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.strokeStyle = '#e8eef7';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,179,92,0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // start/finish tick
  const s0 = circuit.samples[0];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + s0.x * scale - 2, oy + s0.y * scale - 7, 4, 14);
  for (const car of cars) {
    const x = ox + car.x * scale, y = oy + car.y * scale;
    ctx.beginPath();
    ctx.arc(x, y, car === player ? 5.5 : 3.4, 0, Math.PI * 2);
    ctx.fillStyle = car === player ? '#ffe14d' : car.def.color;
    ctx.fill();
    if (car === player) { ctx.strokeStyle = '#0b1220'; ctx.lineWidth = 2; ctx.stroke(); }
  }
}

export function drawApexPopups(ctx, popups, raceTime, camera) {
  for (const p of popups) {
    const age = raceTime - p.t;
    if (age < 0 || age > 1.6) continue;
    const sx = p.x - camera.x + 640, sy = p.y - camera.y + 360 - age * 46;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
    ctx.font = '800 26px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(8,14,28,0.85)';
    ctx.strokeText(p.text, sx, sy);
    ctx.fillStyle = '#8dff9a';
    ctx.fillText(p.text, sx, sy);
    ctx.restore();
  }
  ctx.textAlign = 'left';
}

export function drawCentreBanner(ctx, title, subtitle, topY) {
  const ty = topY || 150;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 54px Verdana, sans-serif';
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
