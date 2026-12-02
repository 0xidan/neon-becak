// NEON BECAK — field, road and tuning constants. Everything the world and
// the renderer share lives here so a staged screenshot and a live game can
// never disagree about the size of the world.

export const FIELD = { width: 960, height: 540 };

/** The road band: asphalt between the two sidewalks. */
export const ROAD = { x: 190, width: 580 };
export const LANES = [290, 480, 670]; // lane centres, left to right

export const PLAYER = {
  width: 62,
  height: 86,
  y: 428, // top edge of the becak
  speed: 430, // px/s sideways
  lives: 3,
};

export const STEP = 1 / 60; // fixed simulation step, seconds
export const WAVE_SECONDS = 30; // one wave every 30 seconds

export const TRAFFIC = {
  // kind: [width, height, own speed px/s (added to the road's scroll), score dodge value]
  angkot: { width: 96, height: 138, speed: 66, weight: 0.34 },
  motor: { width: 46, height: 78, speed: 150, weight: 0.38 },
  gerobak: { width: 74, height: 96, speed: 30, weight: 0.28 },
};

export const COIN = { radius: 13, value: 10 };
export const NEAR_MISS_PX = 30;
export const COMBO_WINDOW = 3.0; // seconds to keep a coin streak alive

export const BURST = { seconds: 1.2, cooldown: 4.0, scrollFactor: 1.7 };

export const COLORS = {
  skyTop: '#0b0620',
  skyBottom: '#241047',
  asphalt: '#17182b',
  asphaltEdge: '#23233d',
  sidewalk: '#1d1b33',
  laneDash: '#ffb52e',
  neonPink: '#ff2e88',
  neonCyan: '#22d3ee',
  neonAmber: '#ffb52e',
  coin: '#ffd94d',
  coinEdge: '#e8a812',
  playerBody: '#ff2e88',
  playerCanopy: '#22d3ee',
  text: '#f5f3ff',
  textDim: '#a5a3c7',
  danger: '#ff4757',
};
