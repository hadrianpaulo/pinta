import { PintaElement, defineComponent, nextUid } from '../core/base';

const ACC_CSS = /*css*/ `
:host{display:block;border:var(--pt-border-width,1px) solid var(--pt-border);border-radius:var(--pt-radius-md,8px);background:var(--pt-surface);overflow:hidden}
`;

const ITEM_CSS = /*css*/ `
:host{display:block;border-bottom:var(--pt-border-width,1px) solid var(--pt-border-subtle)}
:host(:last-of-type){border-bottom:0}
.h{margin:0}
.trig{
  width:100%;min-height:var(--pt-touch-min,44px);display:flex;align-items:center;justify-content:space-between;gap:var(--pt-space-3,12px);
  padding:var(--pt-space-3,12px) var(--pt-space-4,16px);text-align:left;cursor:pointer;
  background:transparent;color:var(--pt-ink);border:0;
  font:600 var(--pt-text-base,1rem)/1.35 var(--pt-font-sans);
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
.trig:hover{background:var(--pt-surface-alt)}
.chev{
  width:10px;height:10px;flex-shrink:0;
  border-right:2px solid currentColor;border-bottom:2px solid currentColor;
  transform:rotate(45deg);margin-top:-3px;
  transition:transform var(--pt-dur-fast,120ms) var(--pt-ease);
}
.trig[aria-expanded="true"] .chev{transform:rotate(-135deg);margin-top:3px}
.trig[aria-expanded="true"]{background:var(--pt-surface-raised)}
.panel{padding:0 var(--pt-space-4,16px) var(--pt-space-4,16px);background:var(--pt-surface-raised);color:var(--pt-ink);font-size:var(--pt-text-sm,.875rem);line-height:1.55}
@media (forced-colors:active){.trig{border-bottom:1px solid CanvasText}}
`;

export class PtAccordionItem extends PintaElement {
  static observedAttributes = ['heading', 'heading-level', 'open'];
  private _head: HTMLDivElement;
  private _btn: HTMLButtonElement;
  private _fb: HTMLSpanElement;
  private _panel: HTMLDivElement;

  constructor() {
    super();
    this.applyStyles('pt-accordion-item', ITEM_CSS);
    const seed = nextUid('pt-acc');
    this.initTemplate(
      `<div class="h" part="heading" role="heading" aria-level="3">` +
        `<button type="button" class="trig" part="trigger" id="${seed}-t" aria-expanded="false" aria-controls="${seed}-p">` +
        `<span><slot name="heading"><span class="fb"></span></slot></span><span class="chev" aria-hidden="true"></span></button></div>` +
        `<div class="panel" part="panel" id="${seed}-p" role="region" aria-labelledby="${seed}-t" hidden><slot></slot></div>`,
      '.h',
    );
    this._head = this._shadow.querySelector('.h')!;
    this._btn = this._shadow.querySelector('button')!;
    this._fb = this._shadow.querySelector('.fb')!;
    this._panel = this._shadow.querySelector('.panel')!;

    this._btn.addEventListener('click', () => this.toggle());
  }

  connectedCallback(): void {
    this._sync();
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  get open(): boolean {
    return this.getBool('open');
  }
  set open(v: boolean) {
    this.setBool('open', v);
  }

  get trigger(): HTMLButtonElement {
    return this._btn;
  }

  get panel(): HTMLDivElement {
    return this._panel;
  }

  toggle(): void {
    const next = !this.open;
    this.open = next;
    this.emit('pt-accordion-toggle', { open: next, heading: this.getAttribute('heading') ?? '' });
  }

  private _sync(): void {
    const rawLevel = Number.parseInt(this.getAttribute('heading-level') ?? '3', 10);
    const level = rawLevel >= 1 && rawLevel <= 6 ? rawLevel : 3;
    this._head.setAttribute('aria-level', String(level));
    this._fb.textContent = this.getAttribute('heading') ?? '';
    this._btn.setAttribute('aria-expanded', String(this.open));
    this._panel.hidden = !this.open;
  }
}

export class PtAccordion extends PintaElement {
  static observedAttributes = ['single'];

  constructor() {
    super();
    this.applyStyles('pt-accordion', ACC_CSS);
    this.initTemplate(`<div class="acc"><slot></slot></div>`, '.acc');
  }

  connectedCallback(): void {
    this.addEventListener('pt-accordion-toggle', this._onToggle as EventListener);
    this.addEventListener('keydown', this._onKeydown);
  }

  disconnectedCallback(): void {
    this.removeEventListener('pt-accordion-toggle', this._onToggle as EventListener);
    this.removeEventListener('keydown', this._onKeydown);
  }

  attributeChangedCallback(name: string): void {
    if (name === 'single' && this.getBool('single')) {
      const openItems = this._items().filter((i) => i.open);
      for (const extra of openItems.slice(1)) extra.open = false;
    }
  }

  private _items(): PtAccordionItem[] {
    return Array.from(this.querySelectorAll<PtAccordionItem>(':scope > pt-accordion-item')).filter((i) => !i.hidden);
  }

  private _onToggle = (e: CustomEvent<{ open: boolean }>): void => {
    if (!this.getBool('single') || !e.detail?.open) return;
    const current = e.target as PtAccordionItem;
    for (const item of this._items()) {
      if (item !== current && item.open) item.open = false;
    }
  };

  private _onKeydown = (e: KeyboardEvent): void => {
    const items = this._items();
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const curItem =
      (path.find((n) => n instanceof PtAccordionItem) as PtAccordionItem | undefined) ??
      ((e.target as HTMLElement)?.closest?.('pt-accordion-item') as PtAccordionItem | null);
    if (!curItem || curItem.parentElement !== this) return;
    const fromTrigger =
      path.length === 0
        ? e.target === curItem || e.target === curItem.trigger
        : path.includes(curItem.trigger) || (curItem.shadowRoot?.activeElement === curItem.trigger && !path.some((n) => n === curItem.panel));
    if (!fromTrigger) return;

    const idx = items.indexOf(curItem);
    let next = -1;
    if (e.key === 'ArrowDown') next = (idx + 1) % items.length;
    else if (e.key === 'ArrowUp') next = (idx - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    else return;

    e.preventDefault();
    items[next]?.trigger.focus();
  };
}

defineComponent('pt-accordion-item', PtAccordionItem);
defineComponent('pt-accordion', PtAccordion);
