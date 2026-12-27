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

/** Sets active theme on the target root element (`araw`, `gabi`, or `tirik`). */
export function setTheme(theme: PintaTheme, root?: HTMLElement): void {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
  if (!el) return;
  el.dataset.theme = theme;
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
  online: boolean;
  snapshot: LowPowerSnapshot;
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
  const online = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
  return { theme, power, online, snapshot };
}

/**
 * Initializes automatic low-power / Tipid Data detection on the root element.
 * Respects any explicit `data-power` attribute set by the user or server.
 * Returns a cleanup function that removes event listeners.
 */
export function initPintaEnvironment(root?: HTMLElement): () => void {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : undefined);
  if (!el) return () => {};

  const applyAuto = () => {
    if (el.dataset.power && el.dataset.powerAuto !== 'true') return;
    setPowerMode('auto', el);
  };

  applyAuto();

  const conn = getNav()?.connection;
  conn?.addEventListener?.('change', applyAuto);

  let mq: MediaQueryList | null = null;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener?.('change', applyAuto);
  }

  return () => {
    conn?.removeEventListener?.('change', applyAuto);
    mq?.removeEventListener?.('change', applyAuto);
  };
}
