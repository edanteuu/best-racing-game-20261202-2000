# TIDELINE GP — Brake Early, Win the Apex | 8 Cars · 6 Circuits · 24 Brake Trials

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![make.fun rank](https://make.fun/badge/best-racing-game-20261202-2000/rank.svg?repo=edanteuu/best-racing-game-20261202-2000)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![make.fun reward](https://make.fun/badge/best-racing-game-20261202-2000/reward.svg?repo=edanteuu/best-racing-game-20261202-2000)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A harbor-at-dusk top-down grand prix where **braking early wins races**.
Every corner is announced by numbered brake boards — **150, 100, 50** — and
clipping the glowing apex after an early brake pays a **+0.3s APEX bonus**
with a burst of boost. Brake late and you scrape the wall in a shower of
sparks; brake right and the whole field comes back to you.

## What's inside

- **8 cars** told apart by silhouette and stat bars (SPEED / ACCEL / GRIP /
  BRAKE / DRIFT): the knife-nosed Dart Wedge, the long-drifting Finback, the
  strong-braking Canopy GT, the mud-proof Mud Buggy, the slingshot Twin Boom,
  the unshakeable Harbor Barge, the featherweight Needle and the planted
  Crane Hauler.
- **6 circuits** with shapes you remember from the minimap alone: Caldera Rim
  (glowing crater ring), Causeway Nine (nine bends over water), Salt Spiral
  (tightens every lap), Mangrove Braid (the pack never breaks up), Quarry
  Steps (terraced hairpins) and Cape Beacon (round the lighthouse).
- **12-racer pack racing** with rubber-band AI, slipstream drafting and
  drift-charged boost — the field stays within seconds for a whole race.
- **3 modes**: Grand Prix (3 laps), Time Trial (race your saved ghost), and
  **24 Brake Trials** (stop-in-the-box, apex-window, late-save and drift-stop
  challenges graded on early braking).
- **8-rung championship cup** with a 25/18/15/12/10/8/6/4/2/1 points table,
  medals, and persistent best laps.
- Painterly dusk art: gradient water, long shadows, lit landmarks, drift
  smoke arcs, scrape sparks and speed streaks. The HUD lives only at the
  screen edges — lap counter, speed in km/h, position, gap and a full-shape
  minimap — so the road is never covered.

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
  meter; release to fire the boost. Smoke and sparks show the slide.
- **Slipstream**: tuck in behind a rival to build draft speed, then pull out
  and pass.
- **Surfaces**: shoulders and off-track ground slow you down; walls scrape
  sparks and scrub speed.

## Run it

Open `game/index.html` in a desktop browser — no build step, no network.
The entry builder is `node main.ts` (Node 22), which copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

Source is split into one-job files under `game/src/`:
`track-geometry` (circuits, braking zones), `car-handling` (physics),
`rival-pack-ai` (rubber-band rivals), `race-director` (laps, apex bonus),
`braking-trials` (the 24 tests), `hud-readouts` (edge HUD + minimap),
`drift-effects` (smoke, sparks, streaks), `championship-ladder` (cup,
ghosts), `audio-synth` (synthesised sound), `input-controls`, and
`shot-scenes` (deterministic screenshot staging).
