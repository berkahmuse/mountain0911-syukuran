// input.js — keyboard turns. Arrows/WASD move or bump-strike; K, B and H
// spend the gear; R starts a fresh seed with its own quest.
import { actMove, actWait, actBell, actKite, actBerry } from './rules.js';

const MOVES = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
  a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1],
};
export function handleKey(run, key, restart) {
  if (key === 'r' || key === 'R') { restart(); return true; }
  if (MOVES[key]) return actMove(run, MOVES[key][0], MOVES[key][1]);
  if (key === 'k' || key === 'K') return actKite(run);
  if (key === 'b' || key === 'B') return actBell(run);
  if (key === 'h' || key === 'H') return actBerry(run);
  if (key === '.' || key === ' ') return actWait(run);
  return false;
}
