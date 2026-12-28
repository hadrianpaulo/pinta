import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:inline-flex;position:relative;vertical-align:middle;font-family:var(--pt-font-sans)}
.tip{position:fixed;inset:auto;margin:0;width:max-content;max-width:18rem;padding:6px 10px;border-radius:var(--pt-radius-sm,4px);border:var(--pt-border-width,1px) solid var(--pt-border-strong);background:var(--pt-ink);color:var(--pt-bg);font:500 var(--pt-text-xs,.75rem)/1.35 var(--pt-font-sans);box-shadow:var(--pt-shadow-sm,none);pointer-events:none;z-index:800}
[hidden]{display:none!important}
@media (forced-colors:active){.tip{background:Canvas;color:CanvasText;border:2px solid CanvasText}}
`;

/**
 * Accessible hover/focus/Escape tooltip (`<pt-tooltip>`).
 * Uses Popover API top-layer positioning to avoid overflow clipping and links
 * the light-DOM trigger via a same-root `aria-describedby` tooltip node.
 */
export class PtTooltip extends PintaElement {
  static observedAttributes = ['text', 'placement', 'open'];
  private _id = nextUid('pt-tip');
  private _tip: HTMLDivElement | null = null;
  private _sr: HTMLSpanElement | null = null;
  private _wiredTrigger: HTMLElement | null = null;
  private _onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && this.open) this.open = false;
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
      this.initTemplate(`<slot></slot><div class="tip" part="tooltip" popover="manual" aria-hidden="true" hidden></div>`, '.tip');
      this._tip = this._shadow.querySelector('.tip');
      this.addEventListener('mouseenter', () => { this.open = true; });
      this.addEventListener('mouseleave', () => { this.open = false; });
      this.addEventListener('focusin', () => { this.open = true; });
      this.addEventListener('focusout', () => { this.open = false; });
      this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._wireTrigger());
    } else {
      this._tip = this._shadow.querySelector('.tip');
    }
    document.addEventListener('keydown', this._onKey);
    this._ensureSr();
    this._wireTrigger();
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('keydown', this._onKey);
    this._unwireTrigger();
    this._sr?.remove();
    this._sr = null;
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  private _ensureSr(): void {
    if (this._sr && this._sr.isConnected) return;
    const sr = document.createElement('span');
    sr.id = this._id;
    sr.setAttribute('role', 'tooltip');
    sr.setAttribute('data-pt-tip-sr', '');
    sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none';
    this.append(sr);
    this._sr = sr;
  }

  private _unwireTrigger(): void {
    const t = this._wiredTrigger;
    if (!t) return;
    const ids = (t.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((id) => id && id !== this._id);
    if (ids.length) t.setAttribute('aria-describedby', ids.join(' '));
    else t.removeAttribute('aria-describedby');
    this._wiredTrigger = null;
  }

  private _wireTrigger(): void {
    const trigger = Array.from(this.children).find((c) => !c.hasAttribute('data-pt-tip-sr')) as HTMLElement | undefined;
    if (trigger === this._wiredTrigger) return;
    this._unwireTrigger();
    if (!trigger) return;
    const ids = (trigger.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
    if (!ids.includes(this._id)) ids.push(this._id);
    trigger.setAttribute('aria-describedby', ids.join(' '));
    this._wiredTrigger = trigger;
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
    left = Math.max(8, Math.min(left, vw - t.width - 8));
    top = Math.max(8, Math.min(top, vh - t.height - 8));
    this._tip.style.left = `${left}px`;
    this._tip.style.top = `${top}px`;
  }

  private _sync(): void {
    if (!this._tip) return;
    const txt = this.getAttribute('text') ?? '';
    this._tip.textContent = txt;
    if (this._sr) this._sr.textContent = txt;
    const show = this.open && Boolean(txt);
    const tip = this._tip as HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void };
    if (show) {
      tip.hidden = false;
      try { tip.showPopover?.(); } catch { /* already open or unsupported */ }
      this._position();
    } else {
      try { tip.hidePopover?.(); } catch { /* already closed or unsupported */ }
      tip.hidden = true;
    }
  }
}

defineComponent('pt-tooltip', PtTooltip);
