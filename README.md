# TIDELINE GP — Brake Early, Win the Apex | 12 Cars · 9 Circuits · 36 Brake Trials · 16-Racer Packs

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![make.fun rank](https://make.fun/badge/best-racing-game-20261202-2000/edanteuu/best-racing-game-20261202-2000/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![make.fun reward](https://make.fun/badge/best-racing-game-20261202-2000/edanteuu/best-racing-game-20261202-2000/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A harbor grand prix at dusk, dawn, rain and night where **braking early
wins races**. Every corner is announced by numbered brake boards —
**150, 100, 50** — and clipping the glowing apex after an early brake pays
a **+0.3s APEX bonus** with a burst of boost. The whole circuit fits the
frame, so its shape reads in one screenshot; a live timing bar, standings
tower and sector splits keep every race legible.

## What's inside

- **12 cars** told apart by silhouette and stat bars (SPEED / ACCEL / GRIP /
  BRAKE / DRIFT): Dart Wedge, Finback, Canopy GT, Mud Buggy, Twin Boom,
  Harbor Barge, Needle, Crane Hauler, Dock Kart, Tide Trike, Hover Skiff
  and Lantern Racer — each brakes, grips and drifts differently.
- **9 circuits** with memorable shapes and their own terrain and weather:
  Caldera Rim, Causeway Nine (rain), Salt Spiral (dawn), Mangrove Braid,
  Quarry Steps, Cape Beacon, Lantern Market (night), Tidegate Run (rain)
  and Ember Terraces (dawn).
- **16-racer pack racing** with rubber-band AI, slipstream drafting and
  drift-charged boost — the field stays within seconds for a whole race.
- **5 modes**: Grand Prix (3 laps), Elimination (last car every 40s is
  out), Drift Attack (120s of chained slides), Time Trial (race your
  saved ghost), and **36 Brake Trials** in six kinds across six tiers.
- **12-rung championship cup** with a 25/18/15/12/10/8/6/4/2/1 points
  table, medals, persistent best laps, tyre wear and pit stops.
- Rain spray and reduced grip, night headlight cones, drift smoke arcs,
  scrape sparks, tyre marks and speed streaks. The HUD lives only at the
  screen edges — timing bar, standings tower, sector splits, speed with
  gear and tyre meter — so the road is never covered.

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
  rain cuts grip and throws spray; night racing runs on headlights.

## Run it

Open `game/index.html` in a desktop browser — no build step, no network.
The entry builder is `node main.ts` (Node 22), which copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

Source is split into one-job files under `game/src/`:
`track-geometry` (9 circuits, braking zones, sectors), `car-handling`
(12 cars, physics, tyre wear), `car-painter` (12 silhouettes),
`rival-pack-ai` (15 rubber-band rivals), `race-director` (laps, apex
bonus), `braking-trials` (36 tests), `elimination-director` (elimination
+ drift attack), `hud-readouts` (timing bar, standings, sectors),
`drift-effects` (smoke, sparks, streaks), `weather-and-surfaces` (rain,
night, dawn), `landmark-painter` (terrain + landmarks),
`garage-showroom` (car + circuit select), `championship-ladder` (cup,
ghosts), `audio-synth`, `input-controls`, and `shot-scenes`
(deterministic screenshot staging).
