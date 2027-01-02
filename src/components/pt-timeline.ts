import { PintaElement, defineComponent } from '../core/base';

const TIMELINE_CSS = /*css*/ `
:host{display:block}
.rail{display:flex;flex-direction:column;gap:0;margin:0;padding:0}
:host([orientation="horizontal"]) .rail{flex-direction:row;overflow-x:auto;padding-bottom:var(--pt-space-2,8px);-webkit-overflow-scrolling:touch}
.rail:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:2px;border-radius:var(--pt-radius-md,8px)}
@media (forced-colors:active){.rail:focus-visible{outline:2px solid Highlight}}
`;

const ITEM_CSS = /*css*/ `
:host{display:block}
.item{display:flex;align-items:stretch;gap:var(--pt-space-3,12px);position:relative}
.axis{display:flex;flex-direction:column;align-items:center;flex-shrink:0;width:28px}
.dot{
  display:grid;place-items:center;width:24px;height:24px;border-radius:50%;flex-shrink:0;
  font:700 var(--pt-text-xs,.75rem)/1 var(--pt-font-sans);
  border:2px solid var(--pt-border-strong);
  background:var(--pt-surface-alt);
  color:var(--pt-ink-muted);
  margin-top:10px;
}
.line{flex:1;width:2px;min-height:16px;background:var(--pt-border);margin-top:4px}
:host([data-last]) .line{visibility:hidden}
:host([status="done"]) .dot{background:var(--pt-success-bg);color:var(--pt-success-fg);border-color:var(--pt-success-fg)}
:host([status="done"]) .line{background:var(--pt-success-fg)}
:host([status="current"]) .dot{background:var(--pt-primary);color:var(--pt-on-primary);border-color:var(--pt-primary);box-shadow:0 0 0 4px var(--pt-tonal-bg)}
:host([status="danger"]) .dot{background:var(--pt-danger-bg);color:var(--pt-danger-fg);border-color:var(--pt-danger-fg)}
.slot-host{flex:1;min-width:0;padding-bottom:var(--pt-space-3,12px)}
:host([data-last]) .slot-host{padding-bottom:0}
.hit{
  display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;
  min-height:var(--pt-touch-min,44px);padding:var(--pt-space-2,8px) var(--pt-space-3,12px);
  border:0;border-radius:var(--pt-radius-md,8px);background:transparent;color:var(--pt-ink);
  font:inherit;text-align:left;cursor:pointer;
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
.hit:hover{background:var(--pt-surface)}
.hit:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:var(--pt-focus-offset,2px)}
.static{display:flex;flex-direction:column;gap:2px;min-height:var(--pt-touch-min,44px);padding:var(--pt-space-2,8px) 0}
.head{font:600 var(--pt-text-sm,.875rem)/1.35 var(--pt-font-sans);color:var(--pt-ink)}
.meta{font:400 var(--pt-text-xs,.75rem)/1.35 var(--pt-font-sans);color:var(--pt-ink-muted)}
.extra{font:400 var(--pt-text-sm,.875rem)/1.45 var(--pt-font-sans);color:var(--pt-ink-muted)}
:host([status="current"]) .head{color:var(--pt-primary)}
:host([status="danger"]) .head{color:var(--pt-danger-fg)}
:host([data-orientation="horizontal"]){flex:0 0 auto;min-width:10rem;max-width:16rem}
:host([data-orientation="horizontal"]) .item{flex-direction:column;gap:var(--pt-space-2,8px)}
:host([data-orientation="horizontal"]) .axis{flex-direction:row;width:100%;height:28px}
:host([data-orientation="horizontal"]) .dot{margin-top:0}
:host([data-orientation="horizontal"]) .line{width:auto;height:2px;min-height:0;min-width:16px;margin-top:0;margin-inline-start:4px}
:host([data-orientation="horizontal"]) .slot-host{padding-bottom:0;padding-inline-end:var(--pt-space-3,12px)}
@media (forced-colors:active){
  .dot{border-color:CanvasText}
  :host([status="current"]) .dot{background:Highlight;color:HighlightText;border-color:Highlight;box-shadow:none}
  .line{background:CanvasText}
  .hit:focus-visible{outline:2px solid Highlight}
}
`;

export type PtTimelineStatus = 'done' | 'current' | 'pending' | 'danger';

/** Ordered vertical or horizontal step timeline item. */
export class PtTimelineItem extends PintaElement {
  static observedAttributes = ['status', 'heading', 'meta', 'value', 'interactive'];

  private _dot: HTMLSpanElement;
  private _slotHost: HTMLDivElement;
  private _content: HTMLDivElement;
  private _head: HTMLSpanElement;
  private _meta: HTMLSpanElement;
  private _extra: HTMLDivElement;
  private _btn: HTMLButtonElement | null = null;
  private _static: HTMLDivElement;

