export type PintaTheme = 'araw' | 'gabi' | 'tirik' | 'lunas' | 'bantay' | 'linaw';
export type PintaThemeFamily = 'default' | 'medical';
export type PintaPowerMode = 'standard' | 'lite' | 'auto';
export type AutoThemeReason =
  | 'local_day'
  | 'local_night'
  | 'device_dark'
  | 'device_contrast'
  | 'device_contrast_dark';

export interface AutoThemeResolution {
  theme: PintaTheme | null;
  reason: AutoThemeReason;
  label: string;
  shortReason: string;
}

export interface ResolveAutoThemeOptions {
  family?: PintaThemeFamily;
  hour?: number;
  prefersDark?: boolean;
  prefersHighContrast?: boolean;
  nightHours?: [number, number];
}

const DEFAULT_THEMES = new Set<string>(['araw', 'gabi', 'tirik']);
const MEDICAL_THEMES = new Set<string>(['lunas', 'bantay', 'linaw']);
const isPintaTheme = (v: string | undefined | null): v is PintaTheme => Boolean(v && (DEFAULT_THEMES.has(v) || MEDICAL_THEMES.has(v)));
const rootEl = (r?: HTMLElement) => r ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
const previewSnapshots = new WeakMap<HTMLElement, { theme?: string; family?: string; themeAuto?: string }>();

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

/**
 * Resolves the automatic theme from OS contrast/dark preferences and local circadian night hours.
 * Precedence: high-contrast + dark, high-contrast, dark, local night hours, local day hours.
 */
export function resolveAutoTheme(opts?: ResolveAutoThemeOptions): AutoThemeResolution {
  const family: PintaThemeFamily =
    opts?.family ??
    (typeof document !== 'undefined' && document.documentElement.dataset.family === 'medical'
      ? 'medical'
      : 'default');
  const med = family === 'medical';
  const hasMatchMedia = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
  const prefersDark =
    opts?.prefersDark ?? (hasMatchMedia ? window.matchMedia('(prefers-color-scheme: dark)').matches : false);
  const prefersHighContrast =
    opts?.prefersHighContrast ?? (hasMatchMedia ? window.matchMedia('(prefers-contrast: more)').matches : false);
  const hour = opts?.hour ?? new Date().getHours();
  const [start, end] = opts?.nightHours ?? [18, 6];
  const isNight = start > end ? hour >= start || hour < end : hour >= start && hour < end;

  if (prefersHighContrast && prefersDark) {
    return {
      theme: null,
      reason: 'device_contrast_dark',
      label: med ? 'Bantay AAA' : 'Gabi AAA',
      shortReason: 'Dark contrast',
    };
  }
  if (prefersHighContrast) {
    return {
      theme: med ? 'linaw' : 'tirik',
      reason: 'device_contrast',
      label: med ? 'Linaw' : 'Tirik',
      shortReason: 'Contrast',
    };
  }
  if (prefersDark) {
    return {
      theme: med ? 'bantay' : 'gabi',
      reason: 'device_dark',
      label: med ? 'Bantay' : 'Gabi',
      shortReason: 'Device dark',
    };
  }
  if (isNight) {
    return {
      theme: med ? 'bantay' : 'gabi',
      reason: 'local_night',
      label: med ? 'Bantay' : 'Gabi',
      shortReason: 'Night',
    };
  }
  return {
    theme: med ? 'lunas' : 'araw',
    reason: 'local_day',
    label: med ? 'Lunas' : 'Araw',
    shortReason: 'Day',
  };
}

/** Temporarily applies a theme preview without persisting it to localStorage. */
export function previewTheme(theme: PintaTheme, root?: HTMLElement): void {
  const el = rootEl(root);
  if (!el) return;
  if (!previewSnapshots.has(el)) {
    previewSnapshots.set(el, {
      theme: el.dataset.theme,
      family: el.dataset.family,
      themeAuto: el.dataset.themeAuto,
    });
  }
  el.dataset.themePreview = 'true';
  if (MEDICAL_THEMES.has(theme)) el.dataset.family = 'medical';
  else if (el.dataset.family === 'medical') delete el.dataset.family;
  el.dataset.theme = theme;
  el.dispatchEvent(
    new CustomEvent('pt-theme-change', {
      detail: { theme, family: el.dataset.family === 'medical' ? 'medical' : 'default', preview: true },
      bubbles: true,
    }),
  );
}

