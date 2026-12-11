// rules.js — keyboard turns and the tactical heart of the game: every
// enemy telegraphs its next blow on the map, in writing, one full turn
// early. Step out, kite-ride the gust, or ring the bell — the choice is
// the combat.
import { W, H, regionOf, passable, enemyKind } from './world.js';

export function newRun(world) {
  return {
    world, phase: 'climb', // climb -> return -> won | dead
    player: { x: world.start.x, y: world.start.y, hp: 20, maxHp: 20, facing: [1, 0] },
    gear: { kite: false, bell: false, bellOpened: false, bellCharges: 0, berries: 1 },
    enemies: world.enemies.map(e => ({ ...e })),
    turn: 0, kills: 0, empowered: false, kiteCooldown: 0,
    questDone: false, log: ['The mountain calls. Read the clue sign (!) and climb east.'],
    changes: [],
  };
}
const key = (x, y) => x + ',' + y;
function say(run, text) { run.log.push(text); if (run.log.length > 6) run.log.shift(); }
export function tileAt(run, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return run.world.grid[y][x];
}
function enemyAt(run, x, y) { return run.enemies.find(e => e.hp > 0 && e.x === x && e.y === y); }

// --- telegraphs: the exact tiles an enemy will strike next turn ---
export function telegraphCells(run, e) {
  const p = run.player, cells = [];
  const push = (x, y) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) cells.push({ x, y }); };
  if (e.kind === 'roc') { // a whole gust lane along the player's row
    const dir = p.x >= e.x ? 1 : -1;
    for (let x = e.x + dir; Math.abs(x - e.x) <= 8; x += dir) push(x, p.y);
  } else if (e.kind === 'imp') { // hail falls on a 3x3 square
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) push(p.x + dx, p.y + dy);
  } else if (e.kind === 'serpent') { // lightning chains down the diagonal
    const dx = Math.sign(p.x - e.x) || 1, dy = Math.sign(p.y - e.y) || 1;
    for (let i = 1; i <= 6; i++) push(e.x + dx * i, e.y + dy * i);
  } else { // warden / beast: a thunder cross centred on the player
    for (let i = -3; i <= 3; i++) { push(p.x + i, p.y); push(p.x, p.y + i); }
    if (e.kind === 'beast') for (const [dx, dy] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) push(p.x + dx, p.y + dy);
  }
  return cells;
}
function armIntent(run, e) {
  const k = enemyKind(e.kind);
  e.intent = { label: k.intent, dmg: k.dmg, cells: telegraphCells(run, e) };
}
export function activeIntents(run) {
  return run.enemies.filter(e => e.hp > 0 && e.intent)
    .map(e => ({ enemy: e, kind: enemyKind(e.kind), intent: e.intent }));
}

function hurtPlayer(run, dmg, why) {
  run.player.hp -= dmg;
  say(run, why + ' (-' + dmg + ' HP)');
  if (run.player.hp <= 0) {
    run.player.hp = 0; run.phase = 'dead';
    say(run, 'The storm takes you. Run over.');
  }
}
function completeQuest(run) {
  if (run.questDone) return;
  run.questDone = true; run.phase = 'return';
  changeThePass(run);
  say(run, 'QUEST DONE — now get back to the Cloudgate (>)! The pass has changed.');
}
// The return journey: the storm breaks and the pass is not the one you climbed.
export function changeThePass(run) {
  const g = run.world.grid;
  let flooded = 0, collapsed = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (g[y][x] === ',' && (x * 7 + y * 13) % 3 === 0) { g[y][x] = '~'; flooded++; }
    if (g[y][x] === '+' && regionOf(x, y) === 5) { /* loop doors stay */ }
  }
  for (const [x, y] of [[33, 5], [33, 16], [11, 22]]) {
    if (g[y][x] === '.') { g[y][x] = '='; collapsed++; }
  }
  run.changes = [
    'Cloud sea rose: ' + flooded + ' tiles flooded (~)',
    collapsed + ' stairs collapsed to gaps (=)',
    'Fresh rocs hunt the way home',
    'Cloudgate (>) Region 1 lit: reach it!',
  ];
  run.gear.bellOpened = true;
  for (const [region, kind, x, y] of [[8, 'roc', 50, 27], [5, 'imp', 33, 14], [2, 'roc', 33, 3]]) {
    const k = enemyKind(kind);
    run.enemies.push({ id: 200 + region, kind, region, x, y, hp: k.hp, maxHp: k.hp, intent: null, stun: 0, cooldown: 1 });
  }
}

