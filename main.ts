// ABYSSPULSE ARENA — hand-in program for make.fun.
// Copies the playable game and its screenshots into the output directory
// and writes the dossier the judges read, using make.fun's own library
// (vendor/makefun-game.ts) so the bytes match the gate's rebuild exactly.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(new URL('./game', import.meta.url).pathname, `${outDir}/game`, { recursive: true });
cpSync(new URL('./screenshots', import.meta.url).pathname, `${outDir}/screenshots`, { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(`${outDir}/dossier.json`, dossier);

console.log(`ABYSSPULSE ARENA handed in: game + screenshots + dossier (${dossier.length} bytes) -> ${outDir}`);