/** Clears an active theme preview and restores the prior theme, family, and auto state. */
export function clearThemePreview(root?: HTMLElement): void {
  const el = rootEl(root);
  if (!el) return;
  const hadPreview = el.dataset.themePreview === 'true';
  const snap = previewSnapshots.get(el);
  previewSnapshots.delete(el);
  if (!hadPreview && !snap) return;

  delete el.dataset.themePreview;
  if (snap) {
    if (snap.family !== undefined) el.dataset.family = snap.family;
    else delete el.dataset.family;
    if (snap.theme !== undefined) el.dataset.theme = snap.theme;
    else delete el.dataset.theme;
    if (snap.themeAuto !== undefined) el.dataset.themeAuto = snap.themeAuto;
    else delete el.dataset.themeAuto;
  } else {
    let restoredTheme: string | undefined;
    let restoredFamily: string | undefined;
    if (typeof localStorage !== 'undefined') {
      try {
        const s = JSON.parse(localStorage.getItem('pinta-prefs') || 'null') as { theme?: string; family?: string } | null;
        if (s) {
          restoredFamily = s.family;
          restoredTheme = s.theme;
        }
      } catch {}
    }
    if (restoredFamily === 'medical') el.dataset.family = 'medical';
    else delete el.dataset.family;
    const isMed = el.dataset.family === 'medical';
    const mapped =
      restoredTheme === 'light'
        ? isMed ? 'lunas' : 'araw'
        : restoredTheme === 'dark'
          ? isMed ? 'bantay' : 'gabi'
          : restoredTheme;
    if (mapped && (isMed ? MEDICAL_THEMES : DEFAULT_THEMES).has(mapped)) {
      el.dataset.theme = mapped;
      delete el.dataset.themeAuto;
    } else {
      delete el.dataset.theme;
      el.dataset.themeAuto = 'true';
    }
  }

  const family: PintaThemeFamily = el.dataset.family === 'medical' ? 'medical' : 'default';
  const theme: PintaTheme | 'auto' = isPintaTheme(el.dataset.theme) ? el.dataset.theme : 'auto';
  el.dispatchEvent(new CustomEvent('pt-theme-change', { detail: { theme, family }, bubbles: true }));
}

/** Sets active theme on the target root element (`araw`, `gabi`, `tirik`, `lunas`, `bantay`, `linaw`, or `auto`). */
export function setTheme(theme: PintaTheme | 'auto', root?: HTMLElement): void {
  const el = rootEl(root);
  if (!el) return;
  delete el.dataset.themePreview;
  previewSnapshots.delete(el);
  if (theme === 'auto') {
    delete el.dataset.theme;
    el.dataset.themeAuto = 'true';
  } else {
    el.dataset.theme = theme;
    delete el.dataset.themeAuto;
    if (MEDICAL_THEMES.has(theme)) el.dataset.family = 'medical';
    else if (el.dataset.family === 'medical') delete el.dataset.family;
  }
  el.dispatchEvent(new CustomEvent('pt-theme-change', { detail: { theme, family: el.dataset.family === 'medical' ? 'medical' : 'default' }, bubbles: true }));
}

/** Switches theme family (`default` or `medical`) and clears an incompatible explicit theme if set. */
export function setThemeFamily(family: PintaThemeFamily, root?: HTMLElement): void {
  const el = rootEl(root);
  if (!el) return;
  delete el.dataset.themePreview;
  previewSnapshots.delete(el);
  if (family === 'medical') {
    el.dataset.family = 'medical';
    if (el.dataset.theme && DEFAULT_THEMES.has(el.dataset.theme)) delete el.dataset.theme;
  } else {
    delete el.dataset.family;
    if (el.dataset.theme && MEDICAL_THEMES.has(el.dataset.theme)) delete el.dataset.theme;
  }
  el.dispatchEvent(new CustomEvent('pt-theme-change', { detail: { theme: el.dataset.theme ?? 'auto', family }, bubbles: true }));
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
  const el = rootEl(root);
  if (!el) return;
  el.lang = lang;
  el.dispatchEvent(new CustomEvent('pt-lang-change', { detail: { lang }, bubbles: true }));
}

