/** Synchronous pre-paint theme initializer (avoids FOUC on SSR/SSG reloads). */
(function () {
  try {
    const d = document.documentElement;
    const raw = localStorage.getItem('pinta-prefs');
    let t: string | null = null;
    if (raw) {
      const parsed = JSON.parse(raw) as { theme?: string; family?: string };
      if (!d.hasAttribute('data-family') && parsed.family === 'medical') d.dataset.family = 'medical';
      t = parsed.theme ?? null;
    } else {
      t = localStorage.getItem('theme');
    }
    const isMed = d.dataset.family === 'medical';
    if (t === 'light') t = isMed ? 'lunas' : 'araw';
    if (t === 'dark') t = isMed ? 'bantay' : 'gabi';
    if ((isMed ? /^(lunas|bantay|linaw)$/ : /^(araw|gabi|tirik)$/).test(t || '')) {
      d.dataset.theme = t!;
    }
  } catch {
    // Storage unavailable (private mode or blocked); fall back to OS preference.
  }
})();
