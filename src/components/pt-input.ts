import { PintaElement, defineComponent, nextUid } from '../core/base';

const INPUT_ATTRS = ['name', 'type', 'placeholder', 'inputmode', 'autocomplete', 'maxlength', 'minlength', 'min', 'max', 'step', 'enterkeyhint', 'pattern'] as const;

const CSS = /*css*/ `
:host{display:block}
.field{display:flex;flex-direction:column;gap:var(--pt-space-1,4px)}
.top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
label{font:600 var(--pt-text-sm,.875rem)/1.3 var(--pt-font-sans);color:var(--pt-ink)}
.req{color:var(--pt-req,var(--pt-danger-fg));margin-inline-start:2px}
.count{font:500 var(--pt-text-xs,.75rem)/1 var(--pt-font-mono);font-variant-numeric:tabular-nums;color:var(--pt-ink-muted)}
.wrap{display:flex;align-items:stretch;overflow:hidden;min-height:var(--pt-touch-min,44px);background:var(--pt-surface-raised);border:var(--pt-border-width,1px) solid var(--pt-border);border-radius:var(--pt-radius-md,8px);transition:border-color var(--pt-dur-fast,120ms) var(--pt-ease),background-color var(--pt-dur-fast,120ms) var(--pt-ease)}
.wrap:hover:not(.dis){border-color:var(--pt-border-strong)}
.wrap:focus-within{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:var(--pt-focus-offset,2px);border-color:var(--pt-focus)}
.wrap.inv{border-color:var(--pt-danger-border);background:var(--pt-danger-bg);box-shadow:inset 0 0 0 1px var(--pt-danger-border)}
.wrap.dis{opacity:.6;cursor:not-allowed;background:var(--pt-surface-alt)}
.affix{display:inline-flex;align-items:center;padding:0 var(--pt-space-3,12px);background:var(--pt-surface);color:var(--pt-ink-muted);font:600 var(--pt-text-sm,.875rem)/1 var(--pt-font-mono);font-variant-numeric:tabular-nums;white-space:nowrap;user-select:none}
.wrap:focus-within .affix{color:var(--pt-ink);background:var(--pt-surface-alt)}
.pre{border-inline-end:1px solid var(--pt-border-subtle)}
.suf{border-inline-start:1px solid var(--pt-border-subtle)}
input{flex:1;min-width:0;width:100%;min-height:42px;padding:var(--pt-space-2,8px) var(--pt-space-3,12px);font:400 var(--pt-text-base,1rem)/1.4 var(--pt-font-sans);color:var(--pt-ink);background:transparent;border:0;outline:none}
input::placeholder{color:var(--pt-ink-muted);font-style:italic;opacity:1}
input:disabled{cursor:not-allowed}
.hint{margin:0;font-size:var(--pt-text-xs,.75rem);color:var(--pt-ink-muted)}
.err{display:flex;align-items:flex-start;gap:6px;margin:0;font-size:var(--pt-text-xs,.75rem);font-weight:600;color:var(--pt-danger-fg)}
.err:empty{height:0;overflow:hidden}
.err::before{content:"";width:6px;height:6px;margin-top:5px;flex-shrink:0;background:currentColor;transform:rotate(45deg)}
.err:empty::before{display:none}
@media (forced-colors:active){.wrap{border:2px solid FieldText;background:Field}.wrap:focus-within{outline:2px solid Highlight}input{color:FieldText}.affix{background:Canvas;color:CanvasText}}
`;

