// minimap-readout.js — the circuit shape, always on screen. A sector-
// coloured outline of the whole track with a dot for every car: the
// player ringed in yellow, rivals in their car colours. The panel sits
// in the right-hand column under the standings tower, sized to read at
// thumbnail, and never covers the road.

const MAP_X = 1016, MAP_Y = 376, MAP_W = 252, MAP_H = 186;
const SECTOR_COLOURS = ['#ffd23c', '#4ad2ff', '#ff8c6b'];

function minimapPanel(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,165,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function projectToMinimap(circuit, x, y) {
  const b = circuit.bounds;
  const innerX = MAP_X + 14, innerY = MAP_Y + 40;
  const innerW = MAP_W - 28, innerH = MAP_H - 58;
  const scale = Math.min(innerW / (b.maxX - b.minX), innerH / (b.maxY - b.minY));
  const cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
  return [innerX + innerW / 2 + (x - cx) * scale, innerY + innerH / 2 + (y - cy) * scale];
}

function drawSectorColouredOutline(ctx, circuit) {
  const samples = circuit.samples;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5.5;
  for (let sector = 0; sector < 3; sector++) {
    const from = Math.floor((samples.length * sector) / 3);
    const to = Math.floor((samples.length * (sector + 1)) / 3);
    ctx.strokeStyle = SECTOR_COLOURS[sector];
    ctx.beginPath();
    for (let i = from; i <= to; i++) {
      const p = samples[i % samples.length];
      const [mx, my] = projectToMinimap(circuit, p.x, p.y);
      if (i === from) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawStartLineTick(ctx, circuit) {
  const start = circuit.samples[0];
  const [mx, my] = projectToMinimap(circuit, start.x, start.y);
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#14181f';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.rect(mx - 4, my - 4, 8, 8);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMinimapCarDots(ctx, circuit, cars, player) {
  ctx.save();
  for (const car of cars) {
    if (car === player || car.x > 90000) continue;
    const [mx, my] = projectToMinimap(circuit, car.x, car.y);
    ctx.fillStyle = car.def.color;
    ctx.strokeStyle = 'rgba(10,12,20,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(mx, my, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (player && player.x < 90000) {
    const [px, py] = projectToMinimap(circuit, player.x, player.y);
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawMinimap(ctx, circuit, cars, player) {
  minimapPanel(ctx, MAP_X, MAP_Y, MAP_W, MAP_H);
  ctx.save();
  ctx.fillStyle = '#ffd9a5';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.fillText('TRACK MAP', MAP_X + 12, MAP_Y + 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px Verdana, sans-serif';
  ctx.fillText(circuit.name.toUpperCase() + ' · ' + circuit.corners.length + ' CORNERS', MAP_X + 12, MAP_Y + 36);
  ctx.restore();
  drawSectorColouredOutline(ctx, circuit);
  drawStartLineTick(ctx, circuit);
  drawMinimapCarDots(ctx, circuit, cars, player);
  ctx.save();
  ctx.font = '700 10px Verdana, sans-serif';
  SECTOR_COLOURS.forEach((colour, i) => {
    const lx = MAP_X + 14 + i * 52;
    ctx.fillStyle = colour;
    ctx.fillRect(lx, MAP_Y + MAP_H - 16, 14, 5);
    ctx.fillStyle = '#e8eef7';
    ctx.fillText('S' + (i + 1), lx + 18, MAP_Y + MAP_H - 10);
  });
  ctx.fillStyle = '#ffe14d';
  ctx.beginPath();
  ctx.arc(MAP_X + MAP_W - 58, MAP_Y + MAP_H - 13, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8eef7';
  ctx.fillText('YOU', MAP_X + MAP_W - 50, MAP_Y + MAP_H - 10);
  ctx.restore();
}
