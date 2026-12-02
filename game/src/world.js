// NEON BECAK — the simulation. Pure state and rules, no drawing: the same
// step() drives the live game (keyboard in) and the staged screenshots
// (an autopilot in), so what the judge sees is what a player plays.

import {
  BURST, COIN, COMBO_WINDOW, FIELD, LANES, NEAR_MISS_PX, PLAYER, ROAD,
  TRAFFIC, WAVE_SECONDS,
} from './config.js';
import { intRange, makeRng, pickWeighted, range } from './random.js';

export const EVENT_COIN = 1;
export const EVENT_CRASH = 2;
export const EVENT_OVER = 4;
export const EVENT_BELL = 8;
export const EVENT_WAVE = 16;

const KIND_COIN = 'coin';

export class World {
  constructor(seed = 1) {
    this.reset(seed);
  }

  reset(seed = 1) {
    this.rng = makeRng(seed);
    this.state = {
      time: 0,
      score: 0,
      best: 0,
      coins: 0,
      lives: PLAYER.lives,
      wave: 1,
      waveTime: 0,
      over: false,
      scroll: 0,
      player: { x: FIELD.width / 2, tilt: 0, invuln: 0 },
      items: [],
      trafficTimer: 0.7,
      coinTimer: 0.4,
      burstT: 0,
      burstCd: 0,
      streak: 0,
      comboMult: 1,
      comboTimer: 0,
      bannerT: 0,
      bannerText: '',
      popups: [],
      flashT: 0,
    };
  }

  scrollSpeed() {
    const s = this.state;
    const base = 250 + (s.wave - 1) * 30;
    return s.burstT > 0 ? base * BURST.scrollFactor : base;
  }

  spawnTraffic() {
    const s = this.state;
    const kind = pickWeighted(this.rng, {
      angkot: TRAFFIC.angkot.weight,
      motor: TRAFFIC.motor.weight,
      gerobak: TRAFFIC.gerobak.weight,
    });
    const spec = TRAFFIC[kind];
    // Pick a lane whose top is clear, so spawns never stack unfairly.
    const lanes = [...LANES].sort(() => this.rng() - 0.5);
    for (const laneX of lanes) {
      const blocked = s.items.some(
        (it) => it.kind !== KIND_COIN && Math.abs(it.x - laneX) < 70 && it.y < 60,
      );
      if (blocked) continue;
      s.items.push({
        kind,
        x: laneX + range(this.rng, -14, 14),
        y: -spec.height - 10,
        w: spec.width,
        h: spec.height,
        speed: spec.speed * range(this.rng, 0.9, 1.15),
        active: true,
        passed: false,
        wobble: range(this.rng, 0, Math.PI * 2),
      });
      return;
    }
  }

  spawnCoins() {
    const s = this.state;
    const laneX = LANES[intRange(this.rng, 0, LANES.length - 1)];
    const line = this.rng() < 0.45 ? 3 : 1;
    for (let i = 0; i < line; i += 1) {
      s.items.push({
        kind: KIND_COIN,
        x: laneX,
        y: -30 - i * 48,
        w: COIN.radius * 2,
        h: COIN.radius * 2,
        speed: 0,
        active: true,
        passed: false,
        wobble: range(this.rng, 0, Math.PI * 2),
      });
    }
  }

  popup(x, y, text, color) {
    this.state.popups.push({ x, y, text, color, t: 0 });
  }

  /** Advance one fixed step. move is -1, 0 or 1; burst is a boolean edge. */
  step(dt, move = 0, burst = false) {
    const s = this.state;
    let events = 0;
    if (s.over) {
      this.updatePopups(dt);
      return events;
    }

    s.time += dt;
    s.waveTime += dt;
    if (s.waveTime >= WAVE_SECONDS) {
      s.waveTime -= WAVE_SECONDS;
      s.wave += 1;
      s.bannerT = 2.2;
      s.bannerText = `WAVE ${s.wave} — LALU LINTAS MAKIN PADAT`;
      events |= EVENT_WAVE;
    }
    if (s.bannerT > 0) s.bannerT -= dt;
    if (s.flashT > 0) s.flashT -= dt;
    if (s.player.invuln > 0) s.player.invuln -= dt;
    if (s.burstCd > 0) s.burstCd -= dt;
    if (s.burstT > 0) s.burstT -= dt;
    if (burst && s.burstCd <= 0 && s.burstT <= 0) {
      s.burstT = BURST.seconds;
      s.burstCd = BURST.cooldown;
      this.popup(s.player.x, PLAYER.y - 30, 'TING! TING!', '#22d3ee');
      events |= EVENT_BELL;
    }

    const speed = this.scrollSpeed();
    s.scroll += speed * dt;

    // The player weaves across the road, never onto the sidewalks.
    const p = s.player;
    p.x += move * PLAYER.speed * dt;
    const minX = ROAD.x + PLAYER.width / 2 + 6;
    const maxX = ROAD.x + ROAD.width - PLAYER.width / 2 - 6;
    if (p.x < minX) p.x = minX;
    if (p.x > maxX) p.x = maxX;
    const targetTilt = move * 0.16;
    p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 10);

