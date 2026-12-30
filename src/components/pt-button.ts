import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:inline-block;vertical-align:middle}
:host([full-width]){display:block;width:100%}
.btn{
  display:inline-flex;position:relative;align-items:center;justify-content:center;gap:var(--pt-space-2,8px);
  width:100%;min-height:var(--pt-touch-min,44px);min-width:var(--pt-touch-min,44px);
  padding:var(--pt-space-2,8px) var(--pt-space-4,16px);
  font:600 var(--pt-text-base,1rem)/1.2 var(--pt-font-sans);letter-spacing:.01em;
  text-decoration:none;cursor:pointer;white-space:nowrap;
  border-radius:var(--pt-radius-md,8px);
  border:var(--pt-border-width,1px) solid transparent;
  transition-property:background-color,border-color,color,transform,box-shadow;
  transition-duration:var(--pt-dur-fast,120ms);
  transition-timing-function:var(--pt-ease);
  touch-action:manipulation;-webkit-tap-highlight-color:transparent;
}
:host([icon-only]) .btn{min-width:var(--pt-touch-min,44px);width:var(--pt-touch-min,44px);padding:0}
.btn.sm{font-size:var(--pt-text-sm,.875rem);padding:var(--pt-space-1,4px) var(--pt-space-3,12px)}
.btn.lg{font-size:var(--pt-text-lg,1.125rem);padding:var(--pt-space-3,12px) var(--pt-space-6,24px);min-height:52px}
.primary{background:var(--pt-primary);color:var(--pt-on-primary);border-color:var(--pt-primary);box-shadow:var(--pt-press-shadow,none)}
.primary:hover:not(:disabled):not([aria-disabled="true"]){background:var(--pt-primary-hover);border-color:var(--pt-primary-hover)}
.tonal{background:var(--pt-tonal-bg);color:var(--pt-tonal-fg);border-color:var(--pt-border)}
.tonal:hover:not(:disabled):not([aria-disabled="true"]){background:var(--pt-tonal-bg-hover);border-color:var(--pt-tonal-fg)}
.secondary{background:var(--pt-secondary);color:var(--pt-on-secondary);border-color:var(--pt-secondary);box-shadow:var(--pt-press-shadow,none)}
.secondary:hover:not(:disabled):not([aria-disabled="true"]){background:var(--pt-secondary-hover);border-color:var(--pt-secondary-hover)}
.outline{background:transparent;color:var(--pt-ink);border-color:var(--pt-border)}
.outline:hover:not(:disabled):not([aria-disabled="true"]){background:var(--pt-surface);border-color:var(--pt-border-strong)}
.ghost{background:transparent;color:var(--pt-ink);border-color:transparent}
.ghost:hover:not(:disabled):not([aria-disabled="true"]){background:var(--pt-surface)}
.danger{background:var(--pt-danger-bg);color:var(--pt-danger-fg);border-color:var(--pt-danger-border)}
.danger:hover:not(:disabled):not([aria-disabled="true"]){background:var(--pt-danger-fg);color:var(--pt-bg);border-color:var(--pt-danger-fg)}
.btn[aria-pressed="true"]{background:var(--pt-secondary);color:var(--pt-on-secondary);border-color:var(--pt-secondary);box-shadow:none}
.btn[aria-pressed="true"]:hover:not(:disabled):not([aria-disabled="true"]){background:var(--pt-secondary-hover);border-color:var(--pt-secondary-hover);color:var(--pt-on-secondary)}
.btn:active:not(:disabled):not([aria-disabled="true"]){transform:var(--pt-transform-override,translateY(1px));box-shadow:none}
.btn:disabled,.btn[aria-disabled="true"]:not([aria-busy="true"]){opacity:.56;cursor:not-allowed}
.btn[aria-busy="true"]{opacity:1;cursor:wait}
.lbl,.spin{display:inline-flex;align-items:center;gap:var(--pt-space-2,8px);pointer-events:none}
.dot{
  width:.625em;height:.625em;border:2px solid currentColor;
  border-top-color:var(--pt-dot-top,transparent);
  border-radius:var(--pt-dot-radius,50%);
  transform:var(--pt-dot-transform,none);
  display:inline-block;flex-shrink:0;
  animation:var(--pt-anim-override,pt-spin .8s linear infinite);
}
@keyframes pt-spin{to{transform:rotate(360deg)}}
@media (forced-colors:active){.btn{border:2px solid ButtonText;background:ButtonFace;color:ButtonText}.btn.primary,.btn[aria-pressed="true"]{background:Highlight;color:HighlightText;border-color:Highlight}}
`;

const INNER_HTML =
  `<span class="lbl"><slot name="start"></slot><slot></slot><slot name="end"></slot></span>` +
  `<span class="spin" hidden><span class="dot" aria-hidden="true"></span><span class="ltxt"></span></span>` +
  `<span class="sr" role="status" aria-live="polite"></span>`;

export class PtButton extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['variant', 'size', 'disabled', 'loading', 'loading-label', 'href', 'target', 'download', 'type', 'full-width', 'pressed', 'aria-label', 'aria-description', 'aria-haspopup', 'aria-expanded', 'icon-only', 'lang'];
  private _el: HTMLButtonElement | HTMLAnchorElement | null = null;
  private _wasLoading = false;
  private _formDisabled = false;
  private _onLang = () => { if (this._rendered) this._render(); };

  constructor() {
    super({ delegatesFocus: true });
    this.applyStyles('pt-button', CSS);
    this._el = this._shadow.querySelector<HTMLButtonElement | HTMLAnchorElement>('a,button');
    if (this._el) this._el.addEventListener('click', this._onClick);
  }

  connectedCallback(): void {
    document.addEventListener('pt-lang-change', this._onLang);
    this._render();
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._render();
  }

  get disabled(): boolean {
    return this.getBool('disabled') || this._formDisabled;
  }
  set disabled(v: boolean) {
    this.setBool('disabled', v);
  }

  get loading(): boolean {
    return this.getBool('loading');
  }
  set loading(v: boolean) {
    this.setBool('loading', v);
  }

  override focus(options?: FocusOptions): void {
    this._el?.focus(options);
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    if (this._rendered) this._render();
  }

  private _onClick = (e: Event): void => {
    if (this.disabled || this.loading) {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      return;
    }
    if (this.getAttribute('href')) return;
    const type = this.getAttribute('type') ?? 'button';
    const form = this.getOwnerForm();
    if (!form) return;
    if (type === 'submit') {
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    } else if (type === 'reset') {
      form.reset();
    }
  };

  private _render(): void {
    this._rendered = true;
    const href = this.getAttribute('href');
    const variant = this.getAttribute('variant') ?? 'primary';
    const size = this.getAttribute('size') ?? 'md';
    const loading = this.loading;
    const disabled = this.disabled;
    const loadingLabel = this.getAttribute('loading-label') ?? this.t('button.loading', 'Loading…', 'Sandali lang…');

    const tag = href ? 'a' : 'button';
    if (!this._el || this._el.tagName.toLowerCase() !== tag) {
      const next = document.createElement(tag);
      next.setAttribute('part', 'button');
      next.innerHTML = INNER_HTML;
      next.addEventListener('click', this._onClick);
      if (this._el) this._el.replaceWith(next);
      else this._shadow.append(next);
      this._el = next;
    } else if (!this._el.querySelector('slot')) {
      this._el.innerHTML = INNER_HTML;
    }

    const el = this._el;
    el.className = `btn ${variant} ${size === 'md' ? '' : size}`.trim();

    for (const attr of ['aria-label', 'aria-description', 'aria-haspopup', 'aria-expanded'] as const) {
      const val = this.getAttribute(attr);
      if (val !== null) el.setAttribute(attr, val);
      else el.removeAttribute(attr);
    }

    if (href && el instanceof HTMLAnchorElement) {
      if (disabled || loading) {
        el.removeAttribute('href');
        el.setAttribute('role', 'link');
        el.setAttribute('aria-disabled', 'true');
        el.tabIndex = -1;
      } else {
        el.setAttribute('href', href);
        el.removeAttribute('role');
        el.removeAttribute('aria-disabled');
        el.removeAttribute('tabindex');
      }
      const dl = this.getAttribute('download');
      if (dl !== null) el.setAttribute('download', dl);
      else el.removeAttribute('download');
      const target = this.getAttribute('target');
      if (target) {
        el.target = target;
        if (target === '_blank') el.rel = 'noopener noreferrer';
      } else {
        el.removeAttribute('target');
        el.removeAttribute('rel');
      }
    } else if (el instanceof HTMLButtonElement) {
      el.type = (this.getAttribute('type') as 'button' | 'submit' | 'reset') || 'button';
      el.disabled = disabled;
      if (loading) el.setAttribute('aria-disabled', 'true');
      else el.removeAttribute('aria-disabled');
      const pressed = this.getAttribute('pressed');
      if (pressed !== null) el.setAttribute('aria-pressed', pressed === 'true' ? 'true' : 'false');
      else el.removeAttribute('aria-pressed');
    }

    const lbl = el.querySelector<HTMLSpanElement>('.lbl')!;
    const spin = el.querySelector<HTMLSpanElement>('.spin')!;
    const ltxt = el.querySelector<HTMLSpanElement>('.ltxt')!;
    const sr = el.querySelector<HTMLSpanElement>('.sr')!;

    lbl.hidden = loading;
    spin.hidden = !loading;
    ltxt.textContent = loadingLabel;

    if (loading) {
      el.setAttribute('aria-busy', 'true');
      if (sr.textContent !== loadingLabel) sr.textContent = loadingLabel;
    } else {
      el.removeAttribute('aria-busy');
      if (this._wasLoading) sr.textContent = '';
    }
    this._wasLoading = loading;
  }
}

defineComponent('pt-button', PtButton);
