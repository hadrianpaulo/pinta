import { PintaElement, defineComponent, nextUid } from '../core/base';

const CSS = /*css*/ `
:host{display:block;font-family:var(--pt-font-sans)}
.f,.ls{display:grid;gap:6px;margin:0;padding:0;list-style:none;font-size:var(--pt-text-xs,.75rem)}
.l,.c{font:600 var(--pt-text-sm,.875rem)/1.3 inherit;color:var(--pt-ink)}
.c{color:var(--pt-tonal-fg)}
.z{display:grid;place-items:center;gap:4px;width:100%;min-height:5rem;padding:16px;border-radius:var(--pt-radius-md,8px);border:1.5px dashed var(--pt-border);background:var(--pt-surface);color:var(--pt-ink-muted);font:inherit;cursor:pointer}
.z:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:2px}
.z.dr{border-color:var(--pt-tonal-fg);background:var(--pt-tonal-bg)}
.z.inv{border-color:var(--pt-danger-border);background:var(--pt-danger-bg)}
.z:disabled{opacity:.56;cursor:not-allowed}
.m{margin:0;font-weight:600;color:var(--pt-warning-fg)}
.m.err{color:var(--pt-danger-fg)}
.it{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-block:4px;padding-inline:10px 4px;border-radius:var(--pt-radius-sm,4px);border:1px solid var(--pt-border-subtle);background:var(--pt-surface-raised)}
.it span{min-width:0;overflow-wrap:anywhere}
.rm{min-width:var(--pt-touch-min,44px);min-height:var(--pt-touch-min,44px);border:0;background:none;color:inherit;border-radius:var(--pt-radius-sm,4px);cursor:pointer}
.rm:focus-visible{outline:var(--pt-focus-width,2px) solid var(--pt-focus);outline-offset:-2px}
@media (forced-colors:active){.z,.it{border:2px solid FieldText}}
`;

