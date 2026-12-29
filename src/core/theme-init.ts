/** Synchronous pre-paint theme initializer (avoids FOUC on SSR/SSG reloads). */
(function () {
  try {
    const raw = localStorage.getItem('pinta-prefs');
    let t: string | null = null;
    if (raw) {
      const parsed = JSON.parse(raw) as { theme?: string };
      t = parsed.theme ?? null;
    } else {
      t = localStorage.getItem('theme');
    }
    if (t === 'light') t = 'araw';
    if (t === 'dark') t = 'gabi';
    if (t === 'araw' || t === 'gabi' || t === 'tirik') {
      document.documentElement.dataset.theme = t;
    }
  } catch {
    // Storage unavailable (private mode or blocked); fall back to OS preference.
  }
})();
