import { PintaElement, defineComponent, isPintaAccent } from '../core/base';

const CSS = /*css*/ `
:host{display:block}
:host([lazy]){content-visibility:auto;contain-intrinsic-size:220px;contain-intrinsic-size:auto 220px}
.card{
  position:relative;display:flex;flex-direction:column;height:100%;overflow:hidden;overflow:clip;
  border-radius:var(--pt-radius-md,8px);
  border:var(--pt-border-width,1px) solid var(--pt-border-subtle);
  background:var(--pt-surface);color:var(--pt-ink);
  box-shadow:var(--pt-capiz-sheen,none),var(--pt-shadow-sm,none);
  transition-property:border-color,transform;
  transition-duration:var(--pt-dur-fast,120ms);
  transition-timing-function:var(--pt-ease);
}
.card.machuca{
  border-color:var(--pt-border);
  box-shadow:inset 0 0 0 3px var(--pt-surface-raised),inset 0 0 0 4px var(--pt-border-subtle),var(--pt-shadow-sm,none);
}
.card.bato{background:var(--pt-surface-raised);border-color:var(--pt-border-strong);box-shadow:0 2px 0 var(--pt-border-strong)}
.card.outlined{background:transparent;border-color:var(--pt-border);box-shadow:none}
.lintel{height:4px;flex-shrink:0}
.card.machuca .lintel{margin:4px 4px 0;height:3px;border-radius:2px 2px 0 0}
.lintel.loko,.lintel.sibukaw{background:var(--pt-primary)}
.lintel.tayum{background:var(--pt-secondary)}
.lintel.anahaw{background:var(--pt-accent-anahaw)}
.lintel.dulaw{background:var(--pt-accent-dulaw)}
.lintel.sambong{background:var(--pt-accent-sambong)}
.lintel.lagundi{background:var(--pt-accent-lagundi)}
.lintel.danger{background:var(--pt-danger-border)}
:host([accent="danger"]) .card{border-color:var(--pt-danger-border)}
::slotted([slot="media"]){display:block;--pt-media-radius:0;--pt-media-border:0;border-bottom:var(--pt-border-width,1px) solid var(--pt-border-subtle)}
.card.machuca ::slotted([slot="media"]){padding:6px 6px 0;border-bottom:0}
.body{display:flex;flex-direction:column;gap:var(--pt-space-3,12px);flex:1;min-width:0;padding:var(--pt-space-5,20px)}
.pad-none .body{padding:0}
.pad-sm .body{padding:var(--pt-space-3,12px)}
.pad-lg .body{padding:var(--pt-space-6,24px)}
:host([interactive]) .card{cursor:pointer;border-color:var(--pt-border)}
:host([interactive]) .card:hover{border-color:var(--pt-border-strong);transform:var(--pt-transform-override,translateY(-1px))}
:host([interactive]):focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:var(--pt-focus-offset,2px);border-radius:var(--pt-radius-md,8px)}
::slotted([slot="header"]){padding-bottom:var(--pt-space-2,8px);border-bottom:1px solid var(--pt-border-subtle)}
::slotted([slot="footer"]){margin-top:auto;padding-top:var(--pt-space-3,12px);border-top:1px solid var(--pt-border-subtle)}
@media (forced-colors:active){.card{border:2px solid CanvasText;box-shadow:none}}
@media print{.card{overflow:visible}}
`;

const INTERACTIVE_DESCENDANTS =
  'a,button,input,select,textarea,label,summary,details,pt-button,pt-switch,pt-input,pt-select,pt-checkbox,pt-radio,pt-radio-group,pt-textarea,pt-tabs,pt-tab,pt-accordion-item,[contenteditable]';

export class PtCard extends PintaElement {
  static observedAttributes = ['variant', 'accent', 'padding', 'interactive'];
  private _card: HTMLDivElement;
  private _lintel: HTMLDivElement;

  constructor() {
    super();
    this.applyStyles('pt-card', CSS);
    this.initTemplate(
      `<div class="card" part="card"><div class="lintel" part="lintel" hidden></div><slot name="media"></slot><div class="body" part="body"><slot name="header"></slot><slot></slot><slot name="footer"></slot></div></div>`,
      '.card',
    );
    this._card = this._shadow.querySelector('.card')!;
    this._lintel = this._shadow.querySelector('.lintel')!;
  }

  connectedCallback(): void {
    this._sync();
    this.addEventListener('keydown', this._onKeydown);
    this.addEventListener('click', this._onClick);
  }

  disconnectedCallback(): void {
    this.removeEventListener('keydown', this._onKeydown);
    this.removeEventListener('click', this._onClick);
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  private _onClick = (e: Event): void => {
    if (!this.getBool('interactive')) return;
    if (e.target !== this && (e.target as HTMLElement)?.closest?.(INTERACTIVE_DESCENDANTS)) return;
    this.emit('pt-card-select', { id: this.id || null });
  };

  private _onKeydown = (e: KeyboardEvent): void => {
    if (!this.getBool('interactive') || e.target !== this) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.emit('pt-card-select', { id: this.id || null });
    }
  };

  private _sync(): void {
    const variant = this.getAttribute('variant') ?? 'capiz';
    const accent = this.getAttribute('accent') ?? 'none';
    const padding = this.getAttribute('padding') ?? 'md';
    this._card.className = `card ${variant} pad-${padding}`;

    const validAccent = isPintaAccent(accent);
    this._lintel.hidden = !validAccent;
    this._lintel.className = validAccent ? `lintel ${accent}` : 'lintel';

    if (this.getBool('interactive')) {
      if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
      if (!this.hasAttribute('role')) this.setAttribute('role', 'button');
    } else {
      if (this.getAttribute('role') === 'button') this.removeAttribute('role');
      if (this.getAttribute('tabindex') === '0') this.removeAttribute('tabindex');
    }
  }
}

defineComponent('pt-card', PtCard);