/** Sets power mode on root (`lite`, `standard`, or `auto`). */
export function setPowerMode(mode: PintaPowerMode, root?: HTMLElement): void {
  const el = rootEl(root);
  if (!el) return;
  if (mode === 'auto') {
    if (detectLowPowerEnvironment().recommendedLite) el.dataset.power = 'lite';
    else delete el.dataset.power;
    el.dataset.powerAuto = 'true';
  } else {
    el.dataset.power = mode;
    delete el.dataset.powerAuto;
  }
  el.dispatchEvent(new CustomEvent('pt-power-change', { detail: { mode: el.dataset.power ?? 'standard' }, bubbles: true }));
}

export interface EnvironmentState {
  theme: PintaTheme | null;
  family: PintaThemeFamily;
  power: 'lite' | 'standard';
  lang: string;
  online: boolean;
  snapshot: LowPowerSnapshot;
}

export interface PintaEnvironmentOptions {
  persist?: boolean;
  storageKey?: string;
  shiftAuto?: boolean;
  nightHours?: [number, number];
}

/** Reads current Pinta environment state. */
export function getEnvironmentState(root?: HTMLElement): EnvironmentState {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
  const snapshot = detectLowPowerEnvironment();
  const rawTheme = el?.dataset.theme;
  const theme: PintaTheme | null = isPintaTheme(rawTheme) ? rawTheme : null;
  const family: PintaThemeFamily = el?.dataset.family === 'medical' ? 'medical' : 'default';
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
  return { theme, family, power, lang, online, snapshot };
}

/**
 * Initializes automatic low-power / Tipid Data detection on the root element.
 * Respects any explicit `data-power` attribute set by the user or server.
 * Optionally persists theme, power, and lang preferences to localStorage.
 * Returns a cleanup function that removes event listeners.
 */
export function initPintaEnvironment(root?: HTMLElement, options?: PintaEnvironmentOptions): () => void {
  const el = rootEl(root);
  if (!el) return () => {};

  const key = options?.storageKey ?? 'pinta-prefs';
  const persist = Boolean(options?.persist && typeof localStorage !== 'undefined');
  const shiftAuto = Boolean(options?.shiftAuto);

  const savePrefs = () => {
    if (!persist || el.dataset.themePreview === 'true') return;
    try {
      localStorage.setItem(key, JSON.stringify({
        theme: el.dataset.themeAuto === 'true' || !el.dataset.theme ? 'auto' : el.dataset.theme,
        family: el.dataset.family === 'medical' ? 'medical' : 'default',
        power: el.dataset.powerAuto === 'true' ? 'auto' : (el.dataset.power ?? 'auto'),
        lang: el.lang || 'en',
      }));
    } catch {}
  };

  if (persist) {
    try {
      const s = JSON.parse(localStorage.getItem(key) || 'null') as { theme?: string; family?: string; power?: string; lang?: string } | null;
      if (s) {
        if (!el.hasAttribute('data-family') && s.family === 'medical') el.dataset.family = 'medical';
        const isMed = el.dataset.family === 'medical';
        const mapped = s.theme === 'light' ? (isMed ? 'lunas' : 'araw') : s.theme === 'dark' ? (isMed ? 'bantay' : 'gabi') : s.theme;
        if (mapped && (isMed ? MEDICAL_THEMES : DEFAULT_THEMES).has(mapped)) {
          el.dataset.theme = mapped;
          delete el.dataset.themeAuto;
        } else if (s.theme === 'auto') {
          delete el.dataset.theme;
          el.dataset.themeAuto = 'true';
        }
        if (s.power === 'lite' || s.power === 'standard') { el.dataset.power = s.power; delete el.dataset.powerAuto; }
        if (typeof s.lang === 'string' && s.lang) el.lang = s.lang;
      }
    } catch {}
  }

  let isApplyingShiftAuto = false;
  let shiftTimer: ReturnType<typeof setInterval> | undefined;
  let darkMq: MediaQueryList | undefined;
  let contrastMq: MediaQueryList | undefined;

  const applyShiftAuto = (silent = false) => {
    if (!shiftAuto || isApplyingShiftAuto || el.dataset.themePreview === 'true') return;
    if (el.dataset.theme && el.dataset.themeAuto !== 'true') return;
    const family: PintaThemeFamily = el.dataset.family === 'medical' ? 'medical' : 'default';
    const res = resolveAutoTheme({ family, nightHours: options?.nightHours });
    const prev = el.dataset.theme;
    const next = res.theme ?? undefined;
    isApplyingShiftAuto = true;
    try {
      el.dataset.themeAuto = 'true';
      if (res.theme === null) delete el.dataset.theme;
      else el.dataset.theme = res.theme;
      if (!silent && prev !== next) {
        el.dispatchEvent(
          new CustomEvent('pt-theme-change', {
            detail: { theme: res.theme ?? 'auto', family, auto: true, reason: res.reason },
            bubbles: true,
          }),
        );
      }
    } finally {
      isApplyingShiftAuto = false;
    }
  };

  const onThemeChange = () => {
    if (isApplyingShiftAuto || el.dataset.themePreview === 'true') return;
    if (el.dataset.themeAuto === 'true' || !el.dataset.theme) {
      applyShiftAuto(true);
    }
  };

  const onShiftMediaChange = () => applyShiftAuto(false);

  if (shiftAuto) {
    el.dataset.shiftAuto = 'true';
    if (!el.dataset.theme) el.dataset.themeAuto = 'true';
    applyShiftAuto(true);
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      darkMq = window.matchMedia('(prefers-color-scheme: dark)');
      contrastMq = window.matchMedia('(prefers-contrast: more)');
      darkMq.addEventListener?.('change', onShiftMediaChange);
      contrastMq.addEventListener?.('change', onShiftMediaChange);
    }
    if (typeof window !== 'undefined') {
      shiftTimer = setInterval(onShiftMediaChange, 60_000);
    }
    el.addEventListener('pt-theme-change', onThemeChange);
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
    if (shiftAuto) {
      el.removeEventListener('pt-theme-change', onThemeChange);
      darkMq?.removeEventListener?.('change', onShiftMediaChange);
      contrastMq?.removeEventListener?.('change', onShiftMediaChange);
      if (shiftTimer !== undefined) clearInterval(shiftTimer);
    }
    if (persist) {
      el.removeEventListener('pt-theme-change', savePrefs);
      el.removeEventListener('pt-power-change', savePrefs);
      el.removeEventListener('pt-lang-change', savePrefs);
    }
  };
}

