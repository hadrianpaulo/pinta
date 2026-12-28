import { PintaElement, defineComponent, nextUid } from '../core/base';

const ITEM_CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-sans)}
.item{display:flex;align-items:center;justify-content:space-between;gap:var(--pt-space-2,8px);width:100%;min-height:var(--pt-touch-min,44px);padding:0 var(--pt-space-3,12px);border:0;border-radius:var(--pt-radius-sm,4px);background:transparent;color:var(--pt-ink);font:500 var(--pt-text-sm,.875rem)/1.25 var(--pt-font-sans);text-align:start;cursor:pointer}
.item:hover:not(:disabled),.item:focus-visible{background:var(--pt-surface);outline:none}
.item:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:-2px}
:host([tone="danger"]) .item{color:var(--pt-danger-fg)}
:host([tone="danger"]) .item:hover:not(:disabled){background:var(--pt-danger-bg)}
.item:disabled{opacity:.56;cursor:not-allowed}
`;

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
.pop{position:absolute;z-index:700;min-width:12rem;padding:4px;margin-top:6px;inset-block-start:100%;inset-inline-start:0;border-radius:var(--pt-radius-md,8px);border:var(--pt-border-width,1px) solid var(--pt-border-strong);background:var(--pt-surface-raised);box-shadow:var(--pt-capiz-sheen,none),var(--pt-shadow-md,none)}
.pop.end{inset-inline-start:auto;inset-inline-end:0}
[hidden]{display:none!important}
@media (forced-colors:active){.pop{border:2px solid CanvasText}}
`;

/**
 * Accessible dropdown menu (`<pt-menu>` + `<pt-menu-item>`).
 * Supports ArrowUp/ArrowDown/Home/End/Escape and click-outside close.
 */
export class PtMenu extends PintaElement {
  static observedAttributes = ['open', 'placement', 'label'];
  private _id = nextUid('pt-menu');
  private _pop: HTMLDivElement | null = null;
  private _onDocClick = (e: Event) => {
    if (this.open && !e.composedPath().includes(this)) this.open = false;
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
        `<span class="trig"><slot name="trigger"></slot></span><div class="pop" id="${this._id}" part="menu" role="menu" hidden><slot></slot></div>`,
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
    } else {
      this._pop = this._shadow.querySelector('.pop');
    }
    document.addEventListener('click', this._onDocClick);
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('click', this._onDocClick);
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

  private _onKeydown = (e: KeyboardEvent): void => {
    if (!this.open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.open = false;
      this._trigger()?.focus();
      return;
    }
    const items = this._items();
    if (!items.length) return;
    const cur = items.indexOf(document.activeElement as PtMenuItem);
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

  private _sync(): void {
    if (!this._pop) return;
    this._pop.className = this.getAttribute('placement') === 'end' ? 'pop end' : 'pop';
    this._pop.hidden = !this.open;
    const lbl = this.getAttribute('label');
    if (lbl) this._pop.setAttribute('aria-label', lbl);
    else this._pop.removeAttribute('aria-label');
    const trig = this._trigger();
    if (trig) {
      trig.setAttribute('aria-haspopup', 'menu');
      trig.setAttribute('aria-expanded', String(this.open));
      trig.setAttribute('aria-controls', this._id);
    }
  }
}

defineComponent('pt-menu-item', PtMenuItem);
defineComponent('pt-menu', PtMenu);
