// corner-callouts.js — the braking story told on screen, in real races.
// A next-corner banner names the turn, its board and the metres left to
// the braking zone; a braking banner celebrates an early brake that
// clipped the apex and banked boost; a rival intel strip names the
// nearest rival ahead, how they drive, and how to beat them.

const W = 1280, H = 720;
const METRES_PER_UNIT = 1 / 1.7; // boards sit at metres x 1.7 track units

export function brakeBoardForMetres(metresToApex) {
  if (metresToApex > 125) return 150;
  if (metresToApex > 75) return 100;
  return 50;
}

export function nextCornerAhead(circuit, progress) {
  let best = null, bestDist = Infinity;
  for (const zone of circuit.brakingZones) {
    let d = zone.apexS - progress;
    if (d < -circuit.length / 2) d += circuit.length;
    if (d > circuit.length / 2) d -= circuit.length;
    if (d > -30 && d < bestDist) { bestDist = d; best = zone; }
  }
  if (!best) return null;
  const metres = Math.max(0, Math.round(bestDist * METRES_PER_UNIT));
  return { zone: best, metres, board: brakeBoardForMetres(metres) };
}

export function cornerCalloutText(circuit, progress) {
  const next = nextCornerAhead(circuit, progress);
  if (!next) return '';
  return 'T' + next.zone.number + ' · ' + next.zone.name.toUpperCase()
    + ' — BRAKE AT ' + next.board + ' · ' + next.metres + 'm TO BRAKE ZONE';
}

export function brakingBannerText(board) {
  return 'BRAKED AT ' + board + ' → APEX +0.3s · BOOST BANKED';
}

function centredPill(ctx, text, y, fontPx, fill, stroke) {
  ctx.save();
  ctx.font = '800 ' + fontPx + 'px Verdana, sans-serif';
  const w = ctx.measureText(text).width + 34;
  const x = W / 2 - w / 2;
  ctx.beginPath();
  ctx.roundRect(x, y - fontPx - 7, w, fontPx + 16, 9);
  ctx.fillStyle = 'rgba(8,14,28,0.84)';
  ctx.fill();
  ctx.strokeStyle = stroke || 'rgba(255,214,165,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = fill;
  ctx.fillText(text, W / 2, y);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawNextCornerBanner(ctx, circuit, progress, topY) {
  const text = cornerCalloutText(circuit, progress);
  if (!text) return;
  centredPill(ctx, text, topY || 104, 17, '#ffe14d');
}

export function drawBrakingBanner(ctx, banner, raceTime, topY) {
  if (!banner) return;
  const age = raceTime - banner.t;
  if (age < 0 || age > 2.6) return;
  ctx.save();
  ctx.globalAlpha = age > 2 ? Math.max(0, 1 - (age - 2) / 0.6) : 1;
  centredPill(ctx, banner.text, topY || 138, 19, '#8dff9a', 'rgba(141,255,154,0.6)');
  ctx.restore();
}

export function rivalIntelText(rival, driver) {
  if (!rival) return '';
  const short = rival.name.split(' · ')[0].toUpperCase();
  const tendency = driver && driver.tendency ? driver.tendency : 'holds the racing line';
  const counter = driver && driver.counter ? driver.counter : 'brake later and take the apex';
  return 'RIVAL AHEAD: ' + short + ' — ' + tendency.toUpperCase() + ' · ' + counter;
}

export function drawRivalIntelStrip(ctx, rival, driver) {
  const text = rivalIntelText(rival, driver);
  if (!text) return;
  ctx.save();
  ctx.font = '700 14px Verdana, sans-serif';
  const w = Math.min(W - 560, ctx.measureText(text).width + 30);
  const x = W / 2 - w / 2, y = H - 66;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 30, 8);
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.fill();
  ctx.strokeStyle = rival.def.color;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = rival.def.color;
  ctx.fillRect(x + 10, y + 9, 12, 12);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(text, W / 2 + 8, y + 20);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawCarNameTags(ctx, cars, view) {
  if (view.scale < 0.62) return;
  ctx.save();
  ctx.textAlign = 'center';
  for (const car of cars) {
    if (car.x > 90000) continue;
    const [x, y] = view.project(car.x, car.y);
    if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    const label = car.isPlayer ? 'YOU' : car.name.split(' · ')[0].toUpperCase();
    ctx.font = '800 12px Verdana, sans-serif';
    const w = ctx.measureText(label).width + 14;
    // Alternate tag heights by race position so neighbouring tags in
    // a close pack stagger instead of colliding.
    const ty = y - (car.position % 2 === 0 ? 58 : 38);
    ctx.beginPath();
    ctx.roundRect(x - w / 2, ty - 12, w, 19, 6);
    ctx.fillStyle = car.isPlayer ? 'rgba(120,90,0,0.88)' : 'rgba(8,14,28,0.78)';
    ctx.fill();
    ctx.strokeStyle = car.isPlayer ? '#ffe14d' : car.def.color;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = car.isPlayer ? '#ffe14d' : '#ffffff';
    ctx.fillText(label, x, ty + 2);
  }
  ctx.restore();
  ctx.textAlign = 'left';
}
