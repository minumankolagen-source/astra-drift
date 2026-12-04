// Astra Drift — entrypoint.
// Run:  MAKEFUN_OUTPUT_DIR=out node main.ts
// It stages a clean output directory holding the playable game, the
// screenshots, and a dossier.json that the bounty scorer reads. The
// dossier is produced by the kit's vendored buildDossier, so the file
// the scorer sees is byte-for-byte what that function writes.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// The bounty gate's caps, from the competition requirements.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageOutput(repoRoot: string, outDir: string): void {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const folder of ['game', 'screenshots']) {
    const src = join(repoRoot, folder);
    if (!existsSync(src)) {
      throw new Error(`missing ${folder}/ beside main.ts`);
    }
    cpSync(src, join(outDir, folder), { recursive: true });
  }
}

function main(): void {
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(repoRoot, 'output');
  try {
    stageOutput(repoRoot, outDir);
    const dossier = buildDossier(outDir, DOSSIER_CAPS);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
    console.log(`Astra Drift staged in ${outDir} — dossier.json ${dossier.length} bytes`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message} (limit: ${err.limit ?? 'input'})`);
    } else {
      console.error(err instanceof Error ? err.message : String(err));
    }
    process.exit(1);
  }
}

main();
