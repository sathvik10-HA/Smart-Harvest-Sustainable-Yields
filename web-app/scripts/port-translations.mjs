// Converts the legacy frontend's `window.__TRANSLATIONS__` global into a typed
// ES module the Next.js app can import. Re-run after editing
// ../../frontend/translations.js:
//
//   node scripts/port-translations.mjs
//
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const source = path.resolve(root, "../frontend/translations.js");
const target = path.join(root, "src/lib/translations.ts");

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

const NATIVE_NAMES = {
  en: "English",
  hi: "Hindi",
  kn: "Kannada",
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  bn: "Bengali",
  mr: "Marathi",
  gu: "Gujarati",
  pa: "Punjabi",
  or: "Odia",
  as: "Assamese",
  ur: "Urdu",
};

const languages = Object.keys(parsed).map((code) => ({
  code,
  label: NATIVE_NAMES[code] ?? code,
  // Coverage is emitted so the UI can tell the farmer how much of the
  // interface actually translates before they pick a locale.
  coverage: Math.round(
    (Object.keys(parsed[code]).length / Object.keys(parsed.en).length) * 100,
  ),
}));

const missing = Object.keys(parsed.en).filter(
  (key) => !Object.values(parsed).every((dict) => dict[key]),
);

const complete = Object.keys(parsed.en).length - missing.length;

const output = `/**
 * Translated UI strings, ported verbatim from the legacy frontend
 * (frontend/translations.js). Keys are dot-namespaced by screen.
 *
 * Regenerate with: node scripts/port-translations.mjs
 * Source languages: ${languages.map((l) => l.code).join(", ")}
 *
 * Only ${complete} of ${Object.keys(parsed.en).length} English keys are present in every locale — the
 * rest fall back to English at render time, so locale pickers should show
 * LANGUAGES[].coverage rather than implying a full translation.
 */

const TRANSLATIONS_DATA = ${JSON.stringify(parsed, null, 2)};

export type Lang = keyof typeof TRANSLATIONS_DATA;

/**
 * Widened to a string index so callers can pass a dynamically built key. The
 * literal key union would only ever force a cast at the call site.
 */
export const TRANSLATIONS: Record<Lang, Record<string, string>> = TRANSLATIONS_DATA;

export const LANGUAGES: { code: Lang; label: string; coverage: number }[] = ${JSON.stringify(languages, null, 2)};

/**
 * Resolves a dot-namespaced key for a language, falling back to English and
 * then to the raw key so a missing string degrades to something readable
 * rather than blank UI.
 */
export function translate(lang: Lang, key: string): string {
  const dict = TRANSLATIONS[lang] ?? TRANSLATIONS.en;
  return dict[key] || TRANSLATIONS.en[key] || key;
}
`;

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, output, "utf8");

console.log(
  `Wrote ${path.relative(process.cwd(), target)} — ${languages.length} locales, ${Object.keys(parsed.en).length} English keys${missing.length ? `, ${missing.length} incomplete` : ""}.`,
);
