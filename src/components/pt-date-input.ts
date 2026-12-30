import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-sans)}
.field{display:flex;flex-direction:column;gap:4px}
label{font:600 var(--pt-text-sm,.875rem)/1.3 var(--pt-font-sans);color:var(--pt-ink)}
.req{color:var(--pt-req,var(--pt-danger-fg));margin-inline-start:2px}
.wrap{display:flex;align-items:center;min-height:var(--pt-touch-min,44px);background:var(--pt-surface-raised);border:var(--pt-border-width,1px) solid var(--pt-border);border-radius:var(--pt-radius-md,8px)}
.wrap:focus-within{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:1px;border-color:var(--pt-focus)}
.wrap.inv{border-color:var(--pt-danger-border);background:var(--pt-danger-bg)}
input{flex:1;min-width:0;width:100%;min-height:calc(var(--pt-touch-min,44px) - 2px);padding:8px 12px;border:0;background:transparent;color:var(--pt-ink);font:400 var(--pt-text-base,1rem)/1.4 var(--pt-font-sans);font-variant-numeric:tabular-nums;outline:none}
input:disabled{opacity:.56;cursor:not-allowed}
.hint{margin:0;font-size:var(--pt-text-xs,.75rem);color:var(--pt-ink-muted)}
.err{margin:0;font-size:var(--pt-text-xs,.75rem);font-weight:600;color:var(--pt-danger-fg)}
[hidden]{display:none!important}
@media (forced-colors:active){.wrap{border:2px solid FieldText}}
`;

/**
 * Form-associated native date input (`<pt-date-input>`).
 * Uses the OS mobile calendar picker with Pinta surfaces, min/max bounds, and live validity sync.
 */
export class PtDateInput extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['label', 'name', 'value', 'min', 'max', 'hint', 'error', 'required', 'readonly', 'disabled', 'lang'];

  private _id = nextUid('pt-dt');
  private _inp: HTMLInputElement | null = null;
  private _value = '';
  private _formDisabled = false;
  private _onLang = () => { if (this._rendered) this._syncValidity(); };

  constructor() {
    super({ delegatesFocus: true });
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }
  set name(v: string) {
    if (v) this.setAttribute('name', v);
    else this.removeAttribute('name');
  }

  get value(): string {
    return this._inp ? this._inp.value : this._value;
  }
  set value(v: string) {
    this._value = String(v ?? '');
    if (this._inp) this._inp.value = this._value;
    this._syncValidity();
  }

  get error(): string {
    return this.getAttribute('error') ?? '';
  }
  set error(v: string) {
    if (v) this.setAttribute('error', v);
    else this.removeAttribute('error');
  }

  get disabled(): boolean {
    return this.getBool('disabled') || this._formDisabled;
  }
  set disabled(v: boolean) {
    this.setBool('disabled', v);
  }

  checkValidity(): boolean {
    return this.disabled || ((this._inp ? this._inp.checkValidity() : true) && !this.error);
  }

  reportValidity(): boolean {
    if (this.disabled) return true;
    if (this.error) {
      this._internals?.reportValidity?.();
      this._inp?.focus();
      return false;
    }
    return this._inp ? this._inp.reportValidity() : true;
  }

  connectedCallback(): void {
    this.applyStyles('pt-date-input', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<div class="field" part="field"><label for="${this._id}" part="label"><span class="ltxt"></span><span class="req" aria-hidden="true" hidden>*</span></label><div class="wrap" part="control"><input id="${this._id}" part="input" type="date"></div><p class="hint" id="${this._id}-h" hidden></p><p class="err" id="${this._id}-e" role="alert" hidden></p></div>`,
        '.field',
      );
      this._inp = this._shadow.querySelector('input');
      this._value = this.getAttribute('value') ?? '';
      this._inp?.addEventListener('input', () => {
        if (!this._inp) return;
        this._value = this._inp.value;
        this._syncValidity();
        this.emit('pt-input', { value: this._value, name: this.name });
      });
      this._inp?.addEventListener('change', () => {
        if (!this._inp) return;
        this._value = this._inp.value;
        this._syncValidity();
        this.emit('pt-change', { value: this._value, name: this.name });
      });
    } else {
      this._inp = this._shadow.querySelector('input');
    }
    document.addEventListener('pt-lang-change', this._onLang);
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  attributeChangedCallback(name: string, _o: string | null, val: string | null): void {
    if (name === 'value' && val !== null) this._value = val;
    if (this._rendered) this._sync();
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

  private _syncValidity(): void {
    const inp = this._inp;
    const dis = this.getBool('disabled') || this._formDisabled;
    this._internals?.setFormValue(dis ? null : this._value);
    if (dis) {
      this._internals?.setValidity({});
      return;
    }
    const e = this.getAttribute('error') ?? '';
    if (e) {
      this._internals?.setValidity({ customError: true }, e, inp ?? undefined);
    } else if (this.getBool('required') && !this._value) {
      this._internals?.setValidity({ valueMissing: true }, this.t('date.required', 'Please choose a date.', 'Pumili ng petsa.'), inp ?? undefined);
    } else if (inp?.validity && !inp.validity.valid) {
      const msg = this.t('date.invalid', 'Invalid date.', 'Hindi tama ang petsa.');
      const useCustom = this.isFilipino() || msg !== 'Invalid date.';
      this._internals?.setValidity(inp.validity, useCustom ? msg : inp.validationMessage || msg, inp);
    } else {
      this._internals?.setValidity({});
    }
  }

  private _sync(): void {
    const ltxt = this._shadow.querySelector<HTMLElement>('.ltxt');
    const req = this._shadow.querySelector<HTMLElement>('.req');
    const wrap = this._shadow.querySelector('.wrap');
    const hint = this._shadow.querySelector<HTMLElement>('.hint');
    const err = this._shadow.querySelector<HTMLElement>('.err');
    const inp = this._inp;
    if (!ltxt || !req || !wrap || !hint || !err || !inp) return;
    ltxt.textContent = this.getAttribute('label') ?? '';
    req.hidden = !this.getBool('required');
    inp.value = this._value;
    inp.required = this.getBool('required');
    inp.readOnly = this.getBool('readonly');
    inp.disabled = this.getBool('disabled') || this._formDisabled;
    for (const a of ['name', 'min', 'max'] as const) {
      const v = this.getAttribute(a);
      if (v === null) inp.removeAttribute(a);
      else inp.setAttribute(a, v);
    }
    const h = this.getAttribute('hint') ?? '';
    const e = this.getAttribute('error') ?? '';
    hint.textContent = h;
    hint.hidden = !h;
    err.textContent = e;
    err.hidden = !e;
    wrap.classList.toggle('inv', Boolean(e));
    inp.setAttribute('aria-invalid', e ? 'true' : 'false');
    const desc = [h ? `${this._id}-h` : '', e ? `${this._id}-e` : ''].filter(Boolean).join(' ');
    if (desc) inp.setAttribute('aria-describedby', desc);
    else inp.removeAttribute('aria-describedby');
    this._syncValidity();
  }
}

defineComponent('pt-date-input', PtDateInput);
