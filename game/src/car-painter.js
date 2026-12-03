// car-painter.js — twelve silhouettes you can tell apart at thumbnail
// size: knife wedge, tall fin, bubble canopy, exposed-wheel buggy, twin
// booms, slab barge, needle, crane hauler, tiny kart, three-wheel trike,
// hovering skiff and lantern-lit night racer. Drawn large, with shadows.

export function drawCarSilhouette(ctx, car, sx, sy, scale, ghost) {
  const def = car.def;
  const s = (scale || 1) * 1.55;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(car.angle);
  ctx.scale(s, s);
  if (ghost) ctx.globalAlpha = 0.42;
  // long dusk shadow
  ctx.fillStyle = 'rgba(8,10,24,0.42)';
  ctx.beginPath(); ctx.ellipse(8, 9, 24, 12, 0, 0, Math.PI * 2); ctx.fill();
  const bodyColor = ghost ? '#cfe8ff' : def.color;
  const accentColor = ghost ? '#eaf6ff' : def.accent;
  ctx.strokeStyle = 'rgba(10,12,20,0.6)';
  ctx.lineWidth = 1.6;
  const body = (pts) => {
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.closePath(); ctx.fill(); ctx.stroke();
  };
  const wheel = (x, y, r) => {
    ctx.fillStyle = '#14181f';
    ctx.beginPath(); ctx.arc(x, y, r || 5.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fb2c8';
    ctx.beginPath(); ctx.arc(x, y, (r || 5.6) * 0.4, 0, Math.PI * 2); ctx.fill();
  };
  const kind = def.silhouette;
  if (kind === 'buggy') { wheel(16, -15, 7); wheel(16, 15, 7); wheel(-15, -15, 7); wheel(-15, 15, 7); }
  else if (kind === 'trike') { wheel(18, 0, 6.4); wheel(-14, -13, 6.4); wheel(-14, 13, 6.4); }
  else if (kind === 'kart') { wheel(12, -12, 5); wheel(12, 12, 5); wheel(-11, -12, 5); wheel(-11, 12, 5); }
  else if (kind === 'hover') { /* no wheels: skirt glow below */ }
  else { wheel(14, -12); wheel(14, 12); wheel(-14, -12); wheel(-14, 12); }

  if (kind === 'hover') {
    ctx.fillStyle = 'rgba(141,255,154,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 15, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (kind === 'wedge') body([[27, 0], [7, -11], [-19, -13], [-19, 13], [7, 11]]);
  else if (kind === 'needle') body([[29, 0], [3, -7.5], [-22, -8.5], [-22, 8.5], [3, 7.5]]);
  else if (kind === 'barge') body([[20, -12], [22, 0], [20, 12], [-20, 14], [-20, -14]]);
  else if (kind === 'hauler') body([[22, -11], [22, 11], [-17, 12], [-17, -12]]);
  else if (kind === 'kart') body([[16, -9], [18, 0], [16, 9], [-13, 10], [-13, -10]]);
  else if (kind === 'trike') body([[24, 0], [2, -10], [-18, -12], [-18, 12], [2, 10]]);
  else if (kind === 'hover') body([[24, -8], [26, 0], [24, 8], [-20, 12], [-20, -12]]);
  else body([[22, -10], [24, 0], [22, 10], [-19, 12], [-19, -12]]);

  ctx.fillStyle = accentColor;
  if (kind === 'fin') {
    ctx.fillRect(-21, -2.5, 15, 5);
    ctx.beginPath(); ctx.moveTo(-21, -13); ctx.lineTo(-13, 0); ctx.lineTo(-21, 13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(3, 0, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'canopy') {
    ctx.beginPath(); ctx.ellipse(1, 0, 12, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.ellipse(-2, -2.5, 5, 3, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'twin') {
    ctx.fillRect(-24, -12, 10, 5.5); ctx.fillRect(-24, 6.5, 10, 5.5);
    ctx.fillRect(-24, -2, 6, 4);
    ctx.beginPath(); ctx.arc(3, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'hauler') {
    ctx.fillRect(-5, -3.5, 22, 7);
    ctx.fillRect(13, -3.5, 4.5, 13);
    ctx.fillRect(-14, -9, 10, 18);
  } else if (kind === 'buggy') {
    ctx.fillRect(-9, -7, 15, 14);
    ctx.strokeStyle = 'rgba(10,12,20,0.6)';
    ctx.strokeRect(-9, -7, 15, 14);
  } else if (kind === 'barge') {
    ctx.fillRect(-13, -9, 19, 18);
    ctx.fillRect(8, -6, 8, 12);
  } else if (kind === 'kart') {
    ctx.beginPath(); ctx.arc(-1, 0, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-14, -11, 5, 22);
  } else if (kind === 'trike') {
    ctx.beginPath(); ctx.ellipse(-2, 0, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-19, -12, 5, 24);
  } else if (kind === 'hover') {
    ctx.beginPath(); ctx.ellipse(2, 0, 10, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-20, -3, 8, 6);
  } else if (kind === 'lantern') {
    ctx.beginPath(); ctx.ellipse(1, 0, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(-17, -8, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-17, 8, 3.4, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.ellipse(0, 0, 8.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  // nose stripe + number roundel
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(15, -2.2, 9, 4.4);
  ctx.beginPath(); ctx.arc(6, 0, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14181f';
  ctx.font = '800 6.5px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String((car.number || 7) % 99), 6, 2.3);
  ctx.textAlign = 'left';
  ctx.restore();
}
