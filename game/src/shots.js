// The screenshot scenes behind ?shot=play|wave3|burst|over (and the
// offline pipeline, which stages the same scenes). Each scene plays the
// real rules forward from a fresh world, steered by an autopilot, so the
// frame is what a short game really looks like — and the same seed always
// gives the same frame.

import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;
const MARGIN = 12;

/** Seconds until holding `dir` runs the becak into traffic; Infinity when clear. */
function timeToHit(world, dir, horizon) {
  const s = world.state;
  const scroll = world.scrollSpeed();
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const px = Math.min(
      FIELD.width / 2 + 290,
      Math.max(FIELD.width / 2 - 290, s.player.x + dir * PLAYER.speed * t),
    );
    for (const it of s.items) {
      if (it.kind === 'coin') continue;
      const vy = scroll * 0.45 + it.speed;
      const iy = it.y + vy * t;
      const overlapX = Math.abs(it.x - px) < it.w * 0.38 + PLAYER.width * 0.36 + MARGIN;
      const overlapY = iy + it.h * 0.92 > PLAYER.y + 8 && iy + it.h * 0.08 < PLAYER.y + PLAYER.height - 6;
      if (overlapX && overlapY) return t;
    }
  }
  return Infinity;
}

/** A careful pilot: keep clear of traffic, drift toward the lowest coin. */
function autopilot(world, horizon) {
  const s = world.state;
  let coin = null;
  for (const it of s.items) {
    if (it.kind === 'coin' && (coin === null || it.y > coin.y)) coin = it;
  }
  const target = coin === null ? FIELD.width / 2 : coin.x;
  const wanted = target > s.player.x + 10 ? 1 : target < s.player.x - 10 ? -1 : 0;
  let best = wanted;
  let bestTime = timeToHit(world, wanted, horizon);
  for (const dir of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const t = timeToHit(world, dir, horizon);
    if (t > bestTime) {
      bestTime = t;
      best = dir;
    }
  }
  return best;
}

/** A reckless pilot for the game-over scene: aim at the nearest traffic. */
function kamikaze(world) {
  const s = world.state;
  let near = null;
  for (const it of s.items) {
    if (it.kind !== 'coin' && (near === null || it.y > near.y)) near = it;
  }
  if (near === null) return 0;
  return near.x > s.player.x + 6 ? 1 : near.x < s.player.x - 6 ? -1 : 0;
}

function run(world, seconds, pilot, horizon) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.step(STEP, pilot(world, horizon), false) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Scenes: play (wave 1, mid-run), wave3 (dense traffic, combo lit),
 * burst (mid bell-burst), over (the game-over screen). Anything else is
 * the title.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    world.reset(7);
    run(world, 13, autopilot, 0.8);
    return SCREEN_PLAY;
  }
  if (name === 'wave3') {
    // Search seeds deterministically for a frame that shows the brief's
    // wave-3 moment: wave 3 running, traffic dense, a combo lit. The
    // first seed that produces it wins, so the frame never changes.
    let fallback = null;
    for (let seed = 11; seed <= 30; seed += 1) {
      world.reset(seed);
      let met = false;
      for (let i = 0; i < 240 / STEP; i += 1) {
        world.step(STEP, autopilot(world, 0.8), false);
        const s = world.state;
        if (s.over) break;
        const traffic = s.items.filter((it) => it.kind !== 'coin').length;
        if (fallback === null && s.wave >= 3 && traffic >= 4) fallback = { seed, steps: i + 1 };
        if (s.wave >= 3 && traffic >= 3 && s.comboMult >= 2) {
          met = true;
          break;
        }
      }
      if (met) return SCREEN_PLAY;
    }
    if (fallback !== null) {
      world.reset(fallback.seed);
      run(world, fallback.steps * STEP, autopilot, 0.8);
    }
    return SCREEN_PLAY;
  }
  if (name === 'burst') {
    world.reset(5);
    run(world, 8, autopilot, 0.8);
    world.step(STEP, 0, true); // ring the bell
    run(world, 0.35, autopilot, 0.8);
    return SCREEN_PLAY;
  }
  if (name === 'over') {
    // Play well into wave 2, then stop dodging: three crashes end it, as
    // they end any run. First seed that gets there wins — deterministic.
    for (let seed = 9; seed <= 24; seed += 1) {
      world.reset(seed);
      run(world, 35, autopilot, 0.8);
      if (world.state.over || world.state.wave < 2) continue;
      for (let i = 0; i < 150 / STEP && !world.state.over; i += 1) {
        world.step(STEP, kamikaze(world), false);
      }
      if (world.state.over) return SCREEN_OVER;
    }
    return SCREEN_OVER;
  }
  world.reset(3);
  run(world, 5, autopilot, 0.8);
  return SCREEN_TITLE;
}
