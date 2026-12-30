import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:block}
.frame{
  position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;
  width:100%;background:var(--pt-surface-alt);
  border:var(--pt-media-border,var(--pt-border-width,1px) solid var(--pt-border-subtle));
  border-radius:var(--pt-media-radius,var(--pt-radius-md,8px));
}
.frame.deferred{background-color:var(--pt-surface);background-image:var(--pt-capiz-grid-bg,none)}
img{width:100%;height:100%;object-fit:cover;display:block}
.ph{
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--pt-space-2,8px);
  padding:var(--pt-space-4,16px);text-align:center;color:var(--pt-ink);
}
.alt{margin:0;font:600 var(--pt-text-sm,.875rem)/1.35 var(--pt-font-sans);max-width:34ch}
.meta{font:600 var(--pt-text-xs,.75rem)/1 var(--pt-font-mono);color:var(--pt-ink-muted)}
.load{
  min-height:var(--pt-touch-min,44px);padding:0 var(--pt-space-4,16px);
  border-radius:var(--pt-radius-pill,999px);
  border:var(--pt-border-width,1px) solid var(--pt-border-strong);
  background:var(--pt-surface-raised);color:var(--pt-ink);
  box-shadow:var(--pt-capiz-sheen,none);
  font:600 var(--pt-text-sm,.875rem)/1 var(--pt-font-sans);cursor:pointer;
}
.load:hover{background:var(--pt-tonal-bg);color:var(--pt-tonal-fg);border-color:var(--pt-tonal-fg)}
@media (forced-colors:active){.frame{border:2px solid CanvasText;background-image:none}.load{border:2px solid ButtonText}}
`;

export class PtMedia extends PintaElement {
  static observedAttributes = ['src', 'alt', 'aspect', 'size-kb', 'defer', 'load-label', 'lang'];
  private _frame: HTMLDivElement;
  private _loaded = false;
  private _failed = false;

  constructor() {
    super();
    this.applyStyles('pt-media', CSS);
    this.initTemplate(`<div class="frame" part="frame"></div>`, '.frame');
    this._frame = this._shadow.querySelector('.frame')!;
  }

  private _onLang = (): void => {
    if (this._rendered && !this._loaded) this._render();
  };

  connectedCallback(): void {
    document.documentElement?.addEventListener('pt-power-change', this._onPower);
    document.addEventListener('pt-lang-change', this._onLang);
    this._render();
  }

  disconnectedCallback(): void {
    document.documentElement?.removeEventListener('pt-power-change', this._onPower);
    document.removeEventListener('pt-lang-change', this._onLang);
  }

  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (name === 'src' && oldVal !== newVal) {
      this._loaded = false;
      this._failed = false;
    }
    if (this._rendered) this._render();
  }

  private _onPower = (): void => {
    if ((this.getAttribute('defer') ?? 'auto') === 'auto' && !this._loaded) this._render();
  };

  /** Forces the deferred image to mount and fetch. */
  load(): void {
    this._loaded = true;
    this._failed = false;
    this._render();
    this.emit('pt-load', { src: this.getAttribute('src') ?? '' });
  }

  private _shouldDefer(): boolean {
    if (this._loaded) return false;
    const defer = this.getAttribute('defer') ?? 'auto';
    if (defer === 'never') return false;
    if (defer === 'always') return true;
    return this.isLiteMode();
  }

  private _renderPlaceholder(msg: string, btnLabel: string, kb: string | null): void {
    this._frame.classList.add('deferred');
    const ph = document.createElement('div');
    ph.className = 'ph';
    ph.setAttribute('part', 'placeholder');

    const altEl = document.createElement('p');
    altEl.className = 'alt';
    altEl.textContent = msg;
    ph.append(altEl);

    if (kb) {
      const meta = document.createElement('span');
      meta.className = 'meta';
      meta.textContent = `Tipid Data · ~${kb} KB`;
      ph.append(meta);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'load';
    btn.setAttribute('part', 'load-button');
    btn.textContent = btnLabel;
    btn.addEventListener('click', () => this.load());
    ph.append(btn);
    this._frame.replaceChildren(ph);
  }

  private _render(): void {
    this._rendered = true;
    this._frame.style.aspectRatio = this.getAttribute('aspect') ?? '16/9';
    const src = this.getAttribute('src') ?? '';
    const alt = this.getAttribute('alt') ?? '';
    const fil = this.isFilipino();
    const kb = this.getAttribute('size-kb');

    if (!src) {
      this._frame.classList.remove('deferred');
      this._frame.replaceChildren();
      return;
    }

    if (this._failed) {
      const errMsg = fil ? 'Hindi ma-load ang larawan.' : 'Could not load image.';
      const retryLabel = fil ? 'Subukan ulit' : 'Retry image';
      this._renderPlaceholder(errMsg, retryLabel, kb);
      return;
    }

    if (this._shouldDefer()) {
      const fallbackAlt = fil ? 'Naka-pause ang larawan para makatipid ng data' : 'Image paused to save data';
      const defaultBtn = fil
        ? (kb ? `I-load ang larawan (~${kb} KB)` : 'I-load ang larawan')
        : (kb ? `Load image (~${kb} KB)` : 'Load image');
      this._renderPlaceholder(alt || fallbackAlt, this.getAttribute('load-label') ?? defaultBtn, kb);
      return;
    }

    this._frame.classList.remove('deferred');
    const existing = this._frame.querySelector('img');
    if (existing && existing.getAttribute('src') === src) {
      existing.alt = alt;
      return;
    }

    const img = document.createElement('img');
    img.src = src;
    img.alt = alt;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.setAttribute('part', 'image');
    img.addEventListener('error', () => {
      this._failed = true;
      this._render();
    });
    this._frame.replaceChildren(img);
  }
}

defineComponent('pt-media', PtMedia);
