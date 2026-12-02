// Re-syncs the legacy frontend's `window.__TRANSLATIONS__` global into the
// per-locale JSON files that power the app's i18n loader
// (`src/lib/i18n/locales/<code>.json`). Re-run after editing
// `../../frontend/translations.js`:
//
//   npm run i18n:port
//
// This does NOT write `src/lib/translations.ts` anymore — that file is a thin
// facade over `src/lib/i18n/index.ts`. Coverage is computed dynamically by the
// loader from whatever is in the JSON files, so there is no generated blob.
//
// Merge semantics: legacy keys win for keys they define, but any key that only
// exists in the current JSON file is preserved (so locale-specific additions
// that the legacy file never had — e.g. season/yield/chat strings — survive a
// re-port). Languages absent from the legacy file are left untouched.
//
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const source = path.resolve(root, "../frontend/translations.js");
const localesDir = path.join(root, "src/lib/i18n/locales");

if (!fs.existsSync(source)) {
  console.error(`Missing source file: ${source}`);
  process.exit(1);
}

// The legacy file is a plain script that assigns to `window.__TRANSLATIONS__`.
// Importing it behind a `window` shim reads the data as a real module import,
// which keeps this build script free of string compilation.
globalThis.window = {};
await import(pathToFileURL(source).href);

const parsed = globalThis.window.__TRANSLATIONS__;
if (!parsed || typeof parsed !== "object") {
  console.error(`No __TRANSLATIONS__ global was exported by ${source}`);
  process.exit(1);
}

fs.mkdirSync(localesDir, { recursive: true });

let written = 0;
for (const [code, dict] of Object.entries(parsed)) {
  const file = path.join(localesDir, `${code}.json`);
  const existing = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  // Legacy keys take precedence; existing-only keys are preserved.
  const merged = { ...existing, ...dict };
  const sorted = Object.fromEntries(
    Object.entries(merged).sort(([a], [b]) => a.localeCompare(b)),
  );
  fs.writeFileSync(file, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
  const added = Object.keys(sorted).length - Object.keys(existing).length;
  console.log(`${code}.json: ${Object.keys(sorted).length} keys${added > 0 ? ` (+${added})` : ""}`);
  written++;
}

console.log(`Synced ${written} legacy locales into ${path.relative(process.cwd(), localesDir)}/.`);
