import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block}
:host([inline]){display:inline-flex;align-items:center}
.row{
  display:flex;align-items:center;justify-content:space-between;gap:var(--pt-space-3,12px);
  min-height:var(--pt-touch-min,44px);cursor:pointer;
  padding:var(--pt-space-1,4px) var(--pt-space-2,8px);
  margin-inline:calc(var(--pt-space-2,8px) * -1);
  border-radius:var(--pt-radius-md,8px);
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
:host([inline]) .row{width:100%;margin-inline:0}
.row:hover:not(.dis){background:var(--pt-surface)}
.row.dis{opacity:.56;cursor:not-allowed}
.text{display:flex;flex-direction:column;gap:2px}
.lbl{font:600 var(--pt-text-sm,.875rem)/1.3 var(--pt-font-sans);color:var(--pt-ink)}
.desc{font:400 var(--pt-text-xs,.75rem)/1.35 var(--pt-font-sans);color:var(--pt-ink-muted)}
button{
  position:relative;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;
  width:52px;height:var(--pt-touch-min,44px);padding:0;background:transparent;border:0;cursor:inherit;
}
button:focus-visible{outline:none}
button:focus-visible .track{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:3px}
.track{
  display:flex;align-items:center;width:48px;height:28px;padding:3px;
  border-radius:var(--pt-radius-pill,999px);
  border:2px solid var(--pt-border-strong);
  background:var(--pt-surface-alt);
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease),border-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
button[aria-checked="true"] .track{background:var(--pt-primary);border-color:var(--pt-primary)}
.thumb{
  width:18px;height:18px;border-radius:50%;
  background:var(--pt-surface-raised);border:1.5px solid var(--pt-border-strong);
  color:var(--pt-border-strong);
  display:inline-flex;align-items:center;justify-content:center;
  transition:transform var(--pt-dur-fast,120ms) var(--pt-ease),background-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
button[aria-checked="true"] .thumb{
  transform:translateX(20px);background:var(--pt-on-primary);border-color:var(--pt-on-primary);color:var(--pt-primary);
}
.glyph{display:block;width:6px;height:6px;border:1.5px solid currentColor;transform:rotate(45deg)}
button[aria-checked="true"] .glyph{background:currentColor;border-radius:1px}
@media (forced-colors:active){.track{border-color:ButtonText;background:ButtonFace}button[aria-checked="true"] .track{background:Highlight;border-color:Highlight}.thumb{background:ButtonText}button[aria-checked="true"] .thumb{background:HighlightText;color:Highlight}}
`;

export class PtSwitch extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['checked', 'disabled', 'name', 'value', 'label', 'description'];

  private _row: HTMLDivElement;
  private _btn: HTMLButtonElement;
  private _fb: HTMLSpanElement;
  private _desc: HTMLSpanElement;
  private _initialChecked = false;
  private _formDisabled = false;

  constructor() {
    super({ delegatesFocus: true });
    this.applyStyles('pt-switch', CSS);
    const seed = nextUid('pt-sw');
    this.initTemplate(
      `<div class="row" part="row">` +
        `<div class="text"><span class="lbl" id="${seed}-l" part="label"><slot><span class="fb"></span></slot></span>` +
        `<span class="desc" id="${seed}-d" part="description" hidden></span></div>` +
        `<button type="button" role="switch" part="switch" aria-labelledby="${seed}-l" aria-checked="false">` +
        `<span class="track" aria-hidden="true"><span class="thumb"><span class="glyph"></span></span></span>` +
        `</button></div>`,
      '.row',
    );
    this._row = this._shadow.querySelector('.row')!;
    this._btn = this._shadow.querySelector('button')!;
    this._fb = this._shadow.querySelector('.fb')!;
    this._desc = this._shadow.querySelector('.desc')!;

    this._row.addEventListener('click', (e) => {
      if (e.target === this._btn || this._btn.contains(e.target as Node)) return;
      this._toggle();
    });
    this._btn.addEventListener('click', () => this._toggle());
  }

  connectedCallback(): void {
    if (!this._rendered) {
      this._initialChecked = this.checked;
      this._rendered = true;
    }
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

  get checked(): boolean {
    return this.getBool('checked');
  }
  set checked(v: boolean) {
    this.setBool('checked', v);
  }

  get disabled(): boolean {
    return this.getBool('disabled') || this._formDisabled;
  }
  set disabled(v: boolean) {
    this.setBool('disabled', v);
  }

  override focus(options?: FocusOptions): void {
    this._btn.focus(options);
  }

  formResetCallback(): void {
    this.checked = this._initialChecked;
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    if (this._rendered) this._sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    this.checked = state !== null && state !== '';
  }

  private _toggle(): void {
    if (this.disabled) return;
    this.checked = !this.checked;
    this.emit('pt-change', { checked: this.checked, name: this.getAttribute('name') ?? '' });
  }

  private _sync(): void {
    this._fb.textContent = this.getAttribute('label') ?? '';
    const desc = this.getAttribute('description') ?? '';
    this._desc.textContent = desc;
    this._desc.hidden = !desc;
    if (desc) this._btn.setAttribute('aria-describedby', this._desc.id);
    else this._btn.removeAttribute('aria-describedby');

    this._btn.setAttribute('aria-checked', String(this.checked));
    this._btn.disabled = this.disabled;
    this._row.classList.toggle('dis', this.disabled);
    this._internals?.setFormValue(!this.disabled && this.checked ? (this.getAttribute('value') ?? 'on') : null);
  }
}

defineComponent('pt-switch', PtSwitch);