function pickupChecks(run) {
  const p = run.player, w = run.world;
  if (!run.gear.kite && p.x === w.kiteAt.x && p.y === w.kiteAt.y) {
    run.gear.kite = true;
    say(run, 'KITE-CLOAK taken! Press K to glide 3 tiles, cross wind gaps (=), ride gusts.');
  }
  if (!run.gear.bell && p.x === w.bellAt.x && p.y === w.bellAt.y) {
    run.gear.bell = true; run.gear.bellCharges = 3;
    say(run, 'STORM BELL taken! Press B: stuns nearby foes, clears telegraphs, opens storm gates (%).');
  }
  if (tileAt(run, p.x, p.y) === '*') {
    w.grid[p.y][p.x] = '.'; run.gear.berries++;
    say(run, 'Cloudberry picked (+1, press H to heal 6).');
  }
  if (tileAt(run, p.x, p.y) === '!') say(run, w.clue);
  if (w.quest.kind === 'relic' && p.x === w.questAt.x && p.y === w.questAt.y && !run.questDone) {
    say(run, 'You lift the Sun Relic. The eyrie screams.');
    completeQuest(run);
  }
  if (run.phase === 'return' && p.x === w.exit.x && p.y === w.exit.y) {
    run.phase = 'won';
    say(run, 'You step through the Cloudgate, alive, above a sea of cloud.');
  }
}

function enemyTurn(run) {
  const p = run.player;
  for (const e of run.enemies) {
    if (run.phase === 'dead') return;
    if (e.hp <= 0) continue;
    if (e.stun > 0) { e.stun--; e.intent = null; continue; }
    if (e.intent) { // resolve the telegraphed blow exactly as drawn
      const hit = e.intent.cells.some(c => c.x === p.x && c.y === p.y);
      const label = enemyKind(e.kind).name + ' ' + e.intent.label;
      e.intent = null; e.cooldown = 1;
      if (hit) {
        hurtPlayer(run, enemyKind(e.kind).dmg, label + ' hits');
        if (e.kind === 'roc' && run.phase !== 'dead') { // gust shoves you
          const dir = p.x >= e.x ? 1 : -1;
          if (passable(tileAt(run, p.x + dir, p.y), run.gear) && !enemyAt(run, p.x + dir, p.y)) p.x += dir;
        }
      } else say(run, label + ' misses — you read it in time.');
      continue;
    }
    const dist = Math.abs(e.x - p.x) + Math.abs(e.y - p.y);
    const sameRegion = regionOf(e.x, e.y) === regionOf(p.x, p.y);
    if ((sameRegion || dist <= 7) && e.cooldown <= 0) { armIntent(run, e); continue; }
    if (e.cooldown > 0) e.cooldown--;
    if (dist <= 9 && dist > 1) { // drift toward the player
      const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
      for (const [mx, my] of [[dx, 0], [0, dy]]) {
        const nx = e.x + mx, ny = e.y + my;
        if ((mx || my) && passable(tileAt(run, nx, ny), { kite: true, bellOpened: true }) &&
            !enemyAt(run, nx, ny) && !(nx === p.x && ny === p.y)) { e.x = nx; e.y = ny; break; }
      }
    }
  }
}
function afterPlayer(run) {
  run.turn++;
  if (run.kiteCooldown > 0) run.kiteCooldown--;
  pickupChecks(run);
  if (run.phase === 'won' || run.phase === 'dead') return;
  if (tileAt(run, run.player.x, run.player.y) === '~')
    hurtPlayer(run, 1, 'Thin cloud sea scalds your boots');
  if (run.phase !== 'dead') enemyTurn(run);
}

