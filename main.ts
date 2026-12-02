// TIDELINE GP — entry builder. Copies the playable game and its screenshots
// next to this file into the output directory, then writes the dossier the
// scorer recomputes. Node standard library only; fully deterministic.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log('TIDELINE GP dossier written to ' + join(outDir, 'dossier.json'));
} catch (err) {
  const limit = err && err.limit ? ' (cap: ' + err.limit + ')' : '';
  console.error('Dossier refused' + limit + ': ' + (err && err.message ? err.message : err));
  process.exit(1);
}
