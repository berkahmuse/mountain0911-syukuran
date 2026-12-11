// render.js — draws the ASCII sky pass and a HUD built to be read at a
// glance, even shrunk: seed, region, quest, clue, gear, every enemy
// intent in writing, and the choices that answer it.
import { W, H, RW, RH, regionOf, REGION_NAMES, enemyKind } from './world.js';
import { activeIntents, outcomeLine } from './rules.js';

export const VIEW_W = 1280, VIEW_H = 800;
const MAP_X = 14, MAP_Y = 70, CW = 13, CH = 17;
const HUD_X = 892, HUD_W = 374;
const TILE_STYLE = {
  '#': ['#', '#cbd5e1', '#2b3555'], '^': ['^', '#f8fafc', '#3b4470'],
  '.': ['.', '#54679c', '#141b36'], ',': [',', '#7dd3fc', '#16244a'],
  '~': ['~', '#f0abfc', '#3b1d52'], '=': ['=', '#fde68a', '#4a3410'],
  '%': ['%', '#fca5a5', '#571f2b'], '+': ['+', '#86efac', '#173d2a'],
  '*': ['*', '#fda4af', '#2a1b3d'], '!': ['!', '#fef08a', '#3d3410'],
  '>': ['>', '#4ade80', '#0f3524'],
};
const ENEMY_COLOR = { roc: '#f472b6', imp: '#67e8f9', serpent: '#a78bfa', warden: '#fb923c', beast: '#ef4444' };

function panel(ctx, x, y, w, h, title, accent) {
  ctx.fillStyle = '#101830'; ctx.strokeStyle = accent || '#33477d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = accent || '#93c5fd'; ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText(title, x + 14, y + 24);
  }
}
function wrap(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' '); let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) {
      ctx.fillText(line, x, y); y += lineH; lines++; line = word;
      if (lines >= (maxLines || 99)) return y;
    } else line = line ? line + ' ' + word : word;
  }
  if (line) { ctx.fillText(line, x, y); y += lineH; }
  return y;
}
function drawMap(ctx, run) {
  const g = run.world.grid;
  const danger = new Map();
  for (const a of activeIntents(run))
    for (const c of a.intent.cells) danger.set(c.x + ',' + c.y, a);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = MAP_X + x * CW, py = MAP_Y + y * CH;
    const tile = g[y][x];
    const style = TILE_STYLE[tile] || TILE_STYLE['.'];
    ctx.fillStyle = style[2]; ctx.fillRect(px, py, CW, CH);
    if (regionOf(x, y) % 2 === 0 && tile === '.') { ctx.fillStyle = 'rgba(125,211,252,0.05)'; ctx.fillRect(px, py, CW, CH); }
    ctx.fillStyle = style[1]; ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText(style[0], px + CW / 2, py + CH / 2 + 1);
    if (danger.has(x + ',' + y)) {
      ctx.fillStyle = 'rgba(239,68,68,0.42)'; ctx.fillRect(px, py, CW, CH);
      ctx.fillStyle = '#fecaca'; ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillText('!', px + CW / 2, py + CH / 2 + 1);
    }
  }
  // Region numbers stamped in each region's corner.
  ctx.font = 'bold 13px ui-monospace, monospace'; ctx.textAlign = 'left';
  for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 3; rx++) {
    const n = regionOf(rx * RW + 1, ry * RH + 1);
    ctx.fillStyle = 'rgba(8,12,28,0.85)';
    ctx.fillRect(MAP_X + rx * RW * CW + 3, MAP_Y + ry * RH * CH + 3, 34, 18);
    ctx.fillStyle = '#fde68a';
    ctx.fillText('R' + n, MAP_X + rx * RW * CW + 8, MAP_Y + ry * RH * CH + 13);
  }
  // Gear and quest markers.
  const marker = (p, glyph, color) => {
    ctx.fillStyle = color; ctx.font = 'bold 17px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(glyph, MAP_X + p.x * CW + CW / 2, MAP_Y + p.y * CH + CH / 2 + 1);
  };
  if (!run.gear.kite) marker(run.world.kiteAt, 'K', '#fde68a');
  if (!run.gear.bell) marker(run.world.bellAt, 'B', '#fde68a');
  if (run.world.quest.kind !== 'beast' && !run.questDone) marker(run.world.questAt, 'Q', '#fbbf24');
  // Enemies, with HP pips.
  for (const e of run.enemies) {
    if (e.hp <= 0) continue;
    const px = MAP_X + e.x * CW, py = MAP_Y + e.y * CH;
    ctx.fillStyle = '#1f1030'; ctx.fillRect(px - 1, py - 1, CW + 2, CH + 2);
    ctx.strokeStyle = ENEMY_COLOR[e.kind]; ctx.lineWidth = e.intent ? 2.5 : 1.2;
    ctx.strokeRect(px - 1, py - 1, CW + 2, CH + 2);
    ctx.fillStyle = e.stun > 0 ? '#94a3b8' : ENEMY_COLOR[e.kind];
    ctx.font = 'bold 17px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(enemyKind(e.kind).glyph, px + CW / 2, py + CH / 2 + 1);
  }
  // The adventurer: a bright @ in a gold ring, impossible to lose.
  const p = run.player, px = MAP_X + p.x * CW + CW / 2, py = MAP_Y + p.y * CH + CH / 2;
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 19px ui-monospace, monospace'; ctx.textAlign = 'center';
  ctx.fillText('@', px, py + 1);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}