// --- player actions: each returns true if it spent a turn ---
export function actMove(run, dx, dy) {
  if (run.phase === 'won' || run.phase === 'dead') return false;
  const p = run.player;
  p.facing = [dx, dy];
  const nx = p.x + dx, ny = p.y + dy;
  const foe = enemyAt(run, nx, ny);
  if (foe) { // bump attack; a kite-ride flank makes it bite
    const dmg = run.empowered ? 6 : 3;
    run.empowered = false;
    foe.hp -= dmg;
    say(run, 'You strike ' + enemyKind(foe.kind).name + ' for ' + dmg + (foe.hp <= 0 ? ' — down!' : ' (HP ' + foe.hp + ')'));
    if (foe.hp <= 0) {
      run.kills++; foe.intent = null;
      if (foe.isQuest) completeQuest(run);
    }
    afterPlayer(run); return true;
  }
  const tile = tileAt(run, nx, ny);
  if (tile === '=' && !run.gear.kite) { say(run, 'A wind gap (=). Without a kite-cloak you would fall.'); return false; }
  if (tile === '%' && !run.gear.bellOpened) {
    say(run, run.gear.bell ? 'A storm gate (%). Ring the bell (B) beside it.' : 'A storm gate (%). Something must ring it open.');
    return false;
  }
  if (!passable(tile, run.gear)) return false;
  p.x = nx; p.y = ny;
  afterPlayer(run); return true;
}
export function actWait(run) { say(run, 'You hold still and watch the telegraphs.'); afterPlayer(run); return true; }
export function actBell(run) {
  if (!run.gear.bell) { say(run, 'You have no bell yet. Bell Hollow (Region 5) is named for one.'); return false; }
  if (run.gear.bellCharges <= 0) { say(run, 'The bell is silent — its charges are spent.'); return false; }
  run.gear.bellCharges--;
  let stunned = 0;
  for (const e of run.enemies) {
    if (e.hp > 0 && Math.abs(e.x - run.player.x) + Math.abs(e.y - run.player.y) <= 5) {
      e.stun = 2; e.intent = null; stunned++;
    }
  }
  // Ringing beside the storm gate, or the curse shrine, answers them.
  const p = run.player;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
    if (tileAt(run, p.x + dx, p.y + dy) === '%') run.gear.bellOpened = true;
  if (run.world.quest.kind === 'curse' && !run.questDone &&
      Math.abs(p.x - run.world.questAt.x) + Math.abs(p.y - run.world.questAt.y) <= 2) {
    say(run, 'The bell tolls and the sky curse shatters like thin ice.');
    completeQuest(run);
  } else say(run, 'BELL! ' + stunned + ' foe(s) stunned, telegraphs cleared. Charges left: ' + run.gear.bellCharges);
  afterPlayer(run); return true;
}
export function actKite(run) {
  if (!run.gear.kite) { say(run, 'No kite-cloak yet — the Kite Shallows (Region 2) hold one.'); return false; }
  if (run.kiteCooldown > 0) { say(run, 'The kite-cloak needs a turn to catch the wind.'); return false; }
  const p = run.player, [dx, dy] = p.facing;
  // Riding a telegraphed gust: if you stand in a roc lane, the gust
  // carries you to its flank and your next strike is empowered.
  const rocLane = activeIntents(run).find(a => a.enemy.kind === 'roc' &&
    a.intent.cells.some(c => c.x === p.x && c.y === p.y));
  let moved = 0;
  for (let i = 0; i < 3; i++) {
    const nx = p.x + dx, ny = p.y + dy;
    if (!passable(tileAt(run, nx, ny), run.gear) || enemyAt(run, nx, ny)) break;
    p.x = nx; p.y = ny; moved++;
  }
  if (!moved) { say(run, 'No room to glide that way.'); return false; }
  run.kiteCooldown = 2;
  if (rocLane) { run.empowered = true; say(run, 'You RIDE THE GUST to the roc\'s flank — next strike +3!'); }
  else say(run, 'You glide ' + moved + ' tiles on the kite-cloak.');
  afterPlayer(run); return true;
}
export function actBerry(run) {
  if (run.gear.berries <= 0) { say(run, 'No cloudberries left.'); return false; }
  run.gear.berries--;
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + 6);
  say(run, 'Cloudberry: +6 HP (now ' + run.player.hp + ').');
  afterPlayer(run); return true;
}
export function outcomeLine(run) {
  const q = run.world.quest.title;
  if (run.phase === 'won') return 'OUTCOME: QUEST COMPLETE — ' + q + ', and home through the Cloudgate.';
  if (run.phase === 'dead') return 'OUTCOME: DEAD on the pass — ' + q + ' unfinished. The mountain keeps you.';
  return 'OUTCOME: still climbing — ' + q + '.';
}
export { key as cellKey };
