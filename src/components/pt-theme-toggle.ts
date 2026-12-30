import { PintaElement, defineComponent } from '../core/base';
import { announce, setTheme, type PintaTheme } from '../core/environment';
type ThemeChoice = PintaTheme | 'auto';

const CSS = /*css*/ `
:host{display:inline-flex;vertical-align:middle;max-width:100%;min-width:0}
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

const LABELS: Record<ThemeChoice, string> = { auto: 'Auto', araw: 'Araw', gabi: 'Gabi', tirik: 'Tirik', lunas: 'Lunas', bantay: 'Bantay', linaw: 'Linaw' };
const DEFAULT_SET: ThemeChoice[] = ['araw', 'gabi', 'tirik'];
const MEDICAL_SET: ThemeChoice[] = ['lunas', 'bantay', 'linaw'];

/**
 * Accessible theme switcher (`<pt-theme-toggle>`) supporting `cycle` and `segmented` modes.
 * Syncs automatically across instances via `pt-theme-change` and announces changes to screen readers.
 */
export class PtThemeToggle extends PintaElement {
  static observedAttributes = ['mode', 'family', 'include-auto', 'lang'];
  private _onSync = () => this._render();

  constructor() { super({ delegatesFocus: true }); }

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

  private _isMed(): boolean {
    const f = this.getAttribute('family');
    return f ? f === 'medical' : document.documentElement.dataset.family === 'medical';
  }

  private _order(): ThemeChoice[] {
    const set = this._isMed() ? MEDICAL_SET : DEFAULT_SET;
    return this.getBool('include-auto') ? ['auto', ...set] : set;
  }

  private _cur(): ThemeChoice | '' {
    const t = document.documentElement.dataset.theme as ThemeChoice | undefined;
    const set = this._isMed() ? MEDICAL_SET : DEFAULT_SET;
    if (t && set.includes(t)) return t;
    if (t) return '';
    return this.getBool('include-auto') ? 'auto' : set[0];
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
      let grp = this._shadow.querySelector<HTMLDivElement>('.g');
      const existing = grp ? Array.from(grp.querySelectorAll('button')) : [];
      if (!grp || existing.length !== order.length) {
        grp = document.createElement('div');
        grp.className = 'g';
        grp.setAttribute('role', 'group');
        order.forEach((th) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.dataset.th = th;
          b.addEventListener('click', () => this._apply(b.dataset.th as ThemeChoice));
          grp!.append(b);
        });
        this._shadow.replaceChildren(grp);
      }
      grp.setAttribute('aria-label', label);
      Array.from(grp.querySelectorAll('button')).forEach((b, i) => {
        const th = order[i];
        b.dataset.th = th;
        b.textContent = LABELS[th];
        b.setAttribute('aria-pressed', String(th === cur));
      });
      return;
    }

    const active = (cur || order[0]) as ThemeChoice;
    const idx = Math.max(0, order.indexOf(active));
    const next = order[(idx + 1) % order.length];
    let btn = this._shadow.querySelector<HTMLButtonElement>('button[part="button"]');
    if (!btn || this._shadow.querySelector('.g')) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('part', 'button');
      btn.addEventListener('click', () => {
        const ord = this._order();
        const c = (this._cur() || ord[0]) as ThemeChoice;
        this._apply(ord[(Math.max(0, ord.indexOf(c)) + 1) % ord.length]);
      });
      this._shadow.replaceChildren(btn);
    }
    btn.textContent = LABELS[active];
    btn.setAttribute('aria-label', `${label}: ${LABELS[active]} (${LABELS[next]})`);
  }
}

defineComponent('pt-theme-toggle', PtThemeToggle);
