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
  onPtSearch?: PintaEventHandler<{ query: string; name?: string }>;
  onPtBeforeClose?: PintaEventHandler<{ reason: string }>;
  onPtStepSelect?: PintaEventHandler<{ index: number; value?: string; heading?: string }>;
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
  onPtSearch: 'pt-search',
  onPtBeforeClose: 'pt-before-close',
  onPtStepSelect: 'pt-step-select',
};

const PINTA_SYNC_PROP_KEYS = [
  'options',
  'data',
  'filter',
  'value',
  'values',
  'open',
  'busy',
  'loading',
  'disabled',
  'clearable',
] as const;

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

/**
 * Syncs rich JavaScript properties (`options`, `data`, `filter`, `value`, `values`, `open`,
 * `busy`, `loading`, `disabled`, `clearable`) onto a Pinta custom element when defined.
 * Skips redundant writes when `Object.is(el[k], props[k])`.
 */
export function syncPintaProps(
  el: HTMLElement | null | undefined,
  props: Record<string, unknown>,
): void {
  if (!el) return;
  const target = el as unknown as Record<string, unknown>;
  for (const key of PINTA_SYNC_PROP_KEYS) {
    if (Object.prototype.hasOwnProperty.call(props, key) && props[key] !== undefined) {
      const next = props[key];
      if (!Object.is(target[key], next)) {
        target[key] = next;
      }
    }
  }
}

export interface ReactRefObject<T = unknown> {
  current: T | null;
}

export type ReactRef<T = unknown> =
  | ((instance: T | null) => void)
  | ReactRefObject<T>
  | null
  | undefined;

/**
 * Zero-dependency structural subset of React required by `createReactWrappers`.
 */
export interface ReactLike {
  createElement: (
    type: string,
    props?: Record<string, unknown> | null,
    ...children: unknown[]
  ) => unknown;
  useEffect: (effect: () => void | (() => void), deps?: readonly unknown[]) => void;
  useRef: <T = unknown>(initialValue: T) => { current: T };
  forwardRef?: (render: (props: never, ref: never) => unknown) => unknown;
}

export interface PintaWrapperProps extends PintaEventMap {
  className?: string;
  class?: string;
  id?: string;
  style?: unknown;
  children?: unknown;
  options?: unknown;
  data?: unknown;
  filter?: unknown;
  value?: unknown;
  values?: unknown;
  open?: boolean;
  busy?: boolean;
  loading?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  ref?: ReactRef<HTMLElement>;
  [key: string]: unknown;
}

export type PintaReactWrapper = (props: PintaWrapperProps) => unknown;

export interface PintaReactWrappers {
  PintaCombobox: PintaReactWrapper;
  PintaDialog: PintaReactWrapper;
  PintaDrawer: PintaReactWrapper;
  PintaTabs: PintaReactWrapper;
  PintaFileInput: PintaReactWrapper;
  PintaSegmented: PintaReactWrapper;
  PintaTileGroup: PintaReactWrapper;
  PintaBarChart: PintaReactWrapper;
}

const SYNC_PROP_SET = new Set<string>(PINTA_SYNC_PROP_KEYS);

function assignRef<T>(ref: ReactRef<T>, value: T | null): void {
  if (!ref) return;
  if (typeof ref === 'function') {
    ref(value);
  } else {
    ref.current = value;
  }
}

/**
 * Creates thin, zero-dependency React wrapper components around Pinta custom elements.
 * Each wrapper binds `PintaEventMap` handlers via `bindPintaEvents` and syncs JS properties
 * via `syncPintaProps` inside `useEffect`, while forwarding remaining HTML/ARIA props cleanly.
 */
export function createReactWrappers(React: ReactLike): PintaReactWrappers {
  function makeWrapper(tag: string): PintaReactWrapper {
    const render = (rawProps: PintaWrapperProps, forwardedRef: ReactRef<HTMLElement>): unknown => {
      const props = rawProps ?? {};
      const innerRef = React.useRef<HTMLElement | null>(null);
      const handlers: PintaEventMap = {};
      const syncProps: Record<string, unknown> = {};
      const domProps: Record<string, unknown> = {};
      let children: unknown = undefined;
      let hasClass = false;
      let classNameValue: unknown = undefined;
      const externalRef = forwardedRef ?? props.ref;

      for (const key of Object.keys(props)) {
        const value = props[key];
        if (key === 'children') {
          children = value;
        } else if (key === 'ref') {
          continue;
        } else if (key === 'className') {
          classNameValue = value;
        } else if (key === 'class') {
          hasClass = true;
          domProps.class = value;
        } else if (Object.prototype.hasOwnProperty.call(PINTA_EVENT_NAMES, key)) {
          handlers[key as keyof PintaEventMap] = value as never;
        } else if (SYNC_PROP_SET.has(key)) {
          syncProps[key] = value;
        } else {
          domProps[key] = value;
        }
      }

      if (!hasClass && classNameValue !== undefined) {
        domProps.class = classNameValue;
      }

      const handlersRef = React.useRef<PintaEventMap>(handlers);
      handlersRef.current = handlers;

      const activeEventKey = Object.keys(handlers)
        .filter((k) => typeof handlers[k as keyof PintaEventMap] === 'function')
        .sort()
        .join(',');

      React.useEffect(() => {
        const delegating: PintaEventMap = {};
        for (const key of Object.keys(handlersRef.current) as Array<keyof PintaEventMap>) {
          if (typeof handlersRef.current[key] === 'function') {
            delegating[key] = ((event: CustomEvent) => {
              const fn = handlersRef.current[key];
              if (typeof fn === 'function') fn(event as never);
            }) as never;
          }
        }
        return bindPintaEvents(innerRef.current, delegating);
      }, [activeEventKey]);

      React.useEffect(() => {
        syncPintaProps(innerRef.current, syncProps);
      });

      domProps.ref = (node: HTMLElement | null) => {
        innerRef.current = node;
        assignRef(externalRef, node);
      };

      return children === undefined
        ? React.createElement(tag, domProps)
        : React.createElement(tag, domProps, children);
    };

    if (typeof React.forwardRef === 'function') {
      return React.forwardRef(render as (props: never, ref: never) => unknown) as PintaReactWrapper;
    }

    return (props: PintaWrapperProps) => render(props, props?.ref);
  }

  return {
    PintaCombobox: makeWrapper('pt-combobox'),
    PintaDialog: makeWrapper('pt-dialog'),
    PintaDrawer: makeWrapper('pt-drawer'),
    PintaTabs: makeWrapper('pt-tabs'),
    PintaFileInput: makeWrapper('pt-file-input'),
    PintaSegmented: makeWrapper('pt-segmented'),
    PintaTileGroup: makeWrapper('pt-tile-group'),
    PintaBarChart: makeWrapper('pt-bar-chart'),
  };
}
