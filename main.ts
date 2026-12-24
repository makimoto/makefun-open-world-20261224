// EMBER ISLES — The Lantern Courier: the hand-in program.
//
// Written for this entry (not the kit's starter main.ts). Its job is small
// and single-purpose: take the playable game in game/ and the four real
// screenshots in screenshots/, copy them beside the dossier in the output
// directory, and ask the vendored make.fun library to build dossier.json —
// the summary the judge reads. If the dossier builder refuses the entry
// (a screenshot over its cap, too many game files, a path too long), this
// program says exactly which cap was hit and exits non-zero, so the refusal
// is read locally long before it could be read by the grader.
//
// Run:  node main.ts            (writes to /output in the grader)
//       MAKEFUN_OUTPUT_DIR=out node main.ts   (anywhere else)

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition, mirrored so a local run refuses
// exactly what the grader would refuse: at most 4 screenshots of at most
// 256 KiB each, at most 993 game files totalling at most 48 MiB, and no
// game path longer than 1000 bytes.
const ENTRY_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryInto(output: string): void {
  mkdirSync(output, { recursive: true });
  cpSync(join(entryRoot, 'game'), join(output, 'game'), { recursive: true });
  mkdirSync(join(output, 'screenshots'), { recursive: true });
  const shotsDir = join(entryRoot, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(output, 'screenshots'), { recursive: true });
  }
}

// A plain-language inventory of what is being handed in, printed on success
// so a local run shows the entry's shape at a glance.
function inventoryOf(dir: string): string {
  const lines: string[] = [];
  const walk = (path: string, shown: string): void => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const child = join(path, entry.name);
      const childShown = `${shown}/${entry.name}`;
      if (entry.isDirectory()) walk(child, childShown);
      else lines.push(`  ${childShown} (${statSync(child).size} bytes)`);
    }
  };
  walk(join(dir, 'game'), 'game');
  walk(join(dir, 'screenshots'), 'screenshots');
  return lines.sort().join('\n');
}

copyEntryInto(outputDir);

try {
  const dossier = buildDossier(outputDir, ENTRY_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`EMBER ISLES handed in to ${outputDir}:`);
  console.log(inventoryOf(outputDir));
  console.log(`  dossier.json (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`EMBER ISLES refused: ${err.message}`);
    console.error('Fix the file named above and run again — the grader would refuse the same entry.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
