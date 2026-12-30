import { PintaElement, defineComponent } from '../core/base';
import { announce } from '../core/environment';

const CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-mono)}
.box{
  border:var(--pt-border-width,1px) solid var(--pt-border-subtle);
  border-radius:var(--pt-radius-md,8px);
  background:var(--pt-surface-raised);color:var(--pt-ink);overflow:hidden;
}
.head{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:4px 6px 4px 12px;
  background:var(--pt-surface);border-bottom:1px solid var(--pt-border-subtle);
  font:700 var(--pt-text-xs,.75rem)/1 var(--pt-font-sans);color:var(--pt-ink-muted);text-transform:uppercase;letter-spacing:.06em;
}
.cp{
  min-height:var(--pt-touch-min,44px);min-width:var(--pt-touch-min,44px);padding:0 12px;
  border:1px solid transparent;border-radius:var(--pt-radius-sm,4px);
  background:transparent;color:var(--pt-ink);
  font:600 var(--pt-text-xs,.75rem)/1 var(--pt-font-sans);cursor:pointer;
}
.cp:hover{background:var(--pt-surface-alt);border-color:var(--pt-border)}
.cp:focus-visible,.body:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:-2px}
.body{padding:12px 14px;overflow-x:auto;font:400 var(--pt-text-xs,.75rem)/1.55 var(--pt-font-mono)}
::slotted(pre){margin:0;white-space:pre;font:inherit}
@media (forced-colors:active){.box{border:2px solid CanvasText}}
`;

/**
 * Accessible code snippet container (`<pt-code-block>`) with copy button and SR announcement.
 * Prefer `language="ts"` over `lang="ts"` so HTML's global BCP-47 `lang` attribute stays valid.
 */
export class PtCodeBlock extends PintaElement {
  static observedAttributes = ['language', 'lang', 'label', 'copy-label', 'copied-label'];
  private _timer?: ReturnType<typeof setTimeout>;
  private _langEl!: HTMLSpanElement;
  private _btn!: HTMLButtonElement;
  private _body!: HTMLDivElement;
  private _onLang = () => this._sync();

  constructor() { super({ delegatesFocus: true }); }

  connectedCallback(): void {
    this.applyStyles('pt-code-block', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<div class="box" part="box"><div class="head" part="header"><span class="lg"></span><button type="button" class="cp" part="copy"></button></div><div class="body" part="body" role="region" tabindex="0"><slot></slot></div></div>`,
        '.box',
      );
      this._langEl = this._shadow.querySelector('.lg')!;
      this._btn = this._shadow.querySelector('.cp')!;
      this._body = this._shadow.querySelector('.body')!;
      this._btn.addEventListener('click', this._copy);
    }
    document.addEventListener('pt-lang-change', this._onLang);
    this._sync();
  }

  disconnectedCallback(): void {
    document.removeEventListener('pt-lang-change', this._onLang);
    if (this._timer) clearTimeout(this._timer);
  }

  attributeChangedCallback(): void {
    if (this._rendered) this._sync();
  }

  private _sync(): void {
    const lg = this.getAttribute('language') ?? this.getAttribute('lang') ?? 'text';
    const regionLabel = this.getAttribute('label') ?? `${lg} code`;
    const copyLabel = this.getAttribute('copy-label') ?? this.t('code.copy', 'Copy', 'Kopyahin');
    this._langEl.textContent = lg;
    this._body.setAttribute('aria-label', regionLabel);
    this._btn.textContent = copyLabel;
    this._btn.setAttribute('aria-label', `${copyLabel} ${regionLabel}`);
  }

  private _copy = async (): Promise<void> => {
    const text = this.textContent?.trim() ?? '';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.append(ta);
      ta.select();
      try { document.execCommand?.('copy'); } catch {}
      ta.remove();
    }
    const done = this.getAttribute('copied-label') ?? this.t('code.copied', 'Copied', 'Nakopya na');
    this._btn.textContent = done;
    announce(done);
    if (this._timer) clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      if (this.isConnected) this._btn.textContent = this.getAttribute('copy-label') ?? this.t('code.copy', 'Copy', 'Kopyahin');
    }, 1800);
  };
}

defineComponent('pt-code-block', PtCodeBlock);
