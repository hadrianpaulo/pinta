import { PintaElement, deepActiveElement, defineComponent, isPintaAccent, nextUid } from '../core/base';

const modalStack = ((globalThis as unknown as Record<symbol, HTMLElement[]>)[Symbol.for('pinta.modalStack')] ??= []);

const FOCUSABLE_SEL =
  'button,a[href],input,select,textarea,pt-button,pt-input,pt-select,pt-checkbox,pt-radio,pt-textarea,pt-switch,pt-tab,pt-combobox,pt-date-input,pt-file-input,pt-otp-input,pt-chip,pt-theme-toggle,pt-code-block,pt-segmented,pt-tile,summary,[contenteditable],[tabindex]:not([tabindex="-1"])';

const CSS = /*css*/ `
:host{display:contents}
dialog{
  position:fixed;margin:0;padding:0;overflow:hidden;
  width:min(100vw,24rem);height:100vh;height:100dvh;max-width:100vw;max-height:100dvh;
  inset-block:0;inset-inline-end:0;inset-inline-start:auto;
  display:flex;flex-direction:column;
  border:0;border-inline-start:var(--pt-border-width,1px) solid var(--pt-border-strong);
  background:var(--pt-surface-raised);color:var(--pt-ink);
  box-shadow:var(--pt-shadow-md,none);
}
dialog.start{inset-inline-start:0;inset-inline-end:auto;border-inline-start:0;border-inline-end:var(--pt-border-width,1px) solid var(--pt-border-strong)}
dialog.bottom{inset-block:auto 0;inset-inline:0;width:100vw;height:auto;max-height:85vh;max-height:85dvh;border-inline-start:0;border-top:var(--pt-border-width,1px) solid var(--pt-border-strong);border-radius:var(--pt-radius-lg,12px) var(--pt-radius-lg,12px) 0 0}
dialog::backdrop{background:var(--pt-backdrop)}
dialog:not([open]){display:none}
.lintel{height:5px;flex-shrink:0}
.lintel.loko,.lintel.sibukaw{background:var(--pt-primary)}
.lintel.tayum{background:var(--pt-secondary)}
.lintel.anahaw{background:var(--pt-accent-anahaw)}
.lintel.dulaw{background:var(--pt-accent-dulaw)}
.lintel.sambong{background:var(--pt-accent-sambong)}
.lintel.lagundi{background:var(--pt-accent-lagundi)}
.lintel.danger{background:var(--pt-danger-border)}
.head{
  display:flex;align-items:center;justify-content:space-between;gap:var(--pt-space-3,12px);
  padding:var(--pt-space-4,16px) var(--pt-space-5,20px);
  border-bottom:var(--pt-border-width,1px) solid var(--pt-border-subtle);
}
h2{margin:0;font:700 var(--pt-text-lg,1.125rem)/1.25 var(--pt-font-display)}
.x{
  min-width:var(--pt-touch-min,44px);min-height:var(--pt-touch-min,44px);
  display:inline-flex;align-items:center;justify-content:center;
  background:transparent;color:var(--pt-ink);
  border:1px solid transparent;border-radius:var(--pt-radius-sm,4px);
  font-size:1.25rem;cursor:pointer;
}
.x:hover{background:var(--pt-surface);border-color:var(--pt-border)}
.body{flex:1;overflow:auto;padding:var(--pt-space-5,20px)}
.foot{
  display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--pt-space-2,8px);
  padding:var(--pt-space-3,12px) var(--pt-space-5,20px) var(--pt-space-4,16px);
  border-top:var(--pt-border-width,1px) solid var(--pt-border-subtle);
}
::slotted([slot="footer"]){display:flex;flex-wrap:wrap;justify-content:flex-end;gap:var(--pt-space-2,8px);width:100%}
@media (forced-colors:active){dialog{border:2px solid CanvasText}}
`;

export class PtDrawer extends PintaElement {
  static observedAttributes = ['open', 'heading', 'placement', 'accent', 'dismissible', 'busy', 'close-label', 'aria-label', 'lang'];
  private _onLang = () => this._sync();
  private _dialog: HTMLDialogElement;
  private _lintel: HTMLDivElement;
  private _heading: HTMLHeadingElement;
  private _closeBtn: HTMLButtonElement;
  private _foot: HTMLDivElement;
  private _footSlot: HTMLSlotElement;
  private _prevFocus: HTMLElement | null = null;

