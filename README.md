# THUNDER KITE — 9 Sky Regions, 3 Telegraphs, 2 Gear Gates, 1 Storm Beast

[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/competitions/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/berkahmuse/mountain0911-syukuran/rank.svg)](https://make.fun/competitions/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/berkahmuse/mountain0911-syukuran/reward.svg)](https://make.fun/competitions/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

Entry for [When the Mountain Calls: The ASCII Roguelike](https://make.fun/competitions/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) on make.fun.

A seeded ASCII roguelike on a storm pass above the cloud sea. Nine connected
regions wind upward in a snake; each seed sets exactly one quest — slay the
storm beast, recover the Sun Relic, or break the sky curse — with one true
clue sign in Region 1 naming where it waits.

**Every enemy blow is telegraphed one full turn early**, drawn in red on the
map and written in the HUD intent panel: the Gale Roc's gust row, the Hail
Imp's 3×3, the Cloud Serpent's lightning diagonal, the Thunder Warden's
cross. Your choice each turn: step out of the red, kite-ride the gust to a
flank for +3 damage, or ring the storm bell to stun and clear every
telegraph.

**Gear gates danger.** The kite-cloak (Region 2) glides three tiles and
crosses wind gaps (`=`); the storm bell (Region 5) stuns nearby foes and
rings open storm gates (`%`). Without them, the high regions are closed.

**The return changes the pass.** Finish the quest and the cloud sea rises,
low tiles flood, stairs collapse into wind gaps, and fresh rocs hunt you on
the way back to the Cloudgate (`>`). Death ends the run; the outcome screen
reports seed, turns, kills, HP and gear.

## Play

Open `game/index.html` in desktop Chrome (no network needed), or:

```sh
node serve.ts 8914   # http://localhost:8914/?seed=8853
```

Arrows/WASD move (bump to strike) · `K` kite-glide · `B` storm bell ·
`H` cloudberry · `.` wait · `R` new seed.

## Layout

- `game/src/world.js` — seeded nine-region pass, quest, clue, gear gates
- `game/src/rules.js` — keyboard turns, telegraphs, gear, changed return
- `game/src/render.js` — ASCII map + legible HUD (intent and choices in writing)
- `game/src/input.js`, `game/src/shots.js`, `game/src/rng.js`, `game/src/main.js`
- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`
- `test.mjs` — logic tests over 60 seeds (`node test.mjs`)

Art: original ASCII drawn in code; no external asset packs. MIT licensed.
