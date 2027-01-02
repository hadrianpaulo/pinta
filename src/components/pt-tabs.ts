import { PintaElement, defineComponent, nextUid } from '../core/base';

const TABS_CSS = /*css*/ `
:host{display:block}
.bar{
  display:flex;gap:var(--pt-space-1,4px);overflow-x:auto;scroll-snap-type:x proximity;
  scroll-padding-inline:var(--pt-space-4,16px);
  border-bottom:var(--pt-border-width,1px) solid var(--pt-border);
  scrollbar-width:thin;
}
:host([variant="capiz"]) .bar{
  display:inline-flex;max-width:100%;padding:4px;gap:4px;
  background:var(--pt-surface);border:var(--pt-border-width,1px) solid var(--pt-border-subtle);
  border-radius:var(--pt-radius-md,8px);
}
@media (max-width:520px){
  .bar{-webkit-mask-image:linear-gradient(to right,#000 88%,transparent 100%);mask-image:linear-gradient(to right,#000 88%,transparent 100%);padding-inline-end:24px}
}
.panels{padding-top:var(--pt-space-4,16px)}
`;

const TAB_CSS = /*css*/ `
:host{display:inline-flex;flex-shrink:0;scroll-snap-align:start;cursor:pointer}
:host([disabled]){opacity:.5;cursor:not-allowed}
.tab{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  min-width:var(--pt-touch-min,44px);min-height:var(--pt-touch-min,44px);
  padding:var(--pt-space-2,8px) var(--pt-space-4,16px);
  font:600 var(--pt-text-sm,.875rem)/1.2 var(--pt-font-sans);
  color:var(--pt-ink-muted);
  border-bottom:3px solid transparent;
  margin-bottom:calc(var(--pt-border-width,1px) * -1);
  border-radius:var(--pt-radius-sm,4px) var(--pt-radius-sm,4px) 0 0;
  white-space:nowrap;
  transition-property:color,background-color,border-color;
  transition-duration:var(--pt-dur-fast,120ms);
  transition-timing-function:var(--pt-ease);
}
:host([aria-selected="true"]) .tab{
  color:var(--pt-ink);background:var(--pt-surface);border-bottom-color:var(--pt-primary);
}
:host([aria-selected="true"]) .tab::before{
  content:"";width:5px;height:5px;background:var(--pt-primary);transform:rotate(45deg);flex-shrink:0;
}
:host([data-variant="capiz"]) .tab{border-bottom:0;margin-bottom:0;border-radius:var(--pt-radius-sm,4px)}
:host([data-variant="capiz"][aria-selected="true"]) .tab{
  background:var(--pt-surface-raised);color:var(--pt-ink);
  box-shadow:var(--pt-capiz-sheen,none),var(--pt-shadow-sm,none);
}
:host(:hover:not([disabled]):not([aria-selected="true"])) .tab{color:var(--pt-ink);background:var(--pt-surface)}
:host([data-variant="capiz"]:hover:not([disabled]):not([aria-selected="true"])) .tab{background:var(--pt-surface-alt)}
:host(:focus-visible){outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:-2px;border-radius:var(--pt-radius-sm,4px)}
@media (max-width:480px){.tab{padding-inline:var(--pt-space-3,12px)}}
@media (forced-colors:active){:host([aria-selected="true"]) .tab{border-bottom-color:Highlight;color:Highlight}}
`;

const PANEL_CSS = /*css*/ `
:host{display:block}
:host(:focus-visible){outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:var(--pt-focus-offset,2px);border-radius:var(--pt-radius-sm,4px)}
`;

export class PtTab extends PintaElement {
  static observedAttributes = ['selected', 'disabled', 'value'];

  constructor() {
    super();
    this.applyStyles('pt-tab', TAB_CSS);
    this.initTemplate(`<span class="tab" part="tab"><slot></slot></span>`, '.tab');
  }