  constructor() {
    super();
    this.applyStyles('pt-drawer', CSS);
    const seed = nextUid('pt-drw');
    this.initTemplate(
      `<dialog part="drawer" aria-labelledby="${seed}">` +
        `<div class="lintel" part="lintel" hidden></div>` +
        `<div class="head" part="header"><h2 id="${seed}" part="title"></h2>` +
        `<button type="button" class="x" part="close" aria-label="Close drawer">×</button></div>` +
        `<div class="body" part="body"><slot></slot></div>` +
        `<div class="foot" part="footer" hidden><slot name="footer"></slot></div>` +
        `</dialog>`,
      'dialog',
    );
    this._dialog = this._shadow.querySelector('dialog')!;
    this._lintel = this._shadow.querySelector('.lintel')!;
    this._heading = this._shadow.querySelector('h2')!;
    this._closeBtn = this._shadow.querySelector('.x')!;
    this._foot = this._shadow.querySelector('.foot')!;
    this._footSlot = this._foot.querySelector('slot')!;

    this._footSlot.addEventListener('slotchange', () => this._syncFooter());
    this._closeBtn.addEventListener('click', () => this.close('close-button'));
    this._dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      if (this.dismissible) this.close('escape');
    });
    this._dialog.addEventListener('click', (e) => {
      if (!this.dismissible || e.target !== this._dialog) return;
      const r = this._dialog.getBoundingClientRect();
      const inside = r.width > 0 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) this.close('backdrop');
    });
    this._dialog.addEventListener('keydown', this._onKeydown);
  }

  connectedCallback(): void {
    this._sync();
    this._syncFooter();
    document.addEventListener('pt-lang-change', this._onLang);
    if (this.hasAttribute('open')) this._show();
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
    const idx = modalStack.indexOf(this);
    if (idx >= 0) modalStack.splice(idx, 1);
    if (typeof this._dialog.close === 'function' && this._dialog.open) this._dialog.close();
    this._prevFocus = null;
  }

  attributeChangedCallback(name: string): void {
    this._sync();
    if (name === 'open' && this.isConnected) {
      if (this.hasAttribute('open')) this._show();
      else this._hide('attribute');
    }
  }

  get open(): boolean {
    return this.hasAttribute('open');
  }
  set open(v: boolean) {
    this.setBool('open', v);
  }

  get dismissible(): boolean {
    return this.getAttribute('dismissible') !== 'false';
  }

  get busy(): boolean {
    return this.getBool('busy');
  }
  set busy(v: boolean) {
    this.setBool('busy', v);
  }

  show(): void {
    if (!this.open) this.open = true;
    else this._show();
  }

  close(reason = 'programmatic'): void {
    if (!this.open && !this._dialog.open) return;
    if (reason === 'close-button' || reason === 'escape' || reason === 'backdrop') {
      if (this.busy) return;
      const ev = new CustomEvent('pt-before-close', {
        detail: { reason },
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      if (!this.dispatchEvent(ev)) return;
    }
    this._hide(reason);
    this.removeAttribute('open');
  }

  private _focusables(): HTMLElement[] {
    const raw: HTMLElement[] = [];
    if (!this._closeBtn.hidden) raw.push(this._closeBtn);
    raw.push(...Array.from(this.querySelectorAll<HTMLElement>(FOCUSABLE_SEL)));
    return raw.filter((el) => !el.hasAttribute('disabled') && !el.hidden && !el.closest('[hidden]'));
  }

  private _show(): void {
    if (this._dialog.open) return;
    this._prevFocus = deepActiveElement();
    if (typeof this._dialog.showModal === 'function') {
      try { this._dialog.showModal(); } catch { this._dialog.setAttribute('open', ''); }
    } else {
      this._dialog.setAttribute('open', '');
    }
    this._dialog.setAttribute('aria-modal', 'true');
    if (!modalStack.includes(this)) modalStack.push(this);
    const all = this._focusables();
    const target = this.querySelector<HTMLElement>('[autofocus]') ?? all.find((el) => el !== this._closeBtn) ?? all[0];
    if (target) target.focus();
    else { this._dialog.tabIndex = -1; this._dialog.focus(); }
    this.emit('pt-open', {});
  }

  private _hide(reason: string): void {
    const wasOpen = this._dialog.open || this._dialog.hasAttribute('open');
    if (typeof this._dialog.close === 'function' && this._dialog.open) this._dialog.close();
    else this._dialog.removeAttribute('open');
    this._dialog.removeAttribute('aria-modal');
    const idx = modalStack.indexOf(this);
    if (idx >= 0) modalStack.splice(idx, 1);
    if (wasOpen) {
      this._prevFocus?.focus?.();
      this._prevFocus = null;
      this.emit('pt-close', { reason });
    }
  }

  private _onKeydown = (e: KeyboardEvent): void => {
    if ((e.key === 'Escape' || e.key === 'Tab') && modalStack[modalStack.length - 1] !== this) return;
    if (e.key === 'Escape' && this.dismissible) {
      e.preventDefault();
      this.close('escape');
      return;
    }
    if (e.key === 'Tab') {
      const list = this._focusables();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const active = (this._shadow.activeElement as HTMLElement | null) ?? ((this.getRootNode() as Document | ShadowRoot).activeElement as HTMLElement | null);
      if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    }
  };

  private _syncFooter(): void {
    const assigned = typeof this._footSlot.assignedNodes === 'function'
      ? this._footSlot.assignedNodes({ flatten: true }).filter((n) => n.nodeType === 1 || (n.textContent ?? '').trim() !== '')
      : [];
    this._foot.hidden = assigned.length === 0;
  }

  private _sync(): void {
    const p = this.getAttribute('placement');
    this._dialog.className = p === 'start' || p === 'bottom' ? p : '';
    const accent = this.getAttribute('accent') ?? 'none';
    const valid = isPintaAccent(accent);
    this._lintel.hidden = !valid;
    this._lintel.className = valid ? `lintel ${accent}` : 'lintel';
    const heading = this.getAttribute('heading') ?? '';
    this._heading.textContent = heading;
    if (heading) {
      this._dialog.setAttribute('aria-labelledby', this._heading.id);
      this._dialog.removeAttribute('aria-label');
    } else {
      this._dialog.removeAttribute('aria-labelledby');
      this._dialog.setAttribute('aria-label', this.getAttribute('aria-label') ?? this.t('drawer.label', 'Drawer', 'Panel'));
    }
    const busy = this.busy;
    this._closeBtn.hidden = !this.dismissible;
    this._closeBtn.disabled = busy;
    if (busy) this._dialog.setAttribute('aria-busy', 'true');
    else this._dialog.removeAttribute('aria-busy');
    this._closeBtn.setAttribute('aria-label', this.getAttribute('close-label') ?? this.t('drawer.close', 'Close drawer', 'Isara ang panel'));
  }
}

defineComponent('pt-drawer', PtDrawer);
