import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block}
.wrap{display:flex;flex-direction:column;gap:2px}
label{
  display:flex;align-items:flex-start;gap:var(--pt-space-3,12px);
  min-height:var(--pt-touch-min,44px);cursor:pointer;
  padding:var(--pt-space-2,8px);
  border-radius:var(--pt-radius-md,8px);
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
label:hover:not(.dis){background:var(--pt-surface)}
label.dis{opacity:.56;cursor:not-allowed}
.ctl{position:relative;flex-shrink:0;width:22px;height:22px;margin-top:2px}
input{
  position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit;
}
.box{
  display:grid;place-items:center;width:22px;height:22px;
  border-radius:var(--pt-radius-sm,4px);
  border:2px solid var(--pt-border-strong);
  background:var(--pt-surface-raised);
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease),border-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
input:focus-visible + .box{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:2px}
input:checked + .box,input:indeterminate + .box{background:var(--pt-primary);border-color:var(--pt-primary)}
.mark{display:none;color:var(--pt-on-primary)}
input:checked + .box .mark{display:block;width:11px;height:6px;border-left:2.5px solid currentColor;border-bottom:2.5px solid currentColor;transform:translateY(-1px) rotate(-45deg)}
input:indeterminate + .box .mark{display:block;width:11px;height:2.5px;background:currentColor;border:0;transform:none}
.txt{display:flex;flex-direction:column;gap:2px}
.lbl{font:600 var(--pt-text-sm,.875rem)/1.35 var(--pt-font-sans);color:var(--pt-ink)}
.req{color:var(--pt-req,var(--pt-danger-fg));margin-inline-start:2px}
.desc{font:400 var(--pt-text-xs,.75rem)/1.35 var(--pt-font-sans);color:var(--pt-ink-muted)}
.err{display:flex;align-items:flex-start;gap:6px;margin:0;font-size:var(--pt-text-xs,.75rem);font-weight:600;color:var(--pt-danger-fg)}
.err:empty{height:0;overflow:hidden}
.err::before{content:"";width:6px;height:6px;margin-top:5px;flex-shrink:0;background:currentColor;transform:rotate(45deg)}
.err:empty::before{display:none}
@media (forced-colors:active){.box{border-color:ButtonText;background:ButtonFace}input:checked + .box,input:indeterminate + .box{background:Highlight;border-color:Highlight}.mark{color:HighlightText}}
`;

export class PtCheckbox extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['checked', 'indeterminate', 'disabled', 'required', 'name', 'value', 'label', 'description', 'error'];

  private _row: HTMLLabelElement;
  private _input: HTMLInputElement;
  private _fb: HTMLSpanElement;
  private _req: HTMLSpanElement;
  private _desc: HTMLSpanElement;
  private _err: HTMLParagraphElement;
  private _initialChecked = false;
  private _formDisabled = false;

  constructor() {
    super({ delegatesFocus: true });
    this.applyStyles('pt-checkbox', CSS);
    const seed = nextUid('pt-cb');
    this.initTemplate(
      `<div class="wrap" part="field"><label part="row">` +
        `<span class="ctl"><input type="checkbox" id="${seed}" aria-labelledby="${seed}-l" part="input"><span class="box" part="box" aria-hidden="true"><span class="mark"></span></span></span>` +
        `<span class="txt"><span class="lbl" id="${seed}-l" part="label"><slot><span class="fb"></span></slot><span class="req" aria-hidden="true" hidden>*</span></span>` +
        `<span class="desc" id="${seed}-d" part="description" hidden></span></span>` +
        `</label><p class="err" id="${seed}-e" part="error" role="alert"></p></div>`,
      '.wrap',
    );
    this._row = this._shadow.querySelector('label')!;
    this._input = this._shadow.querySelector('input')!;
    this._fb = this._shadow.querySelector('.fb')!;
    this._req = this._shadow.querySelector('.req')!;
    this._desc = this._shadow.querySelector('.desc')!;
    this._err = this._shadow.querySelector('.err')!;

    this._input.addEventListener('change', () => {
      this.checked = this._input.checked;
      this.indeterminate = false;
      this.emit('pt-change', { checked: this.checked, name: this.getAttribute('name') ?? '' });
    });
  }

  connectedCallback(): void {
    if (!this._rendered) {
      this._initialChecked = this.checked;
      this._rendered = true;
    }
    this._sync();
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }
  set name(v: string) {
    if (v) this.setAttribute('name', v);
    else this.removeAttribute('name');
  }

  get checked(): boolean {
    return this.getBool('checked');
  }
  set checked(v: boolean) {
    this.setBool('checked', v);
  }

  get indeterminate(): boolean {
    return this.getBool('indeterminate');
  }
  set indeterminate(v: boolean) {
    this.setBool('indeterminate', v);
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

  override focus(options?: FocusOptions): void {
    this._input.focus(options);
  }

  formResetCallback(): void {
    this.checked = this._initialChecked;
    this.indeterminate = false;
    this.removeAttribute('error');
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    if (this._rendered) this._sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state !== null && state !== '';
  }

  checkValidity(): boolean {
    return this.disabled || ((!this.getBool('required') || this.checked) && !this.getAttribute('error'));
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

  private _sync(): void {
    const req = this.getBool('required');
    this._input.checked = this.checked;
    this._input.indeterminate = this.indeterminate;
    this._input.disabled = this.disabled;
    this._input.required = req;
    if (req) this._input.setAttribute('aria-required', 'true');
    else this._input.removeAttribute('aria-required');
    this._req.hidden = !req;
    this._row.classList.toggle('dis', this.disabled);

    this._fb.textContent = this.getAttribute('label') ?? '';
    const desc = this.getAttribute('description') ?? '';
    this._desc.textContent = desc;
    this._desc.hidden = !desc;

    const err = this.getAttribute('error') ?? '';
    this._err.textContent = err;

    const ids: string[] = [];
    if (desc) ids.push(this._desc.id);
    if (err) ids.push(this._err.id);
    if (ids.length) this._input.setAttribute('aria-describedby', ids.join(' '));
    else this._input.removeAttribute('aria-describedby');

    if (err) {
      this._input.setAttribute('aria-invalid', 'true');
      this._input.setAttribute('aria-errormessage', this._err.id);
    } else {
      this._input.removeAttribute('aria-invalid');
      this._input.removeAttribute('aria-errormessage');
    }

    const val = !this.disabled && this.checked ? (this.getAttribute('value') ?? 'on') : null;
    this._internals?.setFormValue(val);
    if (this.isConnected) {
      if (this.disabled) this._internals?.setValidity({});
      else if (err) this._internals?.setValidity({ customError: true }, err, this._input);
      else if (this._input.required && !this.checked) this._internals?.setValidity({ valueMissing: true }, this.t('checkbox.required', 'Please check this box.', 'I-check muna ang box na ito.'), this._input);
      else this._internals?.setValidity({});
    }
  }
}

defineComponent('pt-checkbox', PtCheckbox);
