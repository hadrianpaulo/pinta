import './setup';
import { beforeEach, describe, expect, test } from 'bun:test';
import '../src/index';
import type { PtButton } from '../src/components/pt-button';
import type { PtCard } from '../src/components/pt-card';
import type { PtInput } from '../src/components/pt-input';
import type { PtSwitch } from '../src/components/pt-switch';
import type { PtBadge } from '../src/components/pt-badge';
import type { PtDialog } from '../src/components/pt-dialog';
import type { PtNetworkBanner } from '../src/components/pt-network-banner';
import type { PtMedia } from '../src/components/pt-media';
import type { PtWeaveDivider } from '../src/components/pt-weave-divider';
import { PtToast } from '../src/components/pt-toast';
import type { PtFileInput } from '../src/components/pt-file-input';
import type { PtAccordionItem } from '../src/components/pt-accordion';
import type { PtTabs } from '../src/components/pt-tabs';
import type { PtSelect } from '../src/components/pt-select';
import type { PtCheckbox } from '../src/components/pt-checkbox';
import type { PtRadioGroup } from '../src/components/pt-radio';
import type { PtDrawer } from '../src/components/pt-drawer';
import type { PtNavbar } from '../src/components/pt-navbar';
import type { PtPagination } from '../src/components/pt-pagination';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PtTable } from '../src/components/pt-table';
import type { PtAlert } from '../src/components/pt-alert';
import type { PtTextarea } from '../src/components/pt-textarea';
import type { PtProgress } from '../src/components/pt-progress';
import type { PtBreadcrumbs } from '../src/components/pt-breadcrumbs';
import type { PtAvatar } from '../src/components/pt-avatar';
import type { PtTooltip } from '../src/components/pt-tooltip';
import type { PtMenu, PtMenuItem } from '../src/components/pt-menu';
import type { PtChip } from '../src/components/pt-chip';
import type { PtOtpInput } from '../src/components/pt-otp-input';
import type { PtCombobox } from '../src/components/pt-combobox';
import type { PtDateInput } from '../src/components/pt-date-input';
import { getEnvironmentState, registerLocale, setLanguage, setPowerMode, setTheme } from '../src/core/environment';
import { bindPintaEvents, registerPintaForReact } from '../src/frameworks/react';
import { isPintaCustomElement, pintaVueCompilerOptions, pintaVuePlugin } from '../src/frameworks/vue';

beforeEach(() => {
  document.body.innerHTML = '';
  delete document.documentElement.dataset.power;
});

