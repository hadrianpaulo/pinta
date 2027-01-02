import { PintaElement, defineComponent } from '../core/base';

export interface PtSegmentedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

const CSS = /*css*/ `
:host{display:inline-block;max-width:100%}
.group{
  display:inline-flex;flex-wrap:wrap;gap:2px;max-width:100%;padding:3px;
  border-radius:var(--pt-radius-pill,999px);
  border:var(--pt-border-width,1px) solid var(--pt-border);
  background:var(--pt-surface);
}
.group.dis{opacity:.55}
button{
  display:inline-flex;align-items:center;justify-content:center;
  min-height:var(--pt-touch-min,44px);padding:0 16px;
  border:0;border-radius:var(--pt-radius-pill,999px);
  background:transparent;color:var(--pt-ink);
  font:600 var(--pt-text-sm,.875rem)/1.2 var(--pt-font-sans);
  cursor:pointer;white-space:nowrap;
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease),color var(--pt-dur-fast,120ms) var(--pt-ease);
}
.group.sm button{padding:0 12px;font-size:var(--pt-text-xs,.75rem)}
button:hover:not(:disabled):not([aria-checked="true"]){background:var(--pt-surface-alt)}
button[aria-checked="true"]{
  background:var(--pt-primary);color:var(--pt-on-primary);
  box-shadow:var(--pt-press-shadow,none);
}
button:disabled{opacity:.5;cursor:not-allowed}
button:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:var(--pt-focus-offset,2px)}
@media (forced-colors:active){
  .group{border:1px solid ButtonText;background:ButtonFace}
  button[aria-checked="true"]{background:Highlight;color:HighlightText;box-shadow:none}
  button:focus-visible{outline:2px solid Highlight}
}
`;

export class PtSegmented extends PintaElement {
  static observedAttributes = ['value', 'name', 'label', 'size', 'disabled', 'lang'];

  private _group: HTMLDivElement;
  private _options: PtSegmentedOption[] | null = null;
  private _resolved: PtSegmentedOption[] = [];
  private _observer: MutationObserver | null = null;

  constructor() {
    super({ delegatesFocus: true });
    this.applyStyles('pt-segmented', CSS);
    this.initTemplate(
      `<div class="group" role="radiogroup" part="group"></div><div hidden><slot></slot></div>`,
      '.group',
    );
    this._group = this._shadow.querySelector('.group')!;
    this._group.addEventListener('click', this._onClick);
    this._group.addEventListener('keydown', this._onKeydown);
  }

  connectedCallback(): void {
    this._rendered = true;
    this._startObserver();
    this._render();
  }

  disconnectedCallback(): void {
    this._observer?.disconnect();
    this._observer = null;
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._render();
  }

  get options(): PtSegmentedOption[] | null {
    return this._options;
  }
  set options(list: Array<PtSegmentedOption | string> | null) {
    if (list === null) {
      this._options = null;
    } else {
      this._options = list.map((item) =>
        typeof item === 'string'
          ? { value: item, label: item, disabled: false }
          : { value: item.value, label: item.label, disabled: Boolean(item.disabled) },
      );
    }
    if (this._rendered) this._render();
  }

  get value(): string {
    return this.getAttribute('value') ?? '';
  }
  set value(v: string) {
    if (v === '') this.removeAttribute('value');
    else this.setAttribute('value', v);
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }
  set name(v: string) {
    if (v) this.setAttribute('name', v);
    else this.removeAttribute('name');
  }

  get disabled(): boolean {
    return this.getBool('disabled');
  }
  set disabled(v: boolean) {
    this.setBool('disabled', v);
  }

  override focus(options?: FocusOptions): void {
    const target =
      this._group.querySelector<HTMLButtonElement>('button[tabindex="0"]') ??
      this._group.querySelector<HTMLButtonElement>('button:not(:disabled)');
    target?.focus(options);
  }

