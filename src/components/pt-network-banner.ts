import { PintaElement, defineComponent } from '../core/base';
import { detectLowPowerEnvironment, setPowerMode } from '../core/environment';

type NetStatus = 'online' | 'slow' | 'offline' | 'saver';

interface NetCopy { msg: string; retry: string; saver: string; saverOff: string }

const COPY: Record<'en' | 'fil', Record<NetStatus, NetCopy>> = {
  en: {
    online: { msg: 'Connected. Ready to sync.', retry: 'Retry', saver: 'Tipid Data', saverOff: 'Turn Off Tipid Data' },
    slow: { msg: 'Weak signal detected. Showing lightweight view.', retry: 'Retry', saver: 'Tipid Data', saverOff: 'Turn Off Tipid Data' },
    offline: { msg: 'No connection. Showing saved items.', retry: 'Tap to retry', saver: 'Tipid Data', saverOff: 'Turn Off Tipid Data' },
    saver: { msg: 'Tipid Data is on. Heavy media paused to save MB.', retry: 'Check signal', saver: 'Tipid Data', saverOff: 'Turn Off Tipid Data' },
  },
  fil: {
    online: { msg: 'Online na. Handa nang mag-sync.', retry: 'Subukan ulit', saver: 'Tipid Data', saverOff: 'I-off ang Tipid Data' },
    slow: { msg: 'Mahina ang signal. Pinagaan muna ang view.', retry: 'Subukan ulit', saver: 'Tipid Data', saverOff: 'I-off ang Tipid Data' },
    offline: { msg: 'Walang signal. Mga naka-save lang muna ang makikita.', retry: 'Subukan ulit', saver: 'Tipid Data', saverOff: 'I-off ang Tipid Data' },
    saver: { msg: 'Naka-on ang Tipid Data. Naka-pause muna ang malalaking larawan para makatipid ng data.', retry: 'I-check ang signal', saver: 'Tipid Data', saverOff: 'I-off ang Tipid Data' },
  },
};

const CSS = /*css*/ `
:host{display:block}
.bar{
  display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--pt-space-2,8px) var(--pt-space-4,16px);
  padding:var(--pt-space-2,8px) var(--pt-space-4,16px);
  border-radius:var(--pt-radius-md,8px);
  border:var(--pt-border-width,1px) solid var(--pt-info-border);
  background:var(--pt-info-bg);color:var(--pt-info-fg);
  font:500 var(--pt-text-sm,.875rem)/1.35 var(--pt-font-sans);
}
.bar.online{background:var(--pt-success-bg);color:var(--pt-success-fg);border-color:var(--pt-success-border)}
.bar.slow,.bar.saver{background:var(--pt-warning-bg);color:var(--pt-warning-fg);border-color:var(--pt-warning-border)}
.bar.offline{background:var(--pt-net-offline-bg,var(--pt-danger-bg));color:var(--pt-net-offline-fg,var(--pt-danger-fg));border-color:var(--pt-net-offline-border,var(--pt-danger-border))}
.msg{display:inline-flex;align-items:center;gap:var(--pt-space-2,8px);font-weight:600}
.mark{width:0;height:0;flex-shrink:0;border:4px solid currentColor;transform:rotate(45deg)}
.actions{display:flex;flex-wrap:wrap;gap:var(--pt-space-2,8px)}
button{
  min-height:var(--pt-touch-min,44px);padding:0 var(--pt-space-3,12px);
  border-radius:var(--pt-radius-sm,4px);border:1px solid currentColor;
  background:transparent;color:inherit;font:600 var(--pt-text-xs,.75rem)/1 var(--pt-font-sans);cursor:pointer;
}
button:hover{background:rgba(128,128,128,.16)}
.bar.offline .retry,.bar.slow .retry{border-width:2px;font-weight:700}
.saver[aria-pressed="true"]{background:var(--pt-warning-fg);color:var(--pt-warning-bg);border-color:var(--pt-warning-fg)}
.bar.online .saver[aria-pressed="true"]{background:var(--pt-success-fg);color:var(--pt-success-bg);border-color:var(--pt-success-fg)}
.bar.offline .saver[aria-pressed="true"]{background:var(--pt-net-offline-fg,var(--pt-danger-fg));color:var(--pt-net-offline-bg,var(--pt-danger-bg));border-color:var(--pt-net-offline-fg,var(--pt-danger-fg))}
@media (forced-colors:active){.bar{border:2px solid CanvasText}}
`;

