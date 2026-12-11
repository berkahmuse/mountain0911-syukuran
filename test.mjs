// test.mjs — logic tests over seeds: nine regions, one quest, gear gates,
// telegraphs that resolve as drawn, the changed return, death and victory.
import assert from 'node:assert';
import { buildWorld, regionOf } from './game/src/world.js';
import { newRun, actMove, actWait, actBell, actKite, activeIntents } from './game/src/rules.js';

const quests = new Set();
for (let seed = 1; seed <= 60; seed++) {
  const w = buildWorld(seed);
  quests.add(w.quest.kind);
  const regions = new Set();
  for (let y = 0; y < 33; y++) for (let x = 0; x < 66; x++) regions.add(regionOf(x, y));
  assert.equal(regions.size, 9, 'nine regions seed ' + seed);
  assert.ok(w.clue.includes('Region 9'), 'true clue names region 9');
  assert.equal(regionOf(w.kiteAt.x, w.kiteAt.y), 2);
  assert.equal(regionOf(w.bellAt.x, w.bellAt.y), 5);
  assert.equal(regionOf(w.questAt.x, w.questAt.y), 9);
  assert.ok(w.enemies.some(e => e.kind === 'beast' && e.region === 9));
  // Determinism: same seed, same pass.
  assert.equal(JSON.stringify(buildWorld(seed).grid), JSON.stringify(w.grid));
}
assert.deepEqual([...quests].sort(), ['beast', 'curse', 'relic']);

// Wind gap refuses without the kite, opens with it.
{
  const run = newRun(buildWorld(8853));
  assert.equal(run.world.quest.kind, 'beast');
  run.player.x = 13; run.player.y = 27; // west of region 7 chasm column x=14
  assert.equal(actMove(run, 1, 0), false, 'gap blocked without kite');
  run.gear.kite = true;
  assert.equal(actMove(run, 1, 0), true, 'kite crosses gap');
  assert.equal(run.player.x, 14);
}
// Storm gate refuses until the bell is rung beside it.
{
  const run = newRun(buildWorld(8853));
  run.player.x = 43; run.player.y = 27;
  run.gear.bell = true; run.gear.bellCharges = 3;
  assert.equal(actMove(run, 1, 0), false, 'gate shut');
  actBell(run);
  assert.equal(run.gear.bellOpened, true);
  assert.equal(actMove(run, 1, 0), true, 'gate open after bell');
}
// Telegraph resolves exactly as drawn; stepping out avoids it.
{
  const run = newRun(buildWorld(8853));
  run.player.x = 30; run.player.y = 16;
  const roc = run.enemies.find(e => e.kind === 'roc');
  roc.x = 23; roc.y = 16; roc.cooldown = 0;
  actWait(run); // roc arms its gust row
  const intents = activeIntents(run);
  assert.ok(intents.some(a => a.intent.label === 'GUST ROW'));
  const hp = run.player.hp;
  actMove(run, 0, -1); // step out of the row
  assert.equal(run.player.hp, hp, 'stepping out avoids the gust');
}
{
  const run = newRun(buildWorld(8853));
  run.player.x = 30; run.player.y = 16;
  const roc = run.enemies.find(e => e.kind === 'roc');
  roc.x = 23; roc.y = 16; roc.cooldown = 0;
  actWait(run);
  const hp = run.player.hp;
  actWait(run); // stay in the lane: hit + shoved
  assert.ok(run.player.hp < hp, 'staying in the lane hurts');
}
// Bell stuns and clears telegraphs.
{
  const run = newRun(buildWorld(8853));
  run.gear.bell = true; run.gear.bellCharges = 2;
  run.player.x = 30; run.player.y = 16;
  const imp = run.enemies.find(e => e.kind === 'imp');
  imp.x = 32; imp.y = 16; imp.cooldown = 0;
  actWait(run);
  actBell(run);
  assert.equal(imp.intent, null);
  assert.ok(imp.stun > 0);
}
// Killing the beast completes the quest, changes the pass, exit wins.
{
  const run = newRun(buildWorld(8853));
  const beast = run.enemies.find(e => e.isQuest);
  beast.hp = 3; beast.x = 56; beast.y = 27;
  run.player.x = 55; run.player.y = 27;
  const before = JSON.stringify(run.world.grid);
  actMove(run, 1, 0);
  assert.equal(run.phase, 'return');
  assert.notEqual(JSON.stringify(run.world.grid), before, 'pass changed');
  assert.ok(run.changes.length >= 3);
  run.player.x = 3; run.player.y = 5;
  actMove(run, -1, 0);
  assert.equal(run.phase, 'won');
}
// Death ends the run with an outcome.
{
  const run = newRun(buildWorld(8853));
  run.player.hp = 2; run.player.x = 30; run.player.y = 16;
  const roc = run.enemies.find(e => e.kind === 'roc');
  roc.x = 23; roc.y = 16; roc.cooldown = 0;
  actWait(run); actWait(run);
  assert.equal(run.phase, 'dead');
}
console.log('ALL LOGIC TESTS PASS (60 seeds, gates, telegraphs, return, win, death)');
