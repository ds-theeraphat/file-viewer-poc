#!/usr/bin/env node
/**
 * Fails when a package's components.json drifts from packages/ui on the settings the ticket
 * requires to match: style, iconLibrary, tailwind.baseColor, tailwind.cssVariables, the shared
 * globals.css, and the ui/utils aliases.
 *
 * Usage: node scripts/check-components.mjs
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => JSON.parse(readFileSync(path, "utf8"));

const uiDir = join(root, "packages/ui");
const ui = read(join(uiDir, "components.json"));
const uiCss = resolve(uiDir, ui.tailwind.css);

const checks = [
  ["style", (c) => c.style, ui.style],
  ["iconLibrary", (c) => c.iconLibrary, ui.iconLibrary],
  ["tailwind.baseColor", (c) => c.tailwind?.baseColor, ui.tailwind.baseColor],
  ["tailwind.cssVariables", (c) => c.tailwind?.cssVariables, ui.tailwind.cssVariables],
  ["aliases.ui", (c) => c.aliases?.ui, ui.aliases.ui],
  ["aliases.utils", (c) => c.aliases?.utils, ui.aliases.utils],
];

let failures = 0;
for (const name of readdirSync(join(root, "packages"))) {
  const dir = join(root, "packages", name);
  const file = join(dir, "components.json");
  if (name === "ui" || !existsSync(file)) continue;
  const config = read(file);
  const before = failures;

  for (const [key, get, expected] of checks) {
    const actual = get(config);
    if (actual !== expected) {
      console.error(`✗ packages/${name}/components.json ${key}: ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
      failures++;
    }
  }
  const css = config.tailwind?.css ? resolve(dir, config.tailwind.css) : null;
  if (css !== uiCss) {
    console.error(`✗ packages/${name}/components.json tailwind.css: ${config.tailwind?.css}, expected the shared ${ui.tailwind.css} of packages/ui`);
    failures++;
  }
  if (failures === before) console.log(`✓ packages/${name}/components.json matches packages/ui`);
}

process.exit(failures ? 1 : 0);
