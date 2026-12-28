import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-sans)}
.alert{display:flex;align-items:flex-start;gap:var(--pt-space-3,12px);padding:var(--pt-space-3,12px) var(--pt-space-4,16px);border:var(--pt-border-width,1px) solid var(--ab,var(--pt-info-border));border-inline-start:4px solid var(--ab,var(--pt-info-border));border-radius:var(--pt-radius-md,8px);background:var(--ag,var(--pt-info-bg));color:var(--af,var(--pt-info-fg))}
.alert.success{--ag:var(--pt-success-bg);--af:var(--pt-success-fg);--ab:var(--pt-success-border)}
.alert.warning{--ag:var(--pt-warning-bg);--af:var(--pt-warning-fg);--ab:var(--pt-warning-border)}
.alert.danger{--ag:var(--pt-danger-bg);--af:var(--pt-danger-fg);--ab:var(--pt-danger-border)}
.main{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;font-size:var(--pt-text-sm,.875rem);line-height:1.45}
.head{font-weight:700;color:inherit}
.actions{display:flex;flex-wrap:wrap;gap:var(--pt-space-2,8px);margin-top:var(--pt-space-1,4px)}
.actions:empty{display:none}
.close{flex-shrink:0;min-width:var(--pt-touch-min,44px);min-height:var(--pt-touch-min,44px);margin:-8px -8px -8px 0;border:0;border-radius:var(--pt-radius-sm,4px);background:transparent;color:inherit;font:700 1.25rem/1 var(--pt-font-sans);cursor:pointer}
.close:hover{background:rgba(128,128,128,.14)}
.close:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:-2px}
[hidden]{display:none!important}
@media (forced-colors:active){.alert{border-color:CanvasText;border-inline-start-color:Highlight}}
`;

const TONES = new Set(['info', 'success', 'warning', 'danger']);

/**
 * Inline semantic callout and advisory banner (`<pt-alert>`).
 * Uses `role="alert"` for `danger` and `role="status"` for other tones.
 */
export class PtAlert extends PintaElement {
  static observedAttributes = ['tone', 'heading', 'dismissible', 'lang'];
  private _onLang = () => this._sync();

  connectedCallback(): void {
    this.applyStyles('pt-alert', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<div class="alert info" part="base" role="status"><div class="main"><div class="head" part="heading" hidden></div><div class="body"><slot></slot></div><div class="actions"><slot name="action"></slot></div></div><button type="button" class="close" part="close" hidden>×</button></div>`,
        '.alert',
      );
      this._shadow.querySelector('.close')?.addEventListener('click', () => {
        this.hidden = true;
        this.emit('pt-dismiss', { heading: this.getAttribute('heading') ?? '' });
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
    const box = this._shadow.querySelector('.alert');
    const head = this._shadow.querySelector<HTMLElement>('.head');
    const close = this._shadow.querySelector<HTMLButtonElement>('.close');
    if (!box || !head || !close) return;
    const raw = this.getAttribute('tone') ?? 'info';
    const tone = TONES.has(raw) ? raw : 'info';
    box.className = `alert ${tone}`;
    box.setAttribute('role', tone === 'danger' ? 'alert' : 'status');
    const h = this.getAttribute('heading') ?? '';
    head.textContent = h;
    head.hidden = !h;
    const dismissible = this.getBool('dismissible');
    close.hidden = !dismissible;
    close.setAttribute('aria-label', this.t('alert.close', 'Dismiss alert', 'Isara ang abiso'));
  }
}

defineComponent('pt-alert', PtAlert);
