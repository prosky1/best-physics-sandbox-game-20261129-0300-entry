// Hand-in program for the physics sandbox entry.
// Copies the playable game and its screenshots into the grader output
// directory, then records the dossier the judge reads.

import { mkdirSync, readdirSync, copyFileSync, writeFileSync, lstatSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ? resolve(process.env.MAKEFUN_OUTPUT_DIR) : '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function mirrorTree(fromDir: string, toDir: string): void {
  mkdirSync(toDir, { recursive: true });
  const names = readdirSync(fromDir).sort();
  for (const name of names) {
    const src = join(fromDir, name);
    const dst = join(toDir, name);
    if (lstatSync(src).isDirectory()) {
      mirrorTree(src, dst);
    } else {
      copyFileSync(src, dst);
    }
  }
}

function handIn(): void {
  mkdirSync(OUT, { recursive: true });
  for (const part of ['game', 'screenshots']) {
    mirrorTree(join(HERE, part), join(OUT, part));
  }
  const dossier = buildDossier(OUT, CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
}

handIn();
