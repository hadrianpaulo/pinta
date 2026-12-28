import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block;position:relative;font-family:var(--pt-font-sans)}
.field{display:flex;flex-direction:column;gap:4px}
label{font:600 var(--pt-text-sm)/1.3 inherit;color:var(--pt-ink)}
.wrap{position:relative;display:flex;align-items:center;min-height:var(--pt-touch-min);background:var(--pt-surface-raised);border:var(--pt-border-width) solid var(--pt-border);border-radius:var(--pt-radius-md)}
.wrap:focus-within{outline:var(--pt-focus-width) solid var(--pt-focus);outline-offset:1px;border-color:var(--pt-focus)}
.wrap.inv{border-color:var(--pt-danger-border);background:var(--pt-danger-bg)}
input{flex:1;min-width:0;min-height:42px;padding:8px 36px 8px 12px;border:0;background:transparent;color:var(--pt-ink);font:400 var(--pt-text-base)/1.4 inherit;outline:none}
.chev{position:absolute;inset-inline-end:12px;color:var(--pt-ink-muted);pointer-events:none;font-size:.75rem}
.list{position:absolute;z-index:700;inset-block-start:calc(100% + 4px);inset-inline:0;max-height:15rem;overflow:auto;margin:0;padding:4px;list-style:none;border-radius:var(--pt-radius-md);border:var(--pt-border-width) solid var(--pt-border-strong);background:var(--pt-surface-raised);box-shadow:var(--pt-shadow-md,none)}
.opt{display:flex;align-items:center;min-height:var(--pt-touch-min);padding:0 12px;border-radius:var(--pt-radius-sm);font-size:var(--pt-text-sm);color:var(--pt-ink);cursor:pointer}
.opt.act,.opt:hover{background:var(--pt-surface)}
.opt[aria-selected="true"]{background:var(--pt-tonal-bg);color:var(--pt-tonal-fg);font-weight:700}
.empty{padding:10px 12px;font-size:var(--pt-text-sm);color:var(--pt-ink-muted)}
.err{margin:0;font-size:var(--pt-text-xs);font-weight:600;color:var(--pt-danger-fg)}
@media (forced-colors:active){.wrap,.list{border:2px solid FieldText}.opt[aria-selected="true"]{background:Highlight;color:HighlightText}}
`;

interface OptItem { value: string; label: string }

/**
 * Form-associated searchable combobox (`<pt-combobox>`).
 * Reads light-DOM `<option>` children and filters them with full keyboard navigation.
 */
export class PtCombobox extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['label', 'name', 'value', 'placeholder', 'error', 'disabled', 'required', 'lang'];

  private _id = nextUid('pt-cb');
  private _opts: OptItem[] = [];
  private _filtered: OptItem[] = [];
  private _value = '';
  private _open = false;
  private _actIdx = -1;
  private _formDisabled = false;
  private _mo: MutationObserver | null = null;
  private _in!: HTMLInputElement;
  private _lb!: HTMLUListElement;
  private _onDocClick = (e: Event) => {
    if (this._open && !e.composedPath().includes(this)) this._setOpen(false);
  };
  private _onLang = () => { if (this._rendered) this._renderList(); };

  constructor() {
    super({ delegatesFocus: true });
  }

  get value(): string {
    return this._value;
  }
  set value(v: string) {
    this._value = String(v ?? '');
    const found = this._opts.find((o) => o.value === this._value);
    if (this._in) this._in.value = found ? found.label : this._value;
    this._internals?.setFormValue(this._value);
    this._renderList();
  }

  get error(): string {
    return this.getAttribute('error') ?? '';
  }
  set error(v: string) {
    if (v) this.setAttribute('error', v);
    else this.removeAttribute('error');
  }

  connectedCallback(): void {
    this.applyStyles('pt-combobox', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<div class="field" part="field"><label id="${this._id}-l" for="${this._id}" part="label"></label><div class="wrap" part="control"><input id="${this._id}" part="input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${this._id}-lb" autocomplete="off"><span class="chev" aria-hidden="true">▾</span><ul class="list" id="${this._id}-lb" part="listbox" role="listbox" aria-labelledby="${this._id}-l" hidden></ul></div><p class="err" id="${this._id}-e" role="alert" hidden></p></div>`,
        '.field',
      );
      this._in = this._shadow.querySelector('input')!;
      this._lb = this._shadow.querySelector('.list')!;
      this._in.onfocus = () => this._setOpen(true);
      this._in.oninput = () => { this._setOpen(true); this._renderList(this._in.value); };
      this._in.onkeydown = (e) => this._onKeydown(e);
    }
    if (typeof MutationObserver !== 'undefined') {
      this._mo?.disconnect();
      this._mo = new MutationObserver(() => this._readOptions());
      this._mo.observe(this, { childList: true, subtree: true });
    }
    document.addEventListener('click', this._onDocClick);
    document.addEventListener('pt-lang-change', this._onLang);
    this._readOptions();
    if (!this._value && this.hasAttribute('value')) this.value = this.getAttribute('value') ?? '';
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('click', this._onDocClick);
    document.removeEventListener('pt-lang-change', this._onLang);
    this._mo?.disconnect();
  }

  attributeChangedCallback(name: string, _o: string | null, val: string | null): void {
    if (!this._rendered) return;
    if (name === 'value' && val !== null && val !== this._value) this.value = val;
    this._sync();
  }

  formResetCallback(): void {
    this.value = this.getAttribute('value') ?? '';
    this.removeAttribute('error');
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    if (this._rendered) this._sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  private _readOptions(): void {
    this._opts = Array.from(this.querySelectorAll('option')).map((o) => ({
      value: o.getAttribute('value') ?? o.textContent?.trim() ?? '',
      label: o.textContent?.trim() ?? '',
    }));
    this._renderList();
  }

  private _setOpen(v: boolean): void {
    this._open = v;
    this._lb.hidden = !v;
    this._in.setAttribute('aria-expanded', String(v));
    if (!v) this._in.removeAttribute('aria-activedescendant');
    else this._renderList(this._in.value);
  }

  private _select(opt: OptItem): void {
    this._value = opt.value;
    this._in.value = opt.label;
    this._internals?.setFormValue(this._value);
    this._setOpen(false);
    this.emit('pt-change', { value: opt.value, label: opt.label, name: this.getAttribute('name') ?? '' });
  }

  private _onKeydown(e: KeyboardEvent): void {
    const k = e.key;
    if (k === 'Escape' || k === 'Tab') return this._setOpen(false);
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault();
      if (!this._open) this._setOpen(true);
      const n = this._filtered.length;
      if (n) {
        this._actIdx = k === 'ArrowDown' ? (this._actIdx + 1) % n : (this._actIdx <= 0 ? n - 1 : this._actIdx - 1);
        const items = Array.from(this._lb.children) as HTMLElement[];
        items.forEach((el, i) => el.classList.toggle('act', i === this._actIdx));
        const cur = items[this._actIdx];
        if (cur) {
          this._in.setAttribute('aria-activedescendant', cur.id);
          cur.scrollIntoView?.({ block: 'nearest' });
        }
      }
    } else if (k === 'Enter' && this._open && this._filtered[this._actIdx]) {
      e.preventDefault();
      this._select(this._filtered[this._actIdx]);
    }
  }

  private _renderList(query = ''): void {
    if (!this._lb) return;
    const q = query.trim().toLowerCase();
    const sel = this._opts.find((o) => o.value === this._value);
    const fq = sel && sel.label.toLowerCase() === q ? '' : q;
    this._filtered = fq ? this._opts.filter((o) => o.label.toLowerCase().includes(fq)) : this._opts;
    this._actIdx = -1;
    this._in.removeAttribute('aria-activedescendant');

    if (!this._filtered.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.setAttribute('role', 'presentation');
      li.textContent = this.isFilipino() ? 'Walang tugma' : 'No matches';
      this._lb.replaceChildren(li);
      return;
    }
    this._lb.replaceChildren(
      ...this._filtered.map((opt, i) => {
        const li = document.createElement('li');
        li.id = `${this._id}-o-${i}`;
        li.className = 'opt';
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(opt.value === this._value));
        li.textContent = opt.label;
        li.onmousedown = (e) => { e.preventDefault(); this._select(opt); };
        return li;
      }),
    );
  }

  private _sync(): void {
    const s = this._shadow;
    s.querySelector('label')!.textContent = this.getAttribute('label') ?? '';
    this._in.placeholder = this.getAttribute('placeholder') ?? '';
    this._in.disabled = this.getBool('disabled') || this._formDisabled;
    this._in.required = this.getBool('required');
    const e = this.getAttribute('error') ?? '';
    const err = s.querySelector<HTMLElement>('.err')!;
    err.textContent = e;
    err.hidden = !e;
    s.querySelector('.wrap')!.classList.toggle('inv', Boolean(e));
    this._in.setAttribute('aria-invalid', String(Boolean(e)));
    if (e) this._in.setAttribute('aria-describedby', `${this._id}-e`);
    else this._in.removeAttribute('aria-describedby');
    this._internals?.setFormValue(this._in.disabled ? null : this._value);
  }
}

defineComponent('pt-combobox', PtCombobox);