  connectedCallback(): void {
    if (!this.hasAttribute('slot')) this.setAttribute('slot', 'tab');
    if (!this.id) this.id = nextUid('pt-tab');
    this.setAttribute('role', 'tab');
    this._syncDisabled();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'disabled') this._syncDisabled();
    if (this.parentElement instanceof PtTabs && (name === 'selected' || name === 'disabled')) {
      this.parentElement._syncFromTab(this, name);
    }
  }

  get disabled(): boolean {
    return this.getBool('disabled');
  }

  get value(): string {
    return this.getAttribute('value') ?? '';
  }
  set value(v: string) {
    if (v) this.setAttribute('value', v);
    else this.removeAttribute('value');
  }

  private _syncDisabled(): void {
    if (this.disabled) this.setAttribute('aria-disabled', 'true');
    else this.removeAttribute('aria-disabled');
  }
}

export class PtTabPanel extends PintaElement {
  constructor() {
    super();
    this.applyStyles('pt-tab-panel', PANEL_CSS);
    this.initTemplate(`<div class="pnl"><slot></slot></div>`, '.pnl');
  }

  connectedCallback(): void {
    if (!this.hasAttribute('slot')) this.setAttribute('slot', 'panel');
    if (!this.id) this.id = nextUid('pt-panel');
    this.setAttribute('role', 'tabpanel');
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
  }
}

export class PtTabs extends PintaElement {
  static observedAttributes = ['label', 'variant', 'value'];
  private _bar: HTMLDivElement;
  private _panelsWrap: HTMLDivElement;
  private _wiring = false;

  constructor() {
    super();
    this.applyStyles('pt-tabs', TABS_CSS);
    this.initTemplate(
      `<div class="bar" role="tablist" part="tablist"><slot name="tab"></slot></div>` +
        `<div class="panels" part="panels"><slot name="panel"></slot></div>`,
      '.bar',
    );
    this._bar = this._shadow.querySelector('.bar')!;
    this._panelsWrap = this._shadow.querySelector('.panels')!;
    this._shadow.querySelectorAll('slot').forEach((s) => {
      s.addEventListener('slotchange', () => this._wire());
    });
  }

