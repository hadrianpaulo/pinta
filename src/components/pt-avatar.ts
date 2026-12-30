import { PintaElement, defineComponent } from '../core/base';

const CSS = /*css*/ `
:host{display:inline-flex;vertical-align:middle;font-family:var(--pt-font-sans)}
.av{display:inline-flex;align-items:center;justify-content:center;overflow:hidden;width:44px;height:44px;border-radius:50%;border:var(--pt-border-width,1px) solid var(--ab,var(--pt-border));background:var(--ag,var(--pt-tonal-bg));color:var(--af,var(--pt-tonal-fg));font:700 var(--pt-text-sm,.875rem)/1 var(--pt-font-sans);letter-spacing:.03em;user-select:none;flex-shrink:0}
.av.sm{width:36px;height:36px;font-size:var(--pt-text-xs,.75rem)}
.av.lg{width:56px;height:56px;font-size:var(--pt-text-lg,1.125rem)}
.av.loko,.av.sibukaw{--ag:var(--pt-danger-bg);--af:var(--pt-danger-fg);--ab:var(--pt-danger-border)}
.av.tayum{--ag:var(--pt-info-bg);--af:var(--pt-info-fg);--ab:var(--pt-info-border)}
.av.anahaw{--ag:var(--pt-success-bg);--af:var(--pt-success-fg);--ab:var(--pt-success-border)}
.av.dulaw{--ag:var(--pt-warning-bg);--af:var(--pt-warning-fg);--ab:var(--pt-warning-border)}
.av.sambong{--ag:var(--pt-surface-raised);--af:var(--pt-accent-sambong);--ab:var(--pt-accent-sambong)}
.av.lagundi{--ag:var(--pt-info-bg);--af:var(--pt-info-fg);--ab:var(--pt-accent-lagundi)}
img{width:100%;height:100%;object-fit:cover;display:block}
@media (forced-colors:active){.av{border:2px solid CanvasText}}
`;

const TONES = ['loko', 'tayum', 'anahaw', 'dulaw'] as const;
const HASH_TONES = ['tayum', 'anahaw', 'dulaw', 'sambong'] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function hashTone(name: string): (typeof HASH_TONES)[number] {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) | 0;
  return HASH_TONES[Math.abs(h) % HASH_TONES.length];
}

/**
 * Identity avatar with automatic Tipid Data initials fallback (`<pt-avatar>`).
 * Never fetches `src` when deferred in Lite mode.
 */
export class PtAvatar extends PintaElement {
  static observedAttributes = ['name', 'src', 'alt', 'size', 'tone', 'defer'];
  private _failed = false;
  private _onPower = () => { if (this._rendered) this._render(); };

  connectedCallback(): void {
    this.applyStyles('pt-avatar', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(`<span class="av" part="avatar"></span>`, '.av');
    }
    document.documentElement?.addEventListener('pt-power-change', this._onPower);
    this._render();
  }

  disconnectedCallback(): void {
    document.documentElement?.removeEventListener('pt-power-change', this._onPower);
  }

  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (name === 'src' && oldVal !== newVal) this._failed = false;
    if (this._rendered) this._render();
  }

  private _shouldDefer(): boolean {
    const d = this.getAttribute('defer') ?? 'auto';
    if (d === 'never') return false;
    if (d === 'always') return true;
    return this.isLiteMode();
  }

  private _render(): void {
    const box = this._shadow.querySelector<HTMLElement>('.av');
    if (!box) return;
    const name = this.getAttribute('name') ?? '';
    const explicitAlt = this.getAttribute('alt');
    const decorative = explicitAlt === '';
    const alt = explicitAlt ?? name;
    const rawSize = this.getAttribute('size');
    const size = rawSize === 'sm' || rawSize === 'lg' ? rawSize : '';
    const rawTone = this.getAttribute('tone') ?? 'auto';
    const tone = rawTone === 'sibukaw' || rawTone === 'sambong' || rawTone === 'lagundi' || (TONES as readonly string[]).includes(rawTone) ? rawTone : hashTone(name || 'pinta');

    box.className = `av ${size} ${tone}`.trim();
    const src = this.getAttribute('src') ?? '';
    if (src && !this._failed && !this._shouldDefer()) {
      box.removeAttribute('role');
      box.removeAttribute('aria-label');
      if (decorative) box.setAttribute('aria-hidden', 'true');
      else box.removeAttribute('aria-hidden');
      const existing = box.querySelector('img');
      if (existing && existing.getAttribute('src') === src) {
        existing.alt = decorative ? '' : (alt || this.t('avatar.label', 'Avatar', 'Avatar'));
        return;
      }
      const img = document.createElement('img');
      img.src = src;
      img.alt = decorative ? '' : (alt || this.t('avatar.label', 'Avatar', 'Avatar'));
      img.loading = 'lazy';
      img.decoding = 'async';
      img.setAttribute('part', 'image');
      img.addEventListener('error', () => {
        this._failed = true;
        this._render();
      });
      box.replaceChildren(img);
    } else {
      if (decorative) {
        box.removeAttribute('role');
        box.removeAttribute('aria-label');
        box.setAttribute('aria-hidden', 'true');
      } else {
        box.removeAttribute('aria-hidden');
        box.setAttribute('role', 'img');
        box.setAttribute('aria-label', alt || this.t('avatar.label', 'Avatar', 'Avatar'));
      }
      box.textContent = getInitials(name);
    }
  }
}

defineComponent('pt-avatar', PtAvatar);
