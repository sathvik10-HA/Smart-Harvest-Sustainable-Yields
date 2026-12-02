/**
 * i18n loader.
 *
 * Every locale lives in its own JSON file under `./locales/<code>.json`. This
 * module is the single source of truth for the translation surface: it imports
 * all locales, derives the `Lang` union from the imported keys, computes each
 * language's real coverage against the English key set, and exposes the same
 * `translate` / `LANGUAGES` / `TRANSLATIONS` API the rest of the app already
 * imports (via the thin `@/lib/translations` facade).
 *
 * Adding a language = drop a JSON file in `./locales/` and list it in
 * `LOCALES` + `LABELS` below. Coverage updates automatically.
 */

import en from "./locales/en.json";
import hi from "./locales/hi.json";
import kn from "./locales/kn.json";
import ta from "./locales/ta.json";
import te from "./locales/te.json";
import ml from "./locales/ml.json";
import bn from "./locales/bn.json";
import mr from "./locales/mr.json";
import gu from "./locales/gu.json";
import pa from "./locales/pa.json";
import or from "./locales/or.json";
import as from "./locales/as.json";
import ur from "./locales/ur.json";
import ne from "./locales/ne.json";
import mai from "./locales/mai.json";
import doi from "./locales/doi.json";
import kok from "./locales/kok.json";
import sd from "./locales/sd.json";
import ks from "./locales/ks.json";
import mni from "./locales/mni.json";
import brx from "./locales/brx.json";
import sat from "./locales/sat.json";
import sa from "./locales/sa.json";

export const LOCALES = {
  en,
  hi,
  kn,
  ta,
  te,
  ml,
  bn,
  mr,
  gu,
  pa,
  or,
  as,
  ur,
  ne,
  mai,
  doi,
  kok,
  sd,
  ks,
  mni,
  brx,
  sat,
  sa,
} as const;

/** Union of every locale code we ship. */
export type Lang = keyof typeof LOCALES;

/**
 * Picker labels, ordered to match `LOCALES`. Kept in code (not JSON) so the
 * native script name never depends on a translation lookup for the active
 * language. Format: "Native (English)".
 */
const LABELS: Record<Lang, string> = {
  en: "English",
  hi: "हिन्दी (Hindi)",
  kn: "ಕನ್ನಡ (Kannada)",
  ta: "தமிழ் (Tamil)",
  te: "తెలుగు (Telugu)",
  ml: "മലയാളം (Malayalam)",
  bn: "বাংলা (Bengali)",
  mr: "मराठी (Marathi)",
  gu: "ગુજરાતી (Gujarati)",
  pa: "ਪੰਜਾਬੀ (Punjabi)",
  or: "ଓଡ଼ିଆ (Odia)",
  as: "অসমীয়া (Assamese)",
  ur: "اردو (Urdu)",
  ne: "नेपाली (Nepali)",
  mai: "मैथिली (Maithili)",
  doi: "डोगरी (Dogri)",
  kok: "कोंकणी (Konkani)",
  sd: "سنڌي (Sindhi)",
  ks: "کٲشُر (Kashmiri)",
  mni: "মৈতৈলোন্ (Manipuri)",
  brx: "बर॑ (Bodo)",
  sat: "ᱥᱟᱱᱛᱟᱲᱤ (Santali)",
  sa: "संस्कृतम् (Sanskrit)",
};

/** Flattened dictionary per locale. */
export const TRANSLATIONS: Record<Lang, Record<string, string>> = Object.fromEntries(
  Object.entries(LOCALES).map(([code, dict]) => [code, dict as Record<string, string>]),
) as Record<Lang, Record<string, string>>;

const EN_KEYS = Object.keys(LOCALES.en);

/**
 * Coverage = how many English keys the locale actually translates, as a whole
 * number percent. Missing keys fall back to English at render time, so this is
 * what the language picker advertises rather than implying a full translation.
 */
export const LANGUAGES: { code: Lang; label: string; coverage: number }[] = (
  Object.keys(LOCALES) as Lang[]
).map((code) => {
  const dict = TRANSLATIONS[code];
  const translated = EN_KEYS.filter((key) => dict[key] && dict[key].trim()).length;
  return {
    code,
    label: LABELS[code],
    coverage: EN_KEYS.length ? Math.round((translated / EN_KEYS.length) * 100) : 0,
  };
});

/**
 * Resolves a dot-namespaced key for a language, falling back to English and
 * then to the raw key so a missing string degrades to something readable
 * rather than blank UI.
 */
export function translate(lang: Lang, key: string): string {
  const dict = TRANSLATIONS[lang] ?? TRANSLATIONS.en;
  return dict[key] || TRANSLATIONS.en[key] || key;
}
