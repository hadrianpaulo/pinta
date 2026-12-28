import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-sans)}
.wrap{display:flex;flex-direction:column;gap:6px}
.head{display:flex;justify-content:space-between;align-items:baseline;gap:var(--pt-space-2,8px);font-size:var(--pt-text-xs,.75rem);font-weight:600;color:var(--pt-ink)}
.val{font-family:var(--pt-font-mono);font-variant-numeric:tabular-nums;color:var(--pt-ink-muted)}
.track{position:relative;height:10px;border-radius:var(--pt-radius-pill,999px);background:var(--pt-surface-alt);border:1px solid var(--pt-border-subtle);overflow:hidden}
.fill{height:100%;width:var(--p,0%);background:var(--pf,var(--pt-primary));border-radius:inherit;transition:width var(--pt-dur-base,200ms) var(--pt-ease)}
.track.ind .fill{width:38%;position:absolute;inset-inline-start:0;animation:var(--pt-anim-override,pt-ind 1.4s ease-in-out infinite)}
.steps{display:grid;grid-template-columns:repeat(var(--n,4),1fr);gap:6px}
.seg{height:8px;border-radius:var(--pt-radius-pill,999px);background:var(--pt-surface-alt);border:1px solid var(--pt-border-subtle)}
.seg.on{background:var(--pf,var(--pt-primary));border-color:var(--pf,var(--pt-primary))}
.t-secondary{--pf:var(--pt-secondary)}
.t-success{--pf:var(--pt-success-border)}
.t-warning{--pf:var(--pt-warning-border)}
.t-danger{--pf:var(--pt-danger-border)}
[hidden]{display:none!important}
@keyframes pt-ind{0%{transform:translateX(-100%)}100%{transform:translateX(270%)}}
@media (forced-colors:active){.track,.seg{border-color:CanvasText}.fill,.seg.on{forced-color-adjust:none;background:Highlight;border-color:Highlight}}
`;

const TONES = new Set(['primary', 'secondary', 'success', 'warning', 'danger']);

/**
 * Determinate, indeterminate, and segmented step progress indicator (`<pt-progress>`).
 * Freezes indeterminate animation in Lite mode via inherited CSS tokens.
 */
export class PtProgress extends PintaElement {
  static observedAttributes = ['value', 'max', 'label', 'tone', 'steps', 'show-value', 'lang'];
  private _onLang = () => this._sync();

  connectedCallback(): void {
    this.applyStyles('pt-progress', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<div class="wrap" part="base"><div class="head" hidden><span class="lbl" part="label"></span><span class="val" part="value" hidden></span></div><div class="bar" part="bar" role="progressbar" aria-valuemin="0"></div></div>`,
        '.wrap',
      );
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
    const wrap = this._shadow.querySelector<HTMLElement>('.wrap');
    const head = this._shadow.querySelector<HTMLElement>('.head');
    const lbl = this._shadow.querySelector<HTMLElement>('.lbl');
    const valEl = this._shadow.querySelector<HTMLElement>('.val');
    const bar = this._shadow.querySelector<HTMLElement>('.bar');
    if (!wrap || !head || !lbl || !valEl || !bar) return;

    const rawTone = this.getAttribute('tone') ?? 'primary';
    const tone = TONES.has(rawTone) ? rawTone : 'primary';
    wrap.className = `wrap t-${tone}`;

    const steps = Number.parseInt(this.getAttribute('steps') ?? '0', 10) || 0;
    const rawMax = this.getAttribute('max');
    const max = Math.max(1, Number.parseFloat(rawMax ?? (steps >= 2 ? String(steps) : '100')) || (steps >= 2 ? steps : 100));
    const rawVal = this.getAttribute('value');
    const hasVal = rawVal !== null && rawVal !== '' && Number.isFinite(Number.parseFloat(rawVal));
    const val = hasVal ? Math.max(0, Math.min(max, Number.parseFloat(rawVal!))) : 0;
    const pct = Math.round((val / max) * 100);
    const filled = steps >= 2 && hasVal ? Math.round((val / max) * steps) : 0;

    const textLabel = this.getAttribute('label') ?? '';
    const defaultAria = this.t('progress.label', 'Progress', 'Progress');
    lbl.textContent = textLabel;
    const showVal = this.getBool('show-value') && hasVal;
    valEl.hidden = !showVal;
    valEl.textContent = steps >= 2 ? `${filled}/${steps}` : `${pct}%`;
    head.hidden = !textLabel && !showVal;

    bar.setAttribute('aria-valuemax', String(max));
    bar.setAttribute('aria-label', textLabel || defaultAria);
    if (hasVal) bar.setAttribute('aria-valuenow', String(val));
    else bar.removeAttribute('aria-valuenow');

    if (steps >= 2) {
      bar.className = 'bar steps';
      bar.style.setProperty('--n', String(steps));
      const frag = document.createDocumentFragment();
      for (let i = 0; i < steps; i += 1) {
        const s = document.createElement('span');
        s.className = i < filled ? 'seg on' : 'seg';
        frag.append(s);
      }
      bar.replaceChildren(frag);
    } else {
      bar.className = hasVal ? 'bar track' : 'bar track ind';
      let fill = bar.querySelector<HTMLElement>('.fill');
      if (!fill) {
        fill = document.createElement('div');
        fill.className = 'fill';
        fill.setAttribute('part', 'fill');
        bar.replaceChildren(fill);
      }
      fill.style.setProperty('--p', `${pct}%`);
    }
  }
}

defineComponent('pt-progress', PtProgress);
