/**
 * Public i18n facade.
 *
 * The translation data now lives in per-locale JSON files under
 * `./i18n/locales/<code>.json` and is assembled (with dynamic coverage) by
 * `./i18n`. This module preserves the `@/lib/translations` import path that
 * the rest of the app already uses, so call sites are untouched.
 *
 * Adding a language: drop a JSON file in `./i18n/locales/`, then list it in
 * `LOCALES` + `LABELS` inside `./i18n/index.ts`. Coverage percentages are
 * recomputed automatically and every picker picks it up.
 */

export { type Lang, TRANSLATIONS, LANGUAGES, translate } from "./i18n";
