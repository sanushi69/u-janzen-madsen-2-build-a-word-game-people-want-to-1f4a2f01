// Wordloom's hand-in (Node 22, standard library only): copies this directory's game/
// and screenshots/ beside this file into /output (or MAKEFUN_OUTPUT_DIR outside the
// grader) and writes /output/dossier.json with the vendored make.fun library, so the
// gate scorer can check the entry and the judge can read it.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, from the kit's gate.json: text capped at 160 KiB, at most 4
// screenshots of 256 KiB, game/ at most 993 entries / 48 MiB, paths under 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// Copy the game and its screenshots into the output directory first.
mkdirSync(outDir, { recursive: true });
cpSync(join(root, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// Then build the dossier the judge reads. On a refusal, say plainly what broke
// instead of leaving an empty output behind: count the shots and walk game/ once.
let dossier: string;
try {
  dossier = buildDossier(outDir, caps);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems: string[] = [];
  const shots = existsSync(join(outDir, 'screenshots'))
    ? readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.'))
    : [];
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (max 4)`);
  for (const name of shots) {
    const bytes = lstatSync(join(outDir, 'screenshots', name)).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
  }
  if (!existsSync(join(outDir, 'game', 'index.html'))) problems.push('game/index.html is missing');
  problems.push(`buildDossier: ${err.message}`);
  fail(`no dossier.json written:\n  - ${problems.join('\n  - ')}`);
}
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
