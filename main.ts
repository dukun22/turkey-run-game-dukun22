// main.ts — hands the Turkey Run entry in.
// Copies game/ and screenshots/ next to this file into the output directory
// and writes /output/dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Paths are resolved relative to THIS file (dirname(fileURLToPath(import.meta.url))),
// never process.cwd(): the grader runs `node /bot/main.ts` from an unknown
// working directory. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);

console.log(`turkey-run: wrote ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
