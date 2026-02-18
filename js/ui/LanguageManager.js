/**
 * ═══════════════════════════════════════════════════
 * LANGUAGE MANAGER — i18n with Instant Switching
 * ═══════════════════════════════════════════════════
 *
 * - Precomputed translations (no async loading)
 * - Supports EN, FR, AR (RTL), KAB (Amazigh)
 * - Switches all [data-i18n] elements in <16ms
 * - RTL layout management for Arabic
 * - Persists preference to localStorage
 */

const LanguageManager = (function() {
  'use strict';

  let currentLang = 'en';

  /**
   * Initialize language manager
   * - Reads from localStorage or browser language
   * - Applies initial language
   */
  function init() {
    // Restore saved preference
    const saved = localStorage.getItem('atomica-lang');
    if (saved && TRANSLATIONS[saved]) {
      currentLang = saved;
    } else {
      // Try browser language
      const browserLang = (navigator.language || '').slice(0, 2).toLowerCase();
      if (TRANSLATIONS[browserLang]) {
        currentLang = browserLang;
      }
    }

    apply(currentLang);
    setupListeners();
  }

  /**
   * Set up language switcher buttons
   */
  function setupListeners() {
    const buttons = document.querySelectorAll('[data-lang]');
    buttons.forEach(btn => {
      btn.addEventListener('click', function() {
        const lang = this.getAttribute('data-lang');
        setLanguage(lang);
      });
    });
  }

  /**
   * Switch language
   * @param {string} lang - 'en' | 'fr' | 'ar' | 'kab'
   */
  function setLanguage(lang) {
    if (!TRANSLATIONS[lang]) {
      console.warn('[LanguageManager] Unknown language:', lang);
      return;
    }

    currentLang = lang;
    localStorage.setItem('atomica-lang', lang);
    apply(lang);
    EventBus.emit('language:change', { lang });
  }

  /**
   * Apply translations to all [data-i18n] elements
   * Target: <16ms for instant feel
   */
  function apply(lang) {
    const t = TRANSLATIONS[lang];
    if (!t) return;

    const startTime = performance.now();

    // Update all i18n elements
    const elements = document.querySelectorAll('[data-i18n]');
    for (let i = 0; i < elements.length; i++) {
      const key = elements[i].getAttribute('data-i18n');
      if (t[key] !== undefined) {
        // Handle different element types
        if (elements[i].tagName === 'INPUT' && elements[i].placeholder !== undefined) {
          elements[i].placeholder = t[key];
        } else if (elements[i].hasAttribute('data-i18n-attr')) {
          const attr = elements[i].getAttribute('data-i18n-attr');
          elements[i].setAttribute(attr, t[key]);
        } else {
          elements[i].textContent = t[key];
        }
      }
    }

    // Update tooltip-key attributes (viz mode button titles)
    var tooltipEls = document.querySelectorAll('[data-tooltip-key]');
    for (var j = 0; j < tooltipEls.length; j++) {
      var ttKey = tooltipEls[j].getAttribute('data-tooltip-key');
      if (t[ttKey] !== undefined) {
        tooltipEls[j].setAttribute('title', t[ttKey]);
      }
    }

    // Update periodic table toggle button text
    var ptContainer = document.getElementById('periodic-table-container');
    var ptToggle = document.getElementById('btn-toggle-periodic');
    if (ptToggle && ptContainer) {
      var isCollapsed = ptContainer.classList.contains('collapsed');
      ptToggle.textContent = isCollapsed
        ? (t['periodic.show'] || 'Show')
        : (t['periodic.toggle'] || 'Hide');
    }

    // Update current element name in top bar
    var nameEl = document.getElementById('current-element-name');
    if (nameEl && window.SceneManager && SceneManager.getCurrentElement) {
      var curEl = SceneManager.getCurrentElement();
      if (curEl) {
        var elKey = 'elements.' + curEl.name.toLowerCase();
        nameEl.textContent = t[elKey] || curEl.name;
        
        // Update mobile element name too
        var mobileNameEl = document.getElementById('mobile-element-name');
        if (mobileNameEl) {
          mobileNameEl.textContent = t[elKey] || curEl.name;
        }
      }
    }

    // RTL support
    const isRTL = lang === 'ar';
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;

    // Update active button state
    const buttons = document.querySelectorAll('[data-lang]');
    buttons.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
    });

    const elapsed = performance.now() - startTime;
    if (elapsed > 16) {
      console.warn('[LanguageManager] Language switch took ' + elapsed.toFixed(1) + 'ms (target: <16ms)');
    }
  }

  /**
   * Get a translated string by key
   * @param {string} key
   * @returns {string}
   */
  function t(key) {
    const trans = TRANSLATIONS[currentLang];
    return (trans && trans[key]) || key;
  }

  /**
   * Get translated element name
   * @param {number} z - Atomic number
   * @returns {string}
   */
  function elementName(z) {
    const trans = TRANSLATIONS[currentLang];
    // Lookup via 'elements.<lowercase_name>' key format
    const el = ELEMENTS[z];
    if (!el) return 'Element ' + z;
    var key = 'elements.' + el.name.toLowerCase();
    if (trans && trans[key]) return trans[key];
    // Fallback to English name from ELEMENTS
    return el.name;
  }

  /**
   * Get current language code
   */
  function getCurrentLang() {
    return currentLang;
  }

  /**
   * Check if current language is RTL
   */
  function isRTL() {
    return currentLang === 'ar';
  }

  return {
    init,
    setLanguage,
    t,
    elementName,
    getCurrentLang,
    isRTL,
  };
})();

if (typeof window !== 'undefined') {
  window.LanguageManager = LanguageManager;
}
