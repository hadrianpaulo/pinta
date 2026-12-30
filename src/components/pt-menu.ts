import { PintaElement, deepActiveElement, defineComponent } from '../core/base';

const ITEM_CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-sans)}
.item{display:flex;align-items:center;justify-content:space-between;gap:var(--pt-space-2,8px);width:100%;min-height:var(--pt-touch-min,44px);padding:0 var(--pt-space-3,12px);border:0;border-radius:var(--pt-radius-sm,4px);background:transparent;color:var(--pt-ink);font:500 var(--pt-text-sm,.875rem)/1.25 var(--pt-font-sans);text-align:start;cursor:pointer}
.item:hover:not(:disabled),.item:focus-visible{background:var(--pt-surface);outline:none}
.item:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:-2px}
:host([tone="danger"]) .item{color:var(--pt-danger-fg)}
:host([tone="danger"]) .item:hover:not(:disabled){background:var(--pt-danger-bg)}
.item:disabled{opacity:.56;cursor:not-allowed}
`;

/** Action item inside a `<pt-menu>`. */
export class PtMenuItem extends PintaElement {
  static observedAttributes = ['value', 'disabled', 'tone'];
  private _btn: HTMLButtonElement | null = null;

  constructor() {
    super({ delegatesFocus: true });
  }

  get disabled(): boolean {
    return this.getBool('disabled');
  }
  set disabled(v: boolean) {
    this.setBool('disabled', v);
  }

  override focus(options?: FocusOptions): void {
    this._btn?.focus(options);
  }

  connectedCallback(): void {
    this.applyStyles('pt-menu-item', ITEM_CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(`<button type="button" class="item" part="item" role="menuitem" tabindex="-1"><slot></slot></button>`, '.item');
      this._btn = this._shadow.querySelector('.item');
      this._btn?.addEventListener('click', () => {
        if (this.disabled) return;
        this.emit('pt-menu-select', { value: this.getAttribute('value') ?? this.textContent?.trim() ?? '' });
      });
    } else {
      this._btn = this._shadow.querySelector('.item');
    }
    this._sync();
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  private _sync(): void {
    if (!this._btn) return;
    this._btn.disabled = this.disabled;
  }
}

const MENU_CSS = /*css*/ `
:host{display:inline-block;position:relative;font-family:var(--pt-font-sans)}
.pop{position:fixed;inset:auto;margin:0;z-index:700;min-width:12rem;max-width:calc(100vw - 1rem);max-height:min(22rem,calc(100dvh - 2rem));overflow:auto;padding:4px;border-radius:var(--pt-radius-md,8px);border:var(--pt-border-width,1px) solid var(--pt-border-strong);background:var(--pt-surface-raised);box-shadow:var(--pt-capiz-sheen,none),var(--pt-shadow-md,none)}
[hidden]{display:none!important}
@media (forced-colors:active){.pop{border:2px solid CanvasText}}
`;

/**
 * Accessible dropdown menu (`<pt-menu>` + `<pt-menu-item>`).
 * Uses Popover API top-layer rendering to avoid overflow clipping, resolves focus
 * across nested Shadow DOM roots, and supports ArrowUp/ArrowDown/Home/End/Escape.
 */
export class PtMenu extends PintaElement {
  static observedAttributes = ['open', 'placement', 'label'];
  private _pop: HTMLDivElement | null = null;
  private _onDocClick = (e: Event) => {
    if (this.open && !e.composedPath().includes(this)) this.open = false;
  };
  private _onReposition = () => {
    if (this.open) this._position();
  };

  get open(): boolean {
    return this.getBool('open');
  }
  set open(v: boolean) {
    this.setBool('open', v);
  }

  connectedCallback(): void {
    this.applyStyles('pt-menu', MENU_CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<span class="trig"><slot name="trigger"></slot></span><div class="pop" part="menu" role="menu" popover="manual" hidden><slot></slot></div>`,
        '.pop',
      );
      this._pop = this._shadow.querySelector('.pop');
      this._shadow.querySelector('.trig')?.addEventListener('click', () => {
        this.open = !this.open;
        if (this.open) this._items()[0]?.focus();
      });
      this.addEventListener('pt-menu-select', () => {
        this.open = false;
        this._trigger()?.focus();
      });
      this.addEventListener('keydown', this._onKeydown);
      this.addEventListener('focusout', this._onFocusOut);
    } else {
      this._pop = this._shadow.querySelector('.pop');
    }
    document.addEventListener('click', this._onDocClick);
    window.addEventListener('resize', this._onReposition);
    window.addEventListener('scroll', this._onReposition, true);
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('click', this._onDocClick);
    window.removeEventListener('resize', this._onReposition);
    window.removeEventListener('scroll', this._onReposition, true);
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  private _trigger(): HTMLElement | null {
    return this.querySelector<HTMLElement>('[slot="trigger"]');
  }

  private _items(): PtMenuItem[] {
    return Array.from(this.querySelectorAll<PtMenuItem>('pt-menu-item')).filter((i) => !i.disabled && !i.hidden);
  }

  private _onFocusOut = (e: FocusEvent): void => {
    if (!this.open) return;
    const next = e.relatedTarget as Node | null;
    if (next && !this.contains(next)) this.open = false;
  };

  private _onKeydown = (e: KeyboardEvent): void => {
    if (!this.open) return;
    if (e.key === 'Tab') {
      this.open = false;
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.open = false;
      this._trigger()?.focus();
      return;
    }
    const items = this._items();
    if (!items.length) return;
    const active = deepActiveElement();
    const cur = items.findIndex((it) => it === active || Boolean(active && it.shadowRoot?.contains(active)));
    let next = -1;
    if (e.key === 'ArrowDown') next = cur < 0 ? 0 : (cur + 1) % items.length;
    else if (e.key === 'ArrowUp') next = cur <= 0 ? items.length - 1 : cur - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    if (next >= 0) {
      e.preventDefault();
      items[next].focus();
    }
  };

  private _position(): void {
    if (!this._pop) return;
    const trig = this._trigger() ?? this;
    const r = trig.getBoundingClientRect();
    const p = this._pop.getBoundingClientRect();
    const end = this.getAttribute('placement') === 'end';
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    let left = end ? r.right - p.width : r.left;
    let top = r.bottom + 6;
    if (top + p.height > vh - 8 && r.top - p.height - 6 >= 8) top = r.top - p.height - 6;
    left = Math.max(8, Math.min(left, vw - p.width - 8));
    this._pop.style.left = `${left}px`;
    this._pop.style.top = `${Math.max(8, top)}px`;
  }

  private _sync(): void {
    if (!this._pop) return;
    const pop = this._pop as HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void };
    const lbl = this.getAttribute('label');
    if (lbl) pop.setAttribute('aria-label', lbl);
    else pop.removeAttribute('aria-label');
    const trig = this._trigger();
    if (trig) {
      trig.setAttribute('aria-haspopup', 'menu');
      trig.setAttribute('aria-expanded', String(this.open));
    }
    if (this.open) {
      pop.hidden = false;
      try { pop.showPopover?.(); } catch { /* already open or unsupported */ }
      this._position();
    } else {
      try { pop.hidePopover?.(); } catch { /* already closed or unsupported */ }
      pop.hidden = true;
    }
  }
}

defineComponent('pt-menu-item', PtMenuItem);
defineComponent('pt-menu', PtMenu);