  connectedCallback(): void {
    this._syncLabel();
    this.addEventListener('click', this._onClick);
    this.addEventListener('keydown', this._onKeydown);
    this._wire();
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this._onClick);
    this.removeEventListener('keydown', this._onKeydown);
  }

  attributeChangedCallback(name: string, _oldVal: string | null, newVal: string | null): void {
    if (name === 'label') this._syncLabel();
    if (name === 'variant') this._syncVariant();
    if (name === 'value' && !this._wiring && newVal !== null) this._selectByValue(newVal);
  }

  get value(): string {
    const sel = this._tabs().find((t) => t.getAttribute('aria-selected') === 'true' || t.hasAttribute('selected'));
    return sel?.getAttribute('value') ?? '';
  }
  set value(v: string) {
    const next = String(v ?? '');
    const prevAttr = this.getAttribute('value');
    if (next) this.setAttribute('value', next);
    else this.removeAttribute('value');
    if (next && prevAttr === next) this._selectByValue(next);
  }

  private _selectByValue(val: string): void {
    if (!val) return;
    const idx = this._tabs().findIndex((t) => t.getAttribute('value') === val && !t.disabled);
    if (idx >= 0) this.select(idx, false, false);
  }

  /** @internal */
  _syncFromTab(tab: PtTab, attr: string): void {
    if (this._wiring) return;
    if (attr === 'selected' && tab.hasAttribute('selected') && !tab.disabled) {
      const idx = this._tabs().indexOf(tab);
      if (idx >= 0) this.select(idx, false, false);
    } else if (attr === 'disabled' && tab.disabled && tab.getAttribute('aria-selected') === 'true') {
      const firstEnabled = this._tabs().findIndex((t) => !t.disabled);
      if (firstEnabled >= 0) this.select(firstEnabled, false, false);
    }
  }

  private _tabs(): PtTab[] {
    return Array.from(this.querySelectorAll<PtTab>(':scope > pt-tab'));
  }

  private _panels(): PtTabPanel[] {
    return Array.from(this.querySelectorAll<PtTabPanel>(':scope > pt-tab-panel'));
  }

  private _syncLabel(): void {
    const label = this.getAttribute('label');
    if (label) this._bar.setAttribute('aria-label', label);
    else this._bar.removeAttribute('aria-label');
  }

  private _syncVariant(): void {
    const variant = this.getAttribute('variant');
    for (const t of this._tabs()) {
      if (variant === 'capiz') t.setAttribute('data-variant', 'capiz');
      else t.removeAttribute('data-variant');
    }
  }

  private _wire(): void {
    if (this._wiring) return;
    const tabs = this._tabs();
    const panels = this._panels();
    this._panelsWrap.hidden = panels.length === 0;
    if (!tabs.length) return;
    this._wiring = true;

    const wantVal = this.getAttribute('value');
    let activeIndex = -1;
    if (wantVal && tabs.every((t) => t.getAttribute('aria-selected') !== 'true')) {
      activeIndex = tabs.findIndex((t) => t.getAttribute('value') === wantVal && !t.disabled);
    }
    if (activeIndex < 0) activeIndex = tabs.findIndex((t) => t.hasAttribute('selected') && !t.disabled);
    if (activeIndex < 0) activeIndex = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true' && !t.disabled);
    if (activeIndex < 0 && wantVal) activeIndex = tabs.findIndex((t) => t.getAttribute('value') === wantVal && !t.disabled);
    if (activeIndex < 0) activeIndex = tabs.findIndex((t) => !t.disabled);
    if (activeIndex < 0) activeIndex = 0;

    tabs.forEach((tab, i) => {
      if (!tab.hasAttribute('slot')) tab.setAttribute('slot', 'tab');
      if (!tab.id) tab.id = nextUid('pt-tab');
      tab.setAttribute('role', 'tab');
      const panel = panels[i];
      if (panel) {
        if (!panel.hasAttribute('slot')) panel.setAttribute('slot', 'panel');
        if (!panel.id) panel.id = nextUid('pt-panel');
        panel.setAttribute('role', 'tabpanel');
        tab.setAttribute('aria-controls', panel.id);
        panel.setAttribute('aria-labelledby', tab.id);
      }
    });

    this._syncVariant();
    this.select(activeIndex, false, false);
    this._wiring = false;
  }

  /** Selects tab by index and optionally moves focus and emits `pt-tab-change`. */
  select(index: number, focus = true, emitEvent = false): void {
    const tabs = this._tabs();
    const panels = this._panels();
    const target = tabs[index];
    if (!target || target.disabled) return;
    const prev = this._wiring;
    this._wiring = true;

    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected) tab.setAttribute('selected', '');
      else tab.removeAttribute('selected');
      if (panels[i]) panels[i].hidden = !selected;
    });

    this._wiring = prev;
    if (focus) target.focus();
    if (emitEvent) this.emit('pt-tab-change', { index, tabId: target.id, value: target.getAttribute('value') ?? '' });
  }

  private _onClick = (e: Event): void => {
    const tab = (e.target as HTMLElement)?.closest?.('pt-tab') as PtTab | null;
    if (!tab || tab.disabled || tab.parentElement !== this) return;
    const idx = this._tabs().indexOf(tab);
    if (idx >= 0) this.select(idx, false, true);
  };

  private _onKeydown = (e: KeyboardEvent): void => {
    const tabs = this._tabs();
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const current =
      (path.find((n) => n instanceof PtTab) as PtTab | undefined) ??
      ((e.target as HTMLElement)?.closest?.('pt-tab') as PtTab | null);
    if (!current || current.parentElement !== this) return;
    const curIdx = tabs.indexOf(current);
    if (curIdx < 0) return;

    const enabled = tabs.map((t, i) => (t.disabled || t.hidden ? -1 : i)).filter((i) => i >= 0);
    if (!enabled.length) return;
    const pos = enabled.indexOf(curIdx);

    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = enabled[(pos + 1) % enabled.length];
    else if (e.key === 'ArrowLeft') nextIdx = enabled[(pos - 1 + enabled.length) % enabled.length];
    else if (e.key === 'Home') nextIdx = enabled[0];
    else if (e.key === 'End') nextIdx = enabled[enabled.length - 1];
    else return;

    e.preventDefault();
    this.select(nextIdx, true, true);
  };
}

defineComponent('pt-tab', PtTab);
defineComponent('pt-tab-panel', PtTabPanel);
defineComponent('pt-tabs', PtTabs);
