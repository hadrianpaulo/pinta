export type PintaTheme = 'araw' | 'gabi' | 'tirik';
export type PintaPowerMode = 'standard' | 'lite' | 'auto';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

interface NavigatorWithHints extends Navigator {
  connection?: NetworkInformationLike;
  deviceMemory?: number;
}

export interface LowPowerSnapshot {
  saveData: boolean;
  effectiveType: string | null;
  lowMemory: boolean;
  reducedMotion: boolean;
  recommendedLite: boolean;
}

function getNav(): NavigatorWithHints | undefined {
  return typeof navigator !== 'undefined' ? (navigator as NavigatorWithHints) : undefined;
}

/** Inspects browser privacy-safe hints for constrained hardware or connectivity. */
export function detectLowPowerEnvironment(): LowPowerSnapshot {
  const nav = getNav();
  const conn = nav?.connection;
  const saveData = Boolean(conn?.saveData);
  const effectiveType = typeof conn?.effectiveType === 'string' ? conn.effectiveType : null;
  const slowNet = effectiveType === 'slow-2g' || effectiveType === '2g' || effectiveType === '3g';
  const lowMemory = typeof nav?.deviceMemory === 'number' && nav.deviceMemory <= 2;
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    saveData,
    effectiveType,
    lowMemory,
    reducedMotion,
    recommendedLite: saveData || slowNet || lowMemory,
  };
}

/** Sets active theme on the target root element (`araw`, `gabi`, `tirik`, or `auto`). */
export function setTheme(theme: PintaTheme | 'auto', root?: HTMLElement): void {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
  if (!el) return;
  if (theme === 'auto') delete el.dataset.theme;
  else el.dataset.theme = theme;
  el.dispatchEvent(new CustomEvent('pt-theme-change', { detail: { theme }, bubbles: true }));
}

const LOCALE_KEY = Symbol.for('pinta.locales');
const g = globalThis as Record<symbol, Map<string, Record<string, string>> | undefined>;
const LOCALE_REGISTRY: Map<string, Record<string, string>> = (g[LOCALE_KEY] ??= new Map());

/**
 * Registers or merges custom UI strings for a language code (e.g. `ceb` for Cebuano,
 * `ilo` for Ilocano, `hil` for Hiligaynon, or custom `en`/`fil` overrides).
 */
export function registerLocale(lang: string, messages: Record<string, string>): void {
  const code = lang.trim().toLowerCase();
  if (!code) return;
  LOCALE_REGISTRY.set(code, { ...(LOCALE_REGISTRY.get(code) ?? {}), ...messages });
  if (typeof document !== 'undefined') {
    document.documentElement.dispatchEvent(new CustomEvent('pt-lang-change', { detail: { lang: code }, bubbles: true }));
  }
}

/** Resolves a registered locale string by key with base-language fallback (e.g. `ceb-ph` -> `ceb`). */
export function getLocaleString(key: string, fallback: string, lang?: string): string {
  const raw = (lang ?? (typeof document !== 'undefined' ? document.documentElement.lang : '') ?? 'en').trim().toLowerCase();
  const base = raw.split('-')[0];
  return LOCALE_REGISTRY.get(raw)?.[key] ?? LOCALE_REGISTRY.get(base)?.[key] ?? fallback;
}

/** Sets document or subtree language and notifies Pinta components. */
export function setLanguage(lang: string, root?: HTMLElement): void {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
  if (!el) return;
  el.lang = lang;
  el.dispatchEvent(new CustomEvent('pt-lang-change', { detail: { lang }, bubbles: true }));
}

/** Sets power mode on root (`lite`, `standard`, or `auto`). */
export function setPowerMode(mode: PintaPowerMode, root?: HTMLElement): void {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
  if (!el) return;
  if (mode === 'auto') {
    const snap = detectLowPowerEnvironment();
    if (snap.recommendedLite) {
      el.dataset.power = 'lite';
    } else {
      delete el.dataset.power;
    }
    el.dataset.powerAuto = 'true';
  } else {
    el.dataset.power = mode;
    delete el.dataset.powerAuto;
  }
  el.dispatchEvent(new CustomEvent('pt-power-change', { detail: { mode: el.dataset.power ?? 'standard' }, bubbles: true }));
}

export interface EnvironmentState {
  theme: PintaTheme | null;
  power: 'lite' | 'standard';
  lang: string;
  online: boolean;
  snapshot: LowPowerSnapshot;
}

