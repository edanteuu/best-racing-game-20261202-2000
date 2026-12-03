// track-geometry.js — nine harbor circuits as closed waypoint loops.
// Each circuit keeps a silhouette you can recognise from one screenshot:
// a caldera ring, a nine-bend causeway, a tightening salt spiral, a braided
// mangrove delta, stepped quarry terraces, a lighthouse cape, a lantern
// market loop, a tidal gate run and ember terraces at dawn. Terrain,
// weather and corner names differ per circuit so no two play alike.

export const TRACK_WIDTH = 118;
export const SHOULDER_WIDTH = 26;

const CIRCUIT_DEFS = [
  {
    id: 'caldera', name: 'Caldera Rim', landmark: 'caldera', terrain: 'ash',
    tagline: 'Ring the glowing crater — two long climbs, one blind drop.',
    surface: 'ash tarmac', weather: 'dusk', km: '4.6 KM',
    sky: ['#2a1e3f', '#7a3b5e', '#e8836b'], water: '#1d2f52', land: '#4a3550', ground: '#3d2c44',
    corners: ['Crater Gate', 'Ashfall', 'Blind Drop', 'Ember Shelf', 'Rim Run'],
    points: [[0,-520],[300,-460],[480,-240],[430,40],[520,300],[300,470],[0,520],[-320,450],[-500,180],[-440,-120],[-330,-380]],
  },
  {
    id: 'causeway', name: 'Causeway Nine', landmark: 'cranes', terrain: 'harbor',
    tagline: 'Nine bends over open water — nowhere to hide a late brake.',
    surface: 'wet concrete', weather: 'rain', km: '5.1 KM',
    sky: ['#0e1a30', '#2c4a6e', '#7a8ea8'], water: '#12304e', land: '#33414e', ground: '#243544',
    corners: ['Crane One', 'Tide Bend', 'Sluice', 'Ninefold', 'Breakwater', 'Gantry Run'],
    points: [[-560,320],[-360,120],[-520,-140],[-240,-300],[60,-180],[240,-360],[480,-220],[380,60],[560,300],[240,420],[-80,300],[-320,440]],
  },
  {
    id: 'spiral', name: 'Salt Spiral', landmark: 'saltpans', terrain: 'salt',
    tagline: 'The spiral tightens every lap — brake earlier than feels right.',
    surface: 'salt crust', weather: 'dawn', km: '4.2 KM',
    sky: ['#3a2a4e', '#b06a7a', '#f6c98a'], water: '#4a4a6e', land: '#8a6a5e', ground: '#c9a87e',
    corners: ['First Pan', 'Tightening', 'Brine Hook', 'Whiteout', 'Spiral Heart'],
    points: [[0,-540],[340,-430],[520,-140],[380,160],[120,60],[-40,260],[180,430],[-180,500],[-480,300],[-540,-60],[-360,-340]],
  },
  {
    id: 'braid', name: 'Mangrove Braid', landmark: 'mangroves', terrain: 'mangrove',
    tagline: 'Braided channels, short straights — the pack never breaks up.',
    surface: 'muddy tarmac', weather: 'dusk', km: '4.4 KM',
    sky: ['#12281f', '#3e6e5a', '#e8b06b'], water: '#14352e', land: '#2e4a3a', ground: '#24402f',
    corners: ['Root Bend', 'Braid Split', 'Canopy', 'Mud Shelf', 'Delta Gate'],
    points: [[-520,-300],[-200,-420],[140,-300],[60,-60],[360,-140],[520,120],[240,240],[320,440],[0,520],[-300,380],[-180,140],[-480,60]],
  },
  {
    id: 'quarry', name: 'Quarry Steps', landmark: 'quarry', terrain: 'quarry',
    tagline: 'Terraced hairpins climb in steps — drift the landings.',
    surface: 'gravel-edged stone', weather: 'dusk', km: '3.9 KM',
    sky: ['#2e1f16', '#8e5a3e', '#f2a65a'], water: '#24304a', land: '#5c4530', ground: '#6e5238',
    corners: ['Step One', 'Landing', 'Crusher', 'Terrace Top', 'Gravel Fall'],
    points: [[-480,420],[-480,-60],[-240,-60],[-240,-340],[40,-340],[40,-80],[300,-80],[300,-380],[520,-160],[420,180],[140,320],[-120,180]],
  },
  {
    id: 'cape', name: 'Cape Beacon', landmark: 'lighthouse', terrain: 'coast',
    tagline: 'Round the lighthouse at dusk — the fastest lap of the nine.',
    surface: 'coastal asphalt', weather: 'dusk', km: '4.8 KM',
    sky: ['#101c38', '#35508e', '#f28e6b'], water: '#16345e', land: '#35455e', ground: '#2c3c50',
    corners: ['Beacon Sweep', 'Cliff Edge', 'Harbour Mouth', 'Long Shadow', 'Cape Return'],
    points: [[-560,200],[-380,-180],[-60,-420],[320,-380],[540,-80],[360,180],[520,420],[120,500],[-240,400],[-420,460]],
  },
  {
    id: 'lantern', name: 'Lantern Market', landmark: 'lanterns', terrain: 'market',
    tagline: 'Night racing between lantern stalls — the beam shows the way.',
    surface: 'polished stone', weather: 'night', km: '4.0 KM',
    sky: ['#060a1c', '#14224a', '#3a2a5e'], water: '#0c1836', land: '#2a2444', ground: '#1e1c34',
    corners: ['Lantern Row', 'Stall Bend', 'Moon Gate', 'Night Market', 'Last Lantern'],
    points: [[-540,-220],[-240,-420],[160,-380],[420,-460],[560,-120],[300,60],[480,320],[140,460],[-160,320],[-420,420],[-560,80]],
  },
  {
    id: 'tidegate', name: 'Tidegate Run', landmark: 'tidegates', terrain: 'tide',
    tagline: 'Race the tide gates — flooded corners change every lap.',
    surface: 'flooded concrete', weather: 'rain', km: '4.7 KM',
    sky: ['#0c1626', '#26425e', '#5e7a94'], water: '#10304e', land: '#2c3e4e', ground: '#22303e',
    corners: ['Gate One', 'Flood Bend', 'Sluice Run', 'High Water', 'Gate Return'],
    points: [[0,-540],[380,-360],[300,-60],[540,160],[360,440],[0,380],[-300,520],[-540,240],[-380,-40],[-520,-320]],
  },
  {
    id: 'ember', name: 'Ember Terraces', landmark: 'terraces', terrain: 'ember',
    tagline: 'Dawn over hot terraces — grip fades as the stone warms.',
    surface: 'warm basalt', weather: 'dawn', km: '4.3 KM',
    sky: ['#38203a', '#9e4a5e', '#f6a05e'], water: '#3a2c4e', land: '#5e3a3a', ground: '#6e4438',
    corners: ['First Light', 'Ember Step', 'Warm Stone', 'Terrace Edge', 'Dawn Return'],
    points: [[-500,300],[-520,-160],[-260,-300],[-60,-140],[220,-320],[480,-200],[520,140],[260,300],[300,480],[-40,420],[-280,500]],
  },
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildCircuitSamples(def, samplesPerSpan) {
  const pts = def.points;
  const n = pts.length;
  const samples = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < samplesPerSpan; j++) {
      const [x, y] = catmullRom(p0, p1, p2, p3, j / samplesPerSpan);
      samples.push({ x, y, s: 0, angle: 0, curve: 0 });
    }
  }
  let total = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    a.angle = Math.atan2(dy, dx);
    a.segLen = Math.hypot(dx, dy);
    a.s = total;
    total += a.segLen;
  }
  for (let i = 0; i < samples.length; i++) {
    const prev = samples[(i - 3 + samples.length) % samples.length];
    const next = samples[(i + 3) % samples.length];
    let d = next.angle - prev.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    samples[i].curve = d;
  }
  return { samples, length: total };
}

