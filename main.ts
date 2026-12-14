// ASHEN RELAY — hand-in program for the turn-based tactics bounty.
// Copies the static game in game/ and the maker's screenshots in
// screenshots/ into the output directory, then writes dossier.json with
// the kit's vendored buildDossier under the scorer's caps: at most 4
// screenshots of at most 256 KiB each, dossier text capped at 160 KiB,
// game/ at most 993 entries and 48 MiB in all.
// Locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Without MAKEFUN_OUTPUT_DIR a plain local run falls back to ./out beside
// this file when /output does not exist, so it never copies onto itself.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out =
  process.env.MAKEFUN_OUTPUT_DIR ??
  (existsSync("/output") ? "/output" : join(here, "out"));

mkdirSync(out, { recursive: true });
for (const folder of ["game", "screenshots"]) {
  const from = join(here, folder);
  if (existsSync(from)) cpSync(from, join(out, folder), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  const shots = readdirSync(join(out, "screenshots")).filter((n) => !n.startsWith("."));
  console.log(`ASHEN RELAY handed in: game/ + ${shots.length} screenshots (${shots.join(", ")}) copied to ${out}, dossier.json written.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`ASHEN RELAY hand-in refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