  private _startObserver(): void {
    if (typeof MutationObserver === 'undefined' || this._observer) return;
    this._observer = new MutationObserver(() => {
      if (this._options === null && this._rendered) this._render();
    });
    this._observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['value', 'disabled', 'selected'],
    });
  }

  private _readOptions(): PtSegmentedOption[] {
    if (this._options !== null) return this._options;
    const nodes = Array.from(this.querySelectorAll('option'));
    return nodes.map((opt) => {
      const text = (opt.textContent ?? '').trim();
      const val = opt.hasAttribute('value') ? (opt.getAttribute('value') ?? '') : text;
      return {
        value: val,
        label: text || val,
        disabled: opt.hasAttribute('disabled'),
      };
    });
  }

  private _effectiveValue(): string {
    if (this.hasAttribute('value')) return this.getAttribute('value') ?? '';
    if (this._options === null) {
      const selected = this.querySelector('option[selected]');
      if (selected) {
        return selected.hasAttribute('value')
          ? (selected.getAttribute('value') ?? '')
          : (selected.textContent ?? '').trim();
      }
    }
    return '';
  }

  private _select(index: number, focusButton: boolean): void {
    if (this.disabled) return;
    const opt = this._resolved[index];
    if (!opt || opt.disabled) return;
    const prev = this._effectiveValue();
    if (opt.value !== prev) {
      this.setAttribute('value', opt.value);
      this.emit('pt-change', {
        value: opt.value,
        label: opt.label,
        name: this.getAttribute('name') ?? '',
      });
    } else {
      this._render();
    }
    if (focusButton) {
      this._group.querySelectorAll<HTMLButtonElement>('button')[index]?.focus();
    }
  }

  private _onClick = (e: Event): void => {
    const btn = (e.target as HTMLElement | null)?.closest?.('button[data-idx]');
    if (!btn) return;
    const idx = Number.parseInt(btn.getAttribute('data-idx') ?? '', 10);
    if (!Number.isNaN(idx)) this._select(idx, false);
  };

  private _onKeydown = (e: KeyboardEvent): void => {
    if (this.disabled || this._resolved.length === 0) return;
    const enabled = this._resolved
      .map((opt, idx) => (opt.disabled ? -1 : idx))
      .filter((idx) => idx >= 0);
    if (enabled.length === 0) return;

    const btn = (e.target as HTMLElement | null)?.closest?.('button[data-idx]');
    const current = btn ? Number.parseInt(btn.getAttribute('data-idx') ?? '-1', 10) : -1;
    const pos = Math.max(0, enabled.indexOf(current));
    let nextIdx: number | null = null;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = enabled[(pos + 1) % enabled.length];
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = enabled[(pos - 1 + enabled.length) % enabled.length];
    } else if (e.key === 'Home') {
      nextIdx = enabled[0];
    } else if (e.key === 'End') {
      nextIdx = enabled[enabled.length - 1];
    }

    if (nextIdx === null) return;
    e.preventDefault();
    this._select(nextIdx, true);
  };

  private _render(): void {
    const size = this.getAttribute('size') === 'sm' ? 'sm' : 'md';
    const disabled = this.disabled;
    const label = this.getAttribute('label');

    this._group.className = `group${size === 'sm' ? ' sm' : ''}${disabled ? ' dis' : ''}`;
    if (label) this._group.setAttribute('aria-label', label);
    else this._group.removeAttribute('aria-label');

    this._resolved = this._readOptions();
    const current = this._effectiveValue();
    let checkedIdx = this._resolved.findIndex((o) => o.value === current);
    const firstEnabled = this._resolved.findIndex((o) => !o.disabled);
    const tabIdx = checkedIdx >= 0 && !this._resolved[checkedIdx].disabled ? checkedIdx : firstEnabled;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < this._resolved.length; i += 1) {
      const opt = this._resolved[i];
      const isChecked = i === checkedIdx;
      const isDisabled = disabled || Boolean(opt.disabled);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('part', 'option');
      btn.setAttribute('data-idx', String(i));
      btn.setAttribute('aria-checked', String(isChecked));
      btn.tabIndex = i === tabIdx && !isDisabled ? 0 : -1;
      btn.disabled = isDisabled;
      btn.textContent = opt.label;
      frag.append(btn);
    }
    this._group.replaceChildren(frag);
  }
}

defineComponent('pt-segmented', PtSegmented);
