// main.js — boots Thunder Kite: builds the seeded pass, wires keyboard
// turns to the rules, and paints with the renderer. ?seed=N picks a pass;
// ?shot=cover|fight|return|end stages a screenshot state.
import { buildWorld } from './world.js';
import { newRun, telegraphCells } from './rules.js';
import { draw, VIEW_W, VIEW_H } from './render.js';
import { handleKey } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let seed = parseInt(params.get('seed') || '8853', 10);
if (!Number.isFinite(seed)) seed = 8853;
const shot = params.get('shot');

let run, view = 'play';
if (shot) {
  ({ run, view } = stageShot(shot, seed, { telegraphCells }));
} else {
  run = newRun(buildWorld(seed));
  view = 'cover';
}
function paint() { draw(ctx, run, view); }
paint();

addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(event.key)) event.preventDefault();
  if (view === 'cover' && !shot) { view = 'play'; paint(); return; }
  const restart = () => {
    seed = Math.floor(Math.random() * 900000) + 1000;
    run = newRun(buildWorld(seed));
    view = 'play';
  };
  if (handleKey(run, event.key, restart)) paint();
});
