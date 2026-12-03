// drift-effects.js — speed you can see: drift smoke arcs, scrape sparks,
// boost flames, tyre marks and screen-edge speed streaks, so a slide
// reads silently. All drawing goes through the shared track view.

export function makeEffectPool() {
  return { smoke: [], sparks: [], marks: [], streakSeed: 7 };
}

export function emitDriftSmoke(pool, car, dt) {
  if (!car.drifting && !car.scraping) return;
  const rearX = car.x - Math.cos(car.angle) * 16;
  const rearY = car.y - Math.sin(car.angle) * 16;
  const count = car.drifting ? 3 : 1;
  for (let i = 0; i < count; i++) {
    pool.smoke.push({
      x: rearX + (Math.random() - 0.5) * 10, y: rearY + (Math.random() - 0.5) * 10,
      vx: -car.vx * 0.12 + (Math.random() - 0.5) * 24, vy: -car.vy * 0.12 + (Math.random() - 0.5) * 24,
      life: 0, maxLife: 0.75 + Math.random() * 0.4, size: 7 + Math.random() * 8,
    });
  }
  if (car.drifting) {
    pool.marks.push({ x: rearX, y: rearY, life: 0, maxLife: 6 });
    if (pool.marks.length > 900) pool.marks.splice(0, pool.marks.length - 900);
  }
  if (pool.smoke.length > 420) pool.smoke.splice(0, pool.smoke.length - 420);
}

export function emitScrapeSparks(pool, car) {
  if (!car.scraping) return;
  for (let i = 0; i < 4; i++) {
    const a = car.angle + Math.PI + (Math.random() - 0.5) * 1.2;
    pool.sparks.push({
      x: car.x + Math.cos(car.angle) * 14, y: car.y + Math.sin(car.angle) * 14,
      vx: Math.cos(a) * (90 + Math.random() * 160), vy: Math.sin(a) * (90 + Math.random() * 160),
      life: 0, maxLife: 0.28 + Math.random() * 0.22,
    });
  }
  if (pool.sparks.length > 260) pool.sparks.splice(0, pool.sparks.length - 260);
}

export function stepEffects(pool, dt) {
  for (const p of pool.smoke) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.size += dt * 26; }
  pool.smoke = pool.smoke.filter((p) => p.life < p.maxLife);
  for (const p of pool.sparks) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92; }
  pool.sparks = pool.sparks.filter((p) => p.life < p.maxLife);
  for (const p of pool.marks) p.life += dt;
  pool.marks = pool.marks.filter((p) => p.life < p.maxLife);
}

export function drawTyreMarks(ctx, pool, view) {
  ctx.save();
  for (const p of pool.marks) {
    const t = p.life / p.maxLife;
    const [sx, sy] = view.project(p.x, p.y);
    ctx.beginPath();
    ctx.arc(sx, sy, 3.2 * view.scale * 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,18,26,' + (0.4 * (1 - t)).toFixed(3) + ')';
    ctx.fill();
  }
  ctx.restore();
}

export function drawSmokeArc(ctx, pool, view) {
  for (const p of pool.smoke) {
    const t = p.life / p.maxLife;
    const [sx, sy] = view.project(p.x, p.y);
    if (sx < -60 || sx > 1340 || sy < -60 || sy > 780) continue;
    ctx.beginPath();
    ctx.arc(sx, sy, p.size * view.scale * 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(205,218,238,' + (0.55 * (1 - t)).toFixed(3) + ')';
    ctx.fill();
  }
}

export function drawScrapeSparks(ctx, pool, view) {
  ctx.lineWidth = 3;
  for (const p of pool.sparks) {
    const t = p.life / p.maxLife;
    const [sx, sy] = view.project(p.x, p.y);
    ctx.strokeStyle = 'rgba(255,' + Math.round(190 - t * 90) + ',70,' + (1 - t).toFixed(3) + ')';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - p.vx * 0.07 * view.scale * 2, sy - p.vy * 0.07 * view.scale * 2);
    ctx.stroke();
  }
}

export function drawBoostFlame(ctx, car, view, timeNow) {
  if (car.boostTime <= 0) return;
  const [sx, sy] = view.project(car.x, car.y);
  const flicker = 0.75 + Math.sin(timeNow * 40 + car.x) * 0.25;
  const s = view.scale * 2;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(car.angle);
  ctx.scale(s, s);
  const grad = ctx.createLinearGradient(-14, 0, -14 - 44 * flicker, 0);
  grad.addColorStop(0, 'rgba(160,240,255,0.95)');
  grad.addColorStop(0.5, 'rgba(80,180,255,0.55)');
  grad.addColorStop(1, 'rgba(80,120,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-13, -6); ctx.lineTo(-14 - 44 * flicker, 0); ctx.lineTo(-13, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawSpeedStreaks(ctx, car, timeNow) {
  const speed = Math.abs(car.speed);
  if (speed < 150) return;
  const intensity = Math.min(1, (speed - 150) / 220);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.2 + intensity * 0.34).toFixed(3) + ')';
  ctx.lineWidth = 2.5;
  const count = Math.round(8 + intensity * 16);
  for (let i = 0; i < count; i++) {
    const phase = ((timeNow * (2.4 + intensity * 3) + i * 0.618) % 1);
    const edge = i % 4;
    const along = ((i * 173) % 1100) + 90;
    const len = 34 + intensity * 80 * phase;
    ctx.beginPath();
    if (edge === 0) { ctx.moveTo(along, 6); ctx.lineTo(along, 6 + len); }
    else if (edge === 1) { ctx.moveTo(along, 714); ctx.lineTo(along, 714 - len); }
    else if (edge === 2) { ctx.moveTo(6, (along % 620) + 50); ctx.lineTo(6 + len, (along % 620) + 50); }
    else { ctx.moveTo(1274, (along % 620) + 50); ctx.lineTo(1274 - len, (along % 620) + 50); }
    ctx.stroke();
  }
  ctx.restore();
}

export function fovKickFor(car) {
  const speed = Math.abs(car.speed);
  let kick = Math.max(0, (speed - 190) / 260) * 0.05;
  if (car.boostTime > 0) kick += 0.03;
  return Math.min(0.09, kick);
}
