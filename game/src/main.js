// NEON BECAK — browser bootstrap: canvas, the fixed-step loop, the
// title/play/game-over flow, and a few WebAudio bleeps (original sounds,
// made in code — no audio files). With ?shot=<scene> in the URL it stages
// that scene once instead of starting the loop, for taking screenshots.

import { FIELD, STEP } from './config.js';
import { CanvasG } from './gfx.js';
import { Input } from './input.js';
import { render, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_BELL, EVENT_COIN, EVENT_CRASH, EVENT_OVER, EVENT_WAVE, World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const G = new CanvasG(ctx);
const world = new World(1);
const input = new Input(window);

let screen = SCREEN_TITLE;
let audio = null;

function beep(freq, seconds, type = 'square', gain = 0.04) {
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g).connect(audio.destination);
    osc.start();
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
    osc.stop(audio.currentTime + seconds);
  } catch {
    // No audio device: the game plays silently, as it should offline.
  }
}

function sounds(events) {
  if (events & EVENT_COIN) beep(880, 0.08);
  if (events & EVENT_BELL) {
    beep(1320, 0.1, 'triangle', 0.06);
    setTimeout(() => beep(1560, 0.12, 'triangle', 0.06), 70);
  }
  if (events & EVENT_CRASH) beep(140, 0.25, 'sawtooth', 0.07);
  if (events & EVENT_WAVE) beep(520, 0.12, 'triangle', 0.05);
}

const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  const seed = Number(params.get('seed') ?? 1);
  world.reset(seed);
  screen = stageShot(params.get('shot'), world);
  render(G, world.state, screen);
} else {
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      acc -= STEP;
      if (screen === SCREEN_PLAY) {
        const events = world.step(STEP, input.direction(), input.takeBurst());
        sounds(events);
        if (events & EVENT_OVER) screen = SCREEN_OVER;
      } else if (input.takeStart()) {
        world.reset((Math.random() * 1e9) | 0);
        input.takeBurst(); // a Space pressed on a menu must not fire the bell on frame one
        screen = SCREEN_PLAY;
      }
    }
    render(G, world.state, screen);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Keep the canvas crisp and centred; the page CSS does the rest.
canvas.width = FIELD.width;
canvas.height = FIELD.height;