function drawHud(ctx, run, view) {
  const p = run.player, region = regionOf(p.x, p.y);
  let y = 70;
  panel(ctx, HUD_X, y, HUD_W, 118, 'REGION ' + region + ' / 9 — ' + REGION_NAMES[region].toUpperCase(), '#fde68a');
  // 3x3 region minimap, snake order, you-are-here lit.
  const order = [[1, 2, 3], [6, 5, 4], [7, 8, 9]];
  ctx.font = 'bold 17px ui-monospace, monospace'; ctx.textAlign = 'center';
  order.forEach((row, ry) => row.forEach((n, rx) => {
    const bx = HUD_X + 16 + rx * 52, by = y + 36 + ry * 26;
    ctx.fillStyle = n === region ? '#facc15' : (n === 9 ? '#7f1d2d' : '#1e2a4d');
    ctx.beginPath(); ctx.roundRect(bx, by, 44, 22, 5); ctx.fill();
    ctx.fillStyle = n === region ? '#111827' : '#dbeafe';
    ctx.fillText(String(n), bx + 22, by + 16);
  }));
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 19px ui-monospace, monospace';
  ctx.fillText('HP ' + p.hp + '/' + p.maxHp, HUD_X + 186, y + 56);
  ctx.fillStyle = '#334155'; ctx.fillRect(HUD_X + 186, y + 64, 168, 14);
  ctx.fillStyle = p.hp > 8 ? '#4ade80' : '#f87171';
  ctx.fillRect(HUD_X + 186, y + 64, 168 * Math.max(0, p.hp / p.maxHp), 14);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '16px ui-monospace, monospace';
  ctx.fillText('Turn ' + run.turn + '   Kills ' + run.kills, HUD_X + 186, y + 102);
  y += 128;
  panel(ctx, HUD_X, y, HUD_W, 128, 'QUEST — SEED ' + run.world.seed, '#93c5fd');
  ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 19px ui-monospace, monospace';
  ctx.fillText(run.world.quest.title, HUD_X + 14, y + 50);
  ctx.fillStyle = '#cbd5e1'; ctx.font = '15.5px ui-monospace, monospace';
  wrap(ctx, run.world.clue, HUD_X + 14, y + 74, HUD_W - 28, 20, 3);
  y += 138;
  panel(ctx, HUD_X, y, HUD_W, 104, 'GEAR THAT GATES DANGER', '#fbbf24');
  ctx.font = 'bold 15.5px ui-monospace, monospace';
  ctx.fillStyle = run.gear.kite ? '#fde68a' : '#64748b';
  ctx.fillText((run.gear.kite ? '[K] KITE-CLOAK glide 3, cross =' : '[ ] kite-cloak — Region 2'), HUD_X + 14, y + 50);
  ctx.fillStyle = run.gear.bell ? '#fde68a' : '#64748b';
  ctx.fillText(run.gear.bell ? '[B] STORM BELL  stun, charges ' + run.gear.bellCharges : '[ ] storm bell — Region 5', HUD_X + 14, y + 76);
  ctx.fillStyle = '#fda4af'; ctx.font = '15.5px ui-monospace, monospace';
  ctx.fillText('[H] cloudberries x' + run.gear.berries + '  (heal 6)', HUD_X + 14, y + 98);
  y += 114;
  // Intent + choices: the tactical decision, written out in full.
  const intents = activeIntents(run);
  panel(ctx, HUD_X, y, HUD_W, 196, intents.length ? '!! ENEMY INTENT — STRIKES NEXT TURN !!' : 'ENEMY INTENT', '#f87171');
  ctx.font = 'bold 16px ui-monospace, monospace';
  if (!intents.length) {
    ctx.fillStyle = '#94a3b8'; ctx.font = '15.5px ui-monospace, monospace';
    wrap(ctx, 'No telegraphs. Enemies draw their next blow in red (!) one turn before it lands.', HUD_X + 14, y + 52, HUD_W - 28, 20, 3);
  } else {
    let iy = y + 50;
    for (const a of intents.slice(0, 3)) {
      ctx.fillStyle = ENEMY_COLOR[a.enemy.kind];
      ctx.fillText(a.kind.glyph + ' ' + a.kind.name.replace('Cloud ','') + ': ' + a.intent.label.replace('LIGHTNING DIAGONAL','LIGHTNING DIAG') + ' = ' + a.intent.dmg, HUD_X + 14, iy);
      iy += 24;
    }
    ctx.fillStyle = '#86efac'; ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillText('YOUR CHOICE:', HUD_X + 14, iy + 4);
    ctx.fillStyle = '#dcfce7'; ctx.font = '15.5px ui-monospace, monospace';
    ctx.fillText('1 Step out of the red tiles', HUD_X + 14, iy + 28);
    ctx.fillText('2 [K] kite-ride gust: flank, +3', HUD_X + 14, iy + 50);
    ctx.fillText('3 [B] ring bell: stun, clears all', HUD_X + 14, iy + 72);
  }
  y += 206;
  panel(ctx, HUD_X, y, HUD_W, 104, view === 'return' ? 'THE PASS HAS CHANGED' : 'LOG', view === 'return' ? '#f0abfc' : '#64748b');
  ctx.fillStyle = '#e2e8f0'; ctx.font = '14.5px ui-monospace, monospace';
  const lines = view === 'return' ? run.changes : run.log.slice(-3);
  let ly = y + 46;
  for (const line of lines.slice(0, 3)) ly = wrap(ctx, line, HUD_X + 14, ly, HUD_W - 28, 18, 2);
}
function drawCover(ctx, run) {
  ctx.fillStyle = 'rgba(5,8,24,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A lightning bolt over the cloud sea, drawn as ASCII.
  ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 22px ui-monospace, monospace';
  ctx.fillText('~ ~ ~  ~ ~ ~ ~  ~ ~ ~  ~ ~ ~ ~', 60, 690);
  ctx.fillText('  ~ ~ ~ ~   ~ ~ ~   ~ ~ ~ ~  ~ ~', 60, 722);
  panel(ctx, 56, 84, 800, 520, null, '#facc15');
  ctx.fillStyle = '#fde047'; ctx.font = 'bold 26px ui-monospace, monospace'; ctx.textAlign = 'left';
  ['  /|', ' / /', '/ /__', '____/', '  / /', ' / /', '/_/'].forEach((line, i) => ctx.fillText(line, 742, 128 + i * 28));
  ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 64px ui-monospace, monospace';
  ctx.fillText('THUNDER KITE', 92, 168);
  ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 25px ui-monospace, monospace';
  ctx.fillText('When the Mountain Calls — an ASCII roguelike', 94, 208);
  ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 22px ui-monospace, monospace';
  const rows = [
    '9 sky regions above the clouds. 1 @. 1 quest per seed.',
    'QUEST (seed ' + run.world.seed + '): ' + run.world.quest.title,
    'GEAR GATES DANGER: kite-cloak crosses wind gaps (=),',
    '   storm bell stuns foes and opens storm gates (%).',
    'EVERY BLOW IS TELEGRAPHED in red, one turn early:',
    '   step out, kite-ride the gust, or ring the bell.',
    'Then the pass CHANGES — and you must walk it home.',
  ];
  rows.forEach((row, i) => ctx.fillText(row, 94, 262 + i * 36));
  ctx.fillStyle = '#4ade80'; ctx.font = 'bold 26px ui-monospace, monospace';
  ctx.fillText('Arrows/WASD move · K kite · B bell · H berry', 94, 540);
  ctx.fillStyle = '#94a3b8'; ctx.font = '16px ui-monospace, monospace';
  ctx.fillText('Art: original ASCII, drawn in code. No external assets.', 94, 572);
  ctx.fillText('Credits: Thunder Kite, built for make.fun.', 94, 596);
}
function drawEnd(ctx, run) {
  ctx.fillStyle = 'rgba(5,8,24,0.78)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 240, 150, 800, 470, null, run.phase === 'won' ? '#4ade80' : '#f87171');
  ctx.textAlign = 'center';
  ctx.fillStyle = run.phase === 'won' ? '#bbf7d0' : '#fecaca';
  ctx.font = 'bold 58px ui-monospace, monospace';
  ctx.fillText(run.phase === 'won' ? 'THE PASS IS YOURS' : 'THE STORM KEEPS YOU', 640, 238);
  ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 24px ui-monospace, monospace';
  ctx.textAlign = 'left'; wrap(ctx, outcomeLine(run), 340, 292, 600, 32, 3); ctx.textAlign = 'center';
  ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 22px ui-monospace, monospace';
  const stats = [
    'Seed ' + run.world.seed + '   ·   Turns ' + run.turn + '   ·   Kills ' + run.kills,
    'HP left ' + run.player.hp + '/' + run.player.maxHp + '   ·   Berries left ' + run.gear.berries,
    'Gear: ' + (run.gear.kite ? 'kite-cloak' : 'no kite') + ' + ' + (run.gear.bell ? 'storm bell (' + run.gear.bellCharges + ' charges)' : 'no bell'),
    'Regions crossed: 9 of 9, there and back again',
  ];
  stats.forEach((row, i) => ctx.fillText(row, 640, 392 + i * 38));
  ctx.fillStyle = '#4ade80'; ctx.font = 'bold 24px ui-monospace, monospace';
  ctx.fillText('Press R for a new seed — a new quest awaits', 640, 566);
  ctx.fillStyle = '#94a3b8'; ctx.font = '16px ui-monospace, monospace';
  ctx.fillText('Art: original ASCII, drawn in code. No external assets.', 640, 598);
  ctx.textAlign = 'left';
}
export function draw(ctx, run, view) {
  ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 30px ui-monospace, monospace'; ctx.textAlign = 'left';
  ctx.fillText('THUNDER KITE', 14, 42);
  ctx.fillStyle = '#7dd3fc'; ctx.font = 'bold 17px ui-monospace, monospace';
  ctx.fillText('9 regions · seed ' + run.world.seed + ' · ' + run.world.quest.title +
    (run.phase === 'return' ? ' · RETURN: THE PASS HAS CHANGED' : ''), 300, 42);
  drawMap(ctx, run);
  drawHud(ctx, run, view);
  ctx.fillStyle = '#0f1730'; ctx.fillRect(0, 640, 880, 160);
  ctx.strokeStyle = '#33477d'; ctx.strokeRect(0, 640, 880, 160);
  ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 18px ui-monospace, monospace';
  const last = run.log[run.log.length - 1] || '';
  wrap(ctx, last, 18, 676, 844, 24, 2);
  ctx.fillStyle = '#93c5fd'; ctx.font = 'bold 16.5px ui-monospace, monospace';
  ctx.fillText('Move: arrows/WASD (bump = strike)  K kite  B bell  H berry  . wait  R seed', 18, 742);
  ctx.fillStyle = '#64748b'; ctx.font = '14.5px ui-monospace, monospace';
  ctx.fillText('Red ! = telegraphed blow next turn.  = wind gap (kite)  % storm gate (bell)  ~ thin cloud  > Cloudgate exit.  Original ASCII art, in code.', 18, 772);
  if (view === 'cover') drawCover(ctx, run);
  if (view === 'end' || run.phase === 'won' || run.phase === 'dead') drawEnd(ctx, run);
}
