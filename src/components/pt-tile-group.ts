import { PintaElement, defineComponent, nextUid } from '../core/base';

const GROUP_CSS = /*css*/ `
:host{display:block}
.group{position:relative;display:flex;flex-direction:column;gap:var(--pt-space-2,8px)}
.lbl{font:600 var(--pt-text-sm,.875rem)/1.3 var(--pt-font-sans);color:var(--pt-ink)}
.req{color:var(--pt-req,var(--pt-danger-fg));margin-inline-start:2px}
.grid{display:grid;gap:var(--pt-space-3,12px);grid-template-columns:var(--pt-tile-cols,repeat(auto-fit,minmax(min(100%,11rem),1fr)))}
.err{display:flex;align-items:flex-start;gap:6px;margin:0;font-size:var(--pt-text-xs,.75rem);font-weight:600;color:var(--pt-danger-fg)}
.err:empty{height:0;overflow:hidden}
.err::before{content:"";width:6px;height:6px;margin-top:5px;flex-shrink:0;background:currentColor;transform:rotate(45deg)}
.err:empty::before{display:none}
`;

const TILE_CSS = /*css*/ `
:host{display:block;cursor:pointer;border-radius:var(--pt-radius-md,8px);outline:none}
:host(:focus-visible){outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:var(--pt-focus-offset,2px)}
:host([disabled]),:host([aria-disabled="true"]){opacity:.56;cursor:not-allowed}
.tile{
  display:flex;align-items:flex-start;gap:var(--pt-space-3,12px);
  min-height:var(--pt-touch-min,44px);height:100%;
  padding:var(--pt-space-3,12px) var(--pt-space-4,16px);
  border-radius:var(--pt-radius-md,8px);
  border:2px solid var(--pt-border);
  background:var(--pt-surface-raised);
  color:var(--pt-ink);
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease),border-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
:host(:hover:not([disabled]):not([aria-disabled="true"])) .tile{background:var(--pt-surface);border-color:var(--pt-border-strong)}
:host([aria-checked="true"]) .tile{background:var(--pt-tonal-bg);border-color:var(--pt-primary);color:var(--pt-ink)}
.icon{display:flex;align-items:center;justify-content:center;flex-shrink:0;color:var(--pt-ink-muted)}
:host([aria-checked="true"]) .icon{color:var(--pt-tonal-fg,var(--pt-primary))}
.body{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.head{display:flex;align-items:center;justify-content:space-between;gap:var(--pt-space-2,8px)}
.heading{font:600 var(--pt-text-sm,.875rem)/1.35 var(--pt-font-sans);color:var(--pt-ink)}
.desc{font:400 var(--pt-text-xs,.75rem)/1.4 var(--pt-font-sans);color:var(--pt-ink-muted)}
.extra{font:400 var(--pt-text-xs,.75rem)/1.4 var(--pt-font-sans);color:var(--pt-ink-muted)}
.badge{display:inline-flex;align-items:center;flex-shrink:0}
.check{
  flex-shrink:0;display:grid;place-items:center;width:20px;height:20px;margin-top:1px;
  border-radius:50%;border:2px solid var(--pt-border-strong);background:var(--pt-surface-raised);
  transition:background-color var(--pt-dur-fast,120ms) var(--pt-ease),border-color var(--pt-dur-fast,120ms) var(--pt-ease);
}
:host([role="checkbox"]) .check{border-radius:var(--pt-radius-sm,4px)}
:host([aria-checked="true"]) .check{background:var(--pt-primary);border-color:var(--pt-primary);color:var(--pt-on-primary)}
.mark{display:none;width:10px;height:6px;border-left:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-1px) rotate(-45deg)}
:host([aria-checked="true"]) .mark{display:block}
@media (forced-colors:active){
  :host(:focus-visible){outline:2px solid Highlight}
  .tile{border-color:ButtonText;background:ButtonFace;color:ButtonText}
  :host([aria-checked="true"]) .tile{border-color:Highlight}
  .check{border-color:ButtonText;background:ButtonFace}
  :host([aria-checked="true"]) .check{background:Highlight;border-color:Highlight;color:HighlightText}
}
`;

