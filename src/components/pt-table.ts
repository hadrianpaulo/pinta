import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:block}
.scroller{
  position:relative;overflow-x:auto;border-radius:var(--pt-radius-md,8px);
  border:var(--pt-border-width,1px) solid var(--pt-border-subtle);
  background:
    linear-gradient(to right,var(--pt-surface-raised) 30%,transparent) left/32px 100% no-repeat local,
    linear-gradient(to left,var(--pt-surface-raised) 30%,transparent) right/32px 100% no-repeat local,
    linear-gradient(to right,var(--pt-scroll-shadow,rgba(18,32,38,.2)),transparent) left/14px 100% no-repeat scroll,
    linear-gradient(to left,var(--pt-scroll-shadow,rgba(18,32,38,.2)),transparent) right/14px 100% no-repeat scroll,
    var(--pt-surface-raised);
  box-shadow:var(--pt-capiz-sheen,none);
}
:host([flush]) .scroller{border:0;border-radius:0;box-shadow:none}
:host([variant="bato"]) .scroller{border-color:var(--pt-border-strong);box-shadow:0 2px 0 var(--pt-border-strong)}
.scroller:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:2px}
::slotted(table){width:100%;border-collapse:collapse;font:400 var(--pt-text-sm,.875rem)/1.45 var(--pt-font-sans);color:var(--pt-ink)}
@media (max-width:720px){:host([stacked]) .scroller{overflow-x:visible;background:var(--pt-surface-raised)}}
@media (forced-colors:active){:host(:not([flush])) .scroller{border:2px solid CanvasText}}
@media print{.scroller{overflow:visible;border-color:#444;box-shadow:none;background:none}}
`;

export class PtTable extends PintaElement {
  static observedAttributes = ['label', 'variant', 'striped', 'compact', 'flush', 'stacked', 'lang'];
  private _onLang = () => this._sync();
  private _scroller: HTMLDivElement;

  constructor() {
    super();
    this.applyStyles('pt-table', CSS);
    this.initTemplate(`<div class="scroller" part="scroller" role="region" tabindex="0"><slot></slot></div>`, '.scroller');
    this._scroller = this._shadow.querySelector('.scroller')!;
  }

  connectedCallback(): void {
    this._sync();
    document.addEventListener('pt-lang-change', this._onLang);
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  private _sync(): void {
    this._scroller.setAttribute('aria-label', this.getAttribute('label') ?? this.t('table.label', 'Data table', 'Table ng data'));
  }
}

defineComponent('pt-table', PtTable);
