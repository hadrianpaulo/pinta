import { PintaElement, defineComponent, isPintaAccent } from '../core/base';

const CSS = /*css*/ `
:host{display:block}
.card{
  position:relative;display:flex;flex-direction:column;height:100%;overflow:hidden;overflow:clip;
  border-radius:var(--pt-radius-md,8px);
  border:var(--pt-border-width,1px) solid var(--pt-border-subtle);
  background:var(--pt-surface);color:var(--pt-ink);
  box-shadow:var(--pt-capiz-sheen,none),var(--pt-shadow-sm,none);
}
.lintel{height:4px;flex-shrink:0}
.lintel.loko,.lintel.sibukaw{background:var(--pt-primary)}
.lintel.tayum{background:var(--pt-secondary)}
.lintel.anahaw{background:var(--pt-accent-anahaw)}
.lintel.dulaw{background:var(--pt-accent-dulaw)}
.lintel.sambong{background:var(--pt-accent-sambong)}
.lintel.lagundi{background:var(--pt-accent-lagundi)}
.lintel.danger{background:var(--pt-danger-border)}
.body{display:flex;flex-direction:column;gap:var(--pt-space-2,8px);flex:1;min-width:0;padding:var(--pt-space-5,20px)}
.card.compact .body{gap:var(--pt-space-1,4px);padding:var(--pt-space-3,12px)}
.top{display:flex;align-items:flex-start;justify-content:space-between;gap:var(--pt-space-2,8px);flex-wrap:wrap}
.label{
  font:600 var(--pt-text-xs,.75rem)/1.3 var(--pt-font-sans);
  letter-spacing:0.06em;text-transform:uppercase;color:var(--pt-ink-muted);
}
.value{
  font:700 var(--pt-text-2xl,clamp(1.5rem,2.8vw,2.25rem))/1.1 var(--pt-font-sans);
  font-variant-numeric:tabular-nums lining-nums;
  color:var(--pt-ink);overflow-wrap:break-word;
}
.card.compact .value{font-size:var(--pt-text-xl,1.375rem)}
.delta{
  display:inline-flex;align-items:center;padding:2px 8px;
  border-radius:var(--pt-radius-pill,999px);
  border:var(--pt-border-width,1px) solid var(--pt-border);
  background:var(--pt-surface-alt);color:var(--pt-ink);
  font:600 var(--pt-text-xs,.75rem)/1.2 var(--pt-font-sans);
  font-variant-numeric:tabular-nums lining-nums;
  white-space:nowrap;
}
.delta.up{background:var(--pt-success-bg);color:var(--pt-success-fg);border-color:var(--pt-success-border)}
.delta.down{background:var(--pt-danger-bg);color:var(--pt-danger-fg);border-color:var(--pt-danger-border)}
.meta{font:400 var(--pt-text-xs,.75rem)/1.4 var(--pt-font-sans);color:var(--pt-ink-muted)}
.card.loading .value,.card.loading .meta{
  background:var(--pt-surface-alt);color:transparent;border-radius:var(--pt-radius-sm,4px);
  animation:var(--pt-anim-override,pt-stat-pulse 1.5s ease-in-out infinite);
  user-select:none;
}
.card.loading .value{min-width:4ch;min-height:1.1em;width:fit-content}
.card.loading .meta{min-width:10ch;min-height:1em;width:fit-content}
.extra{margin-top:auto}
@keyframes pt-stat-pulse{0%,100%{opacity:1}50%{opacity:.55}}
@media (forced-colors:active){
  .card{border:2px solid CanvasText;box-shadow:none}
  .delta{border:1px solid CanvasText}
  .card.loading .value,.card.loading .meta{animation:none;border:1px solid GrayText}
}
`;

export class PtStat extends PintaElement {
  static observedAttributes = ['label', 'value', 'meta', 'delta', 'trend', 'accent', 'loading', 'compact'];

  private _card: HTMLDivElement;
  private _lintel: HTMLDivElement;
  private _label: HTMLSpanElement;
  private _value: HTMLDivElement;
  private _delta: HTMLSpanElement;
  private _meta: HTMLDivElement;
  private _extra: HTMLDivElement;
  private _slot: HTMLSlotElement;

  constructor() {
    super();
    this.applyStyles('pt-stat', CSS);
    this.initTemplate(
      `<div class="card" part="card">` +
        `<div class="lintel" part="lintel" hidden></div>` +
        `<div class="body" part="body">` +
        `<div class="top"><span class="label" part="label"></span><span class="delta" part="delta" hidden></span></div>` +
        `<div class="value" part="value"></div>` +
        `<div class="meta" part="meta" hidden></div>` +
        `<div class="extra" part="footer" hidden><slot></slot></div>` +
        `</div></div>`,
      '.card',
    );
    this._card = this._shadow.querySelector('.card')!;
    this._lintel = this._shadow.querySelector('.lintel')!;
    this._label = this._shadow.querySelector('.label')!;
    this._value = this._shadow.querySelector('.value')!;
    this._delta = this._shadow.querySelector('.delta')!;
    this._meta = this._shadow.querySelector('.meta')!;
    this._extra = this._shadow.querySelector('.extra')!;
    this._slot = this._shadow.querySelector('slot')!;
    this._slot.addEventListener('slotchange', () => this._syncSlot());
  }

  connectedCallback(): void {
    this._rendered = true;
    this._sync();
    this._syncSlot();
  }

  private _syncSlot(): void {
    const hasContent = this._slot
      .assignedNodes({ flatten: true })
      .some((n) => n.nodeType === 1 || Boolean((n.textContent ?? '').trim()));
    this._extra.hidden = !hasContent;
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  private _sync(): void {
    const accent = this.getAttribute('accent') ?? '';
    const loading = this.getBool('loading');
    const compact = this.getBool('compact');
    const trend = this.getAttribute('trend') ?? 'neutral';
    const delta = this.getAttribute('delta') ?? '';
    const meta = this.getAttribute('meta') ?? '';

    this._card.className = `card${compact ? ' compact' : ''}${loading ? ' loading' : ''}`;
    if (loading) this._card.setAttribute('aria-busy', 'true');
    else this._card.removeAttribute('aria-busy');

    const validAccent = isPintaAccent(accent) || accent === 'danger';
    this._lintel.hidden = !validAccent;
    this._lintel.className = validAccent ? `lintel ${accent}` : 'lintel';

    this._label.textContent = this.getAttribute('label') ?? '';
    this._value.textContent = this.getAttribute('value') ?? '';

    this._delta.hidden = !delta || loading;
    this._delta.textContent = delta;
    this._delta.className = `delta${trend === 'up' || trend === 'down' ? ` ${trend}` : ''}`;

    this._meta.hidden = !meta && !loading;
    this._meta.textContent = meta || (loading ? 'Loading' : '');
  }
}

defineComponent('pt-stat', PtStat);
