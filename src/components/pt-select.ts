import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block}
.field{display:flex;flex-direction:column;gap:var(--pt-space-1,4px)}
label{font:600 var(--pt-text-sm,.875rem)/1.3 var(--pt-font-sans);color:var(--pt-ink)}
.req{color:var(--pt-req,var(--pt-danger-fg));margin-inline-start:2px}
.wrap{
  position:relative;display:flex;align-items:center;
  min-height:var(--pt-touch-min,44px);
  background:var(--pt-surface-raised);
  border:var(--pt-border-width,1px) solid var(--pt-border);
  border-radius:var(--pt-radius-md,8px);
  transition-property:border-color,background-color,box-shadow;
  transition-duration:var(--pt-dur-fast,120ms);
  transition-timing-function:var(--pt-ease);
}
.wrap:hover:not(.dis){border-color:var(--pt-border-strong)}
.wrap:focus-within{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:var(--pt-focus-offset,2px);border-color:var(--pt-focus)}
.wrap.inv{border-color:var(--pt-danger-border);background:var(--pt-danger-bg);box-shadow:inset 0 0 0 1px var(--pt-danger-border)}
.wrap.dis{opacity:.6;cursor:not-allowed;background:var(--pt-surface-alt)}
select{
  appearance:none;-webkit-appearance:none;width:100%;
  min-height:calc(var(--pt-touch-min,44px) - 2px);
  padding-block:var(--pt-space-2,8px);
  padding-inline:var(--pt-space-3,12px) var(--pt-space-8,32px);
  font:400 var(--pt-text-base,1rem)/1.4 var(--pt-font-sans);
  color:var(--pt-ink);background:transparent;border:0;outline:none;cursor:pointer;
}
select:disabled{cursor:not-allowed}
.chev{
  position:absolute;inset-inline-end:14px;width:8px;height:8px;pointer-events:none;
  border-right:2px solid var(--pt-ink-muted);border-bottom:2px solid var(--pt-ink-muted);
  transform:translateY(-2px) rotate(45deg);
}
.wrap:focus-within .chev{border-color:var(--pt-ink)}
.hint{margin:0;font-size:var(--pt-text-xs,.75rem);color:var(--pt-ink-muted)}
.err{display:flex;align-items:flex-start;gap:6px;margin:0;font-size:var(--pt-text-xs,.75rem);font-weight:600;color:var(--pt-danger-fg)}
.err:empty{height:0;overflow:hidden}
.err::before{content:"";width:6px;height:6px;margin-top:5px;flex-shrink:0;background:currentColor;transform:rotate(45deg)}
.err:empty::before{display:none}
@media (forced-colors:active){.wrap{border:2px solid FieldText;background:Field}.wrap:focus-within{outline:2px solid Highlight}select{color:FieldText}.chev{border-color:FieldText}}
`;

export class PtSelect extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['label', 'name', 'value', 'placeholder', 'hint', 'error', 'required', 'disabled'];

  private _id: string;
  private _label: HTMLLabelElement;
  private _lblText: HTMLSpanElement;
  private _req: HTMLSpanElement;
  private _wrap: HTMLDivElement;
  private _select: HTMLSelectElement;
  private _hint: HTMLParagraphElement;
  private _err: HTMLParagraphElement;
  private _dirty = false;
  private _formDisabled = false;
  private _observer: MutationObserver | null = null;

  constructor() {
    super({ delegatesFocus: true });
    this.applyStyles('pt-select', CSS);
    const seed = nextUid('pt-sel');
    this.initTemplate(
      `<div class="field" part="field">` +
        `<label part="label" for="${seed}"><span class="ltxt"></span><span class="req" aria-hidden="true" hidden>*</span></label>` +
        `<div class="wrap" part="control"><select part="select" id="${seed}"></select><span class="chev" aria-hidden="true"></span></div>` +
        `<p part="hint" class="hint" id="${seed}-h" hidden></p>` +
        `<p part="error" class="err" id="${seed}-e" role="alert"></p>` +
        `<slot hidden></slot></div>`,
      '.field',
    );
    this._label = this._shadow.querySelector('label')!;
    this._lblText = this._shadow.querySelector('.ltxt')!;
    this._req = this._shadow.querySelector('.req')!;
    this._wrap = this._shadow.querySelector('.wrap')!;
    this._select = this._shadow.querySelector('select')!;
    this._hint = this._shadow.querySelector('.hint')!;
    this._err = this._shadow.querySelector('.err')!;
    this._id = this._select.id || seed;

    this._select.addEventListener('change', this._onChange);
    this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._syncOptions());
  }

  connectedCallback(): void {
    this._syncOptions();
    this._sync();
    if (typeof MutationObserver !== 'undefined' && !this._observer) {
      this._observer = new MutationObserver((records) => {
        if (records.every((r) => r.target === this && r.type === 'attributes')) return;
        this._syncOptions();
      });
      this._observer.observe(this, {
        childList: true,
        subtree: true,
        characterData: true,
        attributeFilter: ['value', 'label', 'disabled', 'selected'],
      });
    }
  }

  disconnectedCallback(): void {
    this._observer?.disconnect();
    this._observer = null;
  }

  attributeChangedCallback(name: string, _o: string | null, n: string | null): void {
    if (name === 'placeholder') this._syncOptions();
    if (name === 'value' && !this._dirty) this._select.value = n ?? '';
    if (this._rendered) this._sync();
  }

  get value(): string {
    return this._select.value;
  }
  set value(v: string) {
    this._dirty = true;
    this._select.value = v;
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
    return this._select.validity;
  }

  override focus(options?: FocusOptions): void {
    this._select.focus(options);
  }

  formResetCallback(): void {
    this._dirty = false;
    this.removeAttribute('error');
    if (this.hasAttribute('value')) {
      this._select.value = this.getAttribute('value') ?? '';
    } else {
      this._syncOptions();
    }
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
    return this.disabled || (this._select.checkValidity() && !this.getAttribute('error'));
  }

  reportValidity(): boolean {
    if (this.disabled) return true;
    if (this.getAttribute('error')) {
      this._internals?.reportValidity?.();
      this._select.focus();
      return false;
    }
    return this._select.reportValidity();
  }

  private _syncOptions(): void {
    const hasExplicit = this._dirty || this.hasAttribute('value');
    const prev = this._dirty ? this._select.value : (this.getAttribute('value') ?? '');
    const frag = document.createDocumentFragment();
    const ph = this.getAttribute('placeholder');
    if (ph) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = ph;
      frag.append(opt);
    }
    for (const child of Array.from(this.children)) {
      if (child.tagName === 'OPTION' || child.tagName === 'OPTGROUP') {
        frag.append(child.cloneNode(true));
      }
    }
    this._select.replaceChildren(frag);
    if (hasExplicit) this._select.value = prev;
    if (this._rendered) this._syncValidity();
  }

  private _onChange = (): void => {
    this._dirty = true;
    this._syncValidity();
    this.emit('pt-change', { value: this._select.value, name: this.name });
  };

  private _syncValidity(): void {
    this._internals?.setFormValue(this.disabled ? null : this._select.value);
    if (!this.isConnected) return;
    if (this.disabled) {
      this._internals?.setValidity({});
      return;
    }
    const customErr = this.getAttribute('error');
    if (customErr) {
      this._internals?.setValidity({ customError: true }, customErr, this._select);
    } else if (this._select.validity && !this._select.validity.valid) {
      const m = this.t('select.required', 'Please select an option.', 'Pumili muna.');
      this._internals?.setValidity(this._select.validity, this._select.validity.valueMissing && (this.isFilipino() || m !== 'Please select an option.') ? m : this._select.validationMessage || m, this._select);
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

    const name = this.getAttribute('name');
    if (name !== null) this._select.name = name;
    else this._select.removeAttribute('name');

    const disabled = this.disabled;
    this._select.required = required;
    if (required) this._select.setAttribute('aria-required', 'true');
    else this._select.removeAttribute('aria-required');
    this._select.disabled = disabled;
    this._wrap.classList.toggle('dis', disabled);

    const hint = this.getAttribute('hint') ?? '';
    const err = this.getAttribute('error') ?? '';
    this._hint.textContent = hint;
    this._hint.hidden = !hint;
    this._err.textContent = err;
    this._wrap.classList.toggle('inv', Boolean(err));

    const desc: string[] = [];
    if (hint) desc.push(this._hint.id);
    if (err) desc.push(this._err.id);
    if (desc.length) this._select.setAttribute('aria-describedby', desc.join(' '));
    else this._select.removeAttribute('aria-describedby');

    if (err) {
      this._select.setAttribute('aria-invalid', 'true');
      this._select.setAttribute('aria-errormessage', this._err.id);
    } else {
      this._select.removeAttribute('aria-invalid');
      this._select.removeAttribute('aria-errormessage');
    }

    this._syncValidity();
  }
}

defineComponent('pt-select', PtSelect);
