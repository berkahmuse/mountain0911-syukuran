// world.js — generates the seeded sky pass: nine connected regions above
// the cloud sea, one quest, one true clue, and two pieces of gear that
// gate the dangerous half of the climb.
import { makeRng, randInt, pick } from './rng.js';

export const W = 66, H = 33, RW = 22, RH = 11;
// Snake numbering: the climb winds 1-2-3, back 4-5-6, then 7-8-9.
export const REGION_AT = [[1, 2, 3], [6, 5, 4], [7, 8, 9]];
export const REGION_NAMES = {
  1: 'Cloudgate Steps', 2: 'Kite Shallows', 3: 'Hail Terrace',
  4: 'Serpent Balcony', 5: 'Bell Hollow', 6: 'The Broken Stair',
  7: 'Windgap Chasm', 8: 'Thunder Choir', 9: "Vhal's Eyrie",
};
export function regionOf(x, y) {
  return REGION_AT[Math.min(2, Math.floor(y / RH))][Math.min(2, Math.floor(x / RW))];
}
export function regionOrigin(n) {
  for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 3; rx++)
    if (REGION_AT[ry][rx] === n) return { x: rx * RW, y: ry * RH };
  return { x: 0, y: 0 };
}
const QUESTS = [
  { kind: 'beast', title: 'SLAY THE STORM BEAST', target: 'Vhal, the storm beast' },
  { kind: 'relic', title: 'RECOVER THE SUN RELIC', target: 'the Sun Relic' },
  { kind: 'curse', title: 'BREAK THE SKY CURSE', target: 'the curse shrine' },
];
const CLUES = {
  beast: 'True clue: Vhal nests in Region 9. Ring the Storm Bell to break its cross-storm, then strike.',
  relic: 'True clue: the Sun Relic rests in Region 9, past the Windgap. Only a kite-cloak crosses it.',
  curse: 'True clue: the curse shrine stands in Region 9. Only the Storm Bell, rung beside it, breaks it.',
};

function blankGrid() {
  const g = [];
  for (let y = 0; y < H; y++) { g.push(new Array(W).fill('.')); }
  return g;
}
function carveBorders(g, rng) {
  for (let x = 0; x < W; x++) { g[0][x] = '#'; g[H - 1][x] = '#'; }
  for (let y = 0; y < H; y++) { g[y][0] = '#'; g[y][W - 1] = '#'; }
  // Region divider walls, with doors on the snake path plus two loop doors.
  for (const dx of [RW, RW * 2]) for (let y = 1; y < H - 1; y++) g[y][dx] = '#';
  for (const dy of [RH, RH * 2]) for (let x = 1; x < W - 1; x++) g[dy][x] = '#';
  const door = (x, y) => { g[y][x] = '+'; };
  door(RW, 5); door(RW * 2, 5);                 // 1-2-3
  door(RW * 2 + 11, RH);                        // 3 down to 4
  door(RW * 2, RH + 5); door(RW, RH + 5);       // 4-5-6
  door(11, RH * 2);                             // 6 down to 7
  door(RW, RH * 2 + 5); door(RW * 2, RH * 2 + 5); // 7-8-9
  door(RW + 11, RH); door(RW + 11, RH * 2);     // loop shortcuts 2-5, 5-8
  // The storm gate seals Region 9 until the bell is rung beside it.
  g[RH * 2 + 5][RW * 2] = '%';
  // The Windgap: a chasm strip across Region 7, crossable only by kite.
  const o7 = regionOrigin(7);
  for (let y = o7.y + 1; y < o7.y + RH - 1; y++) g[y][o7.x + 14] = '=';
  g[o7.y + 5][o7.x + 14] = '=';
}
function scatter(g, rng, keepClear) {
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (g[y][x] !== '.' || keepClear.has(x + ',' + y)) continue;
    const r = rng();
    const region = regionOf(x, y);
    if (r < 0.045) g[y][x] = '^';                    // peak spur
    else if (r < 0.13) g[y][x] = ',';                // cloud grass
    else if (region >= 7 && r < 0.17) g[y][x] = '~'; // thin cloud sea
  }
}
export function passable(tile, gear) {
  if (tile === '#' || tile === '^') return false;
  if (tile === '=') return !!(gear && gear.kite);
  if (tile === '%') return !!(gear && gear.bellOpened);
  return true;
}
function reachable(g, from, gear) {
  const seen = new Set([from.x + ',' + from.y]);
  const queue = [from];
  while (queue.length) {
    const c = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
      if (x < 0 || y < 0 || x >= W || y >= H || seen.has(k)) continue;
      if (!passable(g[y][x], gear)) continue;
      seen.add(k); queue.push({ x, y });
    }
  }
  return seen;
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const quest = QUESTS[Math.abs(seed) % 3];
  const g = blankGrid();
  carveBorders(g, rng);
  const start = { x: 3, y: 5 };
  const exit = { x: 2, y: 5 };
  const clueSign = { x: 5, y: 3 };
  const kiteAt = { x: regionOrigin(2).x + 11, y: 5 };
  const bellAt = { x: regionOrigin(5).x + 11, y: RH + 5 };
  const questAt = { x: regionOrigin(9).x + 15, y: RH * 2 + 5 };
  const keepClear = new Set();
  for (const p of [start, exit, clueSign, kiteAt, bellAt, questAt])
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
      keepClear.add((p.x + dx) + ',' + (p.y + dy));
  scatter(g, rng, keepClear);
  g[exit.y][exit.x] = '>';
  g[clueSign.y][clueSign.x] = '!';
  // Berries: one healing cache per odd region.
  const berries = [];
  for (const n of [1, 3, 5, 7]) {
    const o = regionOrigin(n);
    const bx = o.x + randInt(rng, 3, RW - 4), by = o.y + randInt(rng, 2, RH - 3);
    if (g[by][bx] === '.' || g[by][bx] === ',') { g[by][bx] = '*'; berries.push({ x: bx, y: by }); }
  }
  // Guarantee the intended route: start -> kite -> bell -> quest, by
  // clearing peak spurs that block it (gear gates stay shut without gear).
  const gearAll = { kite: true, bellOpened: true };
  for (let guard = 0; guard < 400; guard++) {
    const seen = reachable(g, start, gearAll);
    const goals = [kiteAt, bellAt, questAt];
    if (goals.every(p => seen.has(p.x + ',' + p.y))) break;
    let cleared = false;
    for (let y = 1; y < H - 1 && !cleared; y++) for (let x = 1; x < W - 1; x++)
      if (g[y][x] === '^' && !seen.has(x + ',' + y)) { g[y][x] = '.'; cleared = true; break; }
    if (!cleared) break;
  }
  const enemies = spawnEnemies(rng, quest, questAt);
  return {
    seed, quest, clue: CLUES[quest.kind], grid: g, start, exit, clueSign,
    kiteAt, bellAt, questAt, berries, enemies,
    regionName: n => REGION_NAMES[n],
  };
}

