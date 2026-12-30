import { PintaElement, defineComponent, nextUid } from '../core/base';

const GROUP_CSS = /*css*/ `
:host{display:block}
.group{display:flex;flex-direction:column;gap:var(--pt-space-1,4px)}
.lbl{font:600 var(--pt-text-sm,.875rem)/1.3 var(--pt-font-sans);color:var(--pt-ink)}
.req{color:var(--pt-req,var(--pt-danger-fg));margin-inline-start:2px}
.items{display:flex;flex-direction:column;gap:2px}
:host([orientation="horizontal"]) .items{flex-direction:row;flex-wrap:wrap;gap:var(--pt-space-1,4px) var(--pt-space-6,24px)}
.err{display:flex;align-items:flex-start;gap:6px;margin:0;font-size:var(--pt-text-xs,.75rem);font-weight:600;color:var(--pt-danger-fg)}
.err:empty{height:0;overflow:hidden}
.err::before{content:"";width:6px;height:6px;margin-top:5px;flex-shrink:0;background:currentColor;transform:rotate(45deg)}
.err:empty::before{display:none}
`;

const RADIO_CSS = /*css*/ `
:host{display:block;cursor:pointer;border-radius:var(--pt-radius-md,8px)}
:host(:focus-visible){outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:var(--pt-focus-offset,2px)}
:host([disabled]),:host([aria-disabled="true"]){opacity:.56;cursor:not-allowed}
.row{
  display:flex;align-items:center;gap:var(--pt-space-2,8px);
  min-height:var(--pt-touch-min,44px);
  padding:var(--pt-space-1,4px) var(--pt-space-2,8px);
  border-radius:var(--pt-radius-md,8px);
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
:host(:hover:not([disabled]):not([aria-disabled="true"])) .row{background:var(--pt-surface)}
.dot{
  position:relative;flex-shrink:0;display:grid;place-items:center;
  width:22px;height:22px;border-radius:50%;
  border:2px solid var(--pt-border-strong);background:var(--pt-surface-raised);
  transition:border-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
:host([aria-checked="true"]) .dot{border-color:var(--pt-tonal-fg)}
.mark{display:none;width:8px;height:8px;background:var(--pt-tonal-fg);transform:rotate(45deg)}
:host([aria-checked="true"]) .mark{display:block}
.txt{display:flex;flex-direction:column;gap:2px}
.lbl{font:600 var(--pt-text-sm,.875rem)/1.3 var(--pt-font-sans);color:var(--pt-ink)}
.desc{font:400 var(--pt-text-xs,.75rem)/1.35 var(--pt-font-sans);color:var(--pt-ink-muted)}
@media (forced-colors:active){:host(:focus-visible){outline:2px solid Highlight}.dot{border-color:ButtonText}:host([aria-checked="true"]) .dot{border-color:Highlight}.mark{background:Highlight}}
`;

export class PtRadio extends PintaElement {
  static observedAttributes = ['value', 'checked', 'disabled', 'description'];
  private _fb: HTMLSpanElement;
  private _desc: HTMLSpanElement;

  constructor() {
    super();
    this.applyStyles('pt-radio', RADIO_CSS);
    this.initTemplate(
      `<div class="row" part="row"><span class="dot" part="dot" aria-hidden="true"><span class="mark"></span></span>` +
        `<span class="txt"><span class="lbl" part="label"><slot><span class="fb"></span></slot></span>` +
        `<span class="desc" part="description" hidden></span></span></div>`,
      '.row',
    );
    this._fb = this._shadow.querySelector('.fb')!;
    this._desc = this._shadow.querySelector('.desc')!;
  }

  connectedCallback(): void {
    this.setAttribute('role', 'radio');
    this._sync();
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }
  set name(v: string) {
    if (v) this.setAttribute('name', v);
    else this.removeAttribute('name');
  }

  get value(): string {
    return this.getAttribute('value') ?? '';
  }

  get checked(): boolean {
    return this.getBool('checked');
  }
  set checked(v: boolean) {
    this.setBool('checked', v);
  }

  get disabled(): boolean {
    return this.getBool('disabled');
  }

  private _sync(): void {
    const desc = this.getAttribute('description') ?? '';
    this._desc.textContent = desc;
    this._desc.hidden = !desc;
    if (!this.textContent?.trim()) this._fb.textContent = this.value;
    else this._fb.textContent = '';
    this.setAttribute('aria-checked', String(this.checked));
    if (this.disabled || this.closest('pt-radio-group')?.hasAttribute('disabled')) this.setAttribute('aria-disabled', 'true');
    else this.removeAttribute('aria-disabled');
  }
}

