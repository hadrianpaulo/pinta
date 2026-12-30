import { PintaElement, defineComponent, isPintaAccent } from '../core/base';

const CSS = /*css*/ `
:host{display:block;margin-block:var(--pt-space-4,16px)}
.sep{display:flex;align-items:center;gap:var(--pt-space-3,12px);color:var(--pt-border)}
.sep.loko,.sep.sibukaw{color:var(--pt-primary)}
.sep.tayum{color:var(--pt-secondary)}
.sep.anahaw{color:var(--pt-accent-anahaw)}
.sep.dulaw{color:var(--pt-accent-dulaw)}
.sep.sambong{color:var(--pt-accent-sambong)}
.sep.lagundi{color:var(--pt-accent-lagundi)}
.line{
  flex:1;height:var(--pt-weave-height,8px);background-color:currentColor;opacity:.72;
  -webkit-mask:var(--pt-weave-mask,var(--m)) center/auto 100% repeat-x;
  mask:var(--pt-weave-mask,var(--m)) center/auto 100% repeat-x;
}
/* Inabel: abstract diamond repeat referencing Ilocano and Itneg/Tingguian (Abra) handloom cloth */
.inabel{--m:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='12' fill='none' stroke='%23000' stroke-width='1.3'%3E%3Cpath d='M0 6L6 1l6 5-6 5zm12 0l6-5 6 5-6 5z'/%3E%3C/svg%3E")}
/* Banig: abstract chevron repeat referencing Basey (Samar), Sama-Bajau (Sulu/Tawi-Tawi), Maranao, and Luzon/Visayas mats */
.banig{--m:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='10' fill='none' stroke='%23000' stroke-width='1.2'%3E%3Cpath d='M0 9L8 1l8 8M0 1l8 8 8-8'/%3E%3C/svg%3E")}
/* Capiz/Kapis: shell pane lattice (Capiz, Panay, Negros, Cavite, Bataan); architectural muntin grid, not a weave */
.capiz{--m:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%23000' stroke-width='1.1'%3E%3Cpath d='M0 1h12M0 6h12M0 11h12M1 0v12M7 0v12'/%3E%3C/svg%3E")}
/* Calado: drawn-thread openwork (Lumban, Laguna and Taal, Batangas), distinct from wooden calado transoms and weaves */
.calado{--m:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='12' fill='none' stroke='%23000' stroke-width='1.1'%3E%3Cpath d='M0 1h18M0 11h18M9 1v10'/%3E%3Ccircle cx='4.5' cy='6' r='2.5'/%3E%3Ccircle cx='13.5' cy='6' r='2.5'/%3E%3C/svg%3E")}
.lbl{display:inline-flex;align-items:center;gap:8px;font:700 var(--pt-text-xs,.75rem)/1.2 var(--pt-font-sans);letter-spacing:.08em;text-transform:uppercase;color:var(--pt-ink-muted);white-space:nowrap;text-align:center}
@media (max-width:480px){.lbl{white-space:normal}}
.lbl::before,.lbl::after{content:"";width:4px;height:4px;background:currentColor;transform:rotate(45deg);flex-shrink:0}
@media (forced-colors:active){.line{height:1px;-webkit-mask-image:none;mask-image:none;background-color:CanvasText}}
`;

export class PtWeaveDivider extends PintaElement {
  static observedAttributes = ['pattern', 'label', 'accent'];
  private _sep: HTMLDivElement;
  private _left: HTMLSpanElement;
  private _lbl: HTMLSpanElement;
  private _right: HTMLSpanElement;

  constructor() {
    super();
    this.applyStyles('pt-weave-divider', CSS);
    this.initTemplate(
      `<div class="sep" role="separator" part="divider">` +
        `<span class="line inabel" aria-hidden="true"></span>` +
        `<span class="lbl" part="label" hidden></span>` +
        `<span class="line inabel" aria-hidden="true" hidden></span>` +
        `</div>`,
      '.sep',
    );
    this._sep = this._shadow.querySelector('.sep')!;
    this._left = this._sep.children[0] as HTMLSpanElement;
    this._lbl = this._sep.children[1] as HTMLSpanElement;
    this._right = this._sep.children[2] as HTMLSpanElement;
  }

  connectedCallback(): void {
    this._sync();
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  private _sync(): void {
    const raw = this.getAttribute('pattern');
    const pattern = raw === 'banig' || raw === 'capiz' || raw === 'calado' ? raw : 'inabel';
    const acc = this.getAttribute('accent');
    const validAcc = isPintaAccent(acc);
    this._sep.className = validAcc ? `sep ${acc}` : 'sep';
    this._left.className = `line ${pattern}`;
    this._right.className = `line ${pattern}`;
    const label = this.getAttribute('label') ?? '';
    this._lbl.textContent = label;
    this._lbl.hidden = !label;
    this._right.hidden = !label;
    if (label) this._sep.setAttribute('aria-label', label);
    else this._sep.removeAttribute('aria-label');
  }
}

defineComponent('pt-weave-divider', PtWeaveDivider);