const ENEMY_KINDS = {
  roc:     { glyph: 'R', name: 'Gale Roc',      hp: 7,  dmg: 4, intent: 'GUST ROW' },
  imp:     { glyph: 'i', name: 'Hail Imp',      hp: 5,  dmg: 3, intent: 'HAIL 3x3' },
  serpent: { glyph: 'S', name: 'Cloud Serpent', hp: 8,  dmg: 3, intent: 'LIGHTNING DIAGONAL' },
  warden:  { glyph: 'W', name: 'Thunder Warden', hp: 12, dmg: 4, intent: 'THUNDER CROSS' },
  beast:   { glyph: 'V', name: 'Vhal, Storm Beast', hp: 18, dmg: 5, intent: 'CROSS-STORM' },
};
export function enemyKind(kind) { return ENEMY_KINDS[kind]; }
function spawnEnemies(rng, quest, questAt) {
  const plan = [
    [2, 'roc'], [3, 'imp'], [3, 'roc'], [4, 'serpent'], [4, 'imp'],
    [5, 'roc'], [6, 'serpent'], [6, 'imp'], [7, 'roc'], [8, 'warden'],
    [8, 'serpent'],
  ];
  const out = plan.map(([region, kind], i) => {
    const o = regionOrigin(region);
    return {
      id: i + 1, kind, region,
      x: o.x + randInt(rng, 4, RW - 5), y: o.y + randInt(rng, 2, RH - 3),
      hp: ENEMY_KINDS[kind].hp, maxHp: ENEMY_KINDS[kind].hp,
      intent: null, stun: 0, cooldown: randInt(rng, 0, 2),
    };
  });
  // Region 9 always holds the quest's guardian; for the beast quest it IS the quest.
  out.push({
    id: 99, kind: 'beast', region: 9, x: questAt.x, y: questAt.y,
    hp: ENEMY_KINDS.beast.hp, maxHp: ENEMY_KINDS.beast.hp,
    intent: null, stun: 0, cooldown: 0, isQuest: quest.kind === 'beast',
  });
  return out;
}
export { pick };
