// input-controls.js — keyboard, mouse steering and touch buttons.
// One read per frame returns throttle, brake, steer and drift in car terms.

export function makeInputState() {
  return {
    keys: {}, pressed: {}, mouseSteer: 0, mouseActive: false,
    touch: { throttle: false, brake: false, left: false, right: false, drift: false },
  };
}

export function attachInput(state, canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (!state.keys[k]) state.pressed[k] = true;
    state.keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { state.keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    state.mouseSteer = Math.max(-1, Math.min(1, nx * 1.4));
    state.mouseActive = true;
  });
  canvas.addEventListener('mousedown', () => { state.pressed['mouse'] = true; state.keys['mouse'] = true; });
  window.addEventListener('mouseup', () => { state.keys['mouse'] = false; });
  canvas.addEventListener('touchstart', (e) => { handleTouch(state, canvas, e, true); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', (e) => { handleTouch(state, canvas, e, true); e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchend', (e) => { handleTouch(state, canvas, e, false); e.preventDefault(); }, { passive: false });
}

function handleTouch(state, canvas, e, active) {
  const rect = canvas.getBoundingClientRect();
  state.touch = { throttle: false, brake: false, left: false, right: false, drift: false };
  if (!active) return;
  for (const t of e.touches) {
    const x = ((t.clientX - rect.left) / rect.width) * 1280;
    const y = ((t.clientY - rect.top) / rect.height) * 720;
    if (x < 180 && y > 520) state.touch.left = true;
    else if (x > 220 && x < 400 && y > 520) state.touch.right = true;
    else if (x > 1080 && y > 520) state.touch.throttle = true;
    else if (x > 900 && x < 1060 && y > 520) state.touch.brake = true;
    else if (y < 200) state.touch.drift = true;
  }
}

export function readDriveInput(state) {
  const k = state.keys;
  let steer = 0;
  if (k['a'] || k['arrowleft'] || state.touch.left) steer -= 1;
  if (k['d'] || k['arrowright'] || state.touch.right) steer += 1;
  if (steer === 0 && state.mouseActive && (k['w'] || k['arrowup'] || k['mouse'])) steer = state.mouseSteer * 0.7;
  const throttle = (k['w'] || k['arrowup'] || k['mouse'] || state.touch.throttle) ? 1 : 0;
  const brake = (k['s'] || k['arrowdown'] || state.touch.brake) ? 1 : 0;
  const drift = !!(k[' '] || k['shift'] || state.touch.drift);
  return { steer, throttle, brake, drift };
}

export function consumePress(state, key) {
  if (state.pressed[key]) { state.pressed[key] = false; return true; }
  return false;
}

export function clearPresses(state) { state.pressed = {}; }

export function menuDirection(state) {
  if (consumePress(state, 'arrowleft') || consumePress(state, 'a')) return -1;
  if (consumePress(state, 'arrowright') || consumePress(state, 'd')) return 1;
  if (consumePress(state, 'arrowup') || consumePress(state, 'w')) return -2;
  if (consumePress(state, 'arrowdown') || consumePress(state, 's')) return 2;
  return 0;
}

export function confirmPressed(state) {
  return consumePress(state, 'enter') || consumePress(state, ' ') || consumePress(state, 'mouse');
}
