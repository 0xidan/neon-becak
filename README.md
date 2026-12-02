# NEON BECAK — Neon Rickshaw Rush

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/0xidan/neon-becak/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/0xidan/neon-becak/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A fast dodge-and-collect arcade game: drive a glowing becak (pedicab)
down a neon Jakarta street at night, weaving through angkot, motorbikes
and pushcarts, grabbing gold receh coins while the traffic thickens wave
after wave. Original idea, art, names and code — drawn entirely with
shapes, no image assets, plays offline from static files.

## How to play

- **←/→ or A/D** — steer across the three lanes
- **Space** — ring the bell: a 1.2-second burst (faster scroll, coins
  worth double), then a 4-second cooldown
- **Enter** — start / restart

Coins build a streak: every 4 in a row raises the combo multiplier to
×2, then ×3. Scoring pays for risk: shaving past a vehicle without
touching it is a near miss worth 5 × the live combo multiplier, and it
keeps the streak alive — the fastest way up the score is to ride close
to the traffic, not hide from it. A crash costs one of 3 lives and
breaks the streak. Every 30 seconds the wave ticks up — traffic gets
denser and faster — until the street wins.

The screenshots show the four things the bounty asks for: the score at
the top, lives counted in the top-right corner, the wave number, and a
game over that shows the final score. The cover is the wave-3 frame —
dense traffic, the ×2 combo lit, the wave banner up — with a wave-1
run and the bell burst beside it.

## Run it

Play: `node serve.ts`, then open http://localhost:8080 — or just open
`game/index.html` in desktop Chrome. Hand in: `node main.ts` copies
`game/` + `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.

## How the screenshots were made

The renderer draws only through a small graphics interface
(`game/src/gfx.js`) with two backends: a canvas adapter for the browser
and a Recorder that collects the same drawing calls as data.
`shots.mjs` stages each scene with the game's own simulation and an
autopilot (`game/src/shots.js`, fixed seeds — the same frames every
run) and records the calls; `render_shots.py` rasterises them into
`screenshots/`. Same scene, same shapes, same words — only the
rasteriser differs.
