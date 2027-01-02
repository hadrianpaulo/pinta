import { PintaElement, defineComponent } from '../core/base';

/** Single text run produced by `formatTallManParts`. */
export interface TallManPart {
  text: string;
  upper?: boolean;
}

const DEFAULT_TALLMAN_MAP: Record<string, string> = {
  glipizide: 'glipiZIDE',
  glyburide: 'glyBURIDE',
  hydralazine: 'hydrALAZINE',
  hydroxyzine: 'hydrOXYzine',
  prednisone: 'predniSONE',
  prednisolone: 'prednisoLONE',
  minoxidil: 'minOXIDil',
  finasteride: 'finasTERIDE',
  dutasteride: 'dutasTERIDE',
  spironolactone: 'spiroNOLACTONE',
  tretinoin: 'tretINOIN',
  azelaic: 'azelaIC',
  ketoconazole: 'ketoconAZOLE',
  clobetasol: 'clobetASOL',
  tranexamic: 'tranexamIC',
  niacinamide: 'niacinAMIDE',
  cefotaxime: 'cefoTAXime',
  ceftazidime: 'ceftaziDIME',
  metformin: 'metFORmin',
  amlodipine: 'amLODIPine',
};

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pushPart(parts: TallManPart[], text: string, upper?: boolean): void {
  if (!text) return;
  const last = parts[parts.length - 1];
  if (last && Boolean(last.upper) === Boolean(upper)) {
    last.text += text;
    return;
  }
  parts.push(upper ? { text, upper: true } : { text });
}

/**
 * Splits text into plain and Tall Man uppercase runs for look-alike/sound-alike drug names.
 * Matching is case-insensitive on word boundaries across the built-in ISMP + PH dictionary
 * merged with any caller-supplied `customMap`.
 */
export function formatTallManParts(text: string, customMap?: Record<string, string>): TallManPart[] {
  if (!text) return [];
  const merged: Record<string, string> = { ...DEFAULT_TALLMAN_MAP };
  if (customMap) {
    for (const [k, v] of Object.entries(customMap)) {
      if (k) merged[k.toLowerCase()] = v;
    }
  }
  const keys = Object.keys(merged).sort((a, b) => b.length - a.length);
  if (!keys.length) return [{ text }];

  const rx = new RegExp(`\\b(${keys.map(escapeRegExp).join('|')})\\b`, 'gi');
  const parts: TallManPart[] = [];
  let cursor = 0;

  for (const match of text.matchAll(rx)) {
    const idx = match.index ?? 0;
    if (idx > cursor) pushPart(parts, text.slice(cursor, idx));
    const replacement = merged[match[0].toLowerCase()] ?? match[0];
    const segs = replacement.match(/[A-Z]+|[^A-Z]+/g) ?? [replacement];
    for (const seg of segs) {
      pushPart(parts, seg, /^[A-Z]+$/.test(seg));
    }
    cursor = idx + match[0].length;
  }

  if (cursor < text.length) pushPart(parts, text.slice(cursor));
  return parts;
}

const CSS = /*css*/ `
:host{position:relative;display:inline}
.tm{
  font-weight:800;
  text-decoration:underline;
  text-decoration-color:var(--pt-accent-sambong,var(--pt-primary));
  text-decoration-thickness:2px;
  text-underline-offset:2px;
  letter-spacing:.02em;
}
@media (forced-colors:active){.tm{text-decoration-color:Highlight}}
@media print{.tm{font-weight:800;text-decoration:underline;text-decoration-color:currentColor}}
`;

/**
 * Renders drug names with ISMP/PH Tall Man lettering visually while keeping
 * the screen-reader announcement natural and un-spelled.
 */
export class PtTallman extends PintaElement {
  static observedAttributes = ['text'];

  private _sr: HTMLSpanElement;
  private _vis: HTMLSpanElement;
  private _observer: MutationObserver | null = null;

  constructor() {
    super();
    this.applyStyles('pt-tallman', CSS);
    this.initTemplate(
      `<span class="sr"></span><span class="vis" part="text" aria-hidden="true"></span><slot hidden></slot>`,
      '.vis',
    );
    this._sr = this._shadow.querySelector('.sr')!;
    this._vis = this._shadow.querySelector('.vis')!;
    this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._sync());
  }

  connectedCallback(): void {
    this._sync();
    if (typeof MutationObserver !== 'undefined' && !this._observer) {
      this._observer = new MutationObserver(() => this._sync());
      this._observer.observe(this, { childList: true, characterData: true, subtree: true });
    }
  }

  disconnectedCallback(): void {
    this._observer?.disconnect();
    this._observer = null;
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  get text(): string {
    return this.getAttribute('text') ?? '';
  }
  set text(v: string) {
    if (v) this.setAttribute('text', v);
    else this.removeAttribute('text');
  }

  private _sync(): void {
    const plain = this.hasAttribute('text') ? this.getAttribute('text') ?? '' : this.textContent ?? '';
    this._sr.textContent = plain;

    const frag = document.createDocumentFragment();
    for (const part of formatTallManParts(plain)) {
      if (part.upper) {
        const strong = document.createElement('strong');
        strong.className = 'tm';
        strong.setAttribute('part', 'upper');
        strong.textContent = part.text;
        frag.append(strong);
      } else {
        frag.append(document.createTextNode(part.text));
      }
    }
    this._vis.replaceChildren(frag);
  }
}

defineComponent('pt-tallman', PtTallman);
