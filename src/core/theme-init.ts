/** Synchronous pre-paint theme initializer (avoids FOUC on SSR/SSG reloads). */
(function () {
  try {
    const d = document.documentElement;
    let parsed: { theme?: string; family?: string; power?: string; lang?: string } | null = null;
    let t: string | null = null;
    try {
      const raw = localStorage.getItem('pinta-prefs');
      if (raw) {
        parsed = JSON.parse(raw) as { theme?: string; family?: string; power?: string; lang?: string };
        t = parsed.theme ?? null;
      } else {
        t = localStorage.getItem('theme');
      }
    } catch {
      // Storage unavailable (private mode or blocked); continue with defaults.
    }

    if (!d.hasAttribute('data-family') && parsed?.family === 'medical') {
      d.dataset.family = 'medical';
    }
    if (parsed?.power === 'lite' || parsed?.power === 'standard') {
      d.dataset.power = parsed.power;
    }
    if (typeof parsed?.lang === 'string' && parsed.lang) {
      d.lang = parsed.lang;
    }

    const isMed = d.dataset.family === 'medical';
    if (t === 'light') t = isMed ? 'lunas' : 'araw';
    if (t === 'dark') t = isMed ? 'bantay' : 'gabi';

    if ((isMed ? /^(lunas|bantay|linaw)$/ : /^(araw|gabi|tirik)$/).test(t || '')) {
      d.dataset.theme = t!;
    } else if (d.hasAttribute('data-shift-auto') && (!t || t === 'auto')) {
      const hasMatchMedia = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
      const prefersDark = hasMatchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      const prefersHighContrast = hasMatchMedia && window.matchMedia('(prefers-contrast: more)').matches;
      const hour = new Date().getHours();
      const isNight = hour >= 18 || hour < 6;

      if (prefersHighContrast && prefersDark) delete d.dataset.theme;
      else if (prefersHighContrast) d.dataset.theme = isMed ? 'linaw' : 'tirik';
      else if (prefersDark || isNight) d.dataset.theme = isMed ? 'bantay' : 'gabi';
      else d.dataset.theme = isMed ? 'lunas' : 'araw';
      d.dataset.themeAuto = 'true';
    }
  } catch {
    // Environment unavailable; leave document attributes untouched.
  }
})();
