// main.ts — Thunder Kite hand-in program (Node 22, standard library only).
// The game is the static site under game/ (open game/index.html in desktop
// Chrome; it makes no network request). This program copies game/ and the
// four screenshots/ into the output directory and writes dossier.json with
// make.fun's vendored game library, refusing anything over the gate caps.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
// Four screenshots ship with the entry: cover, fight, return, end.
const expectedShots = ['1-cover.jpg', '2-fight.jpg', '3-return.jpg', '4-end.jpg'];

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
for (const shot of expectedShots) {
  if (!existsSync(join(out, 'screenshots', shot))) {
    console.error('missing screenshot: ' + shot);
    process.exitCode = 1;
  }
}

// Caps mirror the gate: dossier source text, screenshot count/size, and the
// game tree's file count, total bytes and path length.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log('dossier.json written (' + dossier.length + ' bytes)');
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier refused: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
