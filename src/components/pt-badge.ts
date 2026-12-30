import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:inline-block;vertical-align:middle}
.badge{
  display:inline-flex;align-items:center;gap:6px;
  padding:4px 10px;border-radius:var(--pt-radius-pill,999px);
  font:600 var(--pt-text-xs,.75rem)/1.2 var(--pt-font-sans);
  border:var(--pt-border-width,1px) solid var(--pt-border);
  background:var(--pt-surface-alt);color:var(--pt-ink);
  white-space:nowrap;
}
.compact{padding:2px 8px}
.primary{background:var(--pt-primary);color:var(--pt-on-primary);border-color:var(--pt-primary)}
.tonal{background:var(--pt-tonal-bg);color:var(--pt-tonal-fg);border-color:var(--pt-tonal-fg)}
.info{background:var(--pt-info-bg);color:var(--pt-info-fg);border-color:var(--pt-info-border)}
.success{background:var(--pt-success-bg);color:var(--pt-success-fg);border-color:var(--pt-success-border)}
.warning{background:var(--pt-warning-bg);color:var(--pt-warning-fg);border-color:var(--pt-warning-border)}
.danger{background:var(--pt-danger-bg);color:var(--pt-danger-fg);border-color:var(--pt-danger-border)}
.diamond{width:6px;height:6px;border-radius:50%;background:currentColor;flex-shrink:0}
@media (forced-colors:active){.badge{border:1px solid CanvasText}}
`;

export class PtBadge extends PintaElement {
  static observedAttributes = ['tone', 'dot', 'compact'];
  private _el: HTMLSpanElement;
  private _dot: HTMLSpanElement;

  constructor() {
    super();
    this.applyStyles('pt-badge', CSS);
    this.initTemplate(`<span class="badge" part="badge"><span class="diamond" aria-hidden="true" hidden></span><slot></slot></span>`, '.badge');
    this._el = this._shadow.querySelector('.badge')!;
    this._dot = this._shadow.querySelector('.diamond')!;
  }

  connectedCallback(): void {
    this._sync();
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  private _sync(): void {
    const tone = this.getAttribute('tone') ?? 'neutral';
    this._el.className = `badge ${tone === 'neutral' ? '' : tone}${this.getBool('compact') ? ' compact' : ''}`.trim();
    this._dot.hidden = !this.getBool('dot');
  }
}

defineComponent('pt-badge', PtBadge);
