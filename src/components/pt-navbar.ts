import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block;background:var(--pt-bg);border-bottom:var(--pt-border-width,1px) solid var(--pt-border-subtle);z-index:50}
:host([sticky]){position:sticky;top:0}
.inner{
  width:min(100% - 2 * var(--pt-space-4,16px),72rem);margin-inline:auto;
  display:flex;align-items:center;justify-content:space-between;gap:var(--pt-space-3,12px);
  min-height:60px;padding-block:var(--pt-space-2,8px);flex-wrap:wrap;
}
.brand{display:flex;align-items:center;gap:var(--pt-space-2,8px);flex-shrink:0}
.nav{display:flex;align-items:center;gap:var(--pt-space-2,8px)}
.actions{display:flex;align-items:center;gap:var(--pt-space-1,4px);flex-wrap:nowrap}
.toggle{
  display:none;min-width:var(--pt-touch-min,44px);min-height:var(--pt-touch-min,44px);
  align-items:center;justify-content:center;padding:0;
  border:var(--pt-border-width,1px) solid var(--pt-border);border-radius:var(--pt-radius-sm,4px);
  background:var(--pt-surface-raised);color:var(--pt-ink);cursor:pointer;
}
.bars{width:18px;height:12px;display:flex;flex-direction:column;justify-content:space-between}
.bars span{display:block;height:2px;background:currentColor;border-radius:1px}
@media (max-width:720px){
  :host([sticky]){position:static}
  .toggle{display:inline-flex}
  .nav{display:none;order:3;width:100%;flex-direction:column;align-items:stretch;padding-top:var(--pt-space-2,8px);border-top:1px solid var(--pt-border-subtle)}
  .nav.open{display:flex}
  .actions{display:none;order:4;width:100%;flex-wrap:wrap;padding:var(--pt-space-2,8px) 2px 4px;border-top:1px solid var(--pt-border-subtle)}
  .actions.open{display:flex}
}
@media (forced-colors:active){:host{border-bottom:2px solid CanvasText}.toggle{border:2px solid ButtonText}}
`;

export class PtNavbar extends PintaElement {
  static observedAttributes = ['label', 'menu-label', 'open', 'lang'];
  private _onLang = () => this._sync();
  private _nav: HTMLElement;
  private _actions: HTMLDivElement;
  private _toggle: HTMLButtonElement;

  constructor() {
    super();
    this.applyStyles('pt-navbar', CSS);
    const navId = nextUid('pt-nav');
    this.initTemplate(
      `<header class="inner" part="navbar">` +
        `<div class="brand" part="brand"><slot name="brand"></slot></div>` +
        `<button type="button" class="toggle" part="toggle" aria-expanded="false" aria-controls="${navId}" aria-label="Toggle navigation">` +
        `<span class="bars" aria-hidden="true"><span></span><span></span><span></span></span></button>` +
        `<nav class="nav" id="${navId}" part="nav" aria-label="Primary"><slot></slot></nav>` +
        `<div class="actions" part="actions"><slot name="actions"></slot></div>` +
        `</header>`,
      '.inner',
    );
    this._nav = this._shadow.querySelector('.nav')!;
    this._actions = this._shadow.querySelector('.actions')!;
    this._toggle = this._shadow.querySelector('.toggle')!;
    this._toggle.addEventListener('click', () => {
      this.open = !this.open;
      this.emit('pt-nav-toggle', { open: this.open });
    });
  }

  connectedCallback(): void {
    this._sync();
    this.addEventListener('keydown', this._onKeydown);
    document.addEventListener('pt-lang-change', this._onLang);
  }

  disconnectedCallback(): void {
    this.removeEventListener('keydown', this._onKeydown);
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  private _onKeydown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.open) {
      e.preventDefault();
      this.open = false;
      this._toggle.focus();
      this.emit('pt-nav-toggle', { open: false });
    }
  };

  attributeChangedCallback(): void {
    this._sync();
  }

  get open(): boolean {
    return this.getBool('open');
  }
  set open(v: boolean) {
    this.setBool('open', v);
  }

  private _sync(): void {
    const fil = this.isFilipino();
    this._nav.setAttribute('aria-label', this.getAttribute('label') ?? (fil ? 'Pangunahing nabigasyon' : 'Primary'));
    this._toggle.setAttribute('aria-label', this.getAttribute('menu-label') ?? (fil ? 'Buksan o isara ang menu' : 'Toggle navigation'));
    this._toggle.setAttribute('aria-expanded', String(this.open));
    this._nav.classList.toggle('open', this.open);
    this._actions.classList.toggle('open', this.open);
  }
}

defineComponent('pt-navbar', PtNavbar);
