import './setup';
import { beforeEach, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../src/index';
import type { PtCombobox } from '../src/components/pt-combobox';
import type { PtTabs } from '../src/components/pt-tabs';
import type { PtDialog } from '../src/components/pt-dialog';
import type { PtDrawer } from '../src/components/pt-drawer';
import type { PtSegmented } from '../src/components/pt-segmented';
import type { PtStat } from '../src/components/pt-stat';
import type { PtTileGroup } from '../src/components/pt-tile-group';
import type { PtTimelineItem } from '../src/components/pt-timeline';
import { formatTallManParts, type PtTallman } from '../src/components/pt-tallman';
import type { PtBarChart } from '../src/components/pt-bar-chart';
import {
  clearThemePreview,
  previewTheme,
  resolveAutoTheme,
  setTheme,
  setThemeFamily,
} from '../src/core/environment';
import {
  apcaGrade,
  auditTokenPair,
  calcAPCA,
  calcWcagRatio,
  wcagGrade,
} from '../src/core/contrast';
import {
  findPsgcPlace,
  getPsgcCitiesByProvince,
  getPsgcCitiesByRegion,
  getPsgcProvincesByRegion,
  PSGC_CITIES,
  PSGC_META,
  PSGC_PROVINCES,
  PSGC_REGIONS,
} from '../src/core/psgc';
import {
  createReactWrappers,
  PINTA_EVENT_NAMES,
  syncPintaProps,
  type ReactLike,
} from '../src/frameworks/react';

const ROOT = resolve(import.meta.dir, '..');

beforeEach(() => {
  document.body.innerHTML = '';
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.family;
  delete document.documentElement.dataset.themePreview;
  delete document.documentElement.dataset.themeAuto;
  delete document.documentElement.dataset.shiftAuto;
  try { localStorage.clear(); } catch {}
});

describe('Pinta v1.7.0 hardened existing components', () => {
  test('pt-combobox emits pt-change when cleared on blur', () => {
    const cb = document.createElement('pt-combobox') as PtCombobox;
    cb.setAttribute('name', 'city');
    cb.options = [
      { value: 'cebu', label: 'Cebu City' },
      { value: 'iloilo', label: 'Iloilo City' },
    ];
    document.body.append(cb);
    cb.value = 'cebu';

    const events: Array<{ value: string; label: string }> = [];
    cb.addEventListener('pt-change', (e) => events.push((e as CustomEvent).detail));

    const inp = cb.shadowRoot!.querySelector('input')!;
    inp.value = '';
    inp.dispatchEvent(new Event('blur'));
    expect(cb.value).toBe('');
    expect(events).toEqual([{ value: '', label: '', name: 'city' }]);
  });

  test('pt-card supports accent="danger" and pt-table exposes stacked mode in CSS', () => {
    const card = document.createElement('pt-card');
    card.setAttribute('accent', 'danger');
    document.body.append(card);
    const lintel = card.shadowRoot!.querySelector('.lintel') as HTMLElement;
    expect(lintel.hidden).toBe(false);
    expect(lintel.className).toContain('danger');

    const pintaCss = readFileSync(resolve(ROOT, 'dist', 'pinta.css'), 'utf8');
    expect(pintaCss).toContain('.pt-btn-sm');
    expect(pintaCss).toContain('.pt-btn-danger');
    expect(pintaCss).toContain('.pt-input');
    expect(pintaCss).toContain('.pt-bento');
    expect(pintaCss).toContain('pt-table[stacked]');
    expect(pintaCss).toContain('data-label');
  });

  test('pt-tabs supports controlled value keys and header-only hidden panels wrapper', () => {
    const tabs = document.createElement('pt-tabs') as PtTabs;
    tabs.setAttribute('value', 'payments');
    tabs.innerHTML = `<pt-tab value="overview">Overview</pt-tab><pt-tab value="payments">Payments</pt-tab><pt-tab value="audit">Audit</pt-tab>`;
    document.body.append(tabs);

    expect(tabs.value).toBe('payments');
    expect(tabs.shadowRoot!.querySelector<HTMLElement>('.panels')!.hidden).toBe(true);
    expect(tabs.querySelector('pt-tab[value="payments"]')!.getAttribute('aria-selected')).toBe('true');

    let detail: { index: number; value: string } | null = null;
    tabs.addEventListener('pt-tab-change', (e) => { detail = (e as CustomEvent).detail; });
    tabs.querySelector<HTMLElement>('pt-tab[value="audit"]')!.click();
    expect(tabs.value).toBe('audit');
    expect(detail!.value).toBe('audit');
    expect(detail!.index).toBe(2);

    tabs.value = 'overview';
    expect(tabs.querySelector('pt-tab[value="overview"]')!.getAttribute('aria-selected')).toBe('true');
  });

  test('pt-dialog and pt-drawer honor busy, cancelable pt-before-close, and stacked Escape isolation', () => {
    const drw = document.createElement('pt-drawer') as PtDrawer;
    drw.setAttribute('heading', 'Verification');
    drw.innerHTML = `<button id="d-btn">Inside Drawer</button>`;
    const dlg = document.createElement('pt-dialog') as PtDialog;
    dlg.setAttribute('heading', 'Confirm');
    dlg.innerHTML = `<button id="m-btn">Inside Modal</button>`;
    document.body.append(drw, dlg);

    drw.show();
    dlg.show();

    // Busy blocks Escape and close-button
    dlg.busy = true;
    expect(dlg.shadowRoot!.querySelector('dialog')!.getAttribute('aria-busy')).toBe('true');
    dlg.close('escape');
    expect(dlg.open).toBe(true);
    dlg.busy = false;

    // Cancelable pt-before-close aborts close
    const blocker = (e: Event) => e.preventDefault();
    dlg.addEventListener('pt-before-close', blocker);
    dlg.close('close-button');
    expect(dlg.open).toBe(true);
    dlg.removeEventListener('pt-before-close', blocker);

    // Escape closes top-of-stack dialog only, leaving underlying drawer open
    dlg.shadowRoot!.querySelector('dialog')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(dlg.open).toBe(false);
    expect(drw.open).toBe(true);
    drw.shadowRoot!.querySelector('dialog')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(drw.open).toBe(false);
  });
});

describe('Pinta v1.7.0 new components', () => {
  test('pt-segmented supports programmatic options and keyboard navigation skipping disabled', () => {
    const seg = document.createElement('pt-segmented') as PtSegmented;
    seg.setAttribute('name', 'window');
    seg.setAttribute('label', 'Reporting window');
    seg.options = [
      { value: '7d', label: '7d' },
      { value: '30d', label: '30d', disabled: true },
      { value: '90d', label: '90d' },
    ];
    seg.value = '7d';
    document.body.append(seg);

    let last = '';
    seg.addEventListener('pt-change', (e) => { last = (e as CustomEvent).detail.value; });
    const btns = Array.from(seg.shadowRoot!.querySelectorAll<HTMLButtonElement>('button[role="radio"]'));
    expect(btns.length).toBe(3);
    btns[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(seg.value).toBe('90d');
    expect(last).toBe('90d');
  });

  test('pt-stat renders tabular KPI value, accent lintel, trend badge, and loading state', () => {
    const stat = document.createElement('pt-stat') as PtStat;
    stat.setAttribute('label', 'Revenue');
    stat.setAttribute('value', '₱48,500');
    stat.setAttribute('delta', '+12%');
    stat.setAttribute('trend', 'up');
    stat.setAttribute('accent', 'sambong');
    document.body.append(stat);

    expect(stat.shadowRoot!.textContent).toContain('₱48,500');
    expect(stat.shadowRoot!.textContent).toContain('+12%');
    stat.setAttribute('loading', '');
    expect(stat.shadowRoot!.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  test('pt-tile-group supports radio & checkbox modes with FACE validity', () => {
    const grp = document.createElement('pt-tile-group') as PtTileGroup;
    grp.setAttribute('name', 'rail');
    grp.setAttribute('label', 'Payment Rail');
    grp.setAttribute('required', '');
    grp.innerHTML = `<pt-tile value="gcash" heading="GCash"></pt-tile><pt-tile value="maya" heading="Maya"></pt-tile>`;
    document.body.append(grp);

    expect(grp.checkValidity()).toBe(false);
    grp.value = 'gcash';
    expect(grp.checkValidity()).toBe(true);

    grp.setAttribute('type', 'checkbox');
    grp.values = ['gcash', 'maya'];
    expect(grp.value).toBe('gcash,maya');
    expect(grp.values).toEqual(['gcash', 'maya']);
  });

  test('pt-timeline marks current step aria-current and emits pt-step-select on interactive items', () => {
    const tl = document.createElement('pt-timeline');
    tl.setAttribute('orientation', 'horizontal');
    tl.setAttribute('label', 'Order stages');
    tl.innerHTML = `
      <pt-timeline-item status="done" value="s1" heading="Intake" interactive></pt-timeline-item>
      <pt-timeline-item status="current" value="s2" heading="Verify" interactive></pt-timeline-item>
      <pt-timeline-item status="pending" value="s3" heading="Dispatch"></pt-timeline-item>
    `;
    document.body.append(tl);

    const items = Array.from(tl.querySelectorAll<PtTimelineItem>('pt-timeline-item'));
    expect(items[1].getAttribute('aria-current')).toBe('step');
    const rail = tl.shadowRoot!.querySelector('.rail')!;
    expect(rail.getAttribute('role')).toBe('list');
    expect(rail.getAttribute('aria-label')).toBe('Order stages');
    expect(rail.getAttribute('tabindex')).toBe('0');
    tl.setAttribute('orientation', 'vertical');
    expect(rail.getAttribute('tabindex')).toBeNull();
    let selected = '';
    tl.addEventListener('pt-step-select', (e) => { selected = (e as CustomEvent).detail.value; });
    items[0].shadowRoot!.querySelector<HTMLButtonElement>('button')!.click();
    expect(selected).toBe('s1');
  });

  test('pt-tallman renders accessible sr plain text alongside aria-hidden Tall-Man emphasis', () => {
    const parts = formatTallManParts('Minoxidil 5% + Finasteride');
    expect(parts.some((p) => p.upper && p.text === 'OXID')).toBe(true);
    expect(parts.some((p) => p.upper && p.text === 'TERIDE')).toBe(true);

    const tm = document.createElement('pt-tallman') as PtTallman;
    tm.setAttribute('text', 'glipizide 5 mg');
    document.body.append(tm);
    expect(tm.shadowRoot!.querySelector('.sr')?.textContent).toBe('glipizide 5 mg');
    expect(tm.shadowRoot!.querySelector('.tm')?.textContent).toBe('ZIDE');
  });

  test('pt-bar-chart renders inline SVG bars and accessible sr table mirror', () => {
    const chart = document.createElement('pt-bar-chart') as PtBarChart;
    chart.setAttribute('label', 'Orders by channel');
    chart.data = [
      { label: 'Partner MD', value: 18, tone: 'primary' },
      { label: 'D2C Intake', value: 12, tone: 'sambong' },
    ];
    document.body.append(chart);

    expect(chart.shadowRoot!.querySelectorAll('svg rect').length).toBeGreaterThanOrEqual(4);
    expect(chart.shadowRoot!.querySelectorAll('table.sr tbody tr').length).toBe(2);
  });
});

describe('Pinta v1.7.0 contrast, circadian theme, PSGC, and React wrappers', () => {
  test('pinta-ui/contrast matches WCAG 2.2 and APCA-W3 grading', () => {
    const audit = auditTokenPair('#122026', '#F4F7F8');
    expect(Math.abs(calcWcagRatio('#000000', '#FFFFFF') - 21)).toBeLessThan(0.1);
    expect(audit.ratio).toBeGreaterThan(14);
    expect(audit.wcag).toBe(wcagGrade(audit.ratio));
    expect(Math.abs(calcAPCA('#122026', '#F4F7F8'))).toBeGreaterThan(90);
    expect(audit.apca).toBe(apcaGrade(audit.lc));
  });

  test('resolveAutoTheme, previewTheme, and clearThemePreview handle medical shifts safely', () => {
    expect(resolveAutoTheme({ family: 'medical', hour: 10, prefersDark: false, prefersHighContrast: false }).theme).toBe('lunas');
    expect(resolveAutoTheme({ family: 'medical', hour: 22, prefersDark: false, prefersHighContrast: false }).theme).toBe('bantay');
    expect(resolveAutoTheme({ family: 'medical', hour: 10, prefersDark: true, prefersHighContrast: false }).theme).toBe('bantay');
    expect(resolveAutoTheme({ family: 'medical', hour: 10, prefersDark: false, prefersHighContrast: true }).theme).toBe('linaw');
    expect(resolveAutoTheme({ family: 'medical', hour: 10, prefersDark: true, prefersHighContrast: true }).theme).toBeNull();

    setThemeFamily('medical');
    setTheme('lunas');
    previewTheme('gabi');
    expect(document.documentElement.dataset.theme).toBe('gabi');
    expect(document.documentElement.dataset.themePreview).toBe('true');
    clearThemePreview();
    expect(document.documentElement.dataset.theme).toBe('lunas');
    expect(document.documentElement.dataset.family).toBe('medical');
    expect(document.documentElement.dataset.themePreview).toBeUndefined();
  });

  test('pinta-ui/ph/psgc includes full PSA 2026-Q3 dataset (18 regions, 82 provinces, 1,642 cities)', () => {
    expect(PSGC_META.release).toBe('2026-Q3');
    expect(PSGC_REGIONS.length).toBe(18);
    expect(PSGC_PROVINCES.length).toBe(82);
    expect(PSGC_CITIES.length).toBe(1642);

    const ncrProvs = getPsgcProvincesByRegion('13');
    expect(ncrProvs.some((p) => p.name === 'Metro Manila')).toBe(true);
    const barmmProvs = getPsgcProvincesByRegion('19');
    expect(barmmProvs.some((p) => p.name === 'Special Geographic Area')).toBe(true);

    const r4aProvs = getPsgcProvincesByRegion('04');
    const laguna = findPsgcPlace(r4aProvs, 'Laguna');
    expect(laguna).toBeDefined();
    const lagunaCities = getPsgcCitiesByProvince(laguna!.code);
    expect(findPsgcPlace(lagunaCities, 'Santa Rosa')).toBeDefined();
    expect(findPsgcPlace(lagunaCities, 'Calamba')).toBeDefined();
    expect(getPsgcCitiesByRegion('13').some((c) => c.name === 'Quezon City')).toBe(true);
  });

  test('pinta-ui/react exports new event names, syncPintaProps, and zero-dep createReactWrappers', () => {
    expect(PINTA_EVENT_NAMES.onPtSearch).toBe('pt-search');
    expect(PINTA_EVENT_NAMES.onPtBeforeClose).toBe('pt-before-close');
    expect(PINTA_EVENT_NAMES.onPtStepSelect).toBe('pt-step-select');

    const el = document.createElement('pt-combobox') as PtCombobox;
    syncPintaProps(el, { options: [{ value: 'a', label: 'A' }], value: 'a', clearable: true });
    expect(el.value).toBe('a');
    expect(el.options.length).toBe(1);

    const fakeReact: ReactLike = {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useEffect: () => {},
      useRef: <T>(initial: T) => ({ current: initial }),
    };
    const wrappers = createReactWrappers(fakeReact);
    expect(typeof wrappers.PintaCombobox).toBe('function');
    expect(typeof wrappers.PintaDialog).toBe('function');
    expect(typeof wrappers.PintaDrawer).toBe('function');
    expect(typeof wrappers.PintaTabs).toBe('function');
    expect(typeof wrappers.PintaTileGroup).toBe('function');
    expect(typeof wrappers.PintaBarChart).toBe('function');
  });
});
