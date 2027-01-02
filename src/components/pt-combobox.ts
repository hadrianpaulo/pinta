import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block;position:relative;font-family:var(--pt-font-sans)}
.f{display:grid;gap:4px}
label{font:600 var(--pt-text-sm,.875rem)/1.3 var(--pt-font-sans);color:var(--pt-ink)}
label.req::after{content:" *";color:var(--pt-req,var(--pt-danger-fg))}
.w{position:relative;display:flex;align-items:center;min-height:var(--pt-touch-min,44px);background:var(--pt-surface-raised);border:var(--pt-border-width,1px) solid var(--pt-border);border-radius:var(--pt-radius-md,8px)}
.w:focus-within{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:1px;border-color:var(--pt-focus)}
.w.inv{border-color:var(--pt-danger-border);background:var(--pt-danger-bg)}
.w.dis{opacity:.6;background:var(--pt-surface-alt)}
input{flex:1;min-width:0;min-height:42px;padding-block:8px;padding-inline:12px 4px;border:0;background:none;color:var(--pt-ink);font:inherit;line-height:1.4;outline:0}
input:disabled{cursor:not-allowed}
.clr,.tog{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;min-width:var(--pt-touch-min,44px);min-height:42px;padding:0;border:0;background:none;color:var(--pt-ink-muted);cursor:pointer;border-radius:var(--pt-radius-sm,4px)}
.clr:hover,.tog:hover{color:var(--pt-ink);background:var(--pt-surface)}
.clr:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:-2px}
.clr{font:700 1.15rem/1 var(--pt-font-sans)}
.w.dis .tog{pointer-events:none}
.ch{width:8px;height:8px;border:solid;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg);transition:transform var(--pt-dur-fast,120ms) var(--pt-ease)}
.tog[data-open] .ch{transform:translateY(2px) rotate(225deg)}
.ls{position:fixed;inset:auto;margin:0;z-index:700;max-width:calc(100vw - 1rem);max-height:16rem;overflow:auto;padding:4px;list-style:none;border-radius:var(--pt-radius-md,8px);border:var(--pt-border-width,1px) solid var(--pt-border-strong);background:var(--pt-surface-raised);box-shadow:var(--pt-shadow-md,none);overscroll-behavior:contain}
.grp{padding:8px 12px 4px;font:700 var(--pt-text-xs,.75rem)/1.2 var(--pt-font-sans);letter-spacing:.06em;text-transform:uppercase;color:var(--pt-ink-muted)}
.o{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:var(--pt-touch-min,44px);padding:6px 12px;border-radius:var(--pt-radius-sm,4px);font-size:var(--pt-text-sm,.875rem);color:var(--pt-ink);cursor:pointer}
.oc{display:flex;flex-direction:column;gap:2px;min-width:0}
.ot{overflow-wrap:break-word}
.od{font-size:var(--pt-text-xs,.75rem);color:var(--pt-ink-muted)}
.o mark{background:var(--pt-tonal-bg);color:var(--pt-tonal-fg);border-radius:2px;padding:0 1px;font-weight:700}
.o.a,.o:hover:not([aria-disabled="true"]){background:var(--pt-surface)}
.o[aria-selected="true"]{background:var(--pt-tonal-bg);color:var(--pt-tonal-fg);font-weight:700}
.o[aria-selected="true"] .od{color:inherit;opacity:.85}
.o[aria-selected="true"]::after{content:"✓";flex-shrink:0}
.o[aria-disabled="true"]{opacity:.48;cursor:not-allowed}
.empty{padding:10px 12px;font-size:var(--pt-text-sm,.875rem);color:var(--pt-ink-muted)}
.e{margin:0;font:600 var(--pt-text-xs,.75rem)/1.3 var(--pt-font-sans);color:var(--pt-danger-fg)}
@media (forced-colors:active){.w,.ls{border:2px solid FieldText}.o[aria-selected="true"]{background:Highlight;color:HighlightText}.o mark{background:Mark;color:MarkText}}
`;

/** Option item passed to `PtCombobox.options` for zero-DOM-overhead large-list search. */
export interface PtComboboxOption {
  value: string;
  label: string;
  description?: string;
  group?: string;
  disabled?: boolean;
  keywords?: string;
}

interface IdxOpt {
  v: string;
  l: string;
  d: string;
  g: string;
  dis: boolean;
  lk: string;
  k: string;
  raw: PtComboboxOption;
}

const NON_ASCII = /[^\x00-\x7f]/;
const MARKS = /[\u0300-\u036f]/g;
const fold = (s: string): string => (NON_ASCII.test(s) ? s.normalize('NFD').replace(MARKS, '') : s).toLowerCase();
const mk = (tag: string, cls: string): HTMLElement => {
  const n = document.createElement(tag);
  n.className = cls;
  return n;
};

function makeLi(cls: string, text: string): HTMLLIElement {
  const li = mk('li', cls) as HTMLLIElement;
  li.setAttribute('role', 'presentation');
  li.textContent = text;
  return li;
}

function getPooled(pool: HTMLLIElement[], i: number): HTMLLIElement {
  let li = pool[i];
  if (!li) {
    li = mk('li', 'o') as HTMLLIElement;
    li.setAttribute('role', 'option');
    const oc = mk('span', 'oc');
    const od = mk('span', 'od');
    od.hidden = true;
    oc.append(mk('span', 'ot'), od);
    li.append(oc);
    pool[i] = li;
  }
  return li;
}

function setLabel(el: HTMLElement, text: string, folded: string, fq: string): void {
  const pos = fq && text.length === folded.length ? folded.indexOf(fq) : -1;
  if (pos < 0) {
    el.textContent = text;
    return;
  }
  const end = pos + fq.length;
  const mark = document.createElement('mark');
  mark.textContent = text.slice(pos, end);
  el.replaceChildren(
    ...(pos ? [document.createTextNode(text.slice(0, pos))] : []),
    mark,
    ...(end < text.length ? [document.createTextNode(text.slice(end))] : []),
  );
}

function indexOpts(raw: PtComboboxOption[]): [IdxOpt[], Map<string, IdxOpt>] {
  const out: IdxOpt[] = new Array(raw.length);
  const byVal = new Map<string, IdxOpt>();
  for (let i = 0; i < raw.length; i++) {
    const r = raw[i];
    const v = String(r.value ?? '');
    const l = String(r.label ?? v);
    const d = r.description ? String(r.description) : '';
    const g = r.group ? String(r.group) : '';
    const kw = r.keywords ? String(r.keywords) : '';
    const lk = fold(l);
    const k = d || kw || g ? `${lk} ${fold(`${d} ${kw} ${g}`)}` : lk;
    const rec: IdxOpt = { v, l, d, g, dis: Boolean(r.disabled), lk, k, raw: r };
    out[i] = rec;
    if (!byVal.has(v)) byVal.set(v, rec);
  }
  return [out, byVal];
}

function filterOpts(
  opts: IdxOpt[],
  fq: string,
  rawTrim: string,
  cap: number,
  fn: ((option: PtComboboxOption, query: string) => boolean) | null,
): [IdxOpt[], number] {
  if (!fq) return [opts.slice(0, cap), opts.length];
  let total = 0;
  if (fn) {
    const out: IdxOpt[] = [];
    for (let i = 0; i < opts.length; i++) {
      const o = opts[i];
      if (fn(o.raw, rawTrim) && (total++, out.length < cap)) out.push(o);
    }
    return [out, total];
  }
  const pref: IdxOpt[] = [];
  const sub: IdxOpt[] = [];
  for (let i = 0; i < opts.length; i++) {
    const o = opts[i];
    if (o.lk.startsWith(fq)) {
      if (total++, pref.length < cap) pref.push(o);
    } else if (o.k.includes(fq)) {
      if (total++, sub.length < cap) sub.push(o);
    }
  }
  return [pref.length >= cap ? pref : pref.concat(sub.slice(0, cap - pref.length)), total];
}

/**
 * High-performance form-associated searchable combobox (`<pt-combobox>`).
 * Supports programmatic `.options` datasets (50k+ rows), diacritic-folded prefix-first indexing,
 * DOM node pooling, match highlighting, groups, clearable/loading/debounced async search, and Popover top-layer.
 */
export class PtCombobox extends PintaElement {
  static formAssociated = true;
  static observedAttributes = [
    'label', 'name', 'value', 'placeholder', 'error', 'disabled',
    'required', 'max-results', 'clearable', 'loading', 'debounce', 'open', 'lang',
  ];

  private _id = nextUid('pt-cb');
  private _o: IdxOpt[] = [];
  private _m = new Map<string, IdxOpt>();
  private _f: IdxOpt[] = [];
  private _p: HTMLLIElement[] = [];
  private _e: HTMLLIElement[] = [];
  private _pg = false;
  private _fn: ((option: PtComboboxOption, query: string) => boolean) | null = null;
  private _v = '';
  private _op = false;
  private _fd = false;
  private _i = -1;
  private _tm: ReturnType<typeof setTimeout> | null = null;
  private _mo: MutationObserver | null = null;
  private _in!: HTMLInputElement;
  private _lb!: HTMLUListElement;
  private _cl!: HTMLButtonElement;
  private _tg!: HTMLSpanElement;
  private _sr!: HTMLSpanElement;

  private _od = (e: Event) => { if (this._op && !e.composedPath().includes(this)) this._so(false); };
  private _ps = () => {
    if (!this._op) return;
    const r = this._shadow.querySelector('.w')!.getBoundingClientRect();
    const h = this._lb.offsetHeight || 200;
    const w = Math.min(r.width, window.innerWidth - 16);
    const b = r.bottom + 4;
    this._lb.style.cssText = `width:${w}px;left:${Math.max(8, Math.min(r.left, window.innerWidth - w - 8))}px;top:${Math.max(8, b + h > window.innerHeight - 8 && r.top > h + 12 ? r.top - h - 4 : b)}px`;
  };
  private _ol = () => { if (this._rendered) { this._s(); this._r(this._in.value); } };

  constructor() { super({ delegatesFocus: true }); }

  get name(): string { return this.getAttribute('name') ?? ''; }
  set name(v: string) { v ? this.setAttribute('name', v) : this.removeAttribute('name'); }
  get value(): string { return this._v; }
  set value(v: string) {
    this._v = String(v ?? '');
    const f = this._m.get(this._v);
    if (this._in) this._in.value = f ? f.l : this._v;
    this._sc();
    this._sv();
    this._r();
  }
  /** Currently selected option record, or `null` when empty/unmatched. */
  get selectedOption(): PtComboboxOption | null { return this._m.get(this._v)?.raw ?? null; }
  /** Programmatic option list; avoids light-DOM `<option>` overhead for large datasets. */
  get options(): PtComboboxOption[] { return this._o.map((o) => o.raw); }
  set options(items: Array<PtComboboxOption | string> | null) {
    if (items === null) {
      this._pg = false;
      this._ob();
      if (this._rendered) this._rd();
      return;
    }
    this._pg = true;
    this._mo?.disconnect();
    [this._o, this._m] = indexOpts(items.map((it) => (typeof it === 'string' ? { value: it, label: it } : it)));
    if (!this._op && this._in && this._v) {
      const f = this._m.get(this._v);
      if (f) this._in.value = f.l;
    }
    this._sc();
    this._sv();
    if (this._rendered) this._r(this._op ? this._in.value : '');
  }
  /** Optional custom predicate for filtering options (`() => true` for server-filtered results). */
  get filter(): ((option: PtComboboxOption, query: string) => boolean) | null { return this._fn; }
  set filter(fn: ((option: PtComboboxOption, query: string) => boolean) | null) {
    this._fn = fn;
    if (this._rendered) this._r(this._in.value);
  }
  get disabled(): boolean { return this.getBool('disabled') || this._fd; }
  set disabled(v: boolean) { this.setBool('disabled', v); }
  get error(): string { return this.getAttribute('error') ?? ''; }
  set error(v: string) { v ? this.setAttribute('error', v) : this.removeAttribute('error'); }
  get clearable(): boolean { return this.getBool('clearable'); }
  set clearable(v: boolean) { this.setBool('clearable', v); }
  get loading(): boolean { return this.getBool('loading'); }
  set loading(v: boolean) { this.setBool('loading', v); }
  get open(): boolean { return this._op; }
  set open(v: boolean) { this._rendered ? this._so(Boolean(v)) : this.setBool('open', Boolean(v)); }

  override focus(options?: FocusOptions): void { this._in?.focus(options); }

  /** Clears the current selection and input text, emitting `pt-change`. */
  clear(): void {
    this._cd();
    const had = this._v !== '' || (this._in && this._in.value !== '');
    this._v = '';
    if (this._in) this._in.value = '';
    this._sc();
    this._sv();
    if (this._rendered) this._r('');
    if (had) this.emit('pt-change', { value: '', label: '', name: this.name });
  }

  checkValidity(): boolean { return this.disabled || ((!this.getBool('required') || this._v !== '') && !this.error); }
  reportValidity(): boolean { const ok = this.checkValidity(); if (!ok) { this._internals?.reportValidity?.(); this._in?.focus(); } return ok; }

  private _cd(): void {
    if (this._tm !== null) {
      clearTimeout(this._tm);
      this._tm = null;
    }
  }

  private _ev(on: boolean): void {
    const fn = on ? 'addEventListener' : 'removeEventListener';
    document[fn]('click', this._od);
    document[fn]('pt-lang-change', this._ol);
    window[fn]('resize', this._ps);
    window[fn]('scroll', this._ps, true);
  }

  private _ob(): void {
    if (this._pg || typeof MutationObserver === 'undefined') return;
    this._mo?.disconnect();
    this._mo = new MutationObserver(() => this._rd());
    this._mo.observe(this, { childList: true, subtree: true });
  }

  connectedCallback(): void {
    this.applyStyles('pt-combobox', CSS);
    if (!this._rendered) {
      this._rendered = true;
      const q = (sel: string) => this._shadow.querySelector(sel)!;
      this.initTemplate(
        `<div class="f" part="field"><label id="${this._id}-l" for="${this._id}" part="label"></label><div class="w" part="control"><input id="${this._id}" part="input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${this._id}-lb" autocomplete="off"><button type="button" class="clr" part="clear" hidden>×</button><span class="tog" part="toggle" aria-hidden="true"><span class="ch"></span></span><ul class="ls" id="${this._id}-lb" part="listbox" role="listbox" aria-labelledby="${this._id}-l" popover="manual" hidden></ul></div><p class="e" id="${this._id}-e" role="alert" hidden></p><span class="sr" role="status" aria-live="polite" aria-atomic="true"></span></div>`,
        '.f',
      );
      this._in = q('input') as HTMLInputElement;
      this._lb = q('.ls') as HTMLUListElement;
      this._cl = q('.clr') as HTMLButtonElement;
      this._tg = q('.tog') as HTMLSpanElement;
      this._sr = q('.sr') as HTMLSpanElement;
      this._in.onfocus = () => { if (!this.disabled) this._so(true); };
      this._in.onclick = () => { if (!this.disabled && !this._op) this._so(true); };
      this._in.oninput = () => this._ip();
      this._in.onkeydown = (e) => this._ky(e);
      this._in.onblur = () => this._bl();
      this._cl.onmousedown = (e) => e.preventDefault();
      this._cl.onclick = () => { this.clear(); this._in.focus(); };
      this._tg.onmousedown = (e) => {
        if (this.disabled) return;
        e.preventDefault();
        this._in.focus();
        this._so(!this._op);
      };
      this._lb.addEventListener('mousedown', (e) => {
        const li = (e.target as HTMLElement | null)?.closest<HTMLElement>('.o');
        if (!li || li.getAttribute('aria-disabled') === 'true') return;
        e.preventDefault();
        const opt = this._f[Number(li.dataset.i)];
        if (opt && !opt.dis) this._sl(opt);
      });
    }
    this._ob();
    this._ev(true);
    if (!this._pg) this._rd();
    if (!this._v && this.hasAttribute('value')) this.value = this.getAttribute('value') ?? '';
    this._s();
    if (this.getBool('open')) this._so(true);
  }

  disconnectedCallback(): void {
    this._cd();
    if (this._op) this._so(false);
    this._ev(false);
    this._mo?.disconnect();
  }

  attributeChangedCallback(name: string, _o: string | null, val: string | null): void {
    if (!this._rendered) return;
    if (name === 'value' && val !== null && val !== this._v) this.value = val;
    if (name === 'open' && (val !== null && val !== 'false') !== this._op) this._so(val !== null && val !== 'false');
    this._s();
    if (name === 'loading' || name === 'max-results') this._r(this._in.value);
  }

  formResetCallback(): void { this.value = this.getAttribute('value') ?? ''; this.removeAttribute('error'); }
  formDisabledCallback(d: boolean): void { this._fd = d; if (this._rendered) this._s(); }
  formStateRestoreCallback(s: string | File | FormData | null): void { if (typeof s === 'string') this.value = s; }

  private _rd(): void {
    if (this._pg) return;
    const raw: PtComboboxOption[] = Array.from(this.querySelectorAll('option')).map((o) => {
      const l = o.textContent?.trim() ?? '';
      return {
        value: o.getAttribute('value') ?? l,
        label: l,
        description: o.dataset.description || undefined,
        keywords: o.dataset.keywords || undefined,
        group: o.parentElement?.tagName === 'OPTGROUP' ? o.parentElement.getAttribute('label') ?? undefined : undefined,
        disabled: o.disabled || o.hasAttribute('disabled'),
      };
    });
    [this._o, this._m] = indexOpts(raw);
    this._r(this._op ? this._in.value : '');
  }

  private _ip(): void {
    if (!this._op) this._so(true);
    this._sc();
    const q = this._in.value;
    const d = Math.max(0, Number(this.getAttribute('debounce')) || 0);
    const run = () => {
      this._tm = null;
      this.emit('pt-search', { query: q, name: this.name });
      this._r(q);
    };
    this._cd();
    d > 0 ? (this._tm = setTimeout(run, d)) : run();
  }

  private _bl(): void {
    this._cd();
    this._so(false);
    const raw = this._in.value.trim();
    const fq = raw ? fold(raw) : '';
    const ok = fq ? this._o.find((o) => !o.dis && o.lk === fq) : undefined;
    const prev = this._v;
    this._v = ok ? ok.v : '';
    this._in.value = ok ? ok.l : '';
    this._sc();
    this._sv();
    if (this._v !== prev) this.emit('pt-change', { value: this._v, label: ok ? ok.l : '', name: this.name });
  }

  private _so(v: boolean): void {
    if (v && this.disabled) return;
    this._op = v;
    const lb = this._lb as HTMLUListElement & { showPopover?: () => void; hidePopover?: () => void };
    this._in.setAttribute('aria-expanded', String(v));
    v ? this._tg.setAttribute('data-open', '') : this._tg.removeAttribute('data-open');
    if (v) { lb.hidden = false; this._r(this._in.value); }
    else this._in.removeAttribute('aria-activedescendant');
    try { v ? lb.showPopover?.() : lb.hidePopover?.(); } catch {}
    v ? this._ps() : (lb.hidden = true);
  }

  private _sl(o: IdxOpt): void {
    this._cd();
    this._v = o.v;
    this._in.value = o.l;
    this._sc();
    this._sv();
    this._so(false);
    this.emit('pt-change', { value: o.v, label: o.l, name: this.name });
  }

  private _sa(next: number): void {
    if (this._i >= 0) this._e[this._i]?.classList.remove('a');
    this._i = next;
    const cur = this._e[next];
    if (cur) {
      cur.classList.add('a');
      this._in.setAttribute('aria-activedescendant', cur.id);
      cur.scrollIntoView?.({ block: 'nearest' });
    } else this._in.removeAttribute('aria-activedescendant');
  }

  private _st(dir: 1 | -1, jump = 1): void {
    const n = this._f.length;
    if (!n) return;
    let i = this._i < 0 ? (dir > 0 ? -1 : n) : this._i;
    for (let s = 0; s < jump; s++) {
      let t = 0;
      do { i = (i + dir + n) % n; } while (this._f[i].dis && ++t < n);
    }
    if (!this._f[i].dis) this._sa(i);
  }

  private _ky(e: KeyboardEvent): void {
    const k = e.key;
    if (k === 'Escape') {
      if (this._op) { e.stopPropagation(); this._so(false); }
      else if (this.clearable && (this._v || this._in.value)) { e.preventDefault(); this.clear(); }
    } else if (k === 'Tab') {
      this._so(false);
    } else if (k === 'ArrowDown' || k === 'ArrowUp') {
      e.preventDefault();
      if (!this._op) this._so(true);
      if (!(k === 'ArrowDown' && e.altKey)) this._st(k === 'ArrowDown' ? 1 : -1);
    } else if (this._op && (k === 'PageDown' || k === 'PageUp')) {
      e.preventDefault();
      this._st(k === 'PageDown' ? 1 : -1, 8);
    } else if (k === 'Enter' && this._op && this._f[this._i] && !this._f[this._i].dis) {
      e.preventDefault();
      this._sl(this._f[this._i]);
    }
  }

  private _r(query = ''): void {
    if (!this._lb) return;
    this._i = -1;
    this._in.removeAttribute('aria-activedescendant');
    const setMsg = (msg: string) => {
      this._f = [];
      this._e = [];
      this._lb.replaceChildren(makeLi('empty', msg));
      if (this._op) this._sr.textContent = msg;
    };
    if (this.loading) {
      this._lb.setAttribute('aria-busy', 'true');
      setMsg(this.t('combobox.loading', 'Loading…', 'Naglo-load…'));
      return;
    }
    this._lb.removeAttribute('aria-busy');
    const rawTrim = query.trim();
    const q = fold(rawTrim);
    const sel = this._m.get(this._v);
    const fq = sel && sel.lk === q ? '' : q;
    const cap = Math.max(1, +(this.getAttribute('max-results') ?? 50) || 50);
    const [filt, total] = filterOpts(this._o, fq, rawTrim, cap, this._fn);
    this._f = filt;
    this._e = [];
    if (!filt.length) {
      setMsg(this.t('combobox.empty', 'No matches', 'Walang nahanap'));
      return;
    }
    const frag = document.createDocumentFragment();
    let lastGrp = '';
    for (let i = 0; i < filt.length; i++) {
      const o = filt[i];
      if (o.g && o.g !== lastGrp) frag.append(makeLi('grp', (lastGrp = o.g)));
      const li = getPooled(this._p, i);
      li.id = `${this._id}-o-${i}`;
      li.dataset.i = String(i);
      li.className = 'o';
      li.setAttribute('aria-selected', String(o.v === this._v));
      o.dis ? li.setAttribute('aria-disabled', 'true') : li.removeAttribute('aria-disabled');
      const oc = li.firstElementChild as HTMLElement;
      setLabel(oc.firstElementChild as HTMLElement, o.l, o.lk, fq);
      const od = oc.lastElementChild as HTMLElement;
      od.textContent = o.d;
      od.hidden = !o.d;
      this._e.push(li);
      frag.append(li);
    }
    if (total > cap) {
      frag.append(makeLi('empty', this.isFilipino() ? `${cap} sa ${total} lang ang nakita. Mag-type pa.` : `Showing ${cap} of ${total}: keep typing`));
    }
    this._lb.replaceChildren(frag);
    if (this._op) this._sr.textContent = this.isFilipino() ? `${total} resulta` : `${total} ${total === 1 ? 'result' : 'results'}`;
  }

  private _sc(): void {
    if (this._cl) this._cl.hidden = !(this.clearable && !this.disabled && (this._v !== '' || this._in.value !== ''));
  }

  private _sv(): void {
    const dis = this.disabled;
    this._internals?.setFormValue(dis ? null : this._v);
    if (dis) { this._internals?.setValidity({}); return; }
    const e = this.error;
    if (e) this._internals?.setValidity({ customError: true }, e, this._in);
    else if (this.getBool('required') && !this._v) this._internals?.setValidity({ valueMissing: true }, this.t('combobox.required', 'Please select an option.', 'Pumili muna.'), this._in);
    else this._internals?.setValidity({});
  }

  private _s(): void {
    const s = this._shadow, req = this.getBool('required'), txt = this.getAttribute('label') ?? '', e = this.error, dis = this.disabled;
    const lbl = s.querySelector('label')!, err = s.querySelector<HTMLElement>('.e')!, w = s.querySelector('.w')!;
    lbl.textContent = txt;
    lbl.classList.toggle('req', req && !!txt);
    this._in.placeholder = this.getAttribute('placeholder') ?? '';
    this._in.disabled = dis;
    this._in.required = req;
    this._cl.setAttribute('aria-label', this.t('combobox.clear', 'Clear selection', 'Burahin'));
    err.textContent = e;
    err.hidden = !e;
    w.classList.toggle('inv', !!e);
    w.classList.toggle('dis', dis);
    this._in.setAttribute('aria-invalid', String(!!e));
    e ? this._in.setAttribute('aria-describedby', `${this._id}-e`) : this._in.removeAttribute('aria-describedby');
    this._sc();
    this._sv();
  }
}

defineComponent('pt-combobox', PtCombobox);