export interface PintaEnvironmentOptions {
  persist?: boolean;
  storageKey?: string;
}

/** Reads current Pinta environment state. */
export function getEnvironmentState(root?: HTMLElement): EnvironmentState {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
  const snapshot = detectLowPowerEnvironment();
  const rawTheme = el?.dataset.theme;
  const theme: PintaTheme | null =
    rawTheme === 'araw' || rawTheme === 'gabi' || rawTheme === 'tirik' ? rawTheme : null;
  const power: 'lite' | 'standard' =
    el?.dataset.power === 'lite'
      ? 'lite'
      : el?.dataset.power === 'standard'
        ? 'standard'
        : snapshot.recommendedLite
          ? 'lite'
          : 'standard';
  const lang = el?.lang || 'en';
  const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
  return { theme, power, lang, online, snapshot };
}

/**
 * Initializes automatic low-power / Tipid Data detection on the root element.
 * Respects any explicit `data-power` attribute set by the user or server.
 * Optionally persists theme, power, and lang preferences to localStorage.
 * Returns a cleanup function that removes event listeners.
 */
export function initPintaEnvironment(root?: HTMLElement, options?: PintaEnvironmentOptions): () => void {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
  if (!el) return () => {};

  const key = options?.storageKey ?? 'pinta-prefs';
  const persist = Boolean(options?.persist && typeof localStorage !== 'undefined');

  const savePrefs = () => {
    if (!persist) return;
    try {
      const data = {
        theme: el.dataset.theme ?? 'auto',
        power: el.dataset.powerAuto === 'true' ? 'auto' : (el.dataset.power ?? 'auto'),
        lang: el.lang || 'en',
      };
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  };

  if (persist) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const saved = JSON.parse(raw) as { theme?: string; power?: string; lang?: string };
        if (saved.theme === 'araw' || saved.theme === 'gabi' || saved.theme === 'tirik') {
          el.dataset.theme = saved.theme;
        } else if (saved.theme === 'auto') {
          delete el.dataset.theme;
        }
        if (saved.power === 'lite' || saved.power === 'standard') {
          el.dataset.power = saved.power;
          delete el.dataset.powerAuto;
        }
        if (typeof saved.lang === 'string' && saved.lang) el.lang = saved.lang;
      }
    } catch {
      // Ignore malformed or blocked storage.
    }
  }

  const applyAuto = () => {
    if (el.dataset.power && el.dataset.powerAuto !== 'true') return;
    setPowerMode('auto', el);
  };

  applyAuto();

  const conn = getNav()?.connection;
  conn?.addEventListener?.('change', applyAuto);

  if (persist) {
    el.addEventListener('pt-theme-change', savePrefs);
    el.addEventListener('pt-power-change', savePrefs);
    el.addEventListener('pt-lang-change', savePrefs);
  }

  return () => {
    conn?.removeEventListener?.('change', applyAuto);
    if (persist) {
      el.removeEventListener('pt-theme-change', savePrefs);
      el.removeEventListener('pt-power-change', savePrefs);
      el.removeEventListener('pt-lang-change', savePrefs);
    }
  };
}

/**
 * Announces a transient status message via a shared visually hidden live region.
 * SSR-safe: no-op when `document` is unavailable.
 */
export function announce(message: string, politeness: 'polite' | 'assertive' = 'polite'): void {
  if (typeof document === 'undefined' || !document.body) return;
  let el = document.querySelector<HTMLElement>('[data-pt-announcer]');
  if (!el) {
    el = document.createElement('div');
    el.setAttribute('data-pt-announcer', '');
    el.setAttribute('aria-atomic', 'true');
    el.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';
    document.body.append(el);
  }
  el.setAttribute('aria-live', politeness);
  el.textContent = '';
  setTimeout(() => { if (el) el.textContent = message; }, 20);
}

/** Compact inline `<head>` script string to apply saved theme before first paint (zero FOUC). */
export const THEME_INIT_SNIPPET = `(function(){try{var p=localStorage.getItem('pinta-prefs'),t=p?JSON.parse(p).theme:localStorage.getItem('theme');if(t==='light')t='araw';if(t==='dark')t='gabi';if(t==='araw'||t==='gabi'||t==='tirik')document.documentElement.dataset.theme=t;}catch(e){}})();`;
