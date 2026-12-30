import { registerAll } from '../index';

export type PintaEventHandler<T = unknown> = (event: CustomEvent<T>) => void;

/**
 * Event handler map for React 18 / imperative refs via `bindPintaEvents(ref, handlers)`.
 *
 * Naming note: React 19 attaches custom event listeners directly from lowercase JSX props
 * (`onpt-change`, `onpt-input`, typed in `pinta-ui/jsx`), whereas React 18 requires
 * `addEventListener` via a ref (`bindPintaEvents` with camelCase `onPtChange`, `onPtInput`).
 */
export interface PintaEventMap {
  onPtInput?: PintaEventHandler<{ value: string; name?: string }>;
  onPtChange?: PintaEventHandler<{ value?: string; checked?: boolean; name?: string; label?: string; files?: File[]; totalBytes?: number }>;
  onPtToggle?: PintaEventHandler<{ selected?: boolean; value?: string; open?: boolean }>;
  onPtRemove?: PintaEventHandler<{ value: string }>;
  onPtOpen?: PintaEventHandler<Record<string, never>>;
  onPtClose?: PintaEventHandler<{ reason: string }>;
  onPtDismiss?: PintaEventHandler<{ reason?: string; heading?: string }>;
  onPtTabChange?: PintaEventHandler<{ index: number; tabId?: string }>;
  onPtPageChange?: PintaEventHandler<{ page: number; total: number }>;
  onPtNavToggle?: PintaEventHandler<{ open: boolean }>;
  onPtMenuSelect?: PintaEventHandler<{ value: string }>;
  onPtCardSelect?: PintaEventHandler<{ id: string | null }>;
  onPtAccordionToggle?: PintaEventHandler<{ open: boolean; heading?: string }>;
  onPtRetry?: PintaEventHandler<{ status: string }>;
  onPtToggleSaver?: PintaEventHandler<{ lite: boolean }>;
  onPtLoad?: PintaEventHandler<{ src: string }>;
  onPtComplete?: PintaEventHandler<{ value: string; name?: string }>;
}

export const PINTA_EVENT_NAMES: Readonly<Record<keyof PintaEventMap, string>> = {
  onPtInput: 'pt-input',
  onPtChange: 'pt-change',
  onPtToggle: 'pt-toggle',
  onPtRemove: 'pt-remove',
  onPtOpen: 'pt-open',
  onPtClose: 'pt-close',
  onPtDismiss: 'pt-dismiss',
  onPtTabChange: 'pt-tab-change',
  onPtPageChange: 'pt-page-change',
  onPtNavToggle: 'pt-nav-toggle',
  onPtMenuSelect: 'pt-menu-select',
  onPtCardSelect: 'pt-card-select',
  onPtAccordionToggle: 'pt-accordion-toggle',
  onPtRetry: 'pt-retry',
  onPtToggleSaver: 'pt-toggle-saver',
  onPtLoad: 'pt-load',
  onPtComplete: 'pt-complete',
};

/**
 * Registers all Pinta custom elements once (safe in SSR and React StrictMode).
 */
export function registerPintaForReact(): void {
  registerAll();
}

/**
 * Binds Pinta custom events to a DOM element ref (for React 18 or imperative refs).
 * Returns a cleanup function suitable for `useEffect`.
 */
export function bindPintaEvents(el: EventTarget | null | undefined, handlers: PintaEventMap): () => void {
  if (!el) return () => {};
  const bound: Array<[string, EventListener]> = [];
  for (const key of Object.keys(handlers) as Array<keyof PintaEventMap>) {
    const fn = handlers[key];
    const eventName = PINTA_EVENT_NAMES[key];
    if (typeof fn === 'function' && eventName) {
      const listener: EventListener = (e) => fn(e as CustomEvent);
      el.addEventListener(eventName, listener);
      bound.push([eventName, listener]);
    }
  }
  return () => {
    for (const [name, listener] of bound) el.removeEventListener(name, listener);
  };
}
