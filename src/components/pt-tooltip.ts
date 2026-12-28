import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:inline-flex;position:relative;vertical-align:middle;font-family:var(--pt-font-sans)}
.tip{position:absolute;z-index:800;width:max-content;max-width:18rem;padding:6px 10px;border-radius:var(--pt-radius-sm,4px);border:var(--pt-border-width,1px) solid var(--pt-border-strong);background:var(--pt-ink);color:var(--pt-bg);font:500 var(--pt-text-xs,.75rem)/1.35 var(--pt-font-sans);box-shadow:var(--pt-shadow-sm,none);pointer-events:none;inset-block-end:calc(100% + 6px);inset-inline-start:50%;transform:translateX(-50%)}
.tip.bottom{inset-block-end:auto;inset-block-start:calc(100% + 6px)}
.tip.start{inset-block-end:auto;inset-block-start:50%;inset-inline-start:auto;inset-inline-end:calc(100% + 6px);transform:translateY(-50%)}
.tip.end{inset-block-end:auto;inset-block-start:50%;inset-inline-start:calc(100% + 6px);transform:translateY(-50%)}
[hidden]{display:none!important}
@media (forced-colors:active){.tip{background:Canvas;color:CanvasText;border:2px solid CanvasText}}
`;

/**
 * Accessible hover/focus/Escape tooltip (`<pt-tooltip>`).
 * Links trigger to tooltip via `aria-describedby` and dismisses on Escape.
 */
export class PtTooltip extends PintaElement {
  static observedAttributes = ['text', 'placement', 'open'];
  private _id = nextUid('pt-tip');
  private _tip: HTMLDivElement | null = null;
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
      this.initTemplate(`<slot></slot><div class="tip" id="${this._id}" part="tooltip" role="tooltip" hidden></div>`, '.tip');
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
    this._wireTrigger();
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('keydown', this._onKey);
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  private _wireTrigger(): void {
    const trigger = this.firstElementChild as HTMLElement | null;
    if (trigger && !trigger.getAttribute('aria-describedby')) {
      trigger.setAttribute('aria-describedby', this._id);
    }
  }

  private _sync(): void {
    if (!this._tip) return;
    const p = this.getAttribute('placement');
    const cls = p === 'bottom' || p === 'start' || p === 'end' ? `tip ${p}` : 'tip';
    this._tip.className = cls;
    const txt = this.getAttribute('text') ?? '';
    this._tip.textContent = txt;
    this._tip.hidden = !this.open || !txt;
  }
}

defineComponent('pt-tooltip', PtTooltip);
