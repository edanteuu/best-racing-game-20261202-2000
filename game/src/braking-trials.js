// braking-trials.js — twenty-four short challenges about one skill:
// braking early. Boards read 150, 100, 50; stop in the box, or clip the
// apex inside the target window, and the trial grades your nerve.

export const TRIAL_KINDS = ['stop-box', 'apex-window', 'late-save', 'drift-stop'];

export function buildBrakeTrials(circuit) {
  const trials = [];
  const zones = circuit.brakingZones.length ? circuit.brakingZones : [{ apexS: circuit.length * 0.3, strength: 0.6 }];
  for (let i = 0; i < 24; i++) {
    const zone = zones[i % zones.length];
    const kind = TRIAL_KINDS[i % TRIAL_KINDS.length];
    const tier = Math.floor(i / 6); // 0 gentle .. 3 brutal
    trials.push({
      number: i + 1,
      kind,
      apexS: zone.apexS,
      startS: (zone.apexS - 620 - tier * 60 + circuit.length) % circuit.length,
      targetSpeed: Math.max(52, 150 - tier * 22 - (i % 3) * 9),
      window: Math.max(16, 44 - tier * 7),
      passScore: 55 + tier * 8,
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
  };
  return 'Trial ' + n + ' — ' + names[kind];
}

function trialHint(kind) {
  const hints = {
    'stop-box': 'Brake at the 100 board. Stop inside the glowing box.',
    'apex-window': 'Cross the apex inside the speed window. Early beats brave.',
    'late-save': 'Full speed to the 50 board, then save it without scraping.',
    'drift-stop': 'Drift the bend, then stop on the line. Style counts.',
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

  if (trial.kind === 'apex-window' || trial.kind === 'late-save') {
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
