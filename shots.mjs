// Stage the four screenshot scenes with the game's own code and record
// every drawing call, then let render_shots.py rasterise the calls into
// screenshots/. Run: node shots.mjs && python3 render_shots.py
//
// The scenes are the ones in shots.json; the seeds are fixed inside
// stageShot, so the frames never change between runs.

import { mkdirSync, writeFileSync } from 'node:fs';
import { Recorder } from './game/src/gfx.js';
import { render } from './game/src/render.js';
import { stageShot } from './game/src/shots.js';
import { World } from './game/src/world.js';

const SCENES = [
  ['1-wave3', 'wave3'],
  ['2-play', 'play'],
  ['3-burst', 'burst'],
  ['4-over', 'over'],
];

mkdirSync(new URL('./out-shots/', import.meta.url), { recursive: true });
for (const [file, scene] of SCENES) {
  const world = new World(1);
  const screen = stageShot(scene, world);
  const G = new Recorder();
  render(G, world.state, screen);
  const s = world.state;
  const payload = {
    width: 960,
    height: 540,
    commands: G.commands,
    state: { score: s.score, wave: s.wave, lives: s.lives, coins: s.coins, combo: s.comboMult, over: s.over },
  };
  writeFileSync(new URL(`./out-shots/${file}.json`, import.meta.url), JSON.stringify(payload));
  console.log(file, 'screen=' + screen, JSON.stringify(payload.state), 'commands=' + G.commands.length);
}
