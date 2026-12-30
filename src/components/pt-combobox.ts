import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block;position:relative;font-family:var(--pt-font-sans)}
.f{display:grid;gap:4px}
label{font-size:var(--pt-text-sm,.875rem);font-weight:600;line-height:1.3;color:var(--pt-ink)}
label.req::after{content:" *";color:var(--pt-req,var(--pt-danger-fg))}
.w{position:relative;display:flex;align-items:center;min-height:var(--pt-touch-min,44px);background:var(--pt-surface-raised);border:var(--pt-border-width,1px) solid var(--pt-border);border-radius:var(--pt-radius-md,8px)}
.w:focus-within{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:1px;border-color:var(--pt-focus)}
.w.inv{border-color:var(--pt-danger-border);background:var(--pt-danger-bg)}
input{flex:1;min-width:0;min-height:42px;padding:8px;padding-inline:12px 36px;border:0;background:none;color:var(--pt-ink);font:inherit;line-height:1.4;outline:none}
.ch{position:absolute;inset-inline-end:14px;width:8px;height:8px;border:solid var(--pt-ink-muted);border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg);pointer-events:none}
.ls{position:fixed;inset:auto;margin:0;z-index:700;max-width:calc(100vw - 1rem);max-height:15rem;overflow:auto;padding:4px;list-style:none;border-radius:var(--pt-radius-md,8px);border:var(--pt-border-width,1px) solid var(--pt-border-strong);background:var(--pt-surface-raised);box-shadow:var(--pt-shadow-md,none)}
.o{display:flex;align-items:center;min-height:var(--pt-touch-min,44px);padding:0 12px;border-radius:var(--pt-radius-sm,4px);font-size:var(--pt-text-sm,.875rem);color:var(--pt-ink);cursor:pointer}
.o.a,.o:hover{background:var(--pt-surface)}
.o[aria-selected="true"]{background:var(--pt-tonal-bg);color:var(--pt-tonal-fg);font-weight:700}
.empty{padding:10px 12px;font-size:var(--pt-text-sm,.875rem);color:var(--pt-ink-muted)}
.e{margin:0;font-size:var(--pt-text-xs,.75rem);font-weight:600;color:var(--pt-danger-fg)}
@media (forced-colors:active){.w,.ls{border:2px solid FieldText}.o[aria-selected="true"]{background:Highlight;color:HighlightText}}
`;

interface Opt { v: string; l: string }

/**
 * Form-associated searchable combobox (`<pt-combobox>`).
 * Uses Popover API top-layer listbox, result capping (`max-results`), blur sync, and full FACE validity.
 */
export class PtCombobox extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['label', 'name', 'value', 'placeholder', 'error', 'disabled', 'required', 'max-results', 'lang'];

  private _id = nextUid('pt-cb');
  private _opts: Opt[] = [];
  private _filt: Opt[] = [];
  private _val = '';
  private _open = false;
  private _formDisabled = false;
  private _idx = -1;
  private _mo: MutationObserver | null = null;
  private _in!: HTMLInputElement;
  private _lb!: HTMLUListElement;
  private _onDoc = (e: Event) => { if (this._open && !e.composedPath().includes(this)) this._setOpen(false); };
  private _onPos = () => { if (this._open) this._pos(); };
  private _onLang = () => { if (this._rendered) { this._renderList(); this._syncValidity(); } };

  constructor() { super({ delegatesFocus: true }); }

  get name(): string { return this.getAttribute('name') ?? ''; }
  set name(v: string) { v ? this.setAttribute('name', v) : this.removeAttribute('name'); }
  get value(): string { return this._val; }
  set value(v: string) {
    this._val = String(v ?? '');
    const f = this._opts.find((o) => o.v === this._val);
    if (this._in) this._in.value = f ? f.l : this._val;
    this._syncValidity();
    this._renderList();
  }
  get disabled(): boolean { return this.getBool('disabled') || this._formDisabled; }
  set disabled(v: boolean) { this.setBool('disabled', v); }
  get error(): string { return this.getAttribute('error') ?? ''; }
  set error(v: string) { v ? this.setAttribute('error', v) : this.removeAttribute('error'); }

  private _ev(on: boolean): void {
    const fn = on ? 'addEventListener' : 'removeEventListener';
    document[fn]('click', this._onDoc);
    document[fn]('pt-lang-change', this._onLang);
    window[fn]('resize', this._onPos);
    window[fn]('scroll', this._onPos, true);
  }

  private _pos(): void {
    const r = this._shadow.querySelector('.w')!.getBoundingClientRect(), h = this._lb.offsetHeight || 200, w = Math.min(r.width, window.innerWidth - 16), b = r.bottom + 4;
    this._lb.style.cssText = `width:${w}px;left:${Math.max(8, Math.min(r.left, window.innerWidth - w - 8))}px;top:${Math.max(8, b + h > window.innerHeight - 8 && r.top > h + 12 ? r.top - h - 4 : b)}px`;
  }

  checkValidity(): boolean { return this.disabled || ((!this.getBool('required') || this._val !== '') && !this.error); }
  reportValidity(): boolean { const ok = this.checkValidity(); if (!ok) { this._internals?.reportValidity?.(); this._in?.focus(); } return ok; }

  connectedCallback(): void {
    this.applyStyles('pt-combobox', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<div class="f" part="field"><label id="${this._id}-l" for="${this._id}" part="label"></label><div class="w" part="control"><input id="${this._id}" part="input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${this._id}-lb" autocomplete="off"><span class="ch" aria-hidden="true"></span><ul class="ls" id="${this._id}-lb" part="listbox" role="listbox" aria-labelledby="${this._id}-l" popover="manual" hidden></ul></div><p class="e" id="${this._id}-e" role="alert" hidden></p></div>`,
        '.f',
      );
      this._in = this._shadow.querySelector('input')!;
      this._lb = this._shadow.querySelector('.ls')!;
      this._in.onfocus = () => this._setOpen(true);
      this._in.oninput = () => { this._setOpen(true); this._renderList(this._in.value); };
      this._in.onkeydown = (e) => this._key(e);
      this._in.onblur = () => {
        this._setOpen(false);
        const raw = this._in.value.trim();
        const m = raw ? this._opts.find((o) => o.l.toLowerCase() === raw.toLowerCase()) : null;
        this._val = m ? m.v : '';
        this._in.value = m ? m.l : '';
        this._syncValidity();
      };
    }
    if (typeof MutationObserver !== 'undefined') {
      this._mo?.disconnect();
      this._mo = new MutationObserver(() => this._read());
      this._mo.observe(this, { childList: true, subtree: true });
    }
    this._ev(true);
    this._read();
    if (!this._val && this.hasAttribute('value')) this.value = this.getAttribute('value') ?? '';
    this._sync();
  }

  disconnectedCallback(): void {
    if (this._open) this._setOpen(false);
    this._ev(false);
    this._mo?.disconnect();
  }

  attributeChangedCallback(name: string, _o: string | null, val: string | null): void {
    if (!this._rendered) return;
    if (name === 'value' && val !== null && val !== this._val) this.value = val;
    this._sync();
  }

  formResetCallback(): void { this.value = this.getAttribute('value') ?? ''; this.removeAttribute('error'); }
  formDisabledCallback(d: boolean): void { this._formDisabled = d; if (this._rendered) this._sync(); }
  formStateRestoreCallback(s: string | File | FormData | null): void { if (typeof s === 'string') this.value = s; }

  private _read(): void {
    this._opts = Array.from(this.querySelectorAll('option')).map((o) => ({ v: o.getAttribute('value') ?? o.textContent?.trim() ?? '', l: o.textContent?.trim() ?? '' }));
    this._renderList();
  }

  private _setOpen(v: boolean): void {
    this._open = v;
    const lb = this._lb as HTMLUListElement & { showPopover?: () => void; hidePopover?: () => void };
    this._in.setAttribute('aria-expanded', String(v));
    if (v) { lb.hidden = false; this._renderList(this._in.value); }
    else this._in.removeAttribute('aria-activedescendant');
    try { v ? lb.showPopover?.() : lb.hidePopover?.(); } catch {}
    if (v) this._pos(); else lb.hidden = true;
  }

  private _select(o: Opt): void {
    this._val = o.v;
    this._in.value = o.l;
    this._syncValidity();
    this._setOpen(false);
    this.emit('pt-change', { value: o.v, label: o.l, name: this.name });
  }

  private _key(e: KeyboardEvent): void {
    const k = e.key;
    if (k === 'Escape') {
      if (this._open) { e.stopPropagation(); this._setOpen(false); }
      return;
    }
    if (k === 'Tab') return this._setOpen(false);
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault();
      if (!this._open) this._setOpen(true);
      const n = this._filt.length;
      if (n) {
        this._idx = k === 'ArrowDown' ? (this._idx + 1) % n : (this._idx <= 0 ? n - 1 : this._idx - 1);
        const items = Array.from(this._lb.querySelectorAll<HTMLElement>('.o'));
        items.forEach((el, i) => el.classList.toggle('a', i === this._idx));
        const cur = items[this._idx];
        if (cur) { this._in.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView?.({ block: 'nearest' }); }
      }
    } else if (k === 'Enter' && this._open && this._filt[this._idx]) {
      e.preventDefault();
      this._select(this._filt[this._idx]);
    }
  }

  private _empty(t: string): HTMLLIElement {
    const li = document.createElement('li');
    li.className = 'empty';
    li.setAttribute('role', 'presentation');
    li.textContent = t;
    return li;
  }

  private _renderList(query = ''): void {
    if (!this._lb) return;
    const q = query.trim().toLowerCase();
    const sel = this._opts.find((o) => o.v === this._val);
    const fq = sel && sel.l.toLowerCase() === q ? '' : q;
    const all = fq ? this._opts.filter((o) => o.l.toLowerCase().includes(fq)) : this._opts;
    const cap = Math.max(1, +(this.getAttribute('max-results') ?? 50) || 50);
    this._filt = all.slice(0, cap);
    this._idx = -1;
    this._in.removeAttribute('aria-activedescendant');

    if (!this._filt.length) {
      this._lb.replaceChildren(this._empty(this.t('combobox.empty', 'No matches', 'Walang nahanap')));
      return;
    }
    const nodes: HTMLLIElement[] = this._filt.map((o, i) => {
      const li = document.createElement('li');
      li.id = `${this._id}-o-${i}`;
      li.className = 'o';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(o.v === this._val));
      li.textContent = o.l;
      li.onmousedown = (e) => { e.preventDefault(); this._select(o); };
      return li;
    });
    if (all.length > cap) {
      nodes.push(this._empty(this.isFilipino() ? `${cap} sa ${all.length} lang ang nakita. Mag-type pa.` : `Showing ${cap} of ${all.length}: keep typing`));
    }
    this._lb.replaceChildren(...nodes);
  }

  private _syncValidity(): void {
    const dis = this.disabled;
    this._internals?.setFormValue(dis ? null : this._val);
    if (dis) { this._internals?.setValidity({}); return; }
    const e = this.error;
    if (e) this._internals?.setValidity({ customError: true }, e, this._in);
    else if (this.getBool('required') && !this._val) this._internals?.setValidity({ valueMissing: true }, this.t('combobox.required', 'Please select an option.', 'Pumili muna.'), this._in);
    else this._internals?.setValidity({});
  }

  private _sync(): void {
    const s = this._shadow, req = this.getBool('required'), txt = this.getAttribute('label') ?? '', e = this.error;
    const lbl = s.querySelector('label')!, err = s.querySelector<HTMLElement>('.e')!;
    lbl.textContent = txt;
    lbl.classList.toggle('req', req && !!txt);
    this._in.placeholder = this.getAttribute('placeholder') ?? '';
    this._in.disabled = this.disabled;
    this._in.required = req;
    err.textContent = e;
    err.hidden = !e;
    s.querySelector('.w')!.classList.toggle('inv', !!e);
    this._in.setAttribute('aria-invalid', String(!!e));
    e ? this._in.setAttribute('aria-describedby', `${this._id}-e`) : this._in.removeAttribute('aria-describedby');
    this._syncValidity();
  }
}

defineComponent('pt-combobox', PtCombobox);
