// audio-synth.js — every sound is synthesised: engine hum, drift screech,
// countdown beeps and the finish jingle. No audio files, nothing to load.

export function makeAudioEngine() {
  return { ctx: null, master: null, engineOsc: null, engineGain: null, screechGain: null, muted: false, started: false };
}

export function startAudio(engine) {
  if (engine.started) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    engine.ctx = new AC();
    engine.master = engine.ctx.createGain();
    engine.master.gain.value = 0.16;
    engine.master.connect(engine.ctx.destination);

    engine.engineOsc = engine.ctx.createOscillator();
    engine.engineOsc.type = 'sawtooth';
    engine.engineOsc.frequency.value = 55;
    engine.engineGain = engine.ctx.createGain();
    engine.engineGain.gain.value = 0;
    const engineFilter = engine.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass'; engineFilter.frequency.value = 420;
    engine.engineOsc.connect(engineFilter); engineFilter.connect(engine.engineGain); engine.engineGain.connect(engine.master);
    engine.engineOsc.start();

    const noiseLen = engine.ctx.sampleRate;
    const noiseBuf = engine.ctx.createBuffer(1, noiseLen, engine.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;
    const noise = engine.ctx.createBufferSource();
    noise.buffer = noiseBuf; noise.loop = true;
    const band = engine.ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 1800; band.Q.value = 2.2;
    engine.screechGain = engine.ctx.createGain();
    engine.screechGain.gain.value = 0;
    noise.connect(band); band.connect(engine.screechGain); engine.screechGain.connect(engine.master);
    noise.start();
    engine.started = true;
  } catch (e) { /* audio is optional polish */ }
}

export function updateEngineSound(engine, car, racing) {
  if (!engine.started || engine.muted) return;
  const t = engine.ctx.currentTime;
  const speed = Math.abs(car.speed);
  const freq = 52 + speed * 0.42 + (car.boostTime > 0 ? 26 : 0);
  engine.engineOsc.frequency.setTargetAtTime(freq, t, 0.05);
  engine.engineGain.gain.setTargetAtTime(racing ? 0.16 + Math.min(0.12, speed / 2400) : 0, t, 0.08);
  engine.screechGain.gain.setTargetAtTime(car.drifting ? 0.11 : (car.scraping ? 0.07 : 0), t, 0.05);
}

function tone(engine, freq, dur, type, gainVal, delay) {
  if (!engine.started || engine.muted) return;
  const t0 = engine.ctx.currentTime + (delay || 0);
  const osc = engine.ctx.createOscillator();
  const g = engine.ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gainVal || 0.2, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g); g.connect(engine.master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export function playCountdownBeep(engine, isGo) {
  tone(engine, isGo ? 880 : 440, isGo ? 0.42 : 0.18, 'square', 0.14);
}

export function playApexChime(engine) {
  tone(engine, 1046, 0.14, 'sine', 0.16);
  tone(engine, 1568, 0.2, 'sine', 0.12, 0.06);
}

export function playFinishJingle(engine) {
  [523, 659, 784, 1046].forEach((f, i) => tone(engine, f, 0.3, 'triangle', 0.18, i * 0.12));
}

export function toggleMute(engine) {
  engine.muted = !engine.muted;
  if (engine.master) engine.master.gain.value = engine.muted ? 0 : 0.16;
  return engine.muted;
}