/** Selectable card option used inside `<pt-tile-group>`. */
export class PtTile extends PintaElement {
  static observedAttributes = ['value', 'heading', 'description', 'checked', 'disabled'];

  private _heading: HTMLSpanElement;
  private _desc: HTMLSpanElement;
  private _iconWrap: HTMLSpanElement;
  private _badgeWrap: HTMLSpanElement;
  private _extraWrap: HTMLDivElement;

  constructor() {
    super();
    this.applyStyles('pt-tile', TILE_CSS);
    this.initTemplate(
      `<div class="tile" part="tile">` +
        `<span class="icon" part="icon" hidden><slot name="icon"></slot></span>` +
        `<span class="body" part="body">` +
        `<span class="head"><span class="heading" part="heading" hidden></span><span class="badge" part="badge" hidden><slot name="badge"></slot></span></span>` +
        `<span class="desc" part="description" hidden></span>` +
        `<div class="extra" part="content"><slot></slot></div>` +
        `</span>` +
        `<span class="check" part="indicator" aria-hidden="true"><span class="mark"></span></span>` +
        `</div>`,
      '.tile',
    );
    this._heading = this._shadow.querySelector('.heading')!;
    this._desc = this._shadow.querySelector('.desc')!;
    this._iconWrap = this._shadow.querySelector('.icon')!;
    this._badgeWrap = this._shadow.querySelector('.badge')!;
    this._extraWrap = this._shadow.querySelector('.extra')!;

    this._shadow.querySelector('slot[name="icon"]')?.addEventListener('slotchange', () => this._syncSlots());
    this._shadow.querySelector('slot[name="badge"]')?.addEventListener('slotchange', () => this._syncSlots());
    this._shadow.querySelector('slot:not([name])')?.addEventListener('slotchange', () => this._syncSlots());
  }

  connectedCallback(): void {
    this._sync();
  }

  attributeChangedCallback(): void {
    this._sync();
  }

  get value(): string {
    return this.getAttribute('value') ?? '';
  }
  set value(v: string) {
    if (v) this.setAttribute('value', v);
    else this.removeAttribute('value');
  }

  get heading(): string {
    return this.getAttribute('heading') ?? '';
  }
  set heading(v: string) {
    if (v) this.setAttribute('heading', v);
    else this.removeAttribute('heading');
  }

  get description(): string {
    return this.getAttribute('description') ?? '';
  }
  set description(v: string) {
    if (v) this.setAttribute('description', v);
    else this.removeAttribute('description');
  }

  get checked(): boolean {
    return this.getBool('checked');
  }
  set checked(v: boolean) {
    this.setBool('checked', v);
  }

  get disabled(): boolean {
    return this.getBool('disabled');
  }
  set disabled(v: boolean) {
    this.setBool('disabled', v);
  }

  private _syncSlots(): void {
    const iconSlot = this._shadow.querySelector('slot[name="icon"]') as HTMLSlotElement | null;
    const badgeSlot = this._shadow.querySelector('slot[name="badge"]') as HTMLSlotElement | null;
    const defSlot = this._shadow.querySelector('slot:not([name])') as HTMLSlotElement | null;
    this._iconWrap.hidden = !(iconSlot && iconSlot.assignedNodes().length > 0);
    this._badgeWrap.hidden = !(badgeSlot && badgeSlot.assignedNodes().length > 0);
    const hasDef = Boolean(
      defSlot && defSlot.assignedNodes().some((n) => (n.nodeType === 3 ? (n.textContent ?? '').trim().length > 0 : true)),
    );
    this._extraWrap.hidden = !hasDef;
  }

