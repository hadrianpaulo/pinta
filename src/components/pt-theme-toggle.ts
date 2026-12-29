import { PintaElement, defineComponent } from '../core/base';
import { announce, setTheme, type PintaTheme } from '../core/environment';
type ThemeChoice = PintaTheme | 'auto';

const CSS = /*css*/ `
:host{display:inline-flex;vertical-align:middle}
.g{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px;max-width:100%}
button{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  min-height:var(--pt-touch-min,44px);padding:0 12px;
  border:var(--pt-border-width,1px) solid var(--pt-border);
  border-radius:var(--pt-radius-md,8px);
  background:var(--pt-surface-raised);color:var(--pt-ink);
  font:600 var(--pt-text-sm,.875rem)/1 var(--pt-font-sans);cursor:pointer;
}
button:hover{background:var(--pt-surface)}
button[aria-pressed="true"]{background:var(--pt-secondary);color:var(--pt-on-secondary);border-color:var(--pt-secondary)}
button:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:var(--pt-focus-offset,2px)}
@media (forced-colors:active){button{border:2px solid ButtonText}button[aria-pressed="true"]{background:Highlight;color:HighlightText}}
`;

const LABELS: Record<ThemeChoice, string> = { auto: 'Auto', araw: 'Araw', gabi: 'Gabi', tirik: 'Tirik' };

/**
 * Accessible theme switcher (`<pt-theme-toggle>`) supporting `cycle` and `segmented` modes.
 * Syncs automatically across instances via `pt-theme-change` and announces changes to screen readers.
 */
export class PtThemeToggle extends PintaElement {
  static observedAttributes = ['mode', 'include-auto', 'lang'];
  private _onSync = () => this._render();

  connectedCallback(): void {
    this.applyStyles('pt-theme-toggle', CSS);
    this._render();
    document.addEventListener('pt-theme-change', this._onSync);
    document.addEventListener('pt-lang-change', this._onSync);
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-theme-change', this._onSync);
    document.removeEventListener('pt-lang-change', this._onSync);
  }

  attributeChangedCallback(): void {
    if (this.isConnected) this._render();
  }

  private _cur(): ThemeChoice {
    const t = document.documentElement.dataset.theme;
    return t === 'araw' || t === 'gabi' || t === 'tirik' ? t : 'auto';
  }

  private _order(): ThemeChoice[] {
    return this.getBool('include-auto') ? ['auto', 'araw', 'gabi', 'tirik'] : ['araw', 'gabi', 'tirik'];
  }

  private _apply(next: ThemeChoice): void {
    setTheme(next);
    announce(`${LABELS[next]} theme`);
    this._render();
  }

  private _render(): void {
    const cur = this._cur();
    const order = this._order();
    const mode = this.getAttribute('mode') === 'segmented' ? 'segmented' : 'cycle';
    const label = this.t('theme.toggle', 'Switch theme', 'Palitan ang tema');

    if (mode === 'segmented') {
      const grp = document.createElement('div');
      grp.className = 'g';
      grp.setAttribute('role', 'group');
      grp.setAttribute('aria-label', label);
      for (const th of order) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = LABELS[th];
        b.setAttribute('aria-pressed', String(th === cur));
        b.addEventListener('click', () => this._apply(th));
        grp.append(b);
      }
      this._shadow.replaceChildren(grp);
      return;
    }

    const idx = Math.max(0, order.indexOf(cur));
    const next = order[(idx + 1) % order.length];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('part', 'button');
    btn.textContent = LABELS[cur];
    btn.setAttribute('aria-label', `${label}: ${LABELS[cur]} (${LABELS[next]})`);
    btn.addEventListener('click', () => this._apply(next));
    this._shadow.replaceChildren(btn);
  }
}

defineComponent('pt-theme-toggle', PtThemeToggle);