describe('Pinta Web Components: Core Behavior & Regression Tests', () => {
  test('pt-button supports tonal/danger/pressed, stops loading click bubble, and removes disabled link href', () => {
    const form = document.createElement('form');
    let submitted = false;
    let hostClicks = 0;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      submitted = true;
    });

    const btn = document.createElement('pt-button') as PtButton;
    btn.setAttribute('variant', 'danger');
    btn.setAttribute('type', 'submit');
    btn.setAttribute('pressed', 'true');
    btn.textContent = 'Delete';
    btn.addEventListener('click', () => {
      hostClicks += 1;
    });
    form.append(btn);
    document.body.append(form);

    const inner = btn.shadowRoot!.querySelector('button')!;
    expect(inner.className).toContain('danger');
    expect(inner.getAttribute('aria-pressed')).toBe('true');
    inner.click();
    expect(submitted).toBe(true);
    expect(hostClicks).toBe(1);

    // Loading blocks submit AND host click bubbling while announcing status
    submitted = false;
    hostClicks = 0;
    btn.loading = true;
    btn.setAttribute('loading-label', 'Saving…');
    expect(inner.getAttribute('aria-busy')).toBe('true');
    expect(btn.shadowRoot!.querySelector('.sr')!.textContent).toBe('Saving…');
    inner.click();
    expect(submitted).toBe(false);
    expect(hostClicks).toBe(0);

    // Disabled link removes href completely instead of setting href=""
    const link = document.createElement('pt-button') as PtButton;
    link.setAttribute('href', '#details');
    link.setAttribute('target', '_blank');
    document.body.append(link);
    const a = link.shadowRoot!.querySelector('a')!;
    expect(a.rel).toBe('noopener noreferrer');
    link.disabled = true;
    expect(a.hasAttribute('href')).toBe(false);
  });

  test('pt-card supports machuca/bato/capiz, flush lintel accent="loko|dulaw", and preserves DSD', () => {
    const card = document.createElement('pt-card') as PtCard;
    card.id = 'c1';
    card.setAttribute('variant', 'machuca');
    card.setAttribute('accent', 'loko');
    card.setAttribute('interactive', '');
    document.body.append(card);

    expect(card.shadowRoot!.querySelector('.card')!.className).toContain('machuca');
    expect(card.shadowRoot!.querySelector('.lintel')!.className).toContain('loko');
    expect(card.getAttribute('role')).toBe('button');

    let selectedId: string | null = null;
    card.addEventListener('pt-card-select', (e) => {
      selectedId = (e as CustomEvent<{ id: string | null }>).detail.id;
    });
    card.click();
    expect(selectedId).toBe('c1');

    // Verify DSD reuse: pre-existing .card element is kept, not wiped
    const card2 = document.createElement('pt-card') as PtCard;
    expect(card2.shadowRoot!.querySelector('.card')).not.toBeNull();
  });

  test('pt-input renders end-caps, maxlength counter, and NEVER refills cleared value on error', () => {
    const input = document.createElement('pt-input') as PtInput;
    input.setAttribute('label', 'Amount');
    input.setAttribute('prefix', '₱');
    input.setAttribute('suffix', 'PHP');
    input.setAttribute('maxlength', '10');
    input.setAttribute('value', '500');
    document.body.append(input);

    expect(input.shadowRoot!.querySelector('.pre')!.textContent).toBe('₱');
    expect(input.shadowRoot!.querySelector('.suf')!.textContent).toBe('PHP');
    expect(input.shadowRoot!.querySelector('.count')!.textContent).toBe('3/10');

    // User clears prefilled value, then validation sets error -> value must remain ""
    input.value = '';
    input.error = 'Minimum is ₱100';
    expect(input.value).toBe('');
    expect(input.checkValidity()).toBe(false);

    input.formResetCallback();
    expect(input.value).toBe('500');
    expect(input.error).toBe('');
  });

  test('pt-switch and pt-accordion-item preserve <slot> when label/heading attribute changes', () => {
    const sw = document.createElement('pt-switch') as PtSwitch;
    sw.setAttribute('label', 'Fallback');
    document.body.append(sw);
    expect(sw.shadowRoot!.querySelector('slot')).not.toBeNull();
    sw.textContent = 'Custom Slotted Label';
    expect(sw.shadowRoot!.querySelector('slot')).not.toBeNull();

    const item = document.createElement('pt-accordion-item') as PtAccordionItem;
    item.setAttribute('heading', 'Default Heading');
    item.setAttribute('heading-level', '2');
    document.body.append(item);
    expect(item.shadowRoot!.querySelector('slot[name="heading"]')).not.toBeNull();
    expect(item.shadowRoot!.querySelector('[role="heading"]')!.getAttribute('aria-level')).toBe('2');
  });

  test('pt-badge renders tone and diamond dot marker', () => {
    const badge = document.createElement('pt-badge') as PtBadge;
    badge.setAttribute('tone', 'success');
    badge.setAttribute('dot', '');
    badge.textContent = 'Verified';
    document.body.append(badge);

    expect(badge.shadowRoot!.querySelector('.badge')!.className).toContain('success');
    expect(badge.shadowRoot!.querySelector('.diamond')!.hasAttribute('hidden')).toBe(false);
  });

  test('pt-media reacts live to pt-power-change, supports lang="fil", and resets _loaded on src change', () => {
    setPowerMode('lite');
    const media = document.createElement('pt-media') as PtMedia;
    media.setAttribute('src', 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>');
    media.setAttribute('alt', 'Inabel loom');
    media.setAttribute('size-kb', '42');
    media.setAttribute('lang', 'fil');
    document.body.append(media);

    expect(media.shadowRoot!.querySelector('img')).toBeNull();
    const loadBtn = media.shadowRoot!.querySelector('button.load') as HTMLButtonElement;
    expect(loadBtn.textContent).toContain('I-load ang larawan');

    // Switching power mode to standard mounts image automatically
    setPowerMode('standard');
    expect(media.shadowRoot!.querySelector('img')).not.toBeNull();

    // Switching back to lite and changing src re-defers
    setPowerMode('lite');
    media.setAttribute('src', 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="10"/>');
    expect(media.shadowRoot!.querySelector('img')).toBeNull();
  });

  test('pt-tabs handles dynamic slotchange and capiz variant', () => {
    const tabs = document.createElement('pt-tabs') as PtTabs;
    tabs.setAttribute('variant', 'capiz');
    tabs.innerHTML = `<pt-tab selected>One</pt-tab><pt-tab-panel>P1</pt-tab-panel>`;
    document.body.append(tabs);

    const t2 = document.createElement('pt-tab');
    t2.textContent = 'Two';
    const p2 = document.createElement('pt-tab-panel');
    p2.textContent = 'P2';
    tabs.append(t2, p2);

    expect(t2.getAttribute('slot')).toBe('tab');
    expect(p2.getAttribute('slot')).toBe('panel');
    expect(t2.getAttribute('data-variant')).toBe('capiz');
  });

  test('pt-network-banner uses natural Filipino copy and emits pt-retry', () => {
    const banner = document.createElement('pt-network-banner') as PtNetworkBanner;
    banner.setAttribute('status', 'offline');
    banner.setAttribute('lang', 'fil');
    document.body.append(banner);

    expect(banner.shadowRoot!.querySelector('.txt')!.textContent).toContain('naka-save lang muna');
    banner.setAttribute('status', 'saver');
    expect(banner.shadowRoot!.querySelector('.txt')!.textContent).toContain('Naka-pause muna ang malalaking larawan');

    let retried = false;
    banner.addEventListener('pt-retry', () => {
      retried = true;
    });
    (banner.shadowRoot!.querySelector('.retry') as HTMLButtonElement).click();
    expect(retried).toBe(true);
  });

  test('pt-dialog opens/closes with lintel accent and explicit close reason', () => {
    const dlg = document.createElement('pt-dialog') as PtDialog;
    dlg.setAttribute('heading', 'Quick View');
    dlg.setAttribute('accent', 'tayum');
    document.body.append(dlg);

    expect(dlg.shadowRoot!.querySelector('.lintel')!.className).toContain('tayum');
    let opened = false;
    let closed = '';
    dlg.addEventListener('pt-open', () => {
      opened = true;
    });
    dlg.addEventListener('pt-close', (e) => {
      closed = (e as CustomEvent<{ reason: string }>).detail.reason;
    });

    dlg.show();
    expect(opened).toBe(true);
    dlg.close('done');
    expect(closed).toBe('done');
  });

  test('pt-weave-divider supports calado/banig/capiz/inabel and accent pigment', () => {
    const div = document.createElement('pt-weave-divider') as PtWeaveDivider;
    div.setAttribute('pattern', 'calado');
    div.setAttribute('accent', 'loko');
    div.setAttribute('label', 'Catalog');
    document.body.append(div);

    const sep = div.shadowRoot!.querySelector('[role="separator"]')!;
    expect(sep.getAttribute('aria-label')).toBe('Catalog');
    expect(sep.className).toContain('loko');
    expect(div.shadowRoot!.querySelector('.line')!.className).toContain('calado');
  });

  test('pt-toast keeps persistent live region mounted and emits pt-dismiss', () => {
    const toast = document.createElement('pt-toast') as PtToast;
    toast.setAttribute('tone', 'danger');
    toast.setAttribute('duration', '0');
    document.body.append(toast);

    const sr = toast.shadowRoot!.querySelector('.sr')!;
    expect(sr.getAttribute('role')).toBe('alert');
    expect(sr.getAttribute('aria-live')).toBe('assertive');

    toast.show('Error occurred');
    let dismissed = false;
    toast.addEventListener('pt-dismiss', () => {
      dismissed = true;
    });
    (toast.shadowRoot!.querySelector('.x') as HTMLButtonElement).click();
    expect(dismissed).toBe(true);
    expect(toast.open).toBe(false);
  });

  test('pt-select clones options, syncs value, handles errors, and resets cleanly', () => {
    const sel = document.createElement('pt-select') as PtSelect;
    sel.setAttribute('label', 'Region');
    sel.setAttribute('placeholder', 'Choose…');
    sel.setAttribute('value', 'ilocos');
    sel.innerHTML = `<option value="ncr">NCR</option><option value="ilocos">Ilocos</option>`;
    document.body.append(sel);

    const native = sel.shadowRoot!.querySelector('select')!;
    expect(native.options.length).toBe(3);
    expect(sel.value).toBe('ilocos');
    sel.value = 'ncr';
    sel.error = 'Invalid region';
    expect(sel.checkValidity()).toBe(false);
    sel.formResetCallback();
    expect(sel.value).toBe('ilocos');
    expect(sel.error).toBe('');
  });

  test('pt-checkbox supports indeterminate, label slot preservation, error, and reset', () => {
    const cb = document.createElement('pt-checkbox') as PtCheckbox;
    cb.setAttribute('label', 'Fallback');
    cb.setAttribute('indeterminate', '');
    document.body.append(cb);

    const native = cb.shadowRoot!.querySelector('input')!;
    expect(native.indeterminate).toBe(true);
    expect(cb.shadowRoot!.querySelector('slot')).not.toBeNull();

    let checked = false;
    cb.addEventListener('pt-change', (e) => { checked = (e as CustomEvent<{ checked: boolean }>).detail.checked; });
    native.checked = true;
    native.dispatchEvent(new Event('change'));
    expect(checked).toBe(true);
    expect(cb.indeterminate).toBe(false);

    cb.formResetCallback();
    expect(cb.checked).toBe(false);
  });

  test('pt-radio-group selects values, emits pt-change, and skips disabled radios', () => {
    const rg = document.createElement('pt-radio-group') as PtRadioGroup;
    rg.setAttribute('label', 'Claim');
    rg.setAttribute('value', 'cash');
    rg.innerHTML = `<pt-radio value="cash">Cash</pt-radio><pt-radio value="bank" disabled>Bank</pt-radio><pt-radio value="wallet">Wallet</pt-radio>`;
    document.body.append(rg);

    let last = '';
    rg.addEventListener('pt-change', (e) => { last = (e as CustomEvent<{ value: string }>).detail.value; });
    const radios = Array.from(rg.querySelectorAll('pt-radio'));
    radios[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(rg.value).toBe('wallet');
    expect(last).toBe('wallet');
    expect(radios[2].getAttribute('aria-checked')).toBe('true');
  });

  test('pt-drawer opens/closes with placement, accent lintel, and explicit close reason', () => {
    const drw = document.createElement('pt-drawer') as PtDrawer;
    drw.setAttribute('heading', 'Filter');
    drw.setAttribute('placement', 'start');
    drw.setAttribute('accent', 'dulaw');
    document.body.append(drw);

    expect(drw.shadowRoot!.querySelector('dialog')!.className).toContain('start');
    expect(drw.shadowRoot!.querySelector('.lintel')!.className).toContain('dulaw');
    let reason = '';
    drw.addEventListener('pt-close', (e) => { reason = (e as CustomEvent<{ reason: string }>).detail.reason; });
    drw.show();
    drw.close('applied');
    expect(reason).toBe('applied');
  });

  test('pt-navbar toggles open state and emits pt-nav-toggle', () => {
    const nav = document.createElement('pt-navbar') as PtNavbar;
    document.body.append(nav);
    let openState = false;
    nav.addEventListener('pt-nav-toggle', (e) => { openState = (e as CustomEvent<{ open: boolean }>).detail.open; });
    (nav.shadowRoot!.querySelector('.toggle') as HTMLButtonElement).click();
    expect(openState).toBe(true);
    expect(nav.open).toBe(true);
  });

  test('pt-pagination renders Filipino labels, aria-current, and emits pt-page-change', () => {
    const pg = document.createElement('pt-pagination') as PtPagination;
    pg.setAttribute('page', '2');
    pg.setAttribute('total', '5');
    pg.setAttribute('lang', 'fil');
    document.body.append(pg);

    expect(pg.shadowRoot!.querySelector('.sum')!.textContent).toBe('Pahina 2 ng 5');
    expect(pg.shadowRoot!.querySelector('[aria-current="page"]')!.textContent).toBe('2');

    let nextPage = 0;
    pg.addEventListener('pt-page-change', (e) => { nextPage = (e as CustomEvent<{ page: number }>).detail.page; });
    const btns = Array.from(pg.shadowRoot!.querySelectorAll('button'));
    btns[btns.length - 1].click();
    expect(nextPage).toBe(3);
  });

  test('pt-table wraps native table in labelled scrollable region', () => {
    const tbl = document.createElement('pt-table') as PtTable;
    tbl.setAttribute('label', 'Ledger');
    tbl.innerHTML = `<table><thead><tr><th>Ref</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>`;
    document.body.append(tbl);

    const scroller = tbl.shadowRoot!.querySelector('.scroller')!;
    expect(scroller.getAttribute('role')).toBe('region');
    expect(scroller.getAttribute('aria-label')).toBe('Ledger');
    expect(scroller.getAttribute('tabindex')).toBe('0');
  });

  test('pt-select preserves <option selected> without value attr and pt-radio-group clears cleanly without tabindex trap', () => {
    const sel = document.createElement('pt-select') as PtSelect;
    sel.setAttribute('label', 'Method');
    sel.innerHTML = `<option value="a">A</option><option value="b" selected>B</option>`;
    document.body.append(sel);
    expect(sel.value).toBe('b');

    const rg = document.createElement('pt-radio-group') as PtRadioGroup;
    rg.setAttribute('label', 'Status');
    rg.innerHTML = `<pt-radio value="x" checked>X</pt-radio><pt-radio value="y">Y</pt-radio>`;
    document.body.append(rg);
    expect(rg.value).toBe('x');
    rg.value = '';
    expect(rg.value).toBe('');
    const radios = Array.from(rg.querySelectorAll('pt-radio'));
    expect(radios.some((r) => r.tabIndex === 0)).toBe(true);
    expect(radios.every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true);

    // Setting value to missing/disabled radio must NOT trap all radios at tabIndex -1
    rg.value = 'nonexistent';
    expect(radios.some((r) => r.tabIndex === 0)).toBe(true);
  });

  test('pt-pagination honors siblings="0" and uses Nakaraan/Susunod in Filipino', () => {
    const pg = document.createElement('pt-pagination') as PtPagination;
    pg.setAttribute('page', '5');
    pg.setAttribute('total', '10');
    pg.setAttribute('siblings', '0');
    pg.setAttribute('lang', 'fil');
    document.body.append(pg);

    const nums = Array.from(pg.shadowRoot!.querySelectorAll('li.num button')).map((b) => b.textContent);
    expect(nums).toEqual(['1', '5', '10']);
    expect(pg.shadowRoot!.querySelector('button[data-k="prev"]')!.textContent).toBe('Nakaraan');
  });

  test('pt-alert supports tones, danger alert role, dismissible event, and Filipino close label', () => {
    const al = document.createElement('pt-alert') as PtAlert;
    al.setAttribute('tone', 'danger');
    al.setAttribute('heading', 'Transfer blocked');
    al.setAttribute('dismissible', '');
    al.setAttribute('lang', 'fil');
    al.textContent = 'Check your balance.';
    document.body.append(al);

    const box = al.shadowRoot!.querySelector('.alert')!;
    const close = al.shadowRoot!.querySelector<HTMLButtonElement>('.close')!;
    expect(box.getAttribute('role')).toBe('alert');
    expect(al.shadowRoot!.querySelector('.head')!.textContent).toBe('Transfer blocked');
    expect(close.getAttribute('aria-label')).toBe('Isara ang abiso');

    let dismissed = false;
    al.addEventListener('pt-dismiss', () => { dismissed = true; });
    close.click();
    expect(dismissed).toBe(true);
    expect(al.hidden).toBe(true);
  });

  test('pt-textarea supports value, maxlength counter, error alert, reset, and formDisabledCallback', () => {
    const ta = document.createElement('pt-textarea') as PtTextarea;
    ta.setAttribute('label', 'Landmark');
    ta.setAttribute('name', 'notes');
    ta.setAttribute('value', 'Gate 2');
    ta.setAttribute('maxlength', '40');
    document.body.append(ta);

    const inner = ta.shadowRoot!.querySelector('textarea')!;
    const count = ta.shadowRoot!.querySelector('.count')!;
    expect(ta.value).toBe('Gate 2');
    expect(count.textContent).toBe('6/40');

    let emitted = '';
    ta.addEventListener('pt-input', (e) => { emitted = (e as CustomEvent<{ value: string }>).detail.value; });
    inner.value = 'Red gate';
    inner.dispatchEvent(new Event('input', { bubbles: true }));
    expect(emitted).toBe('Red gate');
    expect(count.textContent).toBe('8/40');

    ta.error = 'Required field';
    expect(ta.shadowRoot!.querySelector('.err')!.textContent).toBe('Required field');
    expect(inner.getAttribute('aria-invalid')).toBe('true');

    ta.formDisabledCallback(true);
    expect(inner.disabled).toBe(true);
    ta.formDisabledCallback(false);
    expect(inner.disabled).toBe(false);

    ta.formResetCallback();
    expect(ta.value).toBe('Gate 2');
  });

  test('setTheme(auto) and setLanguage(fil) propagate across components via events', () => {
    const themes: string[] = [];
    const onTheme = (e: Event) => themes.push((e as CustomEvent<{ theme: string }>).detail.theme);
    document.documentElement.addEventListener('pt-theme-change', onTheme);
    setTheme('gabi');
    expect(document.documentElement.dataset.theme).toBe('gabi');
    setTheme('auto');
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(themes).toEqual(['gabi', 'auto']);
    document.documentElement.removeEventListener('pt-theme-change', onTheme);

    const dlg = document.createElement('pt-dialog') as PtDialog;
    const toast = document.createElement('pt-toast') as PtToast;
    const nav = document.createElement('pt-navbar') as PtNavbar;
    const tbl = document.createElement('pt-table') as PtTable;
    const btn = document.createElement('pt-button') as PtButton;
    btn.setAttribute('loading', '');
    document.body.append(dlg, toast, nav, tbl, btn);

    setLanguage('fil');
    expect(getEnvironmentState().lang).toBe('fil');
    expect(dlg.shadowRoot!.querySelector('.x')!.getAttribute('aria-label')).toBe('Isara ang dialog');
    expect(toast.shadowRoot!.querySelector('.x')!.getAttribute('aria-label')).toBe('Isara ang notification');
    expect(nav.shadowRoot!.querySelector('.toggle')!.getAttribute('aria-label')).toBe('Buksan o isara ang menu');
    expect(tbl.shadowRoot!.querySelector('.scroller')!.getAttribute('aria-label')).toBe('Table ng data');
    expect(btn.shadowRoot!.querySelector('.ltxt')!.textContent).toBe('Sandali lang…');
    setLanguage('en');
  });

  test('pt-input numeric attrs, pt-button aria-label/download, pt-toast action slot, and pt-card interactive guard', () => {
    const inp = document.createElement('pt-input') as PtInput;
    inp.setAttribute('type', 'number');
    inp.setAttribute('min', '1');
    inp.setAttribute('max', '50000');
    inp.setAttribute('step', '0.01');
    inp.setAttribute('enterkeyhint', 'done');
    document.body.append(inp);
    const nativeIn = inp.shadowRoot!.querySelector('input')!;
    expect(nativeIn.getAttribute('min')).toBe('1');
    expect(nativeIn.getAttribute('max')).toBe('50000');
    expect(nativeIn.getAttribute('step')).toBe('0.01');
    expect(nativeIn.getAttribute('enterkeyhint')).toBe('done');

    const linkBtn = document.createElement('pt-button') as PtButton;
    linkBtn.setAttribute('href', '#receipt');
    linkBtn.setAttribute('download', 'receipt.txt');
    linkBtn.setAttribute('aria-label', 'Download receipt');
    linkBtn.setAttribute('icon-only', '');
    document.body.append(linkBtn);
    const anchor = linkBtn.shadowRoot!.querySelector('a')!;
    expect(anchor.getAttribute('download')).toBe('receipt.txt');
    expect(anchor.getAttribute('aria-label')).toBe('Download receipt');

    const toast = document.createElement('pt-toast') as PtToast;
    toast.setAttribute('placement', 'top');
    document.body.append(toast);
    expect(toast.shadowRoot!.querySelector('slot[name="action"]')).not.toBeNull();

    const card = document.createElement('pt-card') as PtCard;
    card.setAttribute('interactive', '');
    card.innerHTML = `<pt-select label="Region"><option value="ncr">NCR</option></pt-select>`;
    document.body.append(card);
    let selected = false;
    card.addEventListener('pt-card-select', () => { selected = true; });
    card.querySelector('pt-select')!.dispatchEvent(new Event('click', { bubbles: true }));
    expect(selected).toBe(false);
  });

  test('initTemplate preserves pre-existing Declarative Shadow DOM root without duplicating markup', () => {
    const card = document.createElement('pt-card') as PtCard;
    const cards = card.shadowRoot!.querySelectorAll('.card');
    expect(cards.length).toBe(1);
    card.connectedCallback();
    expect(card.shadowRoot!.querySelectorAll('.card').length).toBe(1);
  });

  test('pt-progress supports determinate, indeterminate, segmented steps, and Filipino label', () => {
    const pr = document.createElement('pt-progress') as PtProgress;
    pr.setAttribute('value', '60');
    pr.setAttribute('show-value', '');
    document.body.append(pr);
    const bar = pr.shadowRoot!.querySelector('.bar')!;
    expect(bar.getAttribute('role')).toBe('progressbar');
    expect(bar.getAttribute('aria-valuenow')).toBe('60');
    expect(pr.shadowRoot!.querySelector('.val')!.textContent).toBe('60%');

    pr.setAttribute('steps', '4');
    pr.setAttribute('max', '4');
    pr.setAttribute('value', '3');
    expect(bar.querySelectorAll('.seg.on').length).toBe(3);

    pr.removeAttribute('value');
    expect(bar.hasAttribute('aria-valuenow')).toBe(false);

    setLanguage('fil');
    expect(bar.getAttribute('aria-label')).toBe('Progress');
    setLanguage('en');
  });

  test('pt-breadcrumbs marks last item aria-current="page" and supports Filipino nav label', () => {
    const bc = document.createElement('pt-breadcrumbs') as PtBreadcrumbs;
    bc.innerHTML = `<a href="#a">Home</a><a href="#b">Services</a><span>Clearance</span>`;
    document.body.append(bc);
    const items = Array.from(bc.children);
    expect(items[0].hasAttribute('aria-current')).toBe(false);
    expect(items[2].getAttribute('aria-current')).toBe('page');

    setLanguage('fil');
    expect(bc.shadowRoot!.querySelector('nav')!.getAttribute('aria-label')).toBe('Breadcrumb');
    setLanguage('en');
  });

  test('pt-avatar renders initials and skips img fetch in Tipid Data Lite mode', () => {
    setPowerMode('standard');
    const av = document.createElement('pt-avatar') as PtAvatar;
    av.setAttribute('name', 'Roberto Dizon');
    av.setAttribute('src', 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>');
    document.body.append(av);
    expect(av.shadowRoot!.querySelector('img')).not.toBeNull();

    setPowerMode('lite');
    expect(av.shadowRoot!.querySelector('img')).toBeNull();
    expect(av.shadowRoot!.querySelector('.av')!.textContent).toBe('RD');
    setPowerMode('standard');
  });

  test('packaging outputs node16 .js specifiers in dist/types and lists all 40 tags with rich CEM metadata', () => {
    const root = join(import.meta.dir, '..');
    const dts = readFileSync(join(root, 'dist', 'types', 'index.d.ts'), 'utf8');
    expect(dts).toContain("from './components/pt-avatar.js'");
    const cem = JSON.parse(readFileSync(join(root, 'custom-elements.json'), 'utf8')) as {
      modules: Array<{ declarations: Array<{ tagName: string; description: string; members: unknown[]; cssProperties: unknown[] }> }>;
    };
    const decls = cem.modules.flatMap((m) => m.declarations);
    const tags = decls.map((d) => d.tagName);
    expect(tags.length).toBe(48);
    expect(tags).toContain('pt-segmented');
    expect(tags).toContain('pt-stat');
    expect(tags).toContain('pt-tile-group');
    expect(tags).toContain('pt-timeline');
    expect(tags).toContain('pt-tallman');
    expect(tags).toContain('pt-bar-chart');
    expect(tags).toContain('pt-file-input');
    expect(tags).toContain('pt-toast-group');
    expect(tags).toContain('pt-otp-input');
    expect(tags).toContain('pt-combobox');
    expect(tags).toContain('pt-date-input');
    const btnDecl = decls.find((d) => d.tagName === 'pt-button')!;
    expect(btnDecl.description.length).toBeGreaterThan(5);
    expect(btnDecl.members.length).toBeGreaterThan(0);
    expect(btnDecl.cssProperties.length).toBeGreaterThan(0);

    // Side-effect-free dist/elements.js must not auto-register components at top level
    const elementsJs = readFileSync(join(root, 'dist', 'elements.js'), 'utf8');
    expect(elementsJs).not.toContain('customElements.define("pt-button"');
  });

  test('pt-tooltip syncs aria-description without mutating light DOM and opens/closes on focus and Escape', () => {
    const tip = document.createElement('pt-tooltip') as PtTooltip;
    tip.setAttribute('text', 'Copy reference code');
    tip.innerHTML = `<button type="button">Copy</button>`;
    document.body.append(tip);
    const btn = tip.querySelector('button')!;
    const box = tip.shadowRoot!.querySelector('.tip')!;
    expect(tip.children.length).toBe(1);
    expect(btn.getAttribute('aria-description')).toBe('Copy reference code');
    expect(box.hasAttribute('hidden')).toBe(true);

    tip.dispatchEvent(new Event('focusin', { bubbles: true }));
    expect(tip.open).toBe(true);
    expect(box.hasAttribute('hidden')).toBe(false);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(tip.open).toBe(false);
  });

  test('pt-menu opens from trigger, navigates items, and emits pt-menu-select', () => {
    const menu = document.createElement('pt-menu') as PtMenu;
    menu.setAttribute('label', 'Row actions');
    menu.innerHTML = `<button slot="trigger" type="button">Actions</button><pt-menu-item value="view">View</pt-menu-item><pt-menu-item value="delete" tone="danger">Delete</pt-menu-item>`;
    document.body.append(menu);
    const trig = menu.querySelector<HTMLButtonElement>('[slot="trigger"]')!;
    expect(trig.getAttribute('aria-haspopup')).toBe('menu');
    expect(menu.open).toBe(false);

    menu.shadowRoot!.querySelector('.trig')!.dispatchEvent(new Event('click', { bubbles: true }));
    expect(menu.open).toBe(true);

    let chosen = '';
    menu.addEventListener('pt-menu-select', (e) => { chosen = (e as CustomEvent<{ value: string }>).detail.value; });
    const item = menu.querySelector<PtMenuItem>('pt-menu-item[value="delete"]')!;
    item.shadowRoot!.querySelector<HTMLButtonElement>('.item')!.click();
    expect(chosen).toBe('delete');
    expect(menu.open).toBe(false);
  });

  test('pt-chip toggles aria-pressed, emits pt-toggle/pt-remove, and uses Filipino remove label', () => {
    const chip = document.createElement('pt-chip') as PtChip;
    chip.setAttribute('removable', '');
    chip.setAttribute('value', 'ncr');
    chip.textContent = 'NCR';
    document.body.append(chip);
    const main = chip.shadowRoot!.querySelector<HTMLButtonElement>('.main')!;
    const rm = chip.shadowRoot!.querySelector<HTMLButtonElement>('.rm')!;
    expect(main.getAttribute('aria-pressed')).toBe('false');

    let toggled = false;
    chip.addEventListener('pt-toggle', (e) => { toggled = (e as CustomEvent<{ selected: boolean }>).detail.selected; });
    main.click();
    expect(toggled).toBe(true);
    expect(main.getAttribute('aria-pressed')).toBe('true');

    setLanguage('fil');
    expect(rm.getAttribute('aria-label')).toBe('Alisin ang NCR');
    setLanguage('en');

    let removed = '';
    chip.addEventListener('pt-remove', (e) => { removed = (e as CustomEvent<{ value: string }>).detail.value; });
    rm.click();
    expect(removed).toBe('ncr');
  });

  test('framework helpers (React/Vue) and generated IDE/JSX metadata work cleanly', () => {
    registerPintaForReact();
    const chip = document.createElement('pt-chip') as PtChip;
    document.body.append(chip);
    let hits = 0;
    const off = bindPintaEvents(chip, { onPtToggle: () => { hits += 1; } });
    chip.shadowRoot!.querySelector<HTMLButtonElement>('.main')!.click();
    expect(hits).toBe(1);
    off();
    chip.shadowRoot!.querySelector<HTMLButtonElement>('.main')!.click();
    expect(hits).toBe(1);

    expect(isPintaCustomElement('pt-button')).toBe(true);
    expect(isPintaCustomElement('div')).toBe(false);
    expect(pintaVueCompilerOptions.isCustomElement('pt-chip')).toBe(true);
    const fakeApp: { config: { compilerOptions?: { isCustomElement?: (t: string) => boolean } } } = { config: {} };
    pintaVuePlugin.install(fakeApp);
    expect(fakeApp.config.compilerOptions?.isCustomElement?.('pt-menu')).toBe(true);

    const root = join(import.meta.dir, '..');
    const jsxDts = readFileSync(join(root, 'dist', 'types', 'frameworks', 'jsx.d.ts'), 'utf8');
    const svelteDts = readFileSync(join(root, 'dist', 'types', 'frameworks', 'svelte.d.ts'), 'utf8');
    const solidDts = readFileSync(join(root, 'dist', 'types', 'frameworks', 'solid.d.ts'), 'utf8');
    const vscode = JSON.parse(readFileSync(join(root, 'vscode.html-custom-data.json'), 'utf8')) as { tags: Array<{ name: string }> };
    const webTypes = JSON.parse(readFileSync(join(root, 'web-types.json'), 'utf8')) as { contributions: { html: { elements: Array<{ name: string }> } } };
    expect(jsxDts).toContain("'pt-chip'");
    expect(jsxDts).toContain("declare module 'react'");
    expect(jsxDts).toContain("'primary' | 'secondary'");
    expect(jsxDts).toContain("'capiz' | 'bato'");
    expect(jsxDts).toContain('CustomEvent<{');
    expect(svelteDts).toContain('svelteHTML');
    expect(solidDts).toContain("declare module 'solid-js'");
    expect(vscode.tags.length).toBe(48);
    expect(webTypes.contributions.html.elements.length).toBe(48);

    const dtcg = JSON.parse(readFileSync(join(root, 'tokens.dtcg.json'), 'utf8')) as {
      pigment: Record<string, { $value: string }>;
      theme: { araw: Record<string, { $value: string }>; gabi: Record<string, { $value: string }>; tirik: Record<string, { $value: string }> };
      typography: { fontFamily: Record<string, { $type: string }>; measure: { $type: string }; trackingGabi: { $value: string } };
      touchMin: { $value: string; $type: string };
    };
    expect(dtcg.pigment.loko.$value).toBe('#8C2626');
    expect(dtcg.theme.araw.bg.$value).toBe('{pigment.apog}');
    expect(Object.keys(dtcg.theme.araw).sort()).toEqual(Object.keys(dtcg.theme.gabi).sort());
    expect(Object.keys(dtcg.theme.araw).sort()).toEqual(Object.keys(dtcg.theme.tirik).sort());
    expect(dtcg.typography.measure.$type).toBe('dimension');
    expect(dtcg.typography.trackingGabi.$value).toBe('0.012em');
    expect(dtcg.typography.fontFamily.sans.$type).toBe('fontFamily');
    expect(dtcg.touchMin.$value).toBe('44px');
  });

  test('pt-otp-input, pt-combobox, and pt-date-input support values, filtering, and Filipino labels', () => {
    const otp = document.createElement('pt-otp-input') as PtOtpInput;
    otp.setAttribute('length', '6');
    otp.setAttribute('value', '123456');
    document.body.append(otp);
    expect(otp.value).toBe('123456');
    expect(otp.shadowRoot!.querySelectorAll('.cell').length).toBe(6);
    setLanguage('fil');
    expect(otp.shadowRoot!.querySelector('.lbl')!.textContent).toBe('OTP code');

    const cb = document.createElement('pt-combobox') as PtCombobox;
    cb.setAttribute('label', 'Province');
    cb.innerHTML = `<option value="cebu">Cebu</option><option value="iloilo">Iloilo</option>`;
    document.body.append(cb);
    const cbIn = cb.shadowRoot!.querySelector<HTMLInputElement>('input')!;
    cbIn.value = 'zzzz';
    cbIn.dispatchEvent(new Event('input', { bubbles: true }));
    expect(cb.shadowRoot!.querySelector('.empty')!.textContent).toBe('Walang nahanap');
    setLanguage('en');

    const dt = document.createElement('pt-date-input') as PtDateInput;
    dt.setAttribute('label', 'Appointment');
    dt.setAttribute('value', '2026-12-28');
    dt.setAttribute('min', '2026-01-01');
    document.body.append(dt);
    expect(dt.value).toBe('2026-12-28');
    expect(dt.shadowRoot!.querySelector('input')!.getAttribute('min')).toBe('2026-01-01');
  });

  test('FACE controls support formStateRestoreCallback and name setter; pt-menu avoids cross-root aria-controls', () => {
    const inp = document.createElement('pt-input') as PtInput;
    const sel = document.createElement('pt-select') as PtSelect;
    sel.innerHTML = `<option value="a">A</option><option value="b">B</option>`;
    const chk = document.createElement('pt-checkbox') as PtCheckbox;
    const sw = document.createElement('pt-switch') as PtSwitch;
    const rg = document.createElement('pt-radio-group') as PtRadioGroup;
    rg.innerHTML = `<pt-radio value="x">X</pt-radio><pt-radio value="y">Y</pt-radio>`;
    document.body.append(inp, sel, chk, sw, rg);

    inp.name = 'ref';
    sel.name = 'method';
    chk.name = 'agree';
    sw.name = 'tipid';
    rg.name = 'tier';
    expect(inp.name).toBe('ref');
    expect(sel.name).toBe('method');

    inp.formStateRestoreCallback('REF-99');
    sel.formStateRestoreCallback('b');
    chk.formStateRestoreCallback('on');
    sw.formStateRestoreCallback('on');
    rg.formStateRestoreCallback('y');
    expect(inp.value).toBe('REF-99');
    expect(sel.value).toBe('b');
    expect(chk.checked).toBe(true);
    expect(sw.checked).toBe(true);
    expect(rg.value).toBe('y');

    const menu = document.createElement('pt-menu') as PtMenu;
    menu.innerHTML = `<pt-button slot="trigger">More</pt-button><pt-menu-item value="edit">Edit</pt-menu-item>`;
    document.body.append(menu);
    const trig = menu.querySelector('pt-button') as PtButton;
    expect(trig.getAttribute('aria-controls')).toBeNull();
    expect(trig.shadowRoot!.querySelector('button')!.getAttribute('aria-haspopup')).toBe('menu');
  });

  test('PtToast.notify stacks toasts in pt-toast-group and pt-file-input warns on large uploads', () => {
    const t1 = PtToast.notify('Saved draft', { tone: 'success', duration: 0 });
    const t2 = PtToast.notify('Offline queue updated', { tone: 'warning', duration: 0 });
    const group = document.querySelector('pt-toast-group');
    expect(group).not.toBeNull();
    expect(group!.querySelectorAll('pt-toast').length).toBe(2);
    t1.dismiss('button');
    expect(group!.querySelectorAll('pt-toast').length).toBe(1);
    t2.dismiss('button');

    const fi = document.createElement('pt-file-input') as PtFileInput;
    fi.setAttribute('warn-kb', '1');
    fi.setAttribute('lang', 'fil');
    document.body.append(fi);
    expect(fi.shadowRoot!.querySelector('.l')!.textContent).toBe('Mag-upload ng file');
    const big = new File(['x'.repeat(2048)], 'id-photo.jpg', { type: 'image/jpeg' });
    fi.formStateRestoreCallback(big);
    expect(fi.files.length).toBe(1);
    expect(fi.shadowRoot!.querySelector('.rm')!.getAttribute('aria-label')).toBe('Alisin ang id-photo.jpg');
    expect(fi.shadowRoot!.querySelector('.m')!.hasAttribute('hidden')).toBe(false);
    fi.formResetCallback();
    expect(fi.files.length).toBe(0);
  });

  test('v1.0 validation, combobox capping/blur, otp single-backspace, and menu Tab close', () => {
    const dt = document.createElement('pt-date-input') as PtDateInput;
    dt.setAttribute('required', '');
    dt.name = 'claim_date';
    document.body.append(dt);
    expect(dt.name).toBe('claim_date');
    expect(dt.checkValidity()).toBe(false);
    const dtIn = dt.shadowRoot!.querySelector('input')!;
    dtIn.value = '2026-12-28';
    dtIn.dispatchEvent(new Event('input', { bubbles: true }));
    expect(dt.checkValidity()).toBe(true);

    const cb = document.createElement('pt-combobox') as PtCombobox;
    cb.setAttribute('required', '');
    cb.setAttribute('max-results', '2');
    cb.name = 'province';
    cb.innerHTML = `<option value="cebu">Cebu</option><option value="iloilo">Iloilo</option><option value="davao">Davao</option><option value="bataan">Bataan</option>`;
    document.body.append(cb);
    expect(cb.checkValidity()).toBe(false);
    expect(cb.shadowRoot!.querySelectorAll('.o').length).toBe(2);
    expect(cb.shadowRoot!.querySelector('.empty')!.textContent).toContain('Showing 2 of 4');
    cb.value = 'cebu';
    expect(cb.checkValidity()).toBe(true);
    const cbIn = cb.shadowRoot!.querySelector('input')!;
    cbIn.value = 'unmatched text';
    cbIn.dispatchEvent(new Event('blur'));
    expect(cbIn.value).toBe('');
    expect(cb.value).toBe('');

    const otp = document.createElement('pt-otp-input') as PtOtpInput;
    otp.setAttribute('length', '4');
    otp.setAttribute('required', '');
    otp.name = 'otp';
    document.body.append(otp);
    expect(otp.checkValidity()).toBe(false);
    otp.value = '1234';
    expect(otp.checkValidity()).toBe(true);
    const cells = Array.from(otp.shadowRoot!.querySelectorAll<HTMLInputElement>('.cell'));
    cells[3].value = '';
    cells[3].dispatchEvent(new Event('input', { bubbles: true }));
    cells[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    expect(otp.value).toBe('12');

    const menu = document.createElement('pt-menu') as PtMenu;
    menu.innerHTML = `<button slot="trigger" type="button">Menu</button><pt-menu-item value="a">A</pt-menu-item>`;
    document.body.append(menu);
    menu.open = true;
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(menu.open).toBe(false);

    // Live registerLocale() overrides on built-in components + tokens.css dark high-contrast cascade order
    registerLocale('ceb', { 'dialog.close': 'Sirad-i ang dialog', 'combobox.empty': 'Walay nakita' });
    setLanguage('ceb');
    const dlg = document.createElement('pt-dialog') as PtDialog;
    document.body.append(dlg);
    expect(dlg.shadowRoot!.querySelector('.x')!.getAttribute('aria-label')).toBe('Sirad-i ang dialog');
    cbIn.value = 'zzzz';
    cbIn.dispatchEvent(new Event('input', { bubbles: true }));
    expect(cb.shadowRoot!.querySelector('.empty')!.textContent).toBe('Walay nakita');
    setLanguage('en');

    const distTokens = readFileSync(join(import.meta.dir, '..', 'dist', 'tokens.css'), 'utf8');
    const darkIdx = distTokens.indexOf('@media (prefers-color-scheme:dark)');
    const darkHcIdx = distTokens.indexOf('@media (prefers-contrast:more) and (prefers-color-scheme:dark)');
    expect(darkIdx).toBeGreaterThan(-1);
    expect(darkHcIdx).toBeGreaterThan(darkIdx);
  });
});
