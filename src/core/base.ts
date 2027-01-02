import { BASE_CSS } from './styles';
import { detectLowPowerEnvironment, getLocaleString } from './environment';

const sheetCache = new Map<string, CSSStyleSheet>();
let baseSheet: CSSStyleSheet | null = null;
let uidCounter = 0;

/** Returns the cached Constructable CSSStyleSheet for a component key, if created. */
export function getCachedSheet(key: string): CSSStyleSheet | undefined {
  return sheetCache.get(key);
}

/** Returns count of globally parsed per-component stylesheets. */
export function getCachedSheetCount(): number {
  return sheetCache.size;
}

/** Clears stylesheet cache (used only in tests if needed). */
export function _clearSheetCache(): void {
  sheetCache.clear();
  baseSheet = null;
}

function canAdoptStyles(shadow: ShadowRoot): boolean {
  return (
    typeof CSSStyleSheet !== 'undefined' &&
    typeof CSSStyleSheet.prototype.replaceSync === 'function' &&
    'adoptedStyleSheets' in shadow
  );
}

/**
 * Shares one global BASE_CSS sheet plus one cached per-component CSSStyleSheet
 * across all instances via adoptedStyleSheets. Falls back to <style> on older WebViews.
 */
export function adoptStyles(shadow: ShadowRoot, key: string, css: string): void {
  if (canAdoptStyles(shadow)) {
    if (!baseSheet) {
      baseSheet = new CSSStyleSheet();
      baseSheet.replaceSync(BASE_CSS);
    }
    let sheet = sheetCache.get(key);
    if (!sheet) {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      sheetCache.set(key, sheet);
    }
    const existing = shadow.adoptedStyleSheets ?? [];
    const next = [...existing];
    if (!next.includes(baseSheet)) next.push(baseSheet);
    if (!next.includes(sheet)) next.push(sheet);
    shadow.adoptedStyleSheets = next;
    return;
  }

  if (!shadow.querySelector(`style[data-pt="${key}"]`)) {
    const style = document.createElement('style');
    style.setAttribute('data-pt', key);
    style.textContent = BASE_CSS + css;
    shadow.prepend(style);
  }
}

/** Idempotent custom element registration. */
export function defineComponent(tag: string, ctor: CustomElementConstructor): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) {
    customElements.define(tag, ctor);
  }
}

/** Unique short DOM id generator for ARIA relationships. */
export function nextUid(prefix = 'pt'): string {
  uidCounter += 1;
  return `${prefix}-${uidCounter}`;
}

/** Resolves the deepest focused element across nested Shadow DOM roots. */
export function deepActiveElement(root: Document | ShadowRoot = document): HTMLElement | null {
  let el: Element | null = root.activeElement;
  while (el && el.shadowRoot && el.shadowRoot.activeElement) {
    el = el.shadowRoot.activeElement;
  }
  return el as HTMLElement | null;
}

/** Validates whether an accent token name is a supported Pinta lintel/divider pigment. */
export const isPintaAccent = (v: string | null): boolean =>
  /^(loko|sibukaw|tayum|anahaw|dulaw|sambong|lagundi|danger)$/.test(v ?? '');

export interface SafeInternals {
  form: HTMLFormElement | null;
  setFormValue(value: File | string | FormData | null): void;
  setValidity(flags?: ValidityStateFlags, message?: string, anchor?: HTMLElement): void;
  reportValidity?: () => boolean;
}

const BaseHTMLElement: typeof HTMLElement =
  typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as unknown as typeof HTMLElement);

/**
 * Standards-based base element for all Pinta Web Components.
 * Supports Declarative Shadow DOM hydration, shared Constructable Stylesheets,
 * auto-detected ElementInternals, SSR-safe imports, and scoped Lite/lang checks.
 */
export class PintaElement extends BaseHTMLElement {
  protected _shadow: ShadowRoot;
  protected _internals: SafeInternals | null = null;
  protected _rendered = false;

  constructor(options?: { delegatesFocus?: boolean }) {
    super();
    this._shadow = this.ensureShadow(options?.delegatesFocus ?? false);
    const isFormAssoc = Boolean((this.constructor as { formAssociated?: boolean }).formAssociated);
    if (isFormAssoc && typeof this.attachInternals === 'function') {
      try {
        const internals = this.attachInternals();
        this._internals = {
          get form() {
            return internals.form ?? null;
          },
          setFormValue: (v) => {
            if (typeof internals.setFormValue === 'function') internals.setFormValue(v);
          },
          setValidity: (flags, message, anchor) => {
            if (typeof internals.setValidity === 'function') internals.setValidity(flags, message, anchor);
          },
          reportValidity: () =>
            typeof internals.reportValidity === 'function' ? internals.reportValidity() : true,
        };
      } catch {
        this._internals = null;
      }
    }
  }

  /** Reuses existing Declarative Shadow DOM root when present, otherwise attaches one. */
  protected ensureShadow(delegatesFocus = false): ShadowRoot {
    if (this.shadowRoot) return this.shadowRoot;
    return this.attachShadow({ mode: 'open', delegatesFocus });
  }

  /**
   * Hydrates Declarative Shadow DOM safely: appends template HTML only when
   * `rootSelector` is absent, preserving pre-rendered DSD and fallback <style> tags.
   */
  protected initTemplate(html: string, rootSelector: string): void {
    if (this._shadow.querySelector(rootSelector)) return;
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    this._shadow.append(tpl.content.cloneNode(true));
  }

  /** Applies shared Constructable Stylesheet for this component. */
  protected applyStyles(key: string, css: string): void {
    adoptStyles(this._shadow, key, css);
  }

  /** Dispatches a bubbling, composed CustomEvent. */
  protected emit<T = unknown>(name: string, detail?: T, cancelable = false): boolean {
    return this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true, cancelable }));
  }

  protected getBool(name: string): boolean {
    return this.hasAttribute(name);
  }

  protected setBool(name: string, value: boolean): void {
    if (value) this.setAttribute(name, '');
    else this.removeAttribute(name);
  }

  /** Returns true when Lite / Tipid Data mode applies to this element (respects nested overrides). */
  protected isLiteMode(): boolean {
    const scoped = this.closest?.('[data-power]')?.getAttribute('data-power');
    if (scoped === 'lite') return true;
    if (scoped === 'standard') return false;
    const docPower = typeof document !== 'undefined' ? document.documentElement?.dataset?.power : undefined;
    if (docPower === 'lite') return true;
    if (docPower === 'standard') return false;
    return detectLowPowerEnvironment().recommendedLite;
  }

  /** Resolves a localized UI string, honoring registerLocale() overrides before fil/en defaults. */
  protected t(key: string, en: string, fil: string): string {
    const lang =
      this.closest?.('[lang]')?.getAttribute('lang') ||
      (typeof document !== 'undefined' ? document.documentElement?.lang : '') ||
      'en';
    return getLocaleString(key, this.isFilipino() ? fil : en, lang);
  }

  /** Returns true when this element inherits a Filipino (`fil` or `tl`) locale. */
  protected isFilipino(): boolean {
    const lang =
      this.closest?.('[lang]')?.getAttribute('lang') ||
      (typeof document !== 'undefined' ? document.documentElement?.lang : '') ||
      '';
    return /^(fil|tl)\b/i.test(lang);
  }

  /** Safe helper to get owning form (works with ElementInternals or light DOM ancestor). */
  protected getOwnerForm(): HTMLFormElement | null {
    return this._internals?.form ?? this.closest('form');
  }
}
