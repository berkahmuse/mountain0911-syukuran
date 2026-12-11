// shots.js — staged screenshot states. Each one is the real engine in a
// real position a player can reach: the cover, a three-telegraph fight,
// the changed return pass, and the run's end. No mock-ups.
import { buildWorld, regionOrigin } from './world.js';
import { newRun, changeThePass } from './rules.js';

function place(run, x, y) { run.player.x = x; run.player.y = y; }
function arm(run, kind, x, y) {
  const e = run.enemies.find(en => en.kind === kind && en.hp > 0 && !en.intent);
  if (!e) return;
  e.x = x; e.y = y; e.cooldown = 0;
  // Arm through the same telegraph geometry the rules use.
  const { telegraphCells } = shotsDeps;
  const dmg = { roc: 4, imp: 3, serpent: 3, warden: 4, beast: 5 }[kind];
  const label = { roc: 'GUST ROW', imp: 'HAIL 3x3', serpent: 'LIGHTNING DIAGONAL', warden: 'THUNDER CROSS', beast: 'CROSS-STORM' }[kind];
  e.intent = { label, dmg, cells: telegraphCells(run, e) };
}
let shotsDeps = null;
export function stageShot(name, seed, deps) {
  shotsDeps = deps;
  const world = buildWorld(seed);
  const run = newRun(world);
  if (name === 'cover') {
    run.gear.kite = true; run.gear.bell = true; run.gear.bellCharges = 3;
    place(run, regionOrigin(5).x + 11, 16);
    arm(run, 'roc', run.player.x - 7, run.player.y);
    return { run, view: 'cover' };
  }
  if (name === 'fight') {
    // Region 4, Serpent Balcony: three ordinary foes, three different
    // telegraphs on the player at once — the tactical choice, in writing.
    run.gear.kite = true; run.gear.bell = true; run.gear.bellCharges = 2;
    run.player.hp = 14; run.turn = 87; run.kills = 4;
    place(run, regionOrigin(4).x + 10, 16);
    arm(run, 'roc', run.player.x - 7, run.player.y);
    arm(run, 'imp', run.player.x + 4, run.player.y - 3);
    arm(run, 'serpent', run.player.x - 4, run.player.y - 4);
    run.log = ['Three telegraphs at once. Step north, kite-ride east, or ring the bell?'];
    return { run, view: 'fight' };
  }
  if (name === 'return') {
    run.gear.kite = true; run.gear.bell = true; run.gear.bellCharges = 1;
    run.questDone = true; run.phase = 'return';
    run.player.hp = 11; run.turn = 164; run.kills = 9;
    changeThePass(run);
    place(run, regionOrigin(5).x + 10, 16);
    arm(run, 'roc', run.player.x + 7, run.player.y);
    arm(run, 'imp', run.player.x - 4, run.player.y + 3);
    run.log = ['QUEST DONE — the cloud sea rose and the stairs collapsed. Get home to the Cloudgate (>)!'];
    return { run, view: 'return' };
  }
  // end: a won run, reported in full.
  run.gear.kite = true; run.gear.bell = true; run.gear.bellCharges = 1;
  run.questDone = true; run.phase = 'won';
  run.player.hp = 9; run.turn = 201; run.kills = 11;
  place(run, world.exit.x, world.exit.y);
  run.log = ['You step through the Cloudgate, alive, above a sea of cloud.'];
  return { run, view: 'end' };
}
