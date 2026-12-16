// main.ts — entrypoint: copy game/ + screenshots/ into the output dir and
// write dossier.json via the vendored make.fun kit builder.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(out, { recursive: true });
  cpSync(new URL('./game', import.meta.url), join(out, 'game'), { recursive: true });
  cpSync(new URL('./screenshots', import.meta.url), join(out, 'screenshots'), { recursive: true });
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`TIDELINE dossier written to ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`DossierError: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
