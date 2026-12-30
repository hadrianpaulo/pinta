import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-sans)}
.field{display:flex;flex-direction:column;gap:6px}
.lbl{font:600 var(--pt-text-sm,.875rem)/1.3 var(--pt-font-sans);color:var(--pt-ink)}
.row{display:flex;flex-wrap:wrap;gap:clamp(4px,1.5vw,8px)}
.cell{flex:1 1 0;max-width:44px;min-width:38px;width:44px;height:48px;text-align:center;border:var(--pt-border-width,1px) solid var(--pt-border);border-radius:var(--pt-radius-md,8px);background:var(--pt-surface-raised);color:var(--pt-ink);font:700 var(--pt-text-lg,1.125rem)/1 var(--pt-font-mono);font-variant-numeric:tabular-nums}
.cell:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:1px;border-color:var(--pt-focus)}
.row.inv .cell{border-color:var(--pt-danger-border);background:var(--pt-danger-bg)}
.cell:disabled{opacity:.56;cursor:not-allowed}
.hint{margin:0;font-size:var(--pt-text-xs,.75rem);color:var(--pt-ink-muted)}
.err{margin:0;font-size:var(--pt-text-xs,.75rem);font-weight:600;color:var(--pt-danger-fg)}
[hidden]{display:none!important}
@media (forced-colors:active){.cell{border:2px solid FieldText}}
`;

/**
 * Form-associated SMS OTP verification input (`<pt-otp-input>`).
 * Supports numeric auto-advance, backspace navigation, and full-code paste.
 */
export class PtOtpInput extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['length', 'label', 'name', 'value', 'hint', 'error', 'disabled', 'required', 'lang'];

  private _id = nextUid('pt-otp');
  private _digits: string[] = [];
  private _formDisabled = false;
  private _onLang = () => { if (this._rendered) this._sync(); };

  constructor() {
    super({ delegatesFocus: true });
  }

  get length(): number {
    return Math.max(4, Math.min(8, Number.parseInt(this.getAttribute('length') ?? '6', 10) || 6));
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }
  set name(v: string) {
    if (v) this.setAttribute('name', v);
    else this.removeAttribute('name');
  }

  get value(): string {
    return this._digits.join('');
  }
  set value(v: string) {
    const clean = String(v ?? '').replace(/\D/g, '').slice(0, this.length);
    this._digits = Array.from({ length: this.length }, (_, i) => clean[i] ?? '');
    this._syncCells();
    const dis = this.getBool('disabled') || this._formDisabled;
    this._internals?.setFormValue(dis ? null : this.value);
    this._syncValidity();
  }

  checkValidity(): boolean {
    return this.getBool('disabled') || this._formDisabled || ((!this.getBool('required') || this.value.length === this.length) && !this.error);
  }

  reportValidity(): boolean {
    const ok = this.checkValidity();
    if (!ok) {
      this._internals?.reportValidity?.();
      this._cells()[0]?.focus();
    }
    return ok;
  }

  get error(): string {
    return this.getAttribute('error') ?? '';
  }
  set error(v: string) {
    if (v) this.setAttribute('error', v);
    else this.removeAttribute('error');
  }

  connectedCallback(): void {
    this.applyStyles('pt-otp-input', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<div class="field" part="field"><span class="lbl" id="${this._id}-l" part="label"></span><div class="row" part="group" role="group" aria-labelledby="${this._id}-l"></div><p class="hint" id="${this._id}-h" hidden></p><p class="err" id="${this._id}-e" role="alert" hidden></p></div>`,
        '.field',
      );
      const init = (this.getAttribute('value') ?? '').replace(/\D/g, '');
      this._digits = Array.from({ length: this.length }, (_, i) => init[i] ?? '');
    }
    document.addEventListener('pt-lang-change', this._onLang);
    this._buildCells();
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  attributeChangedCallback(name: string, _o: string | null, val: string | null): void {
    if (!this._rendered) return;
    if (name === 'length') {
      const cur = this.value;
      this._digits = Array.from({ length: this.length }, (_, i) => cur[i] ?? '');
      this._buildCells();
    } else if (name === 'value') {
      this.value = val ?? '';
    }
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

  private _cells(): HTMLInputElement[] {
    return Array.from(this._shadow.querySelectorAll<HTMLInputElement>('.cell'));
  }

  private _buildCells(): void {
    const row = this._shadow.querySelector('.row');
    if (!row) return;
    const len = this.length;
    if (row.children.length === len) return;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < len; i += 1) {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.inputMode = 'numeric';
      inp.maxLength = i === 0 ? len : 1;
      inp.className = 'cell';
      inp.setAttribute('part', 'cell');
      if (i === 0) inp.autocomplete = 'one-time-code';
      inp.addEventListener('input', () => {
        const digits = inp.value.replace(/\D/g, '');
        if (digits.length > 1) {
          for (let j = 0; j < digits.length && i + j < this.length; j += 1) {
            this._digits[i + j] = digits[j];
          }
          this._syncCells();
          this._commit();
          this._cells()[Math.min(this.length - 1, i + digits.length)]?.focus();
          return;
        }
        const d = digits.slice(-1);
        inp.value = d;
        this._digits[i] = d;
        this._commit();
        if (d && i + 1 < this.length) this._cells()[i + 1]?.focus();
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !inp.value && i > 0) {
          e.preventDefault();
          this._digits[i - 1] = '';
          this._syncCells();
          this._commit();
          this._cells()[i - 1]?.focus();
        } else if (e.key === 'ArrowLeft' && i > 0) {
          e.preventDefault();
          this._cells()[i - 1]?.focus();
        } else if (e.key === 'ArrowRight' && i + 1 < this.length) {
          e.preventDefault();
          this._cells()[i + 1]?.focus();
        }
      });
      inp.addEventListener('paste', (e) => {
        const text = e.clipboardData?.getData('text') ?? '';
        const digits = text.replace(/\D/g, '');
        if (!digits) return;
        e.preventDefault();
        for (let j = 0; j < digits.length && i + j < this.length; j += 1) {
          this._digits[i + j] = digits[j];
        }
        this._syncCells();
        this._commit();
        this._cells()[Math.min(this.length - 1, i + digits.length)]?.focus();
      });
      frag.append(inp);
    }
    row.replaceChildren(frag);
  }

  private _commit(): void {
    const val = this.value;
    const dis = this.getBool('disabled') || this._formDisabled;
    this._internals?.setFormValue(dis ? null : val);
    this._syncValidity();
    this.emit('pt-input', { value: val, name: this.getAttribute('name') ?? '' });
    if (val.length === this.length) {
      this.emit('pt-complete', { value: val, name: this.getAttribute('name') ?? '' });
    }
  }

  private _syncValidity(): void {
    if (this.getBool('disabled') || this._formDisabled) {
      this._internals?.setValidity({});
      return;
    }
    const err = this.getAttribute('error') ?? '';
    const first = this._cells()[0];
    if (err) {
      this._internals?.setValidity({ customError: true }, err, first);
    } else if (this.getBool('required') && this.value.length < this.length) {
      this._internals?.setValidity({ valueMissing: true }, this.t('otp.required', 'Please complete the code.', 'Kumpletuhin ang code.'), first);
    } else {
      this._internals?.setValidity({});
    }
  }

  private _syncCells(): void {
    const cells = this._cells();
    const dis = this.getBool('disabled') || this._formDisabled;
    const req = this.getBool('required');
    const err = Boolean(this.getAttribute('error'));
    const fil = this.isFilipino();
    cells.forEach((c, i) => {
      c.value = this._digits[i] ?? '';
      c.disabled = dis;
      c.required = req;
      if (req) c.setAttribute('aria-required', 'true');
      else c.removeAttribute('aria-required');
      c.setAttribute('aria-invalid', err ? 'true' : 'false');
      c.setAttribute('aria-label', fil ? `Digit ${i + 1} ng ${cells.length}` : `Digit ${i + 1} of ${cells.length}`);
    });
  }

  private _sync(): void {
    const lbl = this._shadow.querySelector<HTMLElement>('.lbl');
    const row = this._shadow.querySelector('.row');
    const hint = this._shadow.querySelector<HTMLElement>('.hint');
    const err = this._shadow.querySelector<HTMLElement>('.err');
    if (!lbl || !row || !hint || !err) return;
    lbl.textContent = this.getAttribute('label') ?? this.t('otp.label', 'Verification code', 'OTP code');
    const h = this.getAttribute('hint') ?? '';
    const e = this.getAttribute('error') ?? '';
    hint.textContent = h;
    hint.hidden = !h;
    err.textContent = e;
    err.hidden = !e;
    row.classList.toggle('inv', Boolean(e));
    const desc = [h ? `${this._id}-h` : '', e ? `${this._id}-e` : ''].filter(Boolean).join(' ');
    if (desc) row.setAttribute('aria-describedby', desc);
    else row.removeAttribute('aria-describedby');
    this._syncCells();
    const dis = this.getBool('disabled') || this._formDisabled;
    this._internals?.setFormValue(dis ? null : this.value);
    this._syncValidity();
  }
}

defineComponent('pt-otp-input', PtOtpInput);
