import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:inline-flex;vertical-align:middle;font-family:var(--pt-font-sans)}
.chip{display:inline-flex;align-items:center;min-height:var(--pt-touch-min,44px);border-radius:var(--pt-radius-pill,999px);border:var(--pt-border-width,1px) solid var(--cb,var(--pt-border));background:var(--cg,var(--pt-surface));color:var(--cf,var(--pt-ink));overflow:hidden}
.chip.sel{--cg:var(--pt-info-bg);--cf:var(--pt-info-fg);--cb:var(--pt-info-border)}
.chip.loko.sel,.chip.sibukaw.sel{--cg:var(--pt-tonal-bg);--cf:var(--pt-tonal-fg);--cb:var(--pt-primary)}
.chip.anahaw.sel{--cg:var(--pt-success-bg);--cf:var(--pt-success-fg);--cb:var(--pt-success-border)}
.chip.dulaw.sel{--cg:var(--pt-warning-bg);--cf:var(--pt-warning-fg);--cb:var(--pt-warning-border)}
.main{display:inline-flex;align-items:center;gap:6px;min-height:var(--pt-touch-min,44px);padding:0 14px;border:0;background:transparent;color:inherit;font:600 var(--pt-text-sm,.875rem)/1 var(--pt-font-sans);cursor:pointer}
.main:focus-visible,.rm:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:-2px}
.rm{display:inline-flex;align-items:center;justify-content:center;min-width:var(--pt-touch-min,44px);min-height:var(--pt-touch-min,44px);margin-inline-start:-6px;border:0;background:transparent;color:inherit;font:700 1.1rem/1 var(--pt-font-sans);cursor:pointer}
.rm:hover{background:rgba(128,128,128,.16)}
.chip.dis{opacity:.56}
.chip.dis button{cursor:not-allowed}
[hidden]{display:none!important}
@media (forced-colors:active){.chip{border:2px solid ButtonText}.chip.sel{background:Highlight;color:HighlightText;border-color:Highlight}}
`;

const TONES = new Set(['neutral', 'loko', 'sibukaw', 'tayum', 'anahaw', 'dulaw']);

/**
 * Interactive filter, toggle, or removable chip (`<pt-chip>`).
 * Keeps 44px touch targets for both the label button and optional remove button.
 */
export class PtChip extends PintaElement {
  static observedAttributes = ['selected', 'removable', 'disabled', 'tone', 'value', 'lang'];
  private _onLang = () => this._sync();

  get selected(): boolean {
    return this.getBool('selected');
  }
  set selected(v: boolean) {
    this.setBool('selected', v);
  }

  get disabled(): boolean {
    return this.getBool('disabled');
  }
  set disabled(v: boolean) {
    this.setBool('disabled', v);
  }

  connectedCallback(): void {
    this.applyStyles('pt-chip', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<span class="chip" part="chip"><button type="button" class="main" part="button"><slot></slot></button><button type="button" class="rm" part="remove" hidden>×</button></span>`,
        '.chip',
      );
      this._shadow.querySelector('.main')?.addEventListener('click', () => {
        if (this.disabled) return;
        this.selected = !this.selected;
        this.emit('pt-toggle', { selected: this.selected, value: this.getAttribute('value') ?? this.textContent?.trim() ?? '' });
      });
      this._shadow.querySelector('.rm')?.addEventListener('click', () => {
        if (this.disabled) return;
        this.emit('pt-remove', { value: this.getAttribute('value') ?? this.textContent?.trim() ?? '' });
      });
    }
    document.addEventListener('pt-lang-change', this._onLang);
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  private _sync(): void {
    const chip = this._shadow.querySelector('.chip');
    const main = this._shadow.querySelector<HTMLButtonElement>('.main');
    const rm = this._shadow.querySelector<HTMLButtonElement>('.rm');
    if (!chip || !main || !rm) return;
    const rawTone = this.getAttribute('tone') ?? 'tayum';
    const tone = TONES.has(rawTone) ? rawTone : 'tayum';
    chip.className = `chip ${tone}${this.selected ? ' sel' : ''}${this.disabled ? ' dis' : ''}`;
    main.disabled = this.disabled;
    main.setAttribute('aria-pressed', String(this.selected));
    rm.hidden = !this.getBool('removable');
    rm.disabled = this.disabled;
    const label = this.textContent?.trim() || 'item';
    rm.setAttribute('aria-label', this.isFilipino() ? `Alisin ang ${label}` : `Remove ${label}`);
  }
}

defineComponent('pt-chip', PtChip);