export function computeBrakingZones(circuit) {
  const zones = [];
  const sm = circuit.samples;
  let runStart = -1, peak = 0, peakIdx = -1;
  for (let i = 0; i <= sm.length; i++) {
    const c = Math.abs(sm[i % sm.length].curve);
    if (c > 0.16) {
      if (runStart < 0) { runStart = i; peak = c; peakIdx = i; }
      else if (c > peak) { peak = c; peakIdx = i; }
    } else if (runStart >= 0) {
      if (i - runStart >= 3) {
        const apexS = sm[peakIdx % sm.length].s;
        zones.push({
          apexS, apexIndex: peakIdx % sm.length,
          strength: Math.min(1, peak / 0.85),
          brakeStartS: (apexS - 260 + circuit.length) % circuit.length,
        });
      }
      runStart = -1;
    }
  }
  zones.forEach((z, i) => {
    z.number = i + 1;
    z.name = circuit.corners[i % circuit.corners.length];
  });
  return zones;
}

export function circuitBounds(circuit) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of circuit.samples) {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
  }
  const pad = TRACK_WIDTH / 2 + 130;
  return { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad };
}

export function makeCircuit(index) {
  const def = CIRCUIT_DEFS[index % CIRCUIT_DEFS.length];
  const built = buildCircuitSamples(def, 14);
  const circuit = { ...def, samples: built.samples, length: built.length, index };
  circuit.brakingZones = computeBrakingZones(circuit);
  circuit.checkpoints = [];
  for (let k = 0; k < 8; k++) circuit.checkpoints.push((circuit.length / 8) * k);
  circuit.sectorEnds = [circuit.length / 3, (circuit.length * 2) / 3, circuit.length];
  circuit.bounds = circuitBounds(circuit);
  return circuit;
}

