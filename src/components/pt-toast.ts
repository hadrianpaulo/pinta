import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:block;position:fixed;inset-block-end:var(--pt-toast-bottom,calc(var(--pt-space-4,16px) + var(--pt-safe-bottom,0px)));inset-inline:var(--pt-space-4,16px);z-index:900;pointer-events:none}
:host([placement="top"]){inset-block-start:var(--pt-space-4,16px);inset-block-end:auto}
:host([stacked]){position:relative;inset:auto;z-index:auto;width:100%}
.wrap{display:flex;justify-content:center}
.toast{
  pointer-events:auto;display:flex;align-items:center;justify-content:space-between;gap:var(--pt-space-3,12px);
  width:min(100%,30rem);min-height:var(--pt-touch-min,44px);
  padding:var(--pt-space-2,8px) var(--pt-space-3,12px) var(--pt-space-2,8px) var(--pt-space-4,16px);
  border-radius:var(--pt-radius-md,8px);
  border:var(--pt-border-width,1px) solid var(--pt-border-strong);
  border-inline-start:5px solid var(--pt-info-border);
  background:var(--pt-info-bg);color:var(--pt-info-fg);
  box-shadow:var(--pt-shadow-md,none);
  font:500 var(--pt-text-sm,.875rem)/1.4 var(--pt-font-sans);
}
.toast.success{background:var(--pt-success-bg);color:var(--pt-success-fg);border-inline-start-color:var(--pt-success-border)}
.toast.warning{background:var(--pt-warning-bg);color:var(--pt-warning-fg);border-inline-start-color:var(--pt-warning-border)}
.toast.danger{background:var(--pt-danger-bg);color:var(--pt-danger-fg);border-inline-start-color:var(--pt-danger-border)}
.msg{flex:1;min-width:0}
.x{
  min-width:var(--pt-touch-min,44px);min-height:var(--pt-touch-min,44px);flex-shrink:0;
  display:inline-flex;align-items:center;justify-content:center;
  background:transparent;color:inherit;border:1px solid transparent;border-radius:var(--pt-radius-sm,4px);
  font-size:1.25rem;cursor:pointer;
}
.x:hover{border-color:currentColor}
@media (forced-colors:active){.toast{border:2px solid CanvasText}}
`;

const GROUP_CSS = /*css*/ `
:host{display:contents}
.stack{position:fixed;inset:auto var(--pt-space-4,16px) var(--pt-toast-bottom,calc(var(--pt-space-4,16px) + var(--pt-safe-bottom,0px)));margin:0;padding:0;border:0;background:transparent;width:auto;max-width:none;overflow:visible;z-index:900;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:var(--pt-space-2,8px)}
:host([placement="top"]) .stack{inset-block-start:var(--pt-space-4,16px);inset-block-end:auto}
`;

/**
 * Top-layer stacking container for concurrent `<pt-toast>` notifications (`<pt-toast-group>`).
 * Uses Popover API (`popover="manual"`) when supported so toasts float above dialogs and overflow containers.
 */
export class PtToastGroup extends PintaElement {
  static observedAttributes = ['placement'];
  private _stack: HTMLDivElement | null = null;

  connectedCallback(): void {
    this.applyStyles('pt-toast-group', GROUP_CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(`<div class="stack" part="stack" popover="manual"><slot></slot></div>`, '.stack');
      this._stack = this._shadow.querySelector('.stack');
      this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._sync());
    }
    this._sync();
  }

  private _sync(): void {
    const stack = this._stack as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }) | null;
    if (!stack) return;
    const toasts = Array.from(this.querySelectorAll('pt-toast'));
    toasts.forEach((t) => t.setAttribute('stacked', ''));
    if (toasts.length) {
      try { stack.showPopover?.(); } catch { /* already open or unsupported */ }
    } else {
      try { stack.hidePopover?.(); } catch { /* already closed or unsupported */ }
    }
  }
}

/**
 * Accessible toast notification (`<pt-toast>`) with persistent live region, pause-on-hover/focus,
 * Escape dismiss, and static `PtToast.notify()` stacking queue helper.
 */
export class PtToast extends PintaElement {
  static observedAttributes = ['open', 'tone', 'duration', 'dismissible', 'close-label', 'placement', 'stacked', 'lang'];
  private _onLang = () => this._sync();
  private _wrap: HTMLDivElement;
  private _box: HTMLDivElement;
  private _sr: HTMLSpanElement;
  private _x: HTMLButtonElement;
  private _timer: ReturnType<typeof setTimeout> | null = null;
  private _hovered = false;
  private _focused = false;
  private _escBound = false;

  /** Queues and displays a stacked toast notification in a top-layer `<pt-toast-group>`. */
  static notify(message: string, opts: { tone?: 'info' | 'success' | 'warning' | 'danger'; duration?: number; placement?: 'top' | 'bottom' } = {}): PtToast {
    defineComponent('pt-toast-group', PtToastGroup);
    defineComponent('pt-toast', PtToast);
    const placement = opts.placement ?? 'bottom';
    let group = document.querySelector<PtToastGroup>(`pt-toast-group[placement="${placement}"]`);
    if (!group) {
      group = document.createElement('pt-toast-group') as PtToastGroup;
      group.setAttribute('placement', placement);
      document.body.append(group);
    }
    const toast = document.createElement('pt-toast') as PtToast;
    toast.setAttribute('stacked', '');
    if (opts.tone) toast.setAttribute('tone', opts.tone);
    if (opts.duration !== undefined) toast.setAttribute('duration', String(opts.duration));
    toast.addEventListener('pt-dismiss', () => toast.remove(), { once: true });
    group.append(toast);
    toast.show(message);
    return toast;
  }

  constructor() {
    super();
    this.applyStyles('pt-toast', CSS);
    this.initTemplate(
      `<span class="sr" role="status" aria-live="polite"></span>` +
        `<div class="wrap" hidden><div class="toast" part="toast">` +
        `<span class="msg" part="message"><slot></slot></span>` +
        `<slot name="action"></slot>` +
        `<button type="button" class="x" part="close" aria-label="Dismiss notification">×</button>` +
        `</div></div>`,
      '.wrap',
    );
    this._sr = this._shadow.querySelector('.sr')!;
    this._wrap = this._shadow.querySelector('.wrap')!;
    this._box = this._shadow.querySelector('.toast')!;
    this._x = this._shadow.querySelector('.x')!;

    this._x.addEventListener('click', () => this.dismiss('button'));
    this._box.addEventListener('mouseenter', () => {
      this._hovered = true;
      this._clearTimer();
    });
    this._box.addEventListener('mouseleave', () => {
      this._hovered = false;
      if (this.open && !this.paused) this._startTimer();
    });
    this._box.addEventListener('focusin', () => {
      this._focused = true;
      this._clearTimer();
    });
    this._box.addEventListener('focusout', () => {
      this._focused = false;
      if (this.open && !this.paused) this._startTimer();
    });
  }

  connectedCallback(): void {
    this._sync();
    document.addEventListener('pt-lang-change', this._onLang);
    if (this.open) this._activate();
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
    this._clearTimer();
    this._unbindEsc();
  }

  attributeChangedCallback(name: string): void {
    this._sync();
    if (name === 'open') {
      if (this.open) this._activate();
      else this._deactivate();
    } else if (name === 'duration' && this.open) {
      this._startTimer();
    }
  }

  get open(): boolean {
    return this.getBool('open');
  }
  set open(v: boolean) {
    this.setBool('open', v);
  }

  get paused(): boolean {
    return this._hovered || this._focused;
  }

  get dismissible(): boolean {
    return this.getAttribute('dismissible') !== 'false';
  }

  show(message?: string): void {
    if (message !== undefined) this.textContent = message;
    this.open = true;
    this._activate();
    const txt = (message ?? this.textContent ?? '').trim();
    this._sr.textContent = '';
    queueMicrotask(() => {
      this._sr.textContent = txt;
    });
  }

  dismiss(reason = 'auto'): void {
    if (!this.open) return;
    this._deactivate();
    this.open = false;
    this.emit('pt-dismiss', { reason });
  }

  private _onEsc = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' || !this.open || !this.dismissible) return;
    const all = Array.from(document.querySelectorAll<PtToast>('pt-toast[open]')).filter((t) => t.dismissible);
    if (all.length && all[all.length - 1] !== this) return;
    e.stopPropagation();
    this.dismiss('escape');
  };

  private _bindEsc(): void {
    if (this._escBound || typeof document === 'undefined') return;
    document.addEventListener('keydown', this._onEsc);
    this._escBound = true;
  }

  private _unbindEsc(): void {
    if (!this._escBound || typeof document === 'undefined') return;
    document.removeEventListener('keydown', this._onEsc);
    this._escBound = false;
  }

  private _activate(): void {
    this._wrap.hidden = false;
    this._bindEsc();
    this._startTimer();
  }

  private _deactivate(): void {
    this._wrap.hidden = true;
    this._clearTimer();
    this._unbindEsc();
  }

  private _clearTimer(): void {
    if (this._timer !== null) {
      clearTimeout(this._timer);
      this._timer = null;
    }
  }

  private _startTimer(): void {
    this._clearTimer();
    if (this.paused) return;
    const rawDur = this.getAttribute('duration');
    const ms = Number.parseInt(rawDur ?? (this.getAttribute('tone') === 'danger' ? '0' : '5000'), 10);
    if (!Number.isFinite(ms) || ms <= 0) return;
    this._timer = setTimeout(() => this.dismiss('timeout'), ms);
  }

  private _sync(): void {
    const tone = this.getAttribute('tone') ?? 'info';
    this._box.className = `toast ${tone === 'info' ? '' : tone}`.trim();
    this._sr.setAttribute('role', tone === 'danger' ? 'alert' : 'status');
    this._sr.setAttribute('aria-live', tone === 'danger' ? 'assertive' : 'polite');
    this._wrap.hidden = !this.open;
    this._x.hidden = !this.dismissible;
    this._x.setAttribute('aria-label', this.getAttribute('close-label') ?? this.t('toast.close', 'Dismiss notification', 'Isara ang notification'));
  }
}

defineComponent('pt-toast-group', PtToastGroup);
defineComponent('pt-toast', PtToast);