const fmt = (b: number) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`);

function matchesAccept(f: File, accept: string): boolean {
  if (!accept.trim()) return true;
  return accept.split(',').some((raw) => {
    const r = raw.trim().toLowerCase();
    if (!r) return false;
    if (r.startsWith('.')) return f.name.toLowerCase().endsWith(r);
    if (r.endsWith('/*')) return f.type.toLowerCase().startsWith(r.slice(0, -1));
    return f.type.toLowerCase() === r;
  });
}

/**
 * Low-bandwidth form-associated file picker and dropzone (`<pt-file-input>`).
 * Surfaces Tipid Data size warnings and optional client-side image compression.
 */
export class PtFileInput extends PintaElement {
  static formAssociated = true;
  static observedAttributes = ['label', 'name', 'accept', 'multiple', 'disabled', 'required', 'error', 'warn-kb', 'max-kb', 'compress', 'max-width', 'quality', 'lang'];

  private _id = nextUid('pt-file');
  private _files: File[] = [];
  private _szErr = '';
  private _formDisabled = false;
  private _in!: HTMLInputElement;
  private _z!: HTMLButtonElement;
  private _ls!: HTMLUListElement;
  private _onLang = () => { if (this._rendered) this._sync(); };

  constructor() { super({ delegatesFocus: true }); }

  get name(): string { return this.getAttribute('name') ?? ''; }
  set name(v: string) { v ? this.setAttribute('name', v) : this.removeAttribute('name'); }
  get files(): File[] { return [...this._files]; }
  get disabled(): boolean { return this.getBool('disabled') || this._formDisabled; }
  set disabled(v: boolean) { this.setBool('disabled', v); }
  get error(): string { return this.getAttribute('error') ?? this._szErr; }
  set error(v: string) { v ? this.setAttribute('error', v) : this.removeAttribute('error'); }

  connectedCallback(): void {
    this.applyStyles('pt-file-input', CSS);
    if (!this._rendered) {
      this._rendered = true;
      this.initTemplate(
        `<div class="f" part="field"><span class="l" id="${this._id}-l" part="label"></span><button type="button" class="z" part="dropzone" aria-describedby="${this._id}-l"><span class="c"></span><span class="h"></span></button><input type="file" hidden><ul class="ls" part="list" hidden></ul><p class="m" id="${this._id}-m" hidden></p></div>`,
        '.f',
      );
      this._in = this._shadow.querySelector('input')!;
      this._z = this._shadow.querySelector('.z')!;
      this._ls = this._shadow.querySelector('.ls')!;
      this._z.onclick = () => this._in.click();
      this._z.ondragover = (e) => { e.preventDefault(); if (!this.disabled) this._z.classList.add('dr'); };
      this._z.ondragleave = () => this._z.classList.remove('dr');
      this._z.ondrop = (e) => {
        e.preventDefault();
        this._z.classList.remove('dr');
        if (this.disabled || !e.dataTransfer?.files.length) return;
        const acc = this.getAttribute('accept') ?? '';
        const ok = [...e.dataTransfer.files].filter((f) => matchesAccept(f, acc));
        if (ok.length) void this._add(ok);
      };
      this._in.onchange = () => {
        const list = this._in.files?.length ? [...this._in.files] : [];
        this._in.value = '';
        if (list.length) void this._add(list);
      };
    }
    document.addEventListener('pt-lang-change', this._onLang);
    this._sync();
  }

  disconnectedCallback(): void { document.removeEventListener('pt-lang-change', this._onLang); }
  attributeChangedCallback(): void { if (this._rendered) this._sync(); }
  formResetCallback(): void { this._files = []; this._szErr = ''; this._in.value = ''; this.removeAttribute('error'); this._sync(); }
  formDisabledCallback(d: boolean): void { this._formDisabled = d; if (this._rendered) this._sync(); }
  formStateRestoreCallback(s: string | File | FormData | null): void { if (s instanceof File) { this._files = [s]; this._sync(); } }
  checkValidity(): boolean { return this.disabled || ((!this.getBool('required') || this._files.length > 0) && !this.error); }
  reportValidity(): boolean { const ok = this.checkValidity(); if (!ok) { this._internals?.reportValidity?.(); this._z?.focus(); } return ok; }

  private _emit(): void {
    this.emit('pt-change', { files: this.files, name: this.name, totalBytes: this._files.reduce((s, f) => s + f.size, 0) });
  }

  private async _add(raw: File[]): Promise<void> {
    const out = this.getBool('compress') && typeof createImageBitmap === 'function'
      ? await Promise.all(raw.map(async (f) => {
          if (!f.type.startsWith('image/')) return f;
          try {
            const b = await createImageBitmap(f);
            const s = Math.min(1, (+this.getAttribute('max-width')! || 1280) / b.width);
            const c = document.createElement('canvas');
            c.width = Math.round(b.width * s) || 1;
            c.height = Math.round(b.height * s) || 1;
            c.getContext('2d')?.drawImage(b, 0, 0, c.width, c.height);
            b.close?.();
            const bl = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', +this.getAttribute('quality')! || .82));
            if (bl && bl.size < f.size) return new File([bl], `${f.name.replace(/\.[^.]+$/, '')}.jpg`, { type: 'image/jpeg' });
          } catch {}
          return f;
        }))
      : raw;
    const maxKb = +(this.getAttribute('max-kb') ?? 0);
    const over = maxKb > 0 && out.find((f) => f.size > maxKb * 1024);
    if (over) { this._szErr = `${over.name} > ${maxKb} KB`; return this._sync(); }
    this._szErr = '';
    this._files = this.getBool('multiple') ? [...this._files, ...out] : out.slice(0, 1);
    this._sync();
    this._emit();
  }

  private _sync(): void {
    const fil = this.isFilipino();
    const q = <T extends HTMLElement>(sel: string) => this._shadow.querySelector<T>(sel)!;
    const warnKb = +(this.getAttribute('warn-kb') ?? 500);
    const maxKb = +(this.getAttribute('max-kb') ?? 0);
    q('.l').textContent = this.getAttribute('label') ?? this.t('file.label', 'Upload file', 'Mag-upload ng file');
    q('.c').textContent = this.t('file.cta', 'Choose or drop', 'Pumili ng file');
    q('.h').textContent = `≤ ${maxKb || warnKb} KB`;
    this._in.accept = this.getAttribute('accept') ?? '';
    this._in.multiple = this.getBool('multiple');
    this._in.disabled = this._z.disabled = this.disabled;

    this._ls.hidden = !this._files.length;
    this._ls.replaceChildren(...this._files.map((f, i) => {
      const li = document.createElement('li');
      li.className = 'it';
      li.innerHTML = `<span></span><button type="button" class="rm">×</button>`;
      li.firstElementChild!.textContent = `${f.name} (${fmt(f.size)})`;
      const btn = li.lastElementChild as HTMLElement;
      btn.setAttribute('aria-label', `${fil ? 'Alisin ang' : 'Remove'} ${f.name}`);
      btn.onclick = () => {
        this._files.splice(i, 1);
        this._sync();
        this._emit();
        const rms = this._ls.querySelectorAll<HTMLButtonElement>('.rm');
        (rms[Math.min(i, rms.length - 1)] ?? this._z)?.focus();
      };
      return li;
    }));

    const bytes = this._files.reduce((s, f) => s + f.size, 0);
    const err = this.error;
    const warn = !err && warnKb > 0 && bytes > warnKb * 1024;
    const mEl = q('.m');
    mEl.className = err ? 'm err' : 'm';
    mEl.setAttribute('role', err ? 'alert' : 'status');
    mEl.textContent = err || (warn ? (fil ? `Malaking file (${fmt(bytes)}): malakas sa data` : `Large file (${fmt(bytes)}): high data use`) : '');
    mEl.hidden = !mEl.textContent;
    this._z.classList.toggle('inv', !!err);
    this._z.setAttribute('aria-invalid', String(!!err));
    const req = this.getBool('required');
    req ? this._z.setAttribute('aria-required', 'true') : this._z.removeAttribute('aria-required');
    this._z.setAttribute('aria-describedby', mEl.hidden ? `${this._id}-l` : `${this._id}-l ${mEl.id}`);

    if (this._internals) {
      const f = this._files;
      this._internals.setFormValue(this.disabled || !f.length ? null : f.length < 2 ? f[0] : f.reduce((d, x) => (d.append(this.name || 'f', x), d), new FormData()));
      this._internals.setValidity(
        this.disabled ? {} : err ? { customError: true } : req && !f.length ? { valueMissing: true } : {},
        err || this.t('file.required', 'File required.', 'Kailangan ng file.'),
        this._z,
      );
    }
  }
}

defineComponent('pt-file-input', PtFileInput);
