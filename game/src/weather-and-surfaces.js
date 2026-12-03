// weather-and-surfaces.js — rain, night, dawn and dusk change how the
// harbor drives: rain cuts grip and throws spray, night lights the road
// with headlight cones, dawn warms the stone, dusk stretches the shadows.

export function weatherGripFactor(weather) {
  if (weather === 'rain') return 0.82;
  if (weather === 'night') return 0.94;
  if (weather === 'dawn') return 0.97;
  return 1;
}

export function weatherLabel(weather) {
  if (weather === 'rain') return 'RAIN — grip down, spray up';
  if (weather === 'night') return 'NIGHT — headlights on';
  if (weather === 'dawn') return 'DAWN — stone warming';
  return 'DUSK — long shadows';
}

export function drawRainStreaks(ctx, view, timeNow, strength) {
  ctx.save();
  ctx.strokeStyle = 'rgba(190,220,255,0.4)';
  ctx.lineWidth = 1.6;
  const n = Math.floor(90 * (strength || 1));
  for (let i = 0; i < n; i++) {
    const seed = (i * 137.5 + Math.floor(timeNow * 14) * 61.3) % 997;
    const x = ((seed * 1.31) % 1280 + 1280) % 1280;
    const y = ((seed * 2.17 + timeNow * 420) % 720 + 720) % 720;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 22);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSprayPlumes(ctx, cars, view) {
  ctx.save();
  for (const car of cars) {
    if (car.x > 90000 || Math.abs(car.speed) < 120) continue;
    const [x, y] = view.project(car.x, car.y);
    const back = 26 * view.scale * 2;
    const bx = x - Math.cos(car.angle) * back;
    const by = y - Math.sin(car.angle) * back;
    const grad = ctx.createRadialGradient(bx, by, 2, bx, by, 34 * view.scale * 2);
    grad.addColorStop(0, 'rgba(220,238,255,0.5)');
    grad.addColorStop(1, 'rgba(220,238,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx, by, 34 * view.scale * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHeadlightCones(ctx, cars, view) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const car of cars) {
    if (car.x > 90000) continue;
    const [x, y] = view.project(car.x, car.y);
    const len = 150 * view.scale * 2;
    const spread = 0.42;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, len);
    grad.addColorStop(0, 'rgba(255,240,190,0.34)');
    grad.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, len, car.angle - spread, car.angle + spread);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawNightVignette(ctx, weather) {
  if (weather !== 'night') return;
  const grad = ctx.createRadialGradient(640, 360, 240, 640, 360, 760);
  grad.addColorStop(0, 'rgba(4,6,18,0)');
  grad.addColorStop(1, 'rgba(4,6,18,0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
}
