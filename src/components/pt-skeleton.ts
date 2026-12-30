import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:block}
.wrap{position:relative;display:flex;flex-direction:column;gap:var(--pt-space-2,8px)}
.b{
  display:block;border-radius:var(--pt-radius-sm,4px);
  background:var(--pt-surface-alt);border:1px solid var(--pt-border-subtle);
  animation:var(--pt-anim-override,pt-breathe 1.6s ease-in-out infinite);
}
.line{height:14px;width:100%}
.line.last{width:68%}
.rect{height:120px;border-radius:var(--pt-radius-md,8px)}
.circle{width:48px;height:48px;border-radius:50%}
.card{height:180px;border-radius:var(--pt-radius-md,8px)}
@keyframes pt-breathe{0%,100%{opacity:1}50%{opacity:.58}}
@media (forced-colors:active){.b{border:1px solid GrayText;animation:none}}
`;

export class PtSkeleton extends PintaElement {
  static observedAttributes = ['variant', 'lines', 'width', 'height', 'label', 'lang'];
  private _onLang = () => { if (this._rendered) this._render(false); };
  private _wrap: HTMLDivElement;

  constructor() {
    super();
    this.applyStyles('pt-skeleton', CSS);
    this.initTemplate(`<div class="wrap" part="skeleton" role="status" aria-busy="true"><span class="sr"></span></div>`, '.wrap');
    this._wrap = this._shadow.querySelector('.wrap')!;
  }

  connectedCallback(): void {
    document.addEventListener('pt-lang-change', this._onLang);
    this._render(true);
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  attributeChangedCallback(name: string): void {
    if (this._rendered) this._render(name !== 'label' && name !== 'lang');
  }

  private _render(rebuild: boolean): void {
    this._rendered = true;
    const rawLabel = this.getAttribute('label');
    const label = rawLabel === null ? this.t('skeleton.loading', 'Loading content…', 'Naglo-load ng content…') : rawLabel;
    const sr = this._wrap.firstElementChild as HTMLSpanElement;
    sr.textContent = label;
    if (label) {
      this._wrap.setAttribute('role', 'status');
      this._wrap.setAttribute('aria-busy', 'true');
      this._wrap.removeAttribute('aria-hidden');
    } else {
      this._wrap.removeAttribute('role');
      this._wrap.removeAttribute('aria-busy');
      this._wrap.setAttribute('aria-hidden', 'true');
    }

    if (!rebuild) return;
    while (this._wrap.children.length > 1) this._wrap.lastElementChild?.remove();

    const rawVar = this.getAttribute('variant');
    const variant = rawVar === 'rect' || rawVar === 'circle' || rawVar === 'card' ? rawVar : 'text';
    const width = this.getAttribute('width');
    const height = this.getAttribute('height');

    if (variant === 'text') {
      const count = Math.max(1, Math.min(8, Number.parseInt(this.getAttribute('lines') ?? '3', 10) || 3));
      for (let i = 0; i < count; i += 1) {
        const line = document.createElement('span');
        line.className = `b line${count > 1 && i === count - 1 ? ' last' : ''}`;
        line.setAttribute('aria-hidden', 'true');
        if (width) line.style.width = width;
        this._wrap.append(line);
      }
      return;
    }

    const block = document.createElement('span');
    block.className = `b ${variant}`;
    block.setAttribute('aria-hidden', 'true');
    if (width) block.style.width = width;
    if (height) block.style.height = height;
    this._wrap.append(block);
  }
}

defineComponent('pt-skeleton', PtSkeleton);
