// landmark-painter.js — terrain texture and landmarks give every circuit
// a face: container cranes on the causeway, salt pans on the spiral,
// lantern stalls at night, tide gates, quarry terraces, a lighthouse,
// dune grandstands at noon, frost cranes in snow and a willow bridge
// over the ford. A crowd grandstand watches every finish straight.
// Seeded scatter, so the harbour looks the same on every load.

import { pointAtLateral, seededRandom, TRACK_WIDTH } from './track-geometry.js';

function scatterSpots(circuit, count, minOut, maxOut, seed) {
  const rng = seededRandom(seed);
  const spots = [];
  for (let i = 0; i < count; i++) {
    const f = rng();
    const side = rng() > 0.5 ? 1 : -1;
    const out = minOut + rng() * (maxOut - minOut);
    const p = pointAtLateral(circuit, circuit.length * f, side * (TRACK_WIDTH / 2 + out));
    spots.push({ x: p.x, y: p.y, r: rng(), side });
  }
  return spots;
}

function drawTree(ctx, x, y, s, dark, light) {
  ctx.fillStyle = 'rgba(8,14,20,0.35)';
  ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 7 * s, 16 * s, 6 * s, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(x, y, 13 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath(); ctx.arc(x - 4 * s, y - 4 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
}

function drawContainerStack(ctx, x, y, s, r) {
  const colors = ['#b5523c', '#3e7a9e', '#c9a227', '#5e8a5a'];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((r - 0.5) * 0.7);
  ctx.fillStyle = 'rgba(8,10,24,0.35)';
  ctx.fillRect(-22 * s + 6, -10 * s + 8, 44 * s, 20 * s);
  ctx.fillStyle = colors[Math.floor(r * 4) % 4];
  ctx.fillRect(-22 * s, -10 * s, 44 * s, 20 * s);
  ctx.fillStyle = colors[Math.floor(r * 7) % 4];
  ctx.fillRect(-16 * s, -20 * s, 34 * s, 12 * s);
  ctx.strokeStyle = 'rgba(10,12,20,0.5)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-22 * s, -10 * s, 44 * s, 20 * s);
  ctx.restore();
}

function drawLanternPost(ctx, x, y, s, r) {
  ctx.fillStyle = 'rgba(8,10,24,0.4)';
  ctx.beginPath(); ctx.ellipse(x + 6, y + 6, 12 * s, 5 * s, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(x, y + 12 * s); ctx.lineTo(x, y - 14 * s); ctx.stroke();
  const warm = r > 0.5 ? '#ffb35c' : '#ff8c6b';
  const grad = ctx.createRadialGradient(x, y - 16 * s, 1, x, y - 16 * s, 22 * s);
  grad.addColorStop(0, warm);
  grad.addColorStop(0.4, 'rgba(255,170,90,0.55)');
  grad.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y - 16 * s, 22 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9c9';
  ctx.beginPath(); ctx.arc(x, y - 16 * s, 4.5 * s, 0, Math.PI * 2); ctx.fill();
}

function drawSaltPan(ctx, x, y, s, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r * 1.2);
  ctx.fillStyle = 'rgba(250,244,230,0.85)';
  ctx.fillRect(-26 * s, -14 * s, 52 * s, 28 * s);
  ctx.fillStyle = 'rgba(190,220,240,0.7)';
  ctx.fillRect(-20 * s, -9 * s, 40 * s, 18 * s);
  ctx.strokeStyle = 'rgba(120,100,80,0.6)';
  ctx.strokeRect(-26 * s, -14 * s, 52 * s, 28 * s);
  ctx.restore();
}

function drawQuarryTerrace(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(8,10,24,0.3)';
  ctx.beginPath(); ctx.ellipse(x + 10, y + 10, 30 * s, 9 * s, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a4a'; ctx.fillRect(x - 28 * s, y - 6 * s, 56 * s, 14 * s);
  ctx.fillStyle = '#a8845c'; ctx.fillRect(x - 20 * s, y - 17 * s, 40 * s, 11 * s);
  ctx.fillStyle = '#c4a06e'; ctx.fillRect(x - 12 * s, y - 26 * s, 24 * s, 9 * s);
}

function drawCraterGlow(ctx, x, y, s) {
  ctx.fillStyle = '#5c3a4a';
  ctx.beginPath(); ctx.arc(x, y, 28 * s, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createRadialGradient(x, y, 2, x, y, 20 * s);
  grad.addColorStop(0, '#ffd23c');
  grad.addColorStop(0.55, '#ff7a3c');
  grad.addColorStop(1, 'rgba(255,90,40,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, 20 * s, 0, Math.PI * 2); ctx.fill();
}

function drawTideGate(ctx, x, y, s, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((r - 0.5) * 0.9);
  ctx.fillStyle = '#4a5e6e';
  ctx.fillRect(-20 * s, -6 * s, 40 * s, 12 * s);
  ctx.fillStyle = '#6e8ea8';
  ctx.fillRect(-20 * s, -12 * s, 40 * s, 6 * s);
  ctx.fillStyle = 'rgba(140,210,255,0.75)';
  ctx.fillRect(-16 * s, 6 * s, 32 * s, 5 * s);
  ctx.restore();
}

function drawMarketStall(ctx, x, y, s, r) {
  const awnings = ['#c23b2e', '#2e7a9e', '#c9a227', '#7a3b8e'];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((r - 0.5) * 0.8);
  ctx.fillStyle = 'rgba(8,10,24,0.4)';
  ctx.fillRect(-18 * s + 5, -9 * s + 7, 36 * s, 18 * s);
  ctx.fillStyle = '#4a3628';
  ctx.fillRect(-18 * s, -9 * s, 36 * s, 18 * s);
  ctx.fillStyle = awnings[Math.floor(r * 4) % 4];
  ctx.beginPath();
  ctx.moveTo(-20 * s, -9 * s); ctx.lineTo(0, -20 * s); ctx.lineTo(20 * s, -9 * s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawDuneMound(ctx, x, y, s, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(120,84,30,0.3)';
  ctx.beginPath(); ctx.ellipse(10 * s, 8 * s, 34 * s, 10 * s, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c078';
  ctx.beginPath(); ctx.ellipse(0, 0, 32 * s, 14 * s, -0.25 + r * 0.3, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,110,40,0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 2 * s, 24 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.beginPath(); ctx.arc(6 * s, 4 * s, 15 * s, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
  if (r > 0.55) {
    ctx.strokeStyle = '#3e7a3a'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(18 * s, 4 * s); ctx.lineTo(18 * s, -12 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18 * s, -6 * s); ctx.lineTo(11 * s, -10 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18 * s, -8 * s); ctx.lineTo(25 * s, -13 * s); ctx.stroke();
  }
  ctx.restore();
}

function drawIcePatch(ctx, x, y, s, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r * 1.4);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.ellipse(0, 0, 30 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(170,210,240,0.75)';
  ctx.beginPath(); ctx.ellipse(-6 * s, -3 * s, 18 * s, 8 * s, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,160,200,0.8)';
  ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(-16 * s, 4 * s); ctx.lineTo(-4 * s, -2 * s); ctx.lineTo(8 * s, 3 * s); ctx.stroke();
  ctx.restore();
}

function drawWillowTree(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(8,20,14,0.4)';
  ctx.beginPath(); ctx.ellipse(x + 14 * s, y + 9 * s, 20 * s, 7 * s, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a3628'; ctx.lineWidth = 4 * s;
  ctx.beginPath(); ctx.moveTo(x, y + 10 * s); ctx.lineTo(x, y - 10 * s); ctx.stroke();
  ctx.fillStyle = '#3e7a44';
  ctx.beginPath(); ctx.arc(x, y - 12 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#57b24a'; ctx.lineWidth = 2 * s;
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(x + k * 4 * s, y - 16 * s);
    ctx.quadraticCurveTo(x + k * 6 * s, y - 2 * s, x + k * 5 * s, y + 9 * s);
    ctx.stroke();
  }
}

function drawGrandstand(ctx, x, y, s, angle, seed) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(8,10,24,0.35)';
  ctx.fillRect(-52 * s + 6, -16 * s + 7, 104 * s, 32 * s);
  ctx.fillStyle = '#d9d4c8';
  ctx.fillRect(-52 * s, -16 * s, 104 * s, 32 * s);
  ctx.fillStyle = '#123a6e';
  ctx.fillRect(-52 * s, -22 * s, 104 * s, 7 * s);
  const crowdColours = ['#e8443a', '#ffd23c', '#4ad2ff', '#ffffff', '#ff8c42', '#8dff9a'];
  const rng = seededRandom(seed);
  for (let row = 0; row < 4; row++) {
    for (let seat = 0; seat < 22; seat++) {
      ctx.fillStyle = crowdColours[Math.floor(rng() * crowdColours.length)];
      ctx.beginPath();
      ctx.arc((-48 + seat * 4.4 + rng() * 1.6) * s, (-10 + row * 6.5 + rng() * 1.4) * s, 1.7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function paintFinishGrandstands(ctx, circuit, view) {
  const spots = [
    { s: circuit.length - 190, lat: TRACK_WIDTH / 2 + 105, seed: 4100 + circuit.index },
    { s: 150, lat: TRACK_WIDTH / 2 + 105, seed: 5200 + circuit.index },
    { s: circuit.length - 190, lat: -(TRACK_WIDTH / 2 + 105), seed: 6300 + circuit.index },
  ];
  for (const spot of spots) {
    const p = pointAtLateral(circuit, spot.s, spot.lat);
    const [x, y] = view.project(p.x, p.y);
    if (x < -140 || x > 1420 || y < -140 || y > 860) continue;
    drawGrandstand(ctx, x, y, view.scale * 2, p.angle, spot.seed);
  }
}

export function paintTerrainTexture(ctx, circuit, view) {
  const spots = scatterSpots(circuit, 46, 30, 320, 991 + circuit.index * 77);
  const s = view.scale * 2;
  for (const spot of spots) {
    const [x, y] = view.project(spot.x, spot.y);
    if (x < -70 || x > 1350 || y < -70 || y > 790) continue;
    if (circuit.terrain === 'harbor') {
      if (spot.r > 0.45) drawContainerStack(ctx, x, y, s, spot.r);
      else drawTree(ctx, x, y, s * 0.9, '#2e5e44', '#4a9e62');
    } else if (circuit.terrain === 'salt') {
      if (spot.r > 0.4) drawSaltPan(ctx, x, y, s, spot.r);
      else drawTree(ctx, x, y, s * 0.7, '#7a6a4a', '#a88e5e');
    } else if (circuit.terrain === 'mangrove') {
      drawTree(ctx, x, y, s * (0.9 + spot.r * 0.5), '#1e4a30', '#3e8a52');
    } else if (circuit.terrain === 'market') {
      if (spot.r > 0.5) drawMarketStall(ctx, x, y, s, spot.r);
      else drawLanternPost(ctx, x, y, s, spot.r);
    } else if (circuit.terrain === 'quarry' || circuit.terrain === 'ember') {
      if (spot.r > 0.5) drawQuarryTerrace(ctx, x, y, s);
      else drawTree(ctx, x, y, s * 0.75, '#5e4a2e', '#8a6e3e');
    } else if (circuit.terrain === 'tide') {
      if (spot.r > 0.5) drawTideGate(ctx, x, y, s, spot.r);
      else drawTree(ctx, x, y, s * 0.8, '#2a4a3e', '#42705c');
    } else if (circuit.terrain === 'ash') {
      if (spot.r > 0.62) drawCraterGlow(ctx, x, y, s * 0.8);
      else drawTree(ctx, x, y, s * 0.8, '#3a2c44', '#5e4462');
    } else if (circuit.terrain === 'dunes') {
      if (spot.r > 0.3) drawDuneMound(ctx, x, y, s, spot.r);
      else drawTree(ctx, x, y, s * 0.65, '#7a6a3a', '#a88e4e');
    } else if (circuit.terrain === 'frost') {
      if (spot.r > 0.35) drawIcePatch(ctx, x, y, s, spot.r);
      else drawContainerStack(ctx, x, y, s * 0.9, spot.r);
    } else if (circuit.terrain === 'willow') {
      if (spot.r > 0.4) drawWillowTree(ctx, x, y, s);
      else drawTree(ctx, x, y, s * 0.9, '#2e5e3a', '#4a9e52');
    } else {
      drawTree(ctx, x, y, s, '#2c4a34', '#4a7a52');
    }
  }
}

export function paintLandmarks(ctx, circuit, view, timeNow) {
  const kind = circuit.landmark;
  const spots = [0.08, 0.3, 0.52, 0.74, 0.92];
  for (const f of spots) {
    const out = pointAtLateral(circuit, circuit.length * f, TRACK_WIDTH / 2 + 120);
    const [x, y] = view.project(out.x, out.y);
    if (x < -160 || x > 1440 || y < -160 || y > 880) continue;
    const s = view.scale * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(10,10,26,0.35)';
    ctx.beginPath(); ctx.ellipse(16 * s, 12 * s, 30 * s, 9 * s, 0.5, 0, Math.PI * 2); ctx.fill();
    if (kind === 'lighthouse') {
      ctx.fillStyle = '#f4ead8'; ctx.fillRect(-7 * s, -34 * s, 14 * s, 44 * s);
      ctx.fillStyle = '#e8443a'; ctx.fillRect(-7 * s, -34 * s, 14 * s, 9 * s); ctx.fillRect(-7 * s, -16 * s, 14 * s, 9 * s);
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(0, -38 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
      const sweep = Math.sin(timeNow * 0.7 + f * 9) * 0.6;
      ctx.globalAlpha = 0.18; ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.moveTo(0, -38 * s);
      ctx.lineTo(Math.cos(sweep) * 110 * s, -38 * s + Math.sin(sweep) * 60 * s);
      ctx.lineTo(Math.cos(sweep + 0.35) * 110 * s, -38 * s + Math.sin(sweep + 0.35) * 60 * s);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    } else if (kind === 'caldera') {
      drawCraterGlow(ctx, 0, 0, s * 1.2);
    } else if (kind === 'cranes') {
      ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.moveTo(-16 * s, 16 * s); ctx.lineTo(-16 * s, -30 * s); ctx.lineTo(24 * s, -30 * s); ctx.stroke();
      ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(16 * s, -30 * s); ctx.lineTo(16 * s, -8 * s); ctx.stroke();
      ctx.fillStyle = '#b5523c'; ctx.fillRect(8 * s, -8 * s, 16 * s, 10 * s);
    } else if (kind === 'mangroves') {
      drawTree(ctx, -14 * s, 4 * s, s * 1.1, '#2e6e4a', '#57b24a');
      drawTree(ctx, 10 * s, -6 * s, s * 1.3, '#2e6e4a', '#57b24a');
    } else if (kind === 'quarry' || kind === 'terraces') {
      drawQuarryTerrace(ctx, 0, 0, s * 1.3);
    } else if (kind === 'lanterns') {
      drawLanternPost(ctx, 0, 0, s * 1.5, f);
      drawMarketStall(ctx, 30 * s, 10 * s, s, f * 2);
    } else if (kind === 'tidegates') {
      drawTideGate(ctx, 0, 0, s * 1.4, f);
    } else if (kind === 'dunegrandstand') {
      drawGrandstand(ctx, 0, 0, s * 1.15, 0.2, 7100 + Math.floor(f * 100));
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4 * s;
      ctx.beginPath(); ctx.moveTo(42 * s, 18 * s); ctx.lineTo(42 * s, -26 * s); ctx.stroke();
      const spin = timeNow * 1.4 + f * 7;
      ctx.strokeStyle = '#f4f6fa'; ctx.lineWidth = 3 * s;
      for (let blade = 0; blade < 4; blade++) {
        const a = spin + (blade * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(42 * s, -26 * s);
        ctx.lineTo(42 * s + Math.cos(a) * 20 * s, -26 * s + Math.sin(a) * 20 * s);
        ctx.stroke();
      }
    } else if (kind === 'frostcranes') {
      drawIcePatch(ctx, 0, 10 * s, s * 1.3, f);
      ctx.strokeStyle = '#5e7a94'; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.moveTo(-16 * s, 16 * s); ctx.lineTo(-16 * s, -30 * s); ctx.lineTo(24 * s, -30 * s); ctx.stroke();
      ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(16 * s, -30 * s); ctx.lineTo(16 * s, -8 * s); ctx.stroke();
      ctx.fillStyle = '#dfe9f2'; ctx.fillRect(8 * s, -8 * s, 16 * s, 10 * s);
    } else if (kind === 'willowbridge') {
      ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.arc(0, 16 * s, 34 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.lineWidth = 2 * s;
      for (let plank = -3; plank <= 3; plank++) {
        ctx.beginPath(); ctx.moveTo(plank * 9 * s, -8 * s); ctx.lineTo(plank * 9 * s, 2 * s); ctx.stroke();
      }
      drawWillowTree(ctx, -34 * s, 6 * s, s * 1.1);
      drawWillowTree(ctx, 36 * s, 4 * s, s);
    } else {
      drawSaltPan(ctx, 0, 0, s * 1.2, f);
    }
    ctx.restore();
  }
}