  private _sync(): void {
    const group = this.closest('pt-tile-group');
    const role = group?.getAttribute('type') === 'checkbox' ? 'checkbox' : 'radio';
    this.setAttribute('role', role);

    const heading = this.heading;
    this._heading.textContent = heading;
    this._heading.hidden = !heading;

    const desc = this.description;
    this._desc.textContent = desc;
    this._desc.hidden = !desc;

    this.setAttribute('aria-checked', String(this.checked));
    if (this.disabled || group?.hasAttribute('disabled')) this.setAttribute('aria-disabled', 'true');
    else this.removeAttribute('aria-disabled');

    this._syncSlots();
  }
}

/** Form-associated grid of selectable `<pt-tile>` options in radio or checkbox mode. */
export class PtTileGroup extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['type', 'name', 'value', 'label', 'columns', 'required', 'disabled', 'error', 'lang'];

  private _lblId: string;
  private _group: HTMLDivElement;
  private _lblText: HTMLSpanElement;
  private _req: HTMLSpanElement;
  private _err: HTMLParagraphElement;
  private _initialValue = '';
  private _hydrated = false;
  private _formDisabled = false;
  private _syncingValue = false;

  constructor() {
    super();
    this.applyStyles('pt-tile-group', GROUP_CSS);
    const seed = nextUid('pt-tg');
    this._lblId = `${seed}-l`;
    this.initTemplate(
      `<div class="group" part="group" role="radiogroup" aria-labelledby="${this._lblId}">` +
        `<span class="lbl" id="${this._lblId}" part="label"><span class="ltxt"></span><span class="req" aria-hidden="true" hidden>*</span></span>` +
        `<div class="grid" part="grid"><slot></slot></div>` +
        `<p class="err" id="${seed}-e" part="error" role="alert"></p></div>`,
      '.group',
    );
    this._group = this._shadow.querySelector('.group')!;
    this._lblText = this._shadow.querySelector('.ltxt')!;
    this._req = this._shadow.querySelector('.req')!;
    this._err = this._shadow.querySelector('.err')!;
    this._shadow.querySelector('slot')?.addEventListener('slotchange', () => this._syncTiles());
  }

  connectedCallback(): void {
    if (!this._rendered) {
      this._initialValue = this.getAttribute('value') ?? '';
      this._rendered = true;
    }
    this.addEventListener('click', this._onClick);
    this.addEventListener('keydown', this._onKeydown);
    this._sync();
  }

  disconnectedCallback(): void {
    this.removeEventListener('click', this._onClick);
    this.removeEventListener('keydown', this._onKeydown);
  }

  attributeChangedCallback(): void {
    if (this._rendered && !this._syncingValue) this._sync();
  }

  get type(): 'radio' | 'checkbox' {
    return this.getAttribute('type') === 'checkbox' ? 'checkbox' : 'radio';
  }
  set type(v: 'radio' | 'checkbox') {
    this.setAttribute('type', v === 'checkbox' ? 'checkbox' : 'radio');
  }

  get name(): string {
    return this.getAttribute('name') ?? '';
  }
  set name(v: string) {
    if (v) this.setAttribute('name', v);
    else this.removeAttribute('name');
  }

  get value(): string {
    return this.getAttribute('value') ?? '';
  }
  set value(v: string) {
    if (v) this.setAttribute('value', v);
    else this.removeAttribute('value');
  }

  get values(): string[] {
    if (this.type === 'checkbox') return this._parseValues(this.value);
    return this.value ? [this.value] : [];
  }
  set values(arr: string[]) {
    const clean = Array.isArray(arr) ? arr.filter((v) => v !== '') : [];
    if (this.type === 'checkbox') this.value = clean.join(',');
    else this.value = clean[0] ?? '';
  }

  get disabled(): boolean {
    return this.getBool('disabled') || this._formDisabled;
  }
  set disabled(v: boolean) {
    this.setBool('disabled', v);
  }

  get required(): boolean {
    return this.getBool('required');
  }
  set required(v: boolean) {
    this.setBool('required', v);
  }

  get error(): string {
    return this.getAttribute('error') ?? '';
  }
  set error(v: string) {
    if (v) this.setAttribute('error', v);
    else this.removeAttribute('error');
  }

  formResetCallback(): void {
    this.value = this._initialValue;
    this.removeAttribute('error');
  }

  formDisabledCallback(disabled: boolean): void {
    this._formDisabled = disabled;
    if (this._rendered) this._sync();
  }

  formStateRestoreCallback(state: string | File | FormData | null): void {
    if (typeof FormData !== 'undefined' && state instanceof FormData) {
      const targetName = this.name;
      const entries = targetName ? state.getAll(targetName) : Array.from(state.values());
      this.values = entries.filter((v): v is string => typeof v === 'string');
      return;
    }
    if (typeof state === 'string') this.value = state;
  }

  checkValidity(): boolean {
    const hasVal = this.type === 'checkbox' ? this.values.length > 0 : this.value !== '';
    return this.disabled || ((!this.required || hasVal) && !this.error);
  }

  reportValidity(): boolean {
    const ok = this.checkValidity();
    if (!ok) {
      this._internals?.reportValidity?.();
      (this._tiles().find((t) => !t.disabled) ?? this._group).focus();
    }
    return ok;
  }

  private _parseValues(raw: string): string[] {
    if (!raw) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const part of raw.split(',')) {
      const v = part.trim();
      if (v && !seen.has(v)) {
        seen.add(v);
        out.push(v);
      }
    }
    return out;
  }

  private _setValueSilent(next: string): void {
    this._syncingValue = true;
    try {
      if (next) this.setAttribute('value', next);
      else this.removeAttribute('value');
    } finally {
      this._syncingValue = false;
    }
  }

  private _tiles(): PtTile[] {
    return Array.from(this.querySelectorAll<PtTile>(':scope > pt-tile'));
  }

  private _selectTile(tile: PtTile, focus = false, emitEvt = true): void {
    if (this.disabled || tile.disabled) return;
    if (this.type === 'checkbox') {
      const set = new Set(this._parseValues(this.value));
      if (set.has(tile.value)) set.delete(tile.value);
      else if (tile.value !== '') set.add(tile.value);
      this._setValueSilent(Array.from(set).join(','));
    } else {
      this._setValueSilent(tile.value);
    }
    this._sync();
    if (focus) tile.focus();
    if (emitEvt) {
      this.emit('pt-change', {
        value: this.value,
        values: this.values,
        name: this.name,
      });
    }
  }

  private _onClick = (e: Event): void => {
    const tile = (e.target as HTMLElement)?.closest?.('pt-tile') as PtTile | null;
    if (!tile || tile.parentElement !== this) return;
    this._selectTile(tile, false, true);
  };

  private _onKeydown = (e: KeyboardEvent): void => {
    const tiles = this._tiles();
    const cur = (e.target as HTMLElement)?.closest?.('pt-tile') as PtTile | null;
    if (!cur || cur.parentElement !== this) return;
    const enabled = tiles.map((t, i) => (this.disabled || t.disabled ? -1 : i)).filter((i) => i >= 0);
    if (!enabled.length) return;
    const pos = enabled.indexOf(tiles.indexOf(cur));

    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      this._selectTile(cur, true, true);
      return;
    }

    if (this.type !== 'radio') return;

    let nextIdx = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextIdx = enabled[(pos + 1) % enabled.length];
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextIdx = enabled[(pos - 1 + enabled.length) % enabled.length];
    else if (e.key === 'Home') nextIdx = enabled[0];
    else if (e.key === 'End') nextIdx = enabled[enabled.length - 1];
    else return;

    e.preventDefault();
    this._selectTile(tiles[nextIdx], true, true);
  };

  private _applyColumns(): void {
    const raw = (this.getAttribute('columns') ?? '').trim();
    if (!raw) {
      this.style.removeProperty('--pt-tile-cols');
      return;
    }
    if (/^\d+$/.test(raw) && Number(raw) > 0) {
      this.style.setProperty('--pt-tile-cols', `repeat(${Number(raw)}, minmax(0, 1fr))`);
    } else if (/^auto-(fit|fill)\b/.test(raw)) {
      this.style.setProperty('--pt-tile-cols', `repeat(${raw})`);
    } else {
      this.style.setProperty('--pt-tile-cols', raw);
    }
  }

  private _updateFormValue(): void {
    if (this.disabled) {
      this._internals?.setFormValue(null);
      return;
    }
    if (this.type === 'checkbox') {
      const vals = this._parseValues(this.value);
      if (!vals.length) {
        this._internals?.setFormValue(null);
        return;
      }
      if (typeof FormData !== 'undefined' && this.name) {
        try {
          const fd = new FormData();
          for (const v of vals) fd.append(this.name, v);
          this._internals?.setFormValue(fd);
          return;
        } catch {
          // Fall back to comma-joined string when FormData is unsupported.
        }
      }
      this._internals?.setFormValue(vals.join(','));
      return;
    }
    this._internals?.setFormValue(this.value || null);
  }

  private _syncTiles(): void {
    const tiles = this._tiles();
    if (!tiles.length) return;
    const isMulti = this.type === 'checkbox';

    if (!this._hydrated && !this.value) {
      const pre = tiles.filter((t) => t.checked && t.value !== '').map((t) => t.value);
      if (pre.length) {
        this._setValueSilent(isMulti ? pre.join(',') : pre[0]);
      }
    }
    this._hydrated = true;

    const selectedSet = new Set(isMulti ? this._parseValues(this.value) : this.value ? [this.value] : []);
    const checkedEnabledIdx = tiles.findIndex((t) => selectedSet.has(t.value) && !t.disabled && !this.disabled);
    const firstEnabledIdx = tiles.findIndex((t) => !t.disabled && !this.disabled);
    const radioTabIdx = checkedEnabledIdx >= 0 ? checkedEnabledIdx : firstEnabledIdx;

    tiles.forEach((t, i) => {
      const isChecked = t.value !== '' && selectedSet.has(t.value);
      const isDis = this.disabled || t.disabled;
      t.setAttribute('role', isMulti ? 'checkbox' : 'radio');
      t.checked = isChecked;
      t.setAttribute('aria-checked', String(isChecked));
      if (isDis) t.setAttribute('aria-disabled', 'true');
      else t.removeAttribute('aria-disabled');
      t.tabIndex = isMulti ? (isDis ? -1 : 0) : i === radioTabIdx ? 0 : -1;
    });
  }

  private _sync(): void {
    const isMulti = this.type === 'checkbox';
    const req = this.required;
    this._group.setAttribute('role', isMulti ? 'group' : 'radiogroup');
    this._lblText.textContent = this.getAttribute('label') ?? '';
    this._req.hidden = !req;
    if (req) this._group.setAttribute('aria-required', 'true');
    else this._group.removeAttribute('aria-required');

    const err = this.error;
    this._err.textContent = err;
    if (err) {
      this._group.setAttribute('aria-invalid', 'true');
      this._group.setAttribute('aria-errormessage', this._err.id);
      this._group.setAttribute('aria-describedby', this._err.id);
    } else {
      this._group.removeAttribute('aria-invalid');
      this._group.removeAttribute('aria-errormessage');
      this._group.removeAttribute('aria-describedby');
    }

    this._applyColumns();
    this._syncTiles();
    this._updateFormValue();

    if (this.isConnected) {
      const hasVal = isMulti ? this._parseValues(this.value).length > 0 : this.value !== '';
      if (this.disabled) this._internals?.setValidity({});
      else if (err) this._internals?.setValidity({ customError: true }, err, this._group);
      else if (req && !hasVal) {
        this._internals?.setValidity(
          { valueMissing: true },
          this.t('tileGroup.required', 'Please choose an option.', 'Pumili muna ng isa.'),
          this._group,
        );
      } else this._internals?.setValidity({});
    }
  }
}

defineComponent('pt-tile', PtTile);
defineComponent('pt-tile-group', PtTileGroup);
