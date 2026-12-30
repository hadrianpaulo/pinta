import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-sans)}
.field{display:flex;flex-direction:column;gap:6px}
.label{font-size:var(--pt-text-sm,.875rem);font-weight:600;color:var(--pt-ink)}
.req{color:var(--pt-req,var(--pt-danger-fg));margin-left:2px}
.wrap{display:flex;background:var(--pt-surface-raised);border:var(--pt-border-width,1px) solid var(--pt-border);border-radius:var(--pt-radius-sm,4px);overflow:hidden}
.wrap:focus-within{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:1px;border-color:var(--pt-focus)}
.wrap.invalid{border-color:var(--pt-danger-border);box-shadow:inset 0 0 0 1px var(--pt-danger-border)}
textarea{flex:1;min-width:0;width:100%;min-height:var(--pt-touch-min,44px);border:0;background:transparent;color:var(--pt-ink);font:400 var(--pt-text-base,1rem)/1.45 var(--pt-font-sans);padding:10px 12px;resize:vertical}
textarea::placeholder{color:var(--pt-ink-muted)}
textarea:focus{outline:none}
.field.disabled .wrap{opacity:.56;cursor:not-allowed}
.field.disabled textarea{cursor:not-allowed}
.meta{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--pt-space-2,8px);font-size:var(--pt-text-xs,.75rem)}
.msgs{display:flex;flex-direction:column;gap:2px;min-width:0}
.hint{color:var(--pt-ink-muted)}
.err{color:var(--pt-danger-fg);font-weight:600}
.count{color:var(--pt-ink-muted);font-variant-numeric:tabular-nums;white-space:nowrap}
[hidden]{display:none!important}
@media (forced-colors:active){.wrap{border-color:FieldText}.wrap.invalid{border-color:Highlight}}
`;

const ATTRS = ['name', 'placeholder', 'rows', 'minlength', 'maxlength', 'required', 'readonly', 'disabled'] as const;

/**
 * Form-associated multiline input (`<pt-textarea>`).
 * Matches `<pt-input>` accessibility with tabular character count and persistent error alerts.
 */
export class PtTextarea extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['label', 'value', 'hint', 'error', 'auto-grow', ...ATTRS];

  private _ta: HTMLTextAreaElement | null = null;
  private _id = nextUid('pt-ta');
  private _value = '';
  private _defaultValue = '';
  private _dirty = false;
  private _formDisabled = false;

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

  get disabled(): boolean {
    return this.getBool('disabled') || this._formDisabled;
  }

  set disabled(v: boolean) {
    this.setBool('disabled', v);
  }

  get value(): string {
    return this._ta ? this._ta.value : this._value;
  }

  set value(v: string) {
    this._value = String(v ?? '');
    this._dirty = true;
    if (this._ta && this._ta.value !== this._value) this._ta.value = this._value;
    this._internals?.setFormValue(this.disabled ? null : this._value);
    this._syncValidity();
    this._syncMeta();
  }

  get error(): string {
    return this.getAttribute('error') ?? '';
  }

  set error(v: string) {
    if (v) this.setAttribute('error', v);
    else this.removeAttribute('error');
  }

  get validity(): ValidityState | null {
    return this._ta?.validity ?? null;
  }

  checkValidity(): boolean {
    return this.disabled || ((this._ta ? this._ta.checkValidity() : true) && !this.error);
  }

  reportValidity(): boolean {
    if (this.disabled) return true;
    this._syncValidity();
    if (this.error) {
      this._internals?.reportValidity?.();
      this._ta?.focus();
      return false;
    }
    return this._ta ? this._ta.reportValidity() : true;
  }

  connectedCallback(): void {
    this.applyStyles('pt-textarea', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<div class="field"><label class="label" part="label" for="${this._id}"><span class="ltxt"></span><span class="req" aria-hidden="true" hidden>*</span></label><div class="wrap" part="control"><textarea id="${this._id}" part="textarea" rows="3"></textarea></div><div class="meta"><div class="msgs"><span class="hint" id="${this._id}-h" hidden></span><span class="err" id="${this._id}-e" role="alert" aria-live="polite" hidden></span></div><span class="count" id="${this._id}-c" hidden></span></div></div>`,
        '.field',
      );
      this._ta = this._shadow.querySelector('textarea');
      this._defaultValue = this.getAttribute('value') ?? '';
      if (!this._dirty && this._defaultValue) this._value = this._defaultValue;
      this._ta?.addEventListener('input', () => {
        if (!this._ta) return;
        this._value = this._ta.value;
        this._dirty = true;
        this._grow();
        this._internals?.setFormValue(this.disabled ? null : this._value);
        this._syncValidity();
        this._syncMeta();
        this.emit('pt-input', { value: this._value, name: this.name });
      });
      this._ta?.addEventListener('change', () => {
        if (!this._ta) return;
        this._value = this._ta.value;
        this._internals?.setFormValue(this.disabled ? null : this._value);
        this._syncValidity();
        this.emit('pt-change', { value: this._value, name: this.name });
      });
    } else {
      this._ta = this._shadow.querySelector('textarea');
    }
    this._sync();
  }

  attributeChangedCallback(name: string, _old: string | null, val: string | null): void {
    if (name === 'value') {
      const next = val ?? '';
      this._defaultValue = next;
      if (!this._dirty) {
        this._value = next;
        if (this._ta && this._ta.value !== next) this._ta.value = next;
        this._internals?.setFormValue(this._value);
      }
    }
    if (this._rendered) this._sync();
  }

  formResetCallback(): void {
    this._dirty = false;
    this._value = this._defaultValue;
    this.removeAttribute('error');
    if (this._ta) this._ta.value = this._defaultValue;
    this._internals?.setFormValue(this.disabled ? null : this._defaultValue);
    this._syncValidity();
    this._syncMeta();
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    if (this._rendered) this._sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  private _grow(): void {
    if (!this._ta || !this.getBool('auto-grow')) return;
    this._ta.style.height = 'auto';
    this._ta.style.height = `${Math.max(44, this._ta.scrollHeight)}px`;
  }

  private _syncValidity(): void {
    if (this.disabled) {
      this._internals?.setValidity({});
      return;
    }
    if (!this._ta) return;
    const err = this.getAttribute('error') ?? '';
    if (err) {
      this._internals?.setValidity({ customError: true }, err, this._ta);
    } else if (!this._ta.validity.valid) {
      const m = this.t('textarea.invalid', 'Invalid value.', 'Hindi tama ang nakalagay.');
      this._internals?.setValidity(
        { valueMissing: this._ta.validity.valueMissing, tooShort: this._ta.validity.tooShort, tooLong: this._ta.validity.tooLong },
        this.isFilipino() || m !== 'Invalid value.' ? m : this._ta.validationMessage || m,
        this._ta,
      );
    } else {
      this._internals?.setValidity({});
    }
  }

  private _syncMeta(): void {
    const cnt = this._shadow.querySelector<HTMLElement>('.count');
    const max = this.getAttribute('maxlength');
    if (!cnt) return;
    if (max) {
      cnt.hidden = false;
      cnt.textContent = `${this.value.length}/${max}`;
    } else {
      cnt.hidden = true;
    }
  }

  private _sync(): void {
    const field = this._shadow.querySelector('.field');
    const ltxt = this._shadow.querySelector<HTMLElement>('.ltxt');
    const req = this._shadow.querySelector<HTMLElement>('.req');
    const wrap = this._shadow.querySelector('.wrap');
    const hint = this._shadow.querySelector<HTMLElement>('.hint');
    const err = this._shadow.querySelector<HTMLElement>('.err');
    const ta = this._ta;
    if (!field || !ltxt || !req || !wrap || !hint || !err || !ta) return;

    ltxt.textContent = this.getAttribute('label') ?? '';
    req.hidden = !this.getBool('required');

    for (const a of ATTRS) {
      if (a === 'disabled') continue;
      const v = this.getAttribute(a);
      if (v === null) ta.removeAttribute(a);
      else ta.setAttribute(a, v);
    }
    const isDisabled = this.disabled;
    ta.disabled = isDisabled;
    field.classList.toggle('disabled', isDisabled);

    if (ta.value !== this._value) ta.value = this._value;
    this._internals?.setFormValue(isDisabled ? null : this._value);

    const hText = this.getAttribute('hint') ?? '';
    const eText = this.getAttribute('error') ?? '';
    hint.textContent = hText;
    hint.hidden = !hText;
    err.textContent = eText;
    err.hidden = !eText;
    wrap.classList.toggle('invalid', Boolean(eText));
    ta.setAttribute('aria-invalid', eText ? 'true' : 'false');

    const desc: string[] = [];
    if (hText) desc.push(`${this._id}-h`);
    if (eText) desc.push(`${this._id}-e`);
    if (this.getAttribute('maxlength')) desc.push(`${this._id}-c`);
    if (desc.length) ta.setAttribute('aria-describedby', desc.join(' '));
    else ta.removeAttribute('aria-describedby');
    if (eText) ta.setAttribute('aria-errormessage', `${this._id}-e`);
    else ta.removeAttribute('aria-errormessage');

    this._grow();
    this._syncValidity();
    this._syncMeta();
  }
}

defineComponent('pt-textarea', PtTextarea);