export class PtInput extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['label', 'value', 'hint', 'error', 'prefix', 'suffix', 'required', 'disabled', 'readonly', ...INPUT_ATTRS];

  private _id: string;
  private _label: HTMLLabelElement;
  private _lblText: HTMLSpanElement;
  private _req: HTMLSpanElement;
  private _count: HTMLSpanElement;
  private _wrap: HTMLDivElement;
  private _pre: HTMLSpanElement;
  private _suf: HTMLSpanElement;
  private _input: HTMLInputElement;
  private _hint: HTMLParagraphElement;
  private _err: HTMLParagraphElement;
  private _dirty = false;
  private _formDisabled = false;

  constructor() {
    super({ delegatesFocus: true });
    this.applyStyles('pt-input', CSS);
    const seed = nextUid('pt-in');
    this.initTemplate(
      `<div class="field" part="field">` +
        `<div class="top"><label part="label" for="${seed}"><span class="ltxt"></span><span class="req" aria-hidden="true" hidden>*</span></label><span class="count" id="${seed}-c" part="count" hidden></span></div>` +
        `<div class="wrap" part="control">` +
        `<span class="affix pre" part="prefix" hidden></span>` +
        `<input part="input" id="${seed}">` +
        `<span class="affix suf" part="suffix" hidden></span>` +
        `</div>` +
        `<p part="hint" class="hint" id="${seed}-h" hidden></p>` +
        `<p part="error" class="err" id="${seed}-e" role="alert"></p>` +
        `</div>`,
      '.field',
    );
    this._label = this._shadow.querySelector('label')!;
    this._lblText = this._shadow.querySelector('.ltxt')!;
    this._req = this._shadow.querySelector('.req')!;
    this._count = this._shadow.querySelector('.count')!;
    this._wrap = this._shadow.querySelector('.wrap')!;
    this._pre = this._shadow.querySelector('.pre')!;
    this._suf = this._shadow.querySelector('.suf')!;
    this._input = this._shadow.querySelector('input')!;
    this._hint = this._shadow.querySelector('.hint')!;
    this._err = this._shadow.querySelector('.err')!;
    this._id = this._input.id || seed;

    this._input.addEventListener('input', this._onInput);
    this._input.addEventListener('change', this._onChange);
  }

  connectedCallback(): void {
    if (!this._dirty && this.hasAttribute('value')) {
      this._input.value = this.getAttribute('value') ?? '';
    }
    this._sync();
  }

  attributeChangedCallback(name: string, _oldVal: string | null, newVal: string | null): void {
    if (name === 'value' && !this._dirty && this._input.value !== (newVal ?? '')) {
      this._input.value = newVal ?? '';
    }
    if (this._rendered) this._sync();
  }

  get value(): string {
    return this._input.value;
  }
  set value(v: string) {
    this._dirty = true;
    this._input.value = v;
    this._updateCount();
    this._syncValidity();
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

  get error(): string {
    return this.getAttribute('error') ?? '';
  }
  set error(v: string) {
    if (v) this.setAttribute('error', v);
    else this.removeAttribute('error');
  }

  get validity(): ValidityState {
    return this._input.validity;
  }

  override focus(options?: FocusOptions): void {
    this._input.focus(options);
  }

  formResetCallback(): void {
    this._dirty = false;
    this._input.value = this.getAttribute('value') ?? '';
    this.removeAttribute('error');
    this._sync();
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    if (this._rendered) this._sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  checkValidity(): boolean {
    return this.disabled || (this._input.checkValidity() && !this.getAttribute('error'));
  }

  reportValidity(): boolean {
    if (this.disabled) return true;
    if (this.getAttribute('error')) {
      this._internals?.reportValidity?.();
      this._input.focus();
      return false;
    }
    return this._input.reportValidity();
  }

  private _updateCount(): void {
    const max = this.getAttribute('maxlength');
    this._count.hidden = !max;
    if (max) this._count.textContent = `${this._input.value.length}/${max}`;
  }

  private _onInput = (): void => {
    this._dirty = true;
    this._updateCount();
    this._syncValidity();
    this.emit('pt-input', { value: this._input.value, name: this.name });
  };

  private _onChange = (): void => {
    this._dirty = true;
    this._updateCount();
    this._syncValidity();
    this.emit('pt-change', { value: this._input.value, name: this.name });
  };

  private _syncValidity(): void {
    this._internals?.setFormValue(this.disabled ? null : this._input.value);
    if (!this.isConnected) return;
    if (this.disabled) {
      this._internals?.setValidity({});
      return;
    }
    const customErr = this.getAttribute('error');
    if (customErr) {
      this._internals?.setValidity({ customError: true }, customErr, this._input);
    } else if (this._input.validity && !this._input.validity.valid) {
      const m = this.t('input.required', 'Required.', 'Punan ito.');
      this._internals?.setValidity(this._input.validity, this._input.validity.valueMissing && (this.isFilipino() || m !== 'Required.') ? m : this._input.validationMessage || m, this._input);
    } else {
      this._internals?.setValidity({});
    }
  }

  private _sync(): void {
    this._rendered = true;
    this._label.htmlFor = this._id;
    const required = this.getBool('required');
    this._lblText.textContent = this.getAttribute('label') ?? '';
    this._req.hidden = !required;

    const prefix = this.getAttribute('prefix') ?? '';
    const suffix = this.getAttribute('suffix') ?? '';
    this._pre.textContent = prefix;
    this._pre.hidden = !prefix;
    this._suf.textContent = suffix;
    this._suf.hidden = !suffix;

    for (const attr of INPUT_ATTRS) {
      const val = this.getAttribute(attr);
      if (val !== null) this._input.setAttribute(attr, val);
      else if (attr === 'type') this._input.setAttribute('type', 'text');
      else this._input.removeAttribute(attr);
    }

    const disabled = this.disabled;
    this._input.required = required;
    if (required) this._input.setAttribute('aria-required', 'true');
    else this._input.removeAttribute('aria-required');
    this._input.disabled = disabled;
    this._input.readOnly = this.getBool('readonly');
    this._wrap.classList.toggle('dis', disabled);

    const hint = this.getAttribute('hint') ?? '';
    const err = this.getAttribute('error') ?? '';
    const max = this.getAttribute('maxlength');
    this._hint.textContent = hint;
    this._hint.hidden = !hint;
    this._err.textContent = err;
    this._wrap.classList.toggle('inv', Boolean(err));

    const desc: string[] = [];
    if (hint) desc.push(this._hint.id);
    if (err) desc.push(this._err.id);
    if (max) desc.push(this._count.id);
    if (desc.length) this._input.setAttribute('aria-describedby', desc.join(' '));
    else this._input.removeAttribute('aria-describedby');

    if (err) {
      this._input.setAttribute('aria-invalid', 'true');
      this._input.setAttribute('aria-errormessage', this._err.id);
    } else {
      this._input.removeAttribute('aria-invalid');
      this._input.removeAttribute('aria-errormessage');
    }

    this._updateCount();
    this._syncValidity();
  }
}

defineComponent('pt-input', PtInput);
