// ═══════════════════════════════════════════════════════════════════════════
// Smart Harvest — i18n (Internationalization) Engine
// ═══════════════════════════════════════════════════════════════════════════
// Lightweight client-side translation system.
// Uses data-i18n="key" attributes on HTML elements.
// Falls back to English for missing translations.
// Persists user preference in localStorage.
// ═══════════════════════════════════════════════════════════════════════════

(function () {
  "use strict";

  const STORAGE_KEY = "smartHarvestLang";
  const DEFAULT_LANG = "en";

  /** Current active language */
  let currentLang = localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG;

  /**
   * Get the translation dictionary for a language code.
   * Falls back to English if the language is not found.
   */
  function getDict(lang) {
    if (!window.__TRANSLATIONS__) return {};
    return window.__TRANSLATIONS__[lang] || window.__TRANSLATIONS__[DEFAULT_LANG] || {};
  }

  /**
   * Translate a single key.
   * Returns the translated string, or the English fallback, or the key itself.
   */
  function t(key, lang) {
    lang = lang || currentLang;
    const dict = getDict(lang);
    if (dict[key]) return dict[key];

    // Fallback to English
    if (lang !== DEFAULT_LANG) {
      const enDict = getDict(DEFAULT_LANG);
      if (enDict[key]) return enDict[key];
    }

    // Return key as-is if no translation found
    return key;
  }

  /**
   * Apply translations to all elements with data-i18n attribute.
   * Supports:
   *   data-i18n="key"          → sets textContent
   *   data-i18n-placeholder="key" → sets placeholder attribute
   *   data-i18n-aria="key"     → sets aria-label attribute
   *   data-i18n-title="key"    → sets title attribute
   */
  function applyTranslations(lang) {
    lang = lang || currentLang;

    // Translate textContent
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.getAttribute("data-i18n");
      if (!key) return;
      const translated = t(key, lang);

      // Preserve child elements (like SVG icons) — only update text nodes
      const childNodes = Array.from(el.childNodes);
      const hasElementChildren = childNodes.some(n => n.nodeType === Node.ELEMENT_NODE);

      if (hasElementChildren) {
        // Find the last text node and update it, or append one
        let textNode = null;
        for (let i = childNodes.length - 1; i >= 0; i--) {
          if (childNodes[i].nodeType === Node.TEXT_NODE && childNodes[i].textContent.trim()) {
            textNode = childNodes[i];
            break;
          }
        }
        if (textNode) {
          // Preserve leading whitespace (for spacing after icons)
          const leadingSpace = textNode.textContent.match(/^\s*/)[0];
          textNode.textContent = leadingSpace + translated;
        } else {
          // Append a text node with a space prefix (for icon spacing)
          el.appendChild(document.createTextNode("\n                " + translated + "\n              "));
        }
      } else {
        el.textContent = translated;
      }
    });

    // Translate placeholders
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.placeholder = t(key, lang);
    });

    // Translate aria-labels
    document.querySelectorAll("[data-i18n-aria]").forEach(el => {
      const key = el.getAttribute("data-i18n-aria");
      if (key) el.setAttribute("aria-label", t(key, lang));
    });

    // Translate title attributes
    document.querySelectorAll("[data-i18n-title]").forEach(el => {
      const key = el.getAttribute("data-i18n-title");
      if (key) el.title = t(key, lang);
    });

    // Set document language attribute for screen readers and font rendering
    document.documentElement.lang = lang;

    // Handle RTL for Urdu
    if (lang === "ur") {
      document.documentElement.dir = "rtl";
    } else {
      document.documentElement.dir = "ltr";
    }
  }

  /**
   * Set the active language, persist preference, and apply translations.
   */
  function setLanguage(lang) {
    if (!window.__TRANSLATIONS__ || !window.__TRANSLATIONS__[lang]) {
      console.warn(`[i18n] Language "${lang}" not found, falling back to ${DEFAULT_LANG}`);
      lang = DEFAULT_LANG;
    }
    currentLang = lang;
    localStorage.setItem(STORAGE_KEY, lang);
    applyTranslations(lang);

    // Sync the language selector dropdown
    const langSelect = document.querySelector("#langSelect");
    if (langSelect && langSelect.value !== lang) {
      langSelect.value = lang;
    }
  }

  /**
   * Get the current language code.
   */
  function getLanguage() {
    return currentLang;
  }

  /**
   * Initialize the i18n system.
   * - Reads saved preference from localStorage
   * - Binds to the language selector
   * - Applies translations on load
   * - Shows first-run language screen if no language saved
   */
  function initI18n() {
    // Restore saved language
    const saved = localStorage.getItem(STORAGE_KEY);

    // Show first-run language picker if user hasn't chosen yet
    if (!saved) {
      showLangFirstRun();
    } else if (window.__TRANSLATIONS__ && window.__TRANSLATIONS__[saved]) {
      currentLang = saved;
    }

    // Bind language selector change event
    const langSelect = document.querySelector("#langSelect");
    if (langSelect) {
      // Set initial value to match saved language
      langSelect.value = currentLang;

      langSelect.addEventListener("change", function () {
        setLanguage(this.value);
      });
    }

    // Apply translations
    applyTranslations(currentLang);
  }

  /**
   * Show the language first-run overlay.
   * Called on first visit or when user taps "Language" in the More drawer.
   */
  function showLangFirstRun() {
    const overlay = document.getElementById("langFirstRun");
    if (!overlay) return;
    overlay.style.display = "flex";

    // Bind click handlers to language buttons
    const grid = document.getElementById("langFirstRunGrid");
    if (grid && !grid._bound) {
      grid._bound = true;
      grid.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-lang]");
        if (!btn) return;
        const lang = btn.getAttribute("data-lang");
        setLanguage(lang);
        overlay.style.display = "none";
      });
    }
  }

  // ── Expose public API ────────────────────────────────────────────────────
  window.i18n = {
    t: t,
    setLanguage: setLanguage,
    getLanguage: getLanguage,
    applyTranslations: applyTranslations,
    initI18n: initI18n,
    showLangFirstRun: showLangFirstRun,
  };

  // Convenience global functions
  window.t = t;
  window.showLangFirstRun = showLangFirstRun;

  // Auto-init when DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initI18n);
  } else {
    // DOM already loaded, init immediately
    initI18n();
  }

})();
