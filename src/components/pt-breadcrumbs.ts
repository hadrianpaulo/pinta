import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-sans);font-size:var(--pt-text-sm,.875rem)}
nav{display:block}
.list{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 0 -6px;padding:0;list-style:none}
::slotted(*){display:inline-flex;align-items:center;min-height:var(--pt-touch-min,44px);padding:0 6px;color:var(--pt-ink-muted);text-decoration:none;border-radius:var(--pt-radius-sm,4px)}
::slotted(a:hover){color:var(--pt-ink);text-decoration:underline;background:var(--pt-surface)}
::slotted(a:focus-visible){outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:1px}
::slotted([aria-current="page"]){color:var(--pt-ink);font-weight:700;pointer-events:none}
::slotted(*:not(:last-child))::after{content:var(--pt-bc-sep,"/") / "";display:inline-block;margin-inline-start:10px;color:var(--pt-border);font-weight:400;text-decoration:none}
@media (forced-colors:active){::slotted([aria-current="page"]){color:CanvasText;text-decoration:underline}}
`;

/**
 * Accessible breadcrumb trail (`<pt-breadcrumbs>`).
 * Marks the last slotted item with `aria-current="page"` and preserves 44px touch targets.
 */
export class PtBreadcrumbs extends PintaElement {
  static observedAttributes = ['label', 'separator', 'lang'];
  private _onLang = () => this._sync();

  connectedCallback(): void {
    this.applyStyles('pt-breadcrumbs', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(`<nav part="nav" aria-label="Breadcrumb"><div class="list" part="list"><slot></slot></div></nav>`, 'nav');
      this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._markCurrent());
    }
    document.addEventListener('pt-lang-change', this._onLang);
    this._sync();
    this._markCurrent();
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  private _markCurrent(): void {
    const items = Array.from(this.children).filter((el): el is HTMLElement => el.nodeType === 1);
    items.forEach((el, idx) => {
      if (idx === items.length - 1) {
        if (!el.hasAttribute('aria-current')) el.setAttribute('aria-current', 'page');
      } else if (el.getAttribute('aria-current') === 'page') {
        el.removeAttribute('aria-current');
      }
    });
  }

  private _sync(): void {
    const nav = this._shadow.querySelector('nav');
    if (!nav) return;
    nav.setAttribute('aria-label', this.getAttribute('label') ?? this.t('breadcrumbs.label', 'Breadcrumb', 'Breadcrumb'));
    const sep = this.getAttribute('separator');
    if (sep) this.style.setProperty('--pt-bc-sep', JSON.stringify(sep));
    else this.style.removeProperty('--pt-bc-sep');
  }
}

defineComponent('pt-breadcrumbs', PtBreadcrumbs);