export function circuitCount() { return CIRCUIT_DEFS.length; }
export function circuitName(index) { return CIRCUIT_DEFS[index % CIRCUIT_DEFS.length].name; }
export function circuitDef(index) { return CIRCUIT_DEFS[index % CIRCUIT_DEFS.length]; }

export function nearestTrackPoint(circuit, x, y, hintIndex) {
  const sm = circuit.samples;
  const n = sm.length;
  let best = hintIndex || 0, bestD = Infinity;
  const span = hintIndex == null ? n : 90;
  const start = hintIndex == null ? 0 : hintIndex - 45;
  for (let k = 0; k < span; k++) {
    const i = ((start + k) % n + n) % n;
    const dx = x - sm[i].x, dy = y - sm[i].y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const p = sm[best];
  const dx = x - p.x, dy = y - p.y;
  const lateral = -Math.sin(p.angle) * dx + Math.cos(p.angle) * dy;
  return { index: best, s: p.s, lateral, dist: Math.sqrt(bestD), angle: p.angle, curve: p.curve };
}

export function trackProgressAt(circuit, s) {
  const len = circuit.length;
  const wrapped = ((s % len) + len) % len;
  const sm = circuit.samples;
  let lo = 0, hi = sm.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (sm[mid].s <= wrapped) lo = mid; else hi = mid - 1;
  }
  const a = sm[lo], b = sm[(lo + 1) % sm.length];
  const t = a.segLen > 0 ? (wrapped - a.s) / a.segLen : 0;
  return {
    x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
    angle: a.angle, curve: a.curve, index: lo, s: wrapped,
  };
}

export function pointAtLateral(circuit, s, lateral) {
  const c = trackProgressAt(circuit, s);
  return {
    x: c.x - Math.sin(c.angle) * lateral,
    y: c.y + Math.cos(c.angle) * lateral,
    angle: c.angle, curve: c.curve,
  };
}

export function surfaceAtPoint(circuit, x, y, hintIndex) {
  const near = nearestTrackPoint(circuit, x, y, hintIndex);
  const half = TRACK_WIDTH / 2;
  if (Math.abs(near.lateral) <= half) return { kind: 'tarmac', grip: 1, drag: 0, near };
  if (Math.abs(near.lateral) <= half + SHOULDER_WIDTH) return { kind: 'shoulder', grip: 0.72, drag: 90, near };
  return { kind: 'offtrack', grip: 0.5, drag: 260, near };
}

export function brakeBoardPositions(circuit, zone) {
  const boards = [];
  for (const metres of [150, 100, 50]) {
    const s = (zone.apexS - metres * 1.7 + circuit.length) % circuit.length;
    const left = pointAtLateral(circuit, s, TRACK_WIDTH / 2 + 16);
    boards.push({ metres, s, x: left.x, y: left.y, angle: left.angle });
  }
  return boards;
}

export function racingLineLateral(circuit, s) {
  const ahead = trackProgressAt(circuit, s + 90);
  const now = trackProgressAt(circuit, s);
  const bend = Math.max(-1, Math.min(1, ahead.curve * 2.2 + now.curve));
  return -bend * (TRACK_WIDTH / 2 - 18);
}

export function sectorAtProgress(circuit, progress) {
  const p = ((progress % circuit.length) + circuit.length) % circuit.length;
  if (p < circuit.sectorEnds[0]) return 0;
  if (p < circuit.sectorEnds[1]) return 1;
  return 2;
}

export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextSeeded() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