interface ConnLike {
  addEventListener?: (type: string, cb: () => void) => void;
  removeEventListener?: (type: string, cb: () => void) => void;
}

export class PtNetworkBanner extends PintaElement {
  static observedAttributes = ['status', 'lang', 'show-online'];

  private _bar: HTMLDivElement;
  private _text: HTMLSpanElement;
  private _retryBtn: HTMLButtonElement;
  private _saverBtn: HTMLButtonElement;
  private _autoBound = false;

  constructor() {
    super();
    this.applyStyles('pt-network-banner', CSS);
    this.initTemplate(
      `<div class="bar" part="banner" role="status" aria-live="polite">` +
        `<span class="msg"><span class="mark" aria-hidden="true"></span><span class="txt" part="message"></span></span>` +
        `<div class="actions">` +
        `<button type="button" class="retry" part="retry"></button>` +
        `<button type="button" class="saver" part="saver"></button>` +
        `</div></div>`,
      '.bar',
    );
    this._bar = this._shadow.querySelector('.bar')!;
    this._text = this._shadow.querySelector('.txt')!;
    this._retryBtn = this._shadow.querySelector('.retry')!;
    this._saverBtn = this._shadow.querySelector('.saver')!;

    this._retryBtn.addEventListener('click', () => this.emit('pt-retry', { status: this._effectiveStatus() }));
    this._saverBtn.addEventListener('click', () => {
      const next = this.isLiteMode() ? 'standard' : 'lite';
      setPowerMode(next);
      this.emit('pt-toggle-saver', { lite: next === 'lite' });
    });
  }

  connectedCallback(): void {
    this._bindNetworkEvents();
    this._sync();
  }

  disconnectedCallback(): void {
    if (this._autoBound && typeof window !== 'undefined') {
      window.removeEventListener('online', this._onNetChange);
      window.removeEventListener('offline', this._onNetChange);
      document.documentElement?.removeEventListener('pt-power-change', this._onNetChange);
      document.removeEventListener('pt-lang-change', this._onNetChange);
      ((navigator as Navigator & { connection?: ConnLike })?.connection)?.removeEventListener?.('change', this._onNetChange);
      this._autoBound = false;
    }
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  private _bindNetworkEvents(): void {
    if (this._autoBound || typeof window === 'undefined') return;
    window.addEventListener('online', this._onNetChange);
    window.addEventListener('offline', this._onNetChange);
    document.documentElement?.addEventListener('pt-power-change', this._onNetChange);
    document.addEventListener('pt-lang-change', this._onNetChange);
    ((navigator as Navigator & { connection?: ConnLike })?.connection)?.addEventListener?.('change', this._onNetChange);
    this._autoBound = true;
  }

  private _onNetChange = (): void => {
    this._sync();
  };

  private _effectiveStatus(): NetStatus {
    const explicit = this.getAttribute('status');
    if (explicit === 'online' || explicit === 'slow' || explicit === 'offline' || explicit === 'saver') return explicit;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
    const snap = detectLowPowerEnvironment();
    if (snap.saveData || this.isLiteMode()) return 'saver';
    if (snap.effectiveType === 'slow-2g' || snap.effectiveType === '2g' || snap.effectiveType === '3g') return 'slow';
    return 'online';
  }

  private _sync(): void {
    const status = this._effectiveStatus();
    const lang: 'en' | 'fil' = this.isFilipino() ? 'fil' : 'en';
    const copy = COPY[lang][status];
    this.hidden = status === 'online' && !this.hasAttribute('show-online') && this.getAttribute('status') !== 'online';

    this._bar.className = `bar ${status}`;
    this._bar.setAttribute('role', status === 'offline' ? 'alert' : 'status');
    this._bar.setAttribute('aria-live', status === 'offline' ? 'assertive' : 'polite');
    this._text.textContent = this.textContent?.trim() || this.t(`net.${status}`, copy.msg, COPY.fil[status].msg);
    this._retryBtn.textContent = this.t('net.retry', copy.retry, COPY.fil[status].retry);
    this._retryBtn.hidden = status === 'online';
    const isLite = this.isLiteMode();
    this._saverBtn.textContent = isLite ? this.t('net.saverOff', copy.saverOff, COPY.fil[status].saverOff) : this.t('net.saverBtn', copy.saver, COPY.fil[status].saver);
    this._saverBtn.setAttribute('aria-pressed', String(isLite));
  }
}

defineComponent('pt-network-banner', PtNetworkBanner);
