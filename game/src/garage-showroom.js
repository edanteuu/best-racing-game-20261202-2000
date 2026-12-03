// garage-showroom.js — the showroom: twelve silhouettes with stat bars
// and twelve circuit shapes on one screen, so car and track differences
// read at a glance before a wheel turns.

import { carByIndex, carCount, statBars } from './car-handling.js';
import { makeCircuit, circuitCount } from './track-geometry.js';
import { drawCarSilhouette } from './car-painter.js';

const W = 1280, H = 720;

function showroomPanel(ctx, x, y, w, h, selected) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fillStyle = selected ? 'rgba(18,58,110,0.94)' : 'rgba(8,14,28,0.74)';
  ctx.fill();
  ctx.strokeStyle = selected ? '#ffd9a5' : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawGarageShowroom(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 38px Verdana, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(8,14,28,0.8)';
  ctx.strokeText('TIDELINE GP GARAGE — 12 CARS · 12 CIRCUITS · 72 CORNERS', W / 2, 52);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('TIDELINE GP GARAGE — 12 CARS · 12 CIRCUITS · 72 CORNERS', W / 2, 52);
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillStyle = '#ffd9a5';
  ctx.fillText('Pick a silhouette: wedge, fin, buggy, kart, trike, hover — each brakes and drifts differently', W / 2, 78);
  ctx.textAlign = 'left';

  for (let i = 0; i < carCount(); i++) {
    const def = carByIndex(i);
    const col = i % 4, row = Math.floor(i / 4);
    const x = 44 + col * 304, y = 92 + row * 142;
    showroomPanel(ctx, x, y, 288, 132, i === game.carIndex);
    drawCarSilhouette(ctx, { def, angle: -0.3, number: i + 1 }, x + 52, y + 40, 0.66, false);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 17px Verdana, sans-serif';
    ctx.fillText(def.name, x + 100, y + 28);
    ctx.fillStyle = '#cfe3ff';
    ctx.font = '600 10.5px Verdana, sans-serif';
    const words = def.blurb.split(' ');
    let line1 = '', line2 = '';
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 30 && !line2) line1 = (line1 + ' ' + w).trim();
      else line2 = (line2 + ' ' + w).trim();
    }
    ctx.fillText(line1, x + 100, y + 44);
    ctx.fillText(line2, x + 100, y + 57);
    statBars(def).forEach(([label, value], j) => {
      const by = y + 66 + j * 13;
      ctx.fillStyle = '#ffd9a5';
      ctx.font = '700 10px Verdana, sans-serif';
      ctx.fillText(label, x + 12, by + 3);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x + 64, by - 4, 150, 8);
      ctx.fillStyle = def.color;
      ctx.fillRect(x + 64, by - 4, 150 * value / 100, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(value), x + 222, by + 3);
    });
  }

  ctx.beginPath();
  ctx.roundRect(190, 516, 900, 50, 10);
  ctx.fillStyle = 'rgba(8,14,28,0.78)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 21px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CIRCUIT — ' + game.circuit.name.toUpperCase() + ' · ' + game.circuit.km + ' · ' + game.circuit.weather.toUpperCase() + '  (← → to change)', W / 2, 540);
  ctx.font = '600 14px Verdana, sans-serif';
  ctx.fillStyle = '#ffd9a5';
  ctx.fillText(game.circuit.tagline + ' · ' + game.circuit.surface, W / 2, 560);
  ctx.textAlign = 'left';
  for (let i = 0; i < circuitCount(); i++) {
    const c = makeCircuit(i);
    const x = 62 + i * 103, y = 572;
    showroomPanel(ctx, x - 49, y, 98, 100, i === game.circuitIndex);
    const b = c.bounds;
    const sc = Math.min(80 / (b.maxX - b.minX), 46 / (b.maxY - b.minY));
    ctx.beginPath();
    c.samples.forEach((p, j) => {
      const px = x + (p.x - (b.minX + b.maxX) / 2) * sc;
      const py = y + 30 + (p.y - (b.minY + b.maxY) / 2) * sc;
      if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = '#e8eef7';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9.5px Verdana, sans-serif';
    ctx.textAlign = 'center';
    const words = c.name.split(' ');
    ctx.fillText(words[0], x, y + 74);
    ctx.fillText(words.slice(1).join(' ') || '', x, y + 86);
    ctx.textAlign = 'left';
  }
  ctx.font = '700 14px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(8,14,28,0.8)';
  ctx.strokeText('↑↓ choose car · ←→ circuit · ENTER race · ESC back', W / 2, 706);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('↑↓ choose car · ←→ circuit · ENTER race · ESC back', W / 2, 706);
  ctx.textAlign = 'left';
  ctx.restore();
}
