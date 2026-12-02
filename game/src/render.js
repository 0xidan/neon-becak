// NEON BECAK — drawing. Every shape goes through the gfx interface, so
// the browser's canvas and the offline screenshot rasteriser produce the
// same frame from the same state. Palette: hot pink / cyan / amber neon
// on dark wet asphalt.

import { BURST, COIN, COLORS, FIELD, LANES, PLAYER, ROAD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Deterministic 0..1 hash for static decor (lit windows, sign flicker). */
function hash(i, j) {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

const SIGNS = [
  { text: 'SATE', color: COLORS.neonPink },
  { text: 'KOPI', color: COLORS.neonCyan },
  { text: 'WARUNG', color: COLORS.neonAmber },
  { text: 'BAKSO', color: COLORS.neonCyan },
  { text: 'MIE', color: COLORS.neonPink },
  { text: 'ES TEH', color: COLORS.neonAmber },
];

function drawBackground(G, state) {
  const W = FIELD.width;
  const H = FIELD.height;
  G.rect(0, 0, W, H, { grad: [COLORS.skyTop, COLORS.skyBottom], y0: 0, y1: H });

  // Building silhouettes on both sides, with lit windows.
  for (const side of [0, 1]) {
    const baseX = side === 0 ? 0 : W - 150;
    for (let b = 0; b < 4; b += 1) {
      const bw = 118;
      const bh = 120 + hash(b, side) * 90;
      const bx = baseX + (side === 0 ? 6 : 26);
      const by = b * 138 - 30;
      G.rect(bx, by, bw, bh, '#120b2a');
      for (let wy = 0; wy < 6; wy += 1) {
        for (let wx = 0; wx < 4; wx += 1) {
          if (hash(b * 31 + wx, side * 57 + wy) > 0.45) {
            G.rect(bx + 12 + wx * 27, by + 14 + wy * 30, 13, 17, '#ffd94d', 0.5);
          }
        }
      }
    }
  }

  // Sidewalks and the warung stalls that lean over them.
  G.rect(150, 0, 40, H, COLORS.sidewalk);
  G.rect(770, 0, 40, H, COLORS.sidewalk);
  for (let i = 0; i < 3; i += 1) {
    const sign = SIGNS[(i * 2) % SIGNS.length];
    const sign2 = SIGNS[(i * 2 + 3) % SIGNS.length];
    const y = i * 168 + 64;
    const y2 = i * 168 + 96;
    // Left stall.
    G.roundRect(96, y, 92, 64, 6, '#1f1440');
    G.roundRect(92, y - 12, 100, 16, 6, sign.color, 0.9);
    G.text(142, y + 22, sign.text, 17, 800, sign.color, 'center');
    G.text(142, y + 46, 'BUKA', 10, 700, COLORS.textDim, 'center');
    // Right stall.
    G.roundRect(772 - 92 + 96, y2, 92, 64, 6, '#1f1440');
    G.roundRect(768 - 92 + 96, y2 - 12, 100, 16, 6, sign2.color, 0.9);
    G.text(772 - 46 + 96, y2 + 22, sign2.text, 17, 800, sign2.color, 'center');
    G.text(772 - 46 + 96, y2 + 46, 'BUKA', 10, 700, COLORS.textDim, 'center');
  }

  // The road itself, neon-edged.
  G.rect(ROAD.x, 0, ROAD.width, H, COLORS.asphalt);
  G.rect(ROAD.x, 0, 5, H, COLORS.neonCyan, 0.85);
  G.rect(ROAD.x + ROAD.width - 5, 0, 5, H, COLORS.neonPink, 0.85);
  G.rect(ROAD.x + 8, 0, 2, H, '#ffffff', 0.12);
  G.rect(ROAD.x + ROAD.width - 10, 0, 2, H, '#ffffff', 0.12);

  // Wet reflections: soft vertical smears under the neon edges.
  G.rect(ROAD.x + 16, 0, 26, H, COLORS.neonCyan, 0.05);
  G.rect(ROAD.x + ROAD.width - 42, 0, 26, H, COLORS.neonPink, 0.05);

  // Lane dashes, scrolling with the world.
  const dashH = 44;
  const gap = 36;
  const off = state.scroll % (dashH + gap);
  for (const laneX of [385, 575]) {
    for (let y = -dashH + off; y < H; y += dashH + gap) {
      G.roundRect(laneX - 4, y, 8, dashH, 4, COLORS.laneDash, 0.75);
    }
  }
}

function drawCoin(G, it, state) {
  const spin = Math.abs(Math.sin(it.wobble + state.time * 2));
  const rx = COIN.radius * (0.35 + 0.65 * spin);
  G.circle(it.x, it.y, COIN.radius + 5, COLORS.coin, 0.18);
  G.ellipse(it.x, it.y, rx, COIN.radius, COLORS.coin);
  G.ellipse(it.x, it.y, rx * 0.62, COIN.radius * 0.62, COLORS.coinEdge);
  G.text(it.x, it.y + 1, 'Rp', 9, 800, '#7a5200', 'center');
}

function drawAngkot(G, it) {
  const { x, y, w, h } = it;
  const x0 = x - w / 2;
  const body = it.wobble > 3 ? '#f97316' : '#0ea5b7';
  G.roundRect(x0 - 3, y - 3, w + 6, h + 6, 12, '#000000', 0.3);
  G.roundRect(x0, y, w, h, 10, body);
  G.roundRect(x0 + 8, y + 14, w - 16, 30, 6, '#bfefff'); // windshield
  for (let i = 0; i < 3; i += 1) {
    G.roundRect(x0 + 8, y + 56 + i * 24, w - 16, 16, 4, '#0b2a3a', 0.85);
  }
  G.roundRect(x0 + 14, y - 12, w - 28, 16, 4, COLORS.neonAmber);
  G.text(x, y - 4, 'ANGKOT', 10, 800, '#231303', 'center');
  G.circle(x0 + 14, y + 16, 6, '#fff7ae');
  G.circle(x0 + w - 14, y + 16, 6, '#fff7ae');
  G.circle(x0 + 14, y + h - 14, 6, '#ff6b6b');
  G.circle(x0 + w - 14, y + h - 14, 6, '#ff6b6b');
  G.rect(x0 - 6, y + 22, 7, 26, '#0f0f1a');
  G.rect(x0 - 6, y + h - 48, 7, 26, '#0f0f1a');
  G.rect(x0 + w - 1, y + 22, 7, 26, '#0f0f1a');
  G.rect(x0 + w - 1, y + h - 48, 7, 26, '#0f0f1a');
}

function drawMotor(G, it) {
  const { x, y, w, h } = it;
  const x0 = x - w / 2;
  G.ellipse(x, y + h / 2, w * 0.7, h * 0.55, '#000000', 0.3);
  G.circle(x, y + 8, 7, '#0f0f1a'); // front wheel
  G.circle(x, y + h - 8, 7, '#0f0f1a'); // rear wheel
  G.roundRect(x0 + 10, y + 12, w - 20, h - 24, 9, '#e11d63');
  G.circle(x, y + 30, 11, '#ffd94d'); // helmet
  G.roundRect(x0 + 12, y + 40, w - 24, 22, 6, '#243b6b'); // rider body
  G.circle(x, y + 6, 5, '#fff7ae'); // headlamp
}

function drawGerobak(G, it) {
  const { x, y, w, h } = it;
  const x0 = x - w / 2;
  G.circle(x0 + 4, y + h * 0.55, 13, '#0f0f1a');
  G.circle(x0 + w - 4, y + h * 0.55, 13, '#0f0f1a');
  G.circle(x0 + 4, y + h * 0.55, 6, '#8a6b42');
  G.circle(x0 + w - 4, y + h * 0.55, 6, '#8a6b42');
  G.roundRect(x0 + 8, y + 14, w - 16, h - 26, 5, '#8a5a2b');
  G.roundRect(x0 + 8, y + 14, w - 16, 12, 5, '#a9743a');
  // The goods piled on the cart.
  G.circle(x - 12, y + 44, 10, '#7ac74f');
  G.circle(x + 8, y + 40, 11, '#e2543e');
  G.circle(x + 1, y + 58, 10, '#ffd94d');
  // The pusher, hanging on behind (above the cart on screen).
  G.circle(x, y + 2, 8, '#243b6b');
  G.line(x - 6, y + 8, x0 + 16, y + 18, 4, '#243b6b');
  G.line(x + 6, y + 8, x0 + w - 16, y + 18, 4, '#243b6b');
}

function drawTraffic(G, it) {
  if (it.kind === 'angkot') drawAngkot(G, it);
  else if (it.kind === 'motor') drawMotor(G, it);
  else drawGerobak(G, it);
}

function drawBecak(G, state) {
  const s = state;
  const cx = s.player.x;
  const top = PLAYER.y;
  const cxTilt = s.player.tilt * 30;

  // Burst streaks behind the becak.
  if (s.burstT > 0) {
    for (const dx of [-24, -8, 10, 26]) {
      G.line(cx + dx, top + PLAYER.height + 6, cx + dx * 0.8, top + PLAYER.height + 54, 4, COLORS.neonCyan, 0.5);
    }
  }
  // Headlamp glow, thrown up the road.
  G.poly(
    [[cx - 16, top + 6], [cx + 16, top + 6], [cx + 44, top - 92], [cx - 44, top - 92]],
    '#fff7ae',
    0.06,
  );

  const x0 = cx - PLAYER.width / 2 + cxTilt * 0.2;
  // Wheels: two behind, one ahead.
  G.circle(x0 + 8, top + PLAYER.height - 12, 9, '#0f0f1a');
  G.circle(x0 + PLAYER.width - 8, top + PLAYER.height - 12, 9, '#0f0f1a');
  G.circle(cx + cxTilt * 0.2, top + 2, 7, '#0f0f1a');
  // Passenger bench at the front, under its canopy.
  G.roundRect(x0, top + 10, PLAYER.width, 40, 10, COLORS.playerBody);
  G.roundRect(x0 + 5, top + 16, PLAYER.width - 10, 20, 7, '#ffd1e8');
  G.poly(
    [[x0 - 4, top + 16], [x0 + PLAYER.width + 4, top + 16], [x0 + PLAYER.width - 8, top - 8], [x0 + 8, top - 8]],
    COLORS.playerCanopy,
    0.95,
  );
  // The driver, pedalling behind the bench.
  G.circle(cx + cxTilt * 0.2, top + 62, 10, '#ffd94d');
  G.roundRect(cx - 11 + cxTilt * 0.2, top + 68, 22, 18, 6, '#243b6b');
  G.text(cx, top + 30, 'BECAK', 9, 800, '#7a103f', 'center');
}

function drawHud(G, state) {
  const s = state;
  const W = FIELD.width;
  // Top bar: wave left, score centre, lives right.
  G.rect(0, 0, W, 54, '#0b0620', 0.72);
  G.text(24, 28, `WAVE ${s.wave}`, 24, 800, COLORS.neonCyan, 'left');
  G.text(W / 2, 24, `${s.score}`, 32, 800, COLORS.text, 'center');
  G.text(W / 2, 46, `SKOR • TERBAIK ${Math.max(s.best, s.score)}`, 11, 700, COLORS.textDim, 'center');
  if (s.comboMult > 1) {
    G.text(W / 2 + 118, 24, `×${s.comboMult} KOMBO`, 17, 800, COLORS.coin, 'left');
  }
  // Lives as little becak glyphs in the top-right corner.
  for (let i = 0; i < 3; i += 1) {
    const lx = W - 30 - i * 38;
    const alive = i < s.lives;
    G.roundRect(lx - 13, 16, 26, 15, 4, alive ? COLORS.playerBody : '#3a3757');
    G.poly([[lx - 15, 16], [lx + 15, 16], [lx + 9, 7], [lx - 9, 7]], alive ? COLORS.playerCanopy : '#3a3757');
    G.circle(lx - 8, 34, 4, alive ? '#0f0f1a' : '#3a3757');
    G.circle(lx + 8, 34, 4, alive ? '#0f0f1a' : '#3a3757');
  }
  G.text(W - 24, 48, `KOIN ${s.coins}`, 11, 700, COLORS.textDim, 'right');
  // Bell-burst readiness, bottom-left.
  const ready = s.burstCd <= 0;
  G.roundRect(18, FIELD.height - 34, 118, 22, 11, ready ? COLORS.neonCyan : '#2c2a4a');
  G.text(77, FIELD.height - 22, ready ? 'BEL: SIAP' : 'BEL: …', 12, 800, ready ? '#062a33' : COLORS.textDim, 'center');
  G.text(W - 18, FIELD.height - 22, '←/→ jalan • SPASI bel', 11, 700, COLORS.textDim, 'right');
}

function drawBanner(G, state) {
  const s = state;
  if (s.bannerT <= 0) return;
  const a = Math.min(1, s.bannerT / 0.5);
  G.rect(0, 196, FIELD.width, 62, '#0b0620', 0.66 * a);
  G.text(FIELD.width / 2, 228, s.bannerText, 27, 800, COLORS.neonAmber, 'center', a);
}

function drawPopups(G, state) {
  for (const pop of state.popups) {
    const a = Math.max(0, 1 - pop.t / 0.9);
    G.text(pop.x, pop.y, pop.text, 17, 800, pop.color, 'center', a);
  }
}

function drawTitle(G, state) {
  drawBackground(G, state);
  G.rect(0, 0, FIELD.width, FIELD.height, '#0b0620', 0.45);
  G.text(FIELD.width / 2, 168, 'NEON', 84, 800, COLORS.neonCyan, 'center');
  G.text(FIELD.width / 2, 240, 'BECAK', 84, 800, COLORS.neonPink, 'center');
  G.text(FIELD.width / 2, 300, 'Ngebut di jalan neon, kumpulin receh, jangan nabrak.', 17, 700, COLORS.text, 'center');
  G.text(FIELD.width / 2, 356, '←/→ atau A/D buat belok • SPASI bunyikan bel buat ngebut', 15, 700, COLORS.textDim, 'center');
  G.roundRect(FIELD.width / 2 - 130, 396, 260, 46, 23, COLORS.neonAmber);
  G.text(FIELD.width / 2, 420, 'TEKAN ENTER — GAS!', 18, 800, '#231303', 'center');
  G.text(FIELD.width / 2, 486, '3 nyawa • wave naik tiap 30 detik • kombo ×3 dari receh beruntun', 13, 700, COLORS.textDim, 'center');
}

function drawOver(G, state) {
  const s = state;
  G.rect(0, 0, FIELD.width, FIELD.height, '#0b0620', 0.62);
  G.text(FIELD.width / 2, 168, 'GAME OVER', 62, 800, COLORS.danger, 'center');
  G.text(FIELD.width / 2, 232, `Skor akhir: ${s.score}`, 34, 800, COLORS.text, 'center');
  G.text(FIELD.width / 2, 282, `Wave tercapai: ${s.wave} • Koin: ${s.coins}`, 19, 700, COLORS.neonCyan, 'center');
  G.text(FIELD.width / 2, 316, `Terbaik: ${Math.max(s.best, s.score)}`, 16, 700, COLORS.textDim, 'center');
  G.roundRect(FIELD.width / 2 - 110, 356, 220, 44, 22, COLORS.neonPink);
  G.text(FIELD.width / 2, 379, 'MAIN LAGI — ENTER', 17, 800, '#ffffff', 'center');
}

/** Draw one full frame: the world, then the screen furniture over it. */
export function render(G, state, screen) {
  if (screen === SCREEN_TITLE) {
    drawTitle(G, state);
    return;
  }
  drawBackground(G, state);
  for (const it of state.items) {
    if (it.kind === 'coin') drawCoin(G, it, state);
  }
  for (const it of state.items) {
    if (it.kind !== 'coin') drawTraffic(G, it);
  }
  const blink = state.player.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
  if (!blink) drawBecak(G, state);
  drawPopups(G, state);
  drawBanner(G, state);
  drawHud(G, state);
  if (state.flashT > 0) G.rect(0, 0, FIELD.width, FIELD.height, COLORS.danger, state.flashT * 0.5);
  if (screen === SCREEN_OVER) drawOver(G, state);
}
