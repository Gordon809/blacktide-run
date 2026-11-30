// Blacktide Run — main.ts
// Entrypoint: copies game/ + screenshots/ to /output and writes dossier.json
// with buildDossier from vendor/makefun-game.ts. Node 22 stdlib only.

import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });

const gameSrc = join(root, 'game');
const shotsSrc = join(root, 'screenshots');

if (!existsSync(gameSrc)) throw new Error('game/ missing from repository');
if (!existsSync(shotsSrc)) throw new Error('screenshots/ missing from repository');

cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log('Blacktide Run: wrote dossier.json (' + dossier.length + ' bytes)');