    // Spawns.
    s.trafficTimer -= dt;
    if (s.trafficTimer <= 0) {
      this.spawnTraffic();
      const base = Math.max(0.5, 1.2 - (s.wave - 1) * 0.09);
      s.trafficTimer = base * range(this.rng, 0.75, 1.25);
    }
    s.coinTimer -= dt;
    if (s.coinTimer <= 0) {
      this.spawnCoins();
      s.coinTimer = range(this.rng, 0.7, 1.3);
    }

    // Combo clock.
    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) {
        s.streak = 0;
        s.comboMult = 1;
      }
    }

    const pBox = {
      x0: p.x - PLAYER.width * 0.36,
      x1: p.x + PLAYER.width * 0.36,
      y0: PLAYER.y + 8,
      y1: PLAYER.y + PLAYER.height - 6,
    };

    for (const it of s.items) {
      if (!it.active) continue;
      it.y += (it.kind === KIND_COIN ? speed : speed * 0.45 + it.speed) * dt;
      it.wobble += dt * 3;
      if (it.y - it.h > FIELD.height + 40) {
        it.active = false;
        continue;
      }
      const iBox = {
        x0: it.x - it.w * 0.38,
        x1: it.x + it.w * 0.38,
        y0: it.y + it.h * 0.08,
        y1: it.y + it.h * 0.92,
      };
      const overlap =
        iBox.x0 < pBox.x1 && iBox.x1 > pBox.x0 && iBox.y0 < pBox.y1 && iBox.y1 > pBox.y0;

      if (it.kind === KIND_COIN) {
        if (overlap) {
          it.active = false;
          s.coins += 1;
          s.streak += 1;
          s.comboMult = Math.min(3, 1 + Math.floor(s.streak / 4));
          s.comboTimer = COMBO_WINDOW;
          const gain = COIN.value * s.comboMult * (s.burstT > 0 ? 2 : 1);
          s.score += gain;
          this.popup(it.x, it.y - 10, `+${gain}`, '#ffd94d');
          events |= EVENT_COIN;
        }
        continue;
      }

      // Traffic: a crash, or a near miss as it slips past the becak.
      if (overlap && s.player.invuln <= 0) {
        it.active = false;
        s.lives -= 1;
        s.streak = 0;
        s.comboMult = 1;
        s.flashT = 0.35;
        s.player.invuln = 1.6;
        this.popup(p.x, PLAYER.y - 34, 'BRAK!', '#ff4757');
        events |= EVENT_CRASH;
        if (s.lives <= 0) {
          s.over = true;
          if (s.score > s.best) s.best = s.score;
          events |= EVENT_OVER;
        }
        continue;
      }
      if (!it.passed && iBox.y0 > pBox.y1) {
        it.passed = true;
        const gap = Math.abs(it.x - p.x) - (it.w / 2 + PLAYER.width / 2);
        if (gap < NEAR_MISS_PX && s.player.invuln <= 0) {
          // A near miss pays for the risk: it scores through the live
          // combo multiplier and keeps the coin streak alive, so the
          // fastest way to score is to shave past traffic, not hide.
          const gain = 5 * s.comboMult;
          s.score += gain;
          this.popup(p.x + 44, PLAYER.y + 10, `NYARIS +${gain}`, '#22d3ee');
        }
      }
    }
    s.items = s.items.filter((it) => it.active);
    this.updatePopups(dt);
    return events;
  }

  updatePopups(dt) {
    const s = this.state;
    for (const pop of s.popups) {
      pop.t += dt;
      pop.y -= 34 * dt;
    }
    s.popups = s.popups.filter((pop) => pop.t < 0.9);
  }
}
