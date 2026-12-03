# TIDELINE GP — 12 cars, 12 circuits, 72 named corners, 48 brake trials, 16-racer packs: brake at the boards, bank boost, win the photo finish

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![make.fun rank](https://make.fun/badge/best-racing-game-20261202-2000/edanteuu/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![make.fun reward](https://make.fun/badge/best-racing-game-20261202-2000/edanteuu/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A harbor grand prix at noon, dusk, dawn, rain, snow and night where
**braking early wins races**. Every corner is announced by numbered
brake boards — **150, 100, 50** — and clipping the glowing apex after an
early brake pays a **+0.3s APEX bonus** with a burst of boost. A battle
camera zooms to the fight while a sector-coloured minimap keeps the
whole circuit shape on screen; a live timing bar, standings with real
gaps, next-corner callouts and rival intel keep every race legible.

## What's inside

- **12 cars** told apart by silhouette and stat bars (SPEED / ACCEL / GRIP /
  BRAKE / DRIFT): Dart Wedge, Finback, Canopy GT, Mud Buggy, Twin Boom,
  Harbor Barge, Needle, Crane Hauler, Dock Kart, Tide Trike, Hover Skiff
  and Lantern Racer — each brakes, grips and drifts differently.
- **12 circuits** with memorable shapes, six named corners each (**72
  named corners** in all), and their own terrain and weather: Caldera
  Rim, Causeway Nine (rain), Salt Spiral (dawn), Mangrove Braid, Quarry
  Steps, Cape Beacon, Lantern Market (night), Tidegate Run (rain), Ember
  Terraces (dawn), Gantry Dunes (noon heat), Frost Quay (snow) and Willow
  Ford (dusk ford splash).
- **16-racer pack racing** with rubber-band AI, slipstream drafting and
  drift-charged boost — the field stays within seconds for a whole race.
  Standings show the real gap behind the leader (+0.18s and counting)
  and how close the whole field is; rival intel names the car ahead,
  how it drives, and how to beat it.
- **6 modes**: Grand Prix (3 laps), Sprint (1 lap, tight rubber-band,
  photo-finish banner under 0.20s), Elimination (last car every 40s is
  out), Drift Attack (120s of chained slides), Time Trial (race your
  saved ghost), and **48 Brake Trials** in eight kinds (incl. Snow Apex
  and Ford Splash) across six tiers.
- **12-round championship cup** — one round per circuit — with a
  25/18/15/12/10/8/6/4/2/1 points table, medals, persistent best laps,
  tyre wear and pit stops.
- Rain spray, snow powder and reduced grip, ford splashes, night
  headlight cones, drift smoke arcs, scrape sparks, tyre marks and
  speed streaks. The HUD lives only at the screen edges — timing bar,
  gap standings, minimap, sector splits, corner callouts, speed with
  gear and tyre meter — so the road is never covered. Red/white kerbs,
  tyre stacks and crowd grandstands dress every corner and finish
  straight.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ / mouse hold | Accelerate |
| S / ↓ | Brake (reverse at a standstill) |
| A D / ← → / mouse move | Steer |
| SPACE / SHIFT | Drift — release to spend the charged boost |
| ENTER | Confirm / next race / next trial |
| P | Pause |
| R | Restart race |
| M | Mute |
| ESC | Back to menu |

## How the racing works

- **Braking**: boards at 150/100/50 mark every braking zone. Brake early,
  turn in, and clip the green apex chevron to earn the APEX bonus.
- **Drifting**: hold drift while steering to slide and charge the boost
  meter; release to fire the boost. Smoke, sparks and tyre marks show it.
- **Slipstream**: tuck in behind a rival to build draft speed, then pull
  out and pass.
- **Tyres & pit**: drifting and scraping wear the tyres and cost grip;
  stop in the PIT lane by the start line to reset them.
- **Surfaces & weather**: shoulders and off-track ground slow you down;
  rain cuts grip and throws spray; snow cuts grip to 0.74 and throws
  powder; noon heat gives full grip; the willow ford splashes; night
  racing runs on headlights.
- **Reading the race**: the next-corner banner names the turn, its
  board and the metres to the braking zone; an early brake that clips
  the apex banks boost and says so; car name tags keep the battle
  readable when the camera zooms in.

## Run it

Open `game/index.html` in a desktop browser — no build step, no network.
The entry builder is `node main.ts` (Node 22), which copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

Source is split into one-job files under `game/src/`:
`track-geometry` (12 circuits, 72 named corners, braking zones,
sectors), `car-handling` (12 cars, physics, tyre wear), `car-painter`
(12 silhouettes), `rival-pack-ai` (15 rubber-band rivals with named
tendencies), `race-director` (laps, apex bonus), `braking-trials`
(48 tests), `elimination-director` (elimination + drift attack),
`hud-readouts` (timing bar, gap standings, sectors, finish strip),
`minimap-readout` (sector-coloured track map), `corner-callouts`
(next-corner banner, braking banner, rival intel, name tags),
`drift-effects` (smoke, sparks, streaks), `weather-and-surfaces`
(rain, snow, noon, ford splash, night), `landmark-painter` (terrain,
landmarks, grandstands), `garage-showroom` (car + circuit select),
`championship-ladder` (12-round cup, ghosts), `audio-synth`,
`input-controls`, and `shot-scenes` (deterministic screenshot
staging).