let announceTimer: ReturnType<typeof setTimeout> | undefined;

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
    el.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);clip-path:inset(50%);white-space:nowrap;border:0';
    document.body.append(el);
  }
  el.setAttribute('aria-live', politeness);
  el.textContent = '';
  if (announceTimer) clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { if (el) el.textContent = message; }, 20);
}

/** Compact inline `<head>` script string to apply saved theme, family, power, lang, and optional circadian auto shift before first paint (zero FOUC). */
export const THEME_INIT_SNIPPET = `(function(){try{var d=document.documentElement,o=null,t=null;try{var p=localStorage.getItem('pinta-prefs');o=p?JSON.parse(p):null;t=o?o.theme:localStorage.getItem('theme');}catch(e){}if(!d.hasAttribute('data-family')&&o&&o.family==='medical')d.dataset.family='medical';if(o&&(o.power==='lite'||o.power==='standard'))d.dataset.power=o.power;if(o&&typeof o.lang==='string'&&o.lang)d.lang=o.lang;var m=d.dataset.family==='medical';if(t==='light')t=m?'lunas':'araw';if(t==='dark')t=m?'bantay':'gabi';if((m?/^(lunas|bantay|linaw)$/:/^(araw|gabi|tirik)$/).test(t||'')){d.dataset.theme=t;}else if(d.hasAttribute('data-shift-auto')&&(!t||t==='auto')){var hm=typeof window!=='undefined'&&typeof window.matchMedia==='function';var dk=hm&&window.matchMedia('(prefers-color-scheme: dark)').matches;var hc=hm&&window.matchMedia('(prefers-contrast: more)').matches;var h=new Date().getHours();if(hc&&dk)delete d.dataset.theme;else if(hc)d.dataset.theme=m?'linaw':'tirik';else if(dk||h>=18||h<6)d.dataset.theme=m?'bantay':'gabi';else d.dataset.theme=m?'lunas':'araw';d.dataset.themeAuto='true';}}catch(e){}})();`;
