// weather-and-surfaces.js — rain, night, dawn, dusk, noon heat and snow
// change how the harbor drives: rain cuts grip and throws spray, snow
// cuts it further and throws powder, night lights the road with
// headlight cones, dawn warms the stone, noon bakes it, dusk stretches
// the shadows. The willow ford splashes where the road crosses water.

export function weatherGripFactor(weather) {
  if (weather === 'rain') return 0.82;
  if (weather === 'snow') return 0.74;
  if (weather === 'night') return 0.94;
  if (weather === 'dawn') return 0.97;
  return 1;
}

export function weatherLabel(weather) {
  if (weather === 'rain') return 'RAIN — grip down, spray up';
  if (weather === 'snow') return 'SNOW — grip down, powder up';
  if (weather === 'night') return 'NIGHT — headlights on';
  if (weather === 'dawn') return 'DAWN — stone warming';
  if (weather === 'noon') return 'NOON — heat shimmer, full grip';
  return 'DUSK — long shadows';
}

export function drawSnowfall(ctx, timeNow, strength) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  const n = Math.floor(110 * (strength || 1));
  for (let i = 0; i < n; i++) {
    const seed = (i * 173.3 + Math.floor(timeNow * 9) * 47.7) % 991;
    const x = ((seed * 1.47 + Math.sin(timeNow * 1.6 + i) * 14) % 1280 + 1280) % 1280;
    const y = ((seed * 2.31 + timeNow * 130) % 720 + 720) % 720;
    ctx.beginPath();
    ctx.arc(x, y, 1.6 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFordSplashes(ctx, cars, view, circuit) {
  const fordZone = circuit.brakingZones.find((z) => z.name === 'Ford Splash');
  if (!fordZone) return;
  ctx.save();
  for (const car of cars) {
    if (car.x > 90000 || Math.abs(car.speed) < 80) continue;
    let d = car.progress - fordZone.apexS;
    if (d < -circuit.length / 2) d += circuit.length;
    if (d > circuit.length / 2) d -= circuit.length;
    if (Math.abs(d) > 130) continue;
    const [x, y] = view.project(car.x, car.y);
    const s = view.scale * 2;
    ctx.strokeStyle = 'rgba(190,235,255,0.85)';
    ctx.lineWidth = 2.4;
    for (let k = -2; k <= 2; k++) {
      const bx = x - Math.cos(car.angle) * 18 * s + Math.cos(car.angle + Math.PI / 2) * k * 7 * s;
      const by = y - Math.sin(car.angle) * 18 * s + Math.sin(car.angle + Math.PI / 2) * k * 7 * s;
      ctx.beginPath();
      ctx.arc(bx, by, (10 + Math.abs(k) * 3) * s, car.angle + Math.PI * 0.7, car.angle + Math.PI * 1.3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(220,245,255,0.7)';
    ctx.beginPath();
    ctx.arc(x - Math.cos(car.angle) * 22 * s, y - Math.sin(car.angle) * 22 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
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

export function drawSprayPlumes(ctx, cars, view, kind) {
  ctx.save();
  for (const car of cars) {
    if (car.x > 90000 || Math.abs(car.speed) < 120) continue;
    const [x, y] = view.project(car.x, car.y);
    const back = 26 * view.scale * 2;
    const bx = x - Math.cos(car.angle) * back;
    const by = y - Math.sin(car.angle) * back;
    const grad = ctx.createRadialGradient(bx, by, 2, bx, by, 34 * view.scale * 2);
    if (kind === 'snow') {
      grad.addColorStop(0, 'rgba(255,255,255,0.65)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
    } else {
      grad.addColorStop(0, 'rgba(220,238,255,0.5)');
      grad.addColorStop(1, 'rgba(220,238,255,0)');
    }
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
