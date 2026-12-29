import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:inline-flex;position:relative;vertical-align:middle;font-family:var(--pt-font-sans)}
.tip{position:fixed;inset:auto;margin:0;width:max-content;max-width:min(18rem,calc(100vw - 1.5rem));padding:6px 10px;border-radius:var(--pt-radius-sm,4px);border:var(--pt-border-width,1px) solid var(--pt-border-strong);background:var(--pt-ink);color:var(--pt-bg);font:500 var(--pt-text-xs,.75rem)/1.35 var(--pt-font-sans);box-shadow:var(--pt-shadow-sm,none);pointer-events:none;z-index:800}
[hidden]{display:none!important}
@media (forced-colors:active){.tip{background:Canvas;color:CanvasText;border:2px solid CanvasText}}
`;

/**
 * Accessible hover/focus/Escape tooltip (`<pt-tooltip>`).
 * Uses Popover API top-layer positioning with scroll/resize tracking and syncs
 * `aria-description` on the trigger without mutating framework-owned light DOM.
 */
export class PtTooltip extends PintaElement {
  static observedAttributes = ['text', 'placement', 'open'];
  private _tip: HTMLDivElement | null = null;
  private _wiredTrigger: HTMLElement | null = null;
  private _prevDesc: string | null = null;
  private _onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && this.open) this.open = false;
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
    this.applyStyles('pt-tooltip', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(`<slot></slot><div class="tip" part="tooltip" role="tooltip" popover="manual" hidden></div>`, '.tip');
      this._tip = this._shadow.querySelector('.tip');
      this.addEventListener('mouseenter', () => { this.open = true; });
      this.addEventListener('mouseleave', () => { this.open = false; });
      this.addEventListener('focusin', () => { this.open = true; });
      this.addEventListener('focusout', () => { this.open = false; });
      this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._sync());
    } else {
      this._tip = this._shadow.querySelector('.tip');
    }
    document.addEventListener('keydown', this._onKey);
    window.addEventListener('resize', this._onReposition);
    window.addEventListener('scroll', this._onReposition, true);
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('keydown', this._onKey);
    window.removeEventListener('resize', this._onReposition);
    window.removeEventListener('scroll', this._onReposition, true);
    this._restoreTrigger();
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  private _restoreTrigger(): void {
    if (!this._wiredTrigger) return;
    if (this._prevDesc === null) this._wiredTrigger.removeAttribute('aria-description');
    else this._wiredTrigger.setAttribute('aria-description', this._prevDesc);
    this._wiredTrigger = null;
    this._prevDesc = null;
  }

  private _position(): void {
    if (!this._tip) return;
    const host = this._wiredTrigger ?? this;
    const r = host.getBoundingClientRect();
    const t = this._tip.getBoundingClientRect();
    const p = this.getAttribute('placement');
    const gap = 6;
    let top = r.top - t.height - gap;
    let left = r.left + (r.width - t.width) / 2;
    if (p === 'bottom') top = r.bottom + gap;
    else if (p === 'start') { top = r.top + (r.height - t.height) / 2; left = r.left - t.width - gap; }
    else if (p === 'end') { top = r.top + (r.height - t.height) / 2; left = r.right + gap; }
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    this._tip.style.left = `${Math.max(8, Math.min(left, vw - t.width - 8))}px`;
    this._tip.style.top = `${Math.max(8, Math.min(top, vh - t.height - 8))}px`;
  }

  private _sync(): void {
    if (!this._tip) return;
    const txt = this.getAttribute('text') ?? '';
    const trig = this.firstElementChild as HTMLElement | null;
    if (trig !== this._wiredTrigger) {
      this._restoreTrigger();
      if (trig) {
        this._wiredTrigger = trig;
        this._prevDesc = trig.getAttribute('aria-description');
      }
    }
    if (this._wiredTrigger) {
      if (txt) this._wiredTrigger.setAttribute('aria-description', txt);
      else this._restoreTrigger();
    }
    this._tip.textContent = txt;
    const show = this.open && Boolean(txt);
    const tip = this._tip as HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void };
    if (show) {
      tip.hidden = false;
      try { tip.showPopover?.(); } catch {}
      this._position();
    } else {
      try { tip.hidePopover?.(); } catch {}
      tip.hidden = true;
    }
  }
}

defineComponent('pt-tooltip', PtTooltip);
