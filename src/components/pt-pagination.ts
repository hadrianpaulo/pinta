import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:block}
nav{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--pt-space-2,8px)}
.list{display:flex;flex-wrap:wrap;align-items:center;gap:var(--pt-space-1,4px);list-style:none;margin:0;padding:0}
button{
  min-width:var(--pt-touch-min,44px);min-height:var(--pt-touch-min,44px);
  padding:0 var(--pt-space-3,12px);
  display:inline-flex;align-items:center;justify-content:center;
  border-radius:var(--pt-radius-md,8px);
  border:var(--pt-border-width,1px) solid var(--pt-border);
  background:var(--pt-surface-raised);color:var(--pt-ink);
  font:600 var(--pt-text-sm,.875rem)/1 var(--pt-font-mono);font-variant-numeric:tabular-nums;
  cursor:pointer;
  transition-property:background-color,border-color,color;
  transition-duration:var(--pt-dur-fast,120ms);
  transition-timing-function:var(--pt-ease);
}
button:hover:not(:disabled):not([aria-current="page"]){background:var(--pt-surface);border-color:var(--pt-border-strong)}
button[aria-current="page"]{background:var(--pt-primary);color:var(--pt-on-primary);border-color:var(--pt-primary)}
button:disabled{opacity:.68;color:var(--pt-ink-muted);border-color:var(--pt-border-subtle);cursor:not-allowed}
.gap{display:inline-flex;align-items:center;justify-content:center;min-width:28px;min-height:var(--pt-touch-min,44px);color:var(--pt-ink-muted);font-weight:700}
.sum{font:500 var(--pt-text-xs,.75rem)/1 var(--pt-font-mono);font-variant-numeric:tabular-nums;color:var(--pt-ink-muted)}
@media (max-width:480px){.num{display:none}}
@media (forced-colors:active){button{border:2px solid ButtonText}button[aria-current="page"]{background:Highlight;color:HighlightText;border-color:Highlight}}
`;

export class PtPagination extends PintaElement {
  static observedAttributes = ['page', 'total', 'siblings', 'lang'];
  private _nav: HTMLElement;
  private _list: HTMLUListElement;
  private _sum: HTMLSpanElement;

  constructor() {
    super();
    this.applyStyles('pt-pagination', CSS);
    this.initTemplate(
      `<nav part="nav" aria-label="Pagination"><ul class="list" part="list"></ul><span class="sum" part="summary"></span></nav>`,
      'nav',
    );
    this._nav = this._shadow.querySelector('nav')!;
    this._list = this._shadow.querySelector('.list')!;
    this._sum = this._shadow.querySelector('.sum')!;
  }

  private _onLang = (): void => {
    if (this._rendered) this._render();
  };

  connectedCallback(): void {
    document.addEventListener('pt-lang-change', this._onLang);
    this._render();
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._render();
  }

  get page(): number {
    return Math.max(1, Math.min(this.total, Number.parseInt(this.getAttribute('page') ?? '1', 10) || 1));
  }
  set page(v: number) {
    this.setAttribute('page', String(Math.max(1, Math.min(this.total, v))));
  }

  get total(): number {
    return Math.max(1, Number.parseInt(this.getAttribute('total') ?? '1', 10) || 1);
  }

  private _go(next: number, focusKey?: string): void {
    const clamped = Math.max(1, Math.min(this.total, next));
    if (clamped === this.page) return;
    this.setAttribute('page', String(clamped));
    this.emit('pt-page-change', { page: clamped, total: this.total });
    if (focusKey) {
      const vis = (el: HTMLButtonElement | null): el is HTMLButtonElement => {
        if (!el) return false;
        if (typeof getComputedStyle === 'function') {
          if (getComputedStyle(el).display === 'none') return false;
          if (el.parentElement && getComputedStyle(el.parentElement).display === 'none') return false;
        }
        return true;
      };
      const prev = this._list.querySelector<HTMLButtonElement>(`button[data-k="${focusKey}"]:not(:disabled)`);
      const cur = this._list.querySelector<HTMLButtonElement>('button[aria-current="page"]');
      const target =
        (vis(prev) ? prev : null) ??
        (vis(cur) ? cur : null) ??
        this._list.querySelector<HTMLButtonElement>('button:not(:disabled)');
      target?.focus();
    }
  }

  private _pages(cur: number, total: number, sib: number): Array<number | 'gap'> {
    const out: Array<number | 'gap'> = [];
    const set = new Set<number>([1, total]);
    for (let i = cur - sib; i <= cur + sib; i += 1) {
      if (i >= 1 && i <= total) set.add(i);
    }
    const sorted = Array.from(set).sort((a, b) => a - b);
    sorted.forEach((n, i) => {
      if (i > 0 && n - sorted[i - 1] > 1) out.push('gap');
      out.push(n);
    });
    return out;
  }

  private _btn(label: string, target: number, disabled: boolean, key: string, ariaLabel?: string, current = false, cls = ''): HTMLLIElement {
    const li = document.createElement('li');
    if (cls) li.className = cls;
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.k = key;
    b.textContent = label;
    b.disabled = disabled;
    if (ariaLabel) b.setAttribute('aria-label', ariaLabel);
    if (current) b.setAttribute('aria-current', 'page');
    b.addEventListener('click', () => this._go(target, key));
    li.append(b);
    return li;
  }

  private _render(): void {
    this._rendered = true;
    const cur = this.page;
    const total = this.total;
    const rawSib = Number.parseInt(this.getAttribute('siblings') ?? '1', 10);
    const sib = Number.isFinite(rawSib) ? Math.max(0, rawSib) : 1;
    const fil = this.isFilipino();

    this._nav.setAttribute('aria-label', fil ? 'Paglipat ng pahina' : 'Pagination');
    this._sum.textContent = fil ? `Pahina ${cur} ng ${total}` : `Page ${cur} of ${total}`;

    const frag = document.createDocumentFragment();
    frag.append(this._btn(this.t('pagination.prev', 'Prev', 'Nakaraan'), cur - 1, cur <= 1, 'prev', this.t('pagination.prevPage', 'Previous page', 'Nakaraang pahina')));

    for (const item of this._pages(cur, total, sib)) {
      if (item === 'gap') {
        const li = document.createElement('li');
        li.className = 'num';
        li.setAttribute('aria-hidden', 'true');
        const sp = document.createElement('span');
        sp.className = 'gap';
        sp.textContent = '…';
        li.append(sp);
        frag.append(li);
      } else {
        frag.append(
          this._btn(String(item), item, false, `p-${item}`, fil ? `Pahina ${item}` : `Page ${item}`, item === cur, 'num'),
        );
      }
    }

    frag.append(this._btn(this.t('pagination.next', 'Next', 'Susunod'), cur + 1, cur >= total, 'next', this.t('pagination.nextPage', 'Next page', 'Susunod na pahina')));
    this._list.replaceChildren(frag);
  }
}

defineComponent('pt-pagination', PtPagination);
