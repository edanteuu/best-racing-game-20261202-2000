// braking-trials.js — forty-eight short challenges about one skill:
// braking early. Boards read 150, 100, 50; stop in the box, clip the apex
// inside the target window, save a late brake, drift to a stop, hold a
// snow apex or splash the ford — eight trial kinds across six tiers from
// gentle to brutal: 8 kinds x 6 tiers = 48 trials.

export const TRIAL_KINDS = ['stop-box', 'apex-window', 'late-save', 'drift-stop', 'wet-apex', 'night-stop', 'snow-apex', 'ford-splash'];
export const TRIAL_COUNT = 48;

export function buildBrakeTrials(circuit) {
  const trials = [];
  const zones = circuit.brakingZones.length ? circuit.brakingZones : [{ apexS: circuit.length * 0.3, strength: 0.6 }];
  for (let i = 0; i < TRIAL_COUNT; i++) {
    const zone = zones[i % zones.length];
    const kind = TRIAL_KINDS[i % TRIAL_KINDS.length];
    const tier = Math.floor(i / 8); // 0 gentle .. 5 brutal (8 kinds per tier)
    trials.push({
      number: i + 1,
      kind,
      apexS: zone.apexS,
      startS: (zone.apexS - 620 - tier * 55 + circuit.length) % circuit.length,
      targetSpeed: Math.max(48, 155 - tier * 18 - (i % 3) * 8),
      window: Math.max(14, 46 - tier * 6),
      passScore: 52 + tier * 7,
      title: trialTitle(kind, i + 1),
      hint: trialHint(kind),
    });
  }
  return trials;
}

function trialTitle(kind, n) {
  const names = {
    'stop-box': 'Stop in the Box', 'apex-window': 'Apex Window',
    'late-save': 'Late Save', 'drift-stop': 'Drift and Stop',
    'wet-apex': 'Wet Apex', 'night-stop': 'Night Stop',
    'snow-apex': 'Snow Apex', 'ford-splash': 'Ford Splash',
  };
  return 'Trial ' + n + ' — ' + names[kind];
}

function trialHint(kind) {
  const hints = {
    'stop-box': 'Brake at the 100 board. Stop inside the glowing box.',
    'apex-window': 'Cross the apex inside the speed window. Early beats brave.',
    'late-save': 'Full speed to the 50 board, then save it without scraping.',
    'drift-stop': 'Drift the bend, then stop on the line. Style counts.',
    'wet-apex': 'Rain grip: brake a full board earlier than dry.',
    'night-stop': 'Headlights only: read the boards, trust the glow.',
    'snow-apex': 'Snow grip 0.74: brake at 150, feather the apex, no heroics.',
    'ford-splash': 'Splash the ford at target speed — lift early, ride the water.',
  };
  return hints[kind];
}

export function makeTrialRun(trial) {
  return { trial, score: 0, done: false, brakedAt: null, apexSpeed: null, scraped: false, drifted: false, verdict: '' };
}

export function scoreTrialMoment(run, car, circuit) {
  const trial = run.trial;
  let d = car.progress - trial.apexS;
  if (d < -circuit.length / 2) d += circuit.length;
  if (d > circuit.length / 2) d -= circuit.length;
  const speed = Math.abs(car.speed);
  if (car.scraping) run.scraped = true;
  if (car.drifting) run.drifted = true;
  if (run.brakedAt == null && speed > 40) run._seenSpeed = speed;

  if (trial.kind === 'apex-window' || trial.kind === 'late-save' || trial.kind === 'wet-apex' || trial.kind === 'snow-apex' || trial.kind === 'ford-splash') {
    if (Math.abs(d) < 20 && run.apexSpeed == null) {
      run.apexSpeed = speed;
      const err = Math.abs(speed - trial.targetSpeed);
      run.score = Math.max(0, 100 - err * 1.4 - (run.scraped ? 25 : 0));
      run.done = true;
      run.verdict = run.score >= trial.passScore ? 'APEX NAILED' : (speed > trial.targetSpeed ? 'TOO HOT — brake earlier' : 'TOO TIMID — carry more speed');
    }
  } else {
    if (Math.abs(d) < trial.window && speed < 14) {
      const offset = Math.abs(d);
      let score = 100 - offset * 1.6 - (run.scraped ? 25 : 0);
      if (trial.kind === 'drift-stop' && run.drifted) score += 10;
      run.score = Math.max(0, Math.min(100, score));
      run.done = true;
      run.verdict = run.score >= trial.passScore ? 'STOPPED TRUE' : 'STOPPED — tighten the box';
    } else if (d > trial.window + 90) {
      run.score = Math.max(0, 40 - (run.scraped ? 20 : 0));
      run.done = true;
      run.verdict = 'OVERSHOT — the 100 board was the cue';
    }
  }
  return run;
}

export function trialMedal(score) {
  if (score >= 90) return 'GOLD';
  if (score >= 75) return 'SILVER';
  if (score >= 55) return 'BRONZE';
  return '—';
}