  constructor() {
    super();
    this.applyStyles('pt-timeline-item', ITEM_CSS);
    this.initTemplate(
      `<div class="item" part="item">` +
        `<div class="axis" aria-hidden="true"><span class="dot" part="dot"></span><span class="line" part="line"></span></div>` +
        `<div class="slot-host" part="body">` +
        `<div class="static"><div class="content">` +
        `<span class="head" part="heading" hidden></span>` +
        `<span class="meta" part="meta" hidden></span>` +
        `<div class="extra" part="content"><slot></slot></div>` +
        `</div></div>` +
        `</div>` +
        `</div>`,
      '.item',
    );
    this._dot = this._shadow.querySelector('.dot')!;
    this._slotHost = this._shadow.querySelector('.slot-host')!;
    this._static = this._shadow.querySelector('.static')!;
    this._content = this._shadow.querySelector('.content')!;
    this._head = this._shadow.querySelector('.head')!;
    this._meta = this._shadow.querySelector('.meta')!;
    this._extra = this._shadow.querySelector('.extra')!;
    this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._syncSlot());
  }

  connectedCallback(): void {
    this.setAttribute('role', 'listitem');
    this._sync();
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  get status(): PtTimelineStatus {
    const v = this.getAttribute('status');
    return v === 'done' || v === 'current' || v === 'danger' ? v : 'pending';
  }
  set status(v: PtTimelineStatus) {
    this.setAttribute('status', v);
  }

  get heading(): string {
    return this.getAttribute('heading') ?? '';
  }
  set heading(v: string) {
    if (v) this.setAttribute('heading', v);
    else this.removeAttribute('heading');
  }

  get meta(): string {
    return this.getAttribute('meta') ?? '';
  }
  set meta(v: string) {
    if (v) this.setAttribute('meta', v);
    else this.removeAttribute('meta');
  }

  get value(): string {
    return this.getAttribute('value') ?? '';
  }
  set value(v: string) {
    if (v) this.setAttribute('value', v);
    else this.removeAttribute('value');
  }

  get interactive(): boolean {
    return this.getBool('interactive');
  }
  set interactive(v: boolean) {
    this.setBool('interactive', v);
  }

  private _onSelect = (): void => {
    const parent = this.closest('pt-timeline');
    const items = parent ? Array.from(parent.querySelectorAll(':scope > pt-timeline-item')) : [this];
    const index = items.indexOf(this);
    this.emit('pt-step-select', {
      index,
      value: this.value,
      heading: this.heading,
    });
  };

  private _syncSlot(): void {
    const slot = this._shadow.querySelector('slot') as HTMLSlotElement | null;
    const hasContent = Boolean(
      slot && slot.assignedNodes().some((n) => (n.nodeType === 3 ? (n.textContent ?? '').trim().length > 0 : true)),
    );
    this._extra.hidden = !hasContent;
  }

  private _sync(): void {
    const status = this.status;
    if (status === 'current') this.setAttribute('aria-current', 'step');
    else this.removeAttribute('aria-current');

    if (status === 'done') this._dot.textContent = '\u2713';
    else if (status === 'danger') this._dot.textContent = '!';
    else this._dot.textContent = '';

    const heading = this.heading;
    this._head.textContent = heading;
    this._head.hidden = !heading;

    const meta = this.meta;
    this._meta.textContent = meta;
    this._meta.hidden = !meta;

    if (this.interactive) {
      if (!this._btn) {
        this._btn = document.createElement('button');
        this._btn.type = 'button';
        this._btn.className = 'hit';
        this._btn.setAttribute('part', 'trigger');
        this._btn.addEventListener('click', this._onSelect);
      }
      if (this._content.parentElement !== this._btn) this._btn.append(this._content);
      if (this._btn.parentElement !== this._slotHost) {
        this._slotHost.replaceChildren(this._btn);
      }
    } else {
      if (this._content.parentElement !== this._static) this._static.append(this._content);
      if (this._static.parentElement !== this._slotHost) {
        this._slotHost.replaceChildren(this._static);
      }
    }

    this._syncSlot();
  }
}

/** Accessible vertical or horizontal scrollable step timeline container. */
export class PtTimeline extends PintaElement {
  static observedAttributes = ['orientation', 'label'];

  private _rail: HTMLDivElement;

  constructor() {
    super();
    this.applyStyles('pt-timeline', TIMELINE_CSS);
    this.initTemplate(`<div class="rail" part="rail" role="list"><slot></slot></div>`, '.rail');
    this._rail = this._shadow.querySelector('.rail')!;
    this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._syncItems());
  }

  connectedCallback(): void {
    this._sync();
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  get orientation(): 'vertical' | 'horizontal' {
    return this.getAttribute('orientation') === 'horizontal' ? 'horizontal' : 'vertical';
  }
  set orientation(v: 'vertical' | 'horizontal') {
    this.setAttribute('orientation', v === 'horizontal' ? 'horizontal' : 'vertical');
  }

  get label(): string {
    return this.getAttribute('label') ?? '';
  }
  set label(v: string) {
    if (v) this.setAttribute('label', v);
    else this.removeAttribute('label');
  }

  private _syncItems(): void {
    const orientation = this.orientation;
    const items = Array.from(this.querySelectorAll<PtTimelineItem>(':scope > pt-timeline-item'));
    items.forEach((item, i) => {
      item.setAttribute('data-orientation', orientation);
      if (i === items.length - 1) item.setAttribute('data-last', '');
      else item.removeAttribute('data-last');
    });
  }

  private _sync(): void {
    const label = this.label;
    if (label) this._rail.setAttribute('aria-label', label);
    else this._rail.removeAttribute('aria-label');
    if (this.orientation === 'horizontal') this._rail.setAttribute('tabindex', '0');
    else this._rail.removeAttribute('tabindex');
    this._syncItems();
  }
}

defineComponent('pt-timeline-item', PtTimelineItem);
defineComponent('pt-timeline', PtTimeline);