export class PtRadioGroup extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['label', 'name', 'value', 'orientation', 'error', 'disabled', 'required'];

  private _lblId: string;
  private _group: HTMLDivElement;
  private _lblText: HTMLSpanElement;
  private _req: HTMLSpanElement;
  private _err: HTMLParagraphElement;
  private _initialValue = '';
  private _hydrated = false;
  private _formDisabled = false;

  constructor() {
    super();
    this.applyStyles('pt-radio-group', GROUP_CSS);
    const seed = nextUid('pt-rg');
    this._lblId = `${seed}-l`;
    this.initTemplate(
      `<div class="group" part="group" role="radiogroup" aria-labelledby="${this._lblId}">` +
        `<span class="lbl" id="${this._lblId}" part="label"><span class="ltxt"></span><span class="req" aria-hidden="true" hidden>*</span></span>` +
        `<div class="items" part="items"><slot></slot></div>` +
        `<p class="err" id="${seed}-e" part="error" role="alert"></p></div>`,
      '.group',
    );
    this._group = this._shadow.querySelector('.group')!;
    this._lblText = this._shadow.querySelector('.ltxt')!;
    this._req = this._shadow.querySelector('.req')!;
    this._err = this._shadow.querySelector('.err')!;
    this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._syncRadios());
  }

  connectedCallback(): void {
    if (!this._rendered) {
      this._initialValue = this.getAttribute('value') ?? '';
      this._rendered = true;
    }
    this.addEventListener('click', this._onClick);
    this.addEventListener('keydown', this._onKeydown);
    this._sync();
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this._onClick);
    this.removeEventListener('keydown', this._onKeydown);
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

  get value(): string {
    return this.getAttribute('value') ?? '';
  }
  set value(v: string) {
    if (v) this.setAttribute('value', v);
    else this.removeAttribute('value');
  }

  get disabled(): boolean {
    return this.getBool('disabled') || this._formDisabled;
  }

  formResetCallback(): void {
    this.value = this._initialValue;
    this.removeAttribute('error');
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    if (this._rendered) this._sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof state === 'string') this.value = state;
  }

  checkValidity(): boolean {
    return this.disabled || ((!this.getBool('required') || this.value !== '') && !this.getAttribute('error'));
  }

  reportValidity(): boolean {
    const ok = this.checkValidity();
    if (!ok) {
      this._internals?.reportValidity?.();
      (this._radios().find((r) => !r.disabled) ?? this._group).focus();
    }
    return ok;
  }

  private _radios(): PtRadio[] {
    return Array.from(this.querySelectorAll<PtRadio>(':scope > pt-radio'));
  }

  private _selectRadio(radio: PtRadio, focus = false, emitEvt = true): void {
    if (this.disabled || radio.disabled) return;
    this.setAttribute('value', radio.value);
    this._syncRadios();
    if (focus) radio.focus();
    if (emitEvt) this.emit('pt-change', { value: radio.value, name: this.getAttribute('name') ?? '' });
  }

  private _onClick = (e: Event): void => {
    const radio = (e.target as HTMLElement)?.closest?.('pt-radio') as PtRadio | null;
    if (!radio || radio.parentElement !== this) return;
    this._selectRadio(radio, false, true);
  };

  private _onKeydown = (e: KeyboardEvent): void => {
    const radios = this._radios();
    const cur = (e.target as HTMLElement)?.closest?.('pt-radio') as PtRadio | null;
    if (!cur || cur.parentElement !== this) return;
    const enabled = radios.map((r, i) => (this.disabled || r.disabled ? -1 : i)).filter((i) => i >= 0);
    if (!enabled.length) return;
    const curIdx = radios.indexOf(cur);
    const pos = enabled.indexOf(curIdx);

    let nextIdx = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextIdx = enabled[(pos + 1) % enabled.length];
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextIdx = enabled[(pos - 1 + enabled.length) % enabled.length];
    else if (e.key === ' ') {
      e.preventDefault();
      this._selectRadio(cur, true, true);
      return;
    } else return;

    e.preventDefault();
    this._selectRadio(radios[nextIdx], true, true);
  };

  private _syncRadios(): void {
    const radios = this._radios();
    if (!radios.length) return;
    let val = this.value;
    if (!this._hydrated && !val) {
      const pre = radios.find((r) => r.checked);
      if (pre) {
        val = pre.value;
        this.setAttribute('value', val);
      }
    }
    this._hydrated = true;
    const checkedEnabledIdx = radios.findIndex((r) => val !== '' && r.value === val && !r.disabled && !this.disabled);
    const tabIdx = checkedEnabledIdx >= 0 ? checkedEnabledIdx : radios.findIndex((r) => !r.disabled && !this.disabled);
    radios.forEach((r, i) => {
      const isChecked = val !== '' && r.value === val;
      r.checked = isChecked;
      r.setAttribute('aria-checked', String(isChecked));
      if (this.disabled || r.disabled) r.setAttribute('aria-disabled', 'true');
      else r.removeAttribute('aria-disabled');
      r.tabIndex = i === tabIdx ? 0 : -1;
    });
  }

  private _sync(): void {
    const req = this.getBool('required');
    this._lblText.textContent = this.getAttribute('label') ?? '';
    this._req.hidden = !req;
    if (req) this._group.setAttribute('aria-required', 'true');
    else this._group.removeAttribute('aria-required');
    const err = this.getAttribute('error') ?? '';
    this._err.textContent = err;
    if (err) {
      this._group.setAttribute('aria-invalid', 'true');
      this._group.setAttribute('aria-errormessage', this._err.id);
      this._group.setAttribute('aria-describedby', this._err.id);
    } else {
      this._group.removeAttribute('aria-invalid');
      this._group.removeAttribute('aria-errormessage');
      this._group.removeAttribute('aria-describedby');
    }
    this._internals?.setFormValue(this.disabled ? null : this.value || null);
    if (this.isConnected) {
      if (this.disabled) this._internals?.setValidity({});
      else if (err) this._internals?.setValidity({ customError: true }, err, this._group);
      else if (req && !this.value) this._internals?.setValidity({ valueMissing: true }, this.t('radio.required', 'Please choose an option.', 'Pumili muna ng isa.'), this._group);
      else this._internals?.setValidity({});
    }
    this._syncRadios();
  }
}

defineComponent('pt-radio', PtRadio);
defineComponent('pt-radio-group', PtRadioGroup);
