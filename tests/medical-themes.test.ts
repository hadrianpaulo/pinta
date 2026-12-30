import './setup';
import { beforeEach, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../src/index';
import { getEnvironmentState, initPintaEnvironment, setTheme, setThemeFamily, THEME_INIT_SNIPPET } from '../src/core/environment';

const ROOT = resolve(import.meta.dir, '..');

beforeEach(() => {
  document.body.innerHTML = '';
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.family;
  document.documentElement.lang = 'en';
  try { localStorage.clear(); } catch {}
});

describe('Pinta v1.5.0 medical & pharmaceutical theme suite', () => {
  test('setThemeFamily and setTheme manage default and medical theme state cleanly', () => {
    setTheme('gabi');
    setThemeFamily('medical');
    expect(document.documentElement.dataset.family).toBe('medical');
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(getEnvironmentState().family).toBe('medical');

    setTheme('bantay');
    expect(getEnvironmentState().theme).toBe('bantay');

    setThemeFamily('default');
    expect(document.documentElement.dataset.family).toBeUndefined();
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(getEnvironmentState().family).toBe('default');
  });

  test('initPintaEnvironment and theme-init scripts persist and restore medical family', () => {
    const cleanup = initPintaEnvironment(document.documentElement, { persist: true, storageKey: 'pt-med-test' });
    setThemeFamily('medical');
    setTheme('linaw');
    cleanup();

    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.family;
    const cleanup2 = initPintaEnvironment(document.documentElement, { persist: true, storageKey: 'pt-med-test' });
    expect(document.documentElement.dataset.family).toBe('medical');
    expect(document.documentElement.dataset.theme).toBe('linaw');
    cleanup2();

    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.family;
    localStorage.setItem('pinta-prefs', JSON.stringify({ family: 'medical', theme: 'lunas' }));
    new Function(readFileSync(resolve(ROOT, 'dist', 'theme-init.js'), 'utf8'))();
    expect(document.documentElement.dataset.family).toBe('medical');
    expect(document.documentElement.dataset.theme).toBe('lunas');

    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.family;
    new Function(THEME_INIT_SNIPPET)();
    expect(document.documentElement.dataset.family).toBe('medical');
    expect(document.documentElement.dataset.theme).toBe('lunas');
  });

  test('pt-theme-toggle switches across Lunas, Bantay, and Linaw in medical mode', () => {
    const toggle = document.createElement('pt-theme-toggle');
    toggle.setAttribute('family', 'medical');
    toggle.setAttribute('mode', 'segmented');
    document.body.append(toggle);

    const btns = Array.from(toggle.shadowRoot!.querySelectorAll('button'));
    expect(btns.map((b) => b.textContent)).toEqual(['Lunas', 'Bantay', 'Linaw']);
    btns[1].click();
    expect(document.documentElement.dataset.theme).toBe('bantay');
    expect(toggle.shadowRoot!.querySelectorAll('button')[1].getAttribute('aria-pressed')).toBe('true');

    toggle.setAttribute('mode', 'cycle');
    const cycleBtn = toggle.shadowRoot!.querySelector('button')!;
    expect(cycleBtn.textContent).toBe('Bantay');
    cycleBtn.click();
    expect(document.documentElement.dataset.theme).toBe('linaw');
  });

  test('sambong and lagundi accents work across card, dialog, drawer, divider, chip, and avatar', () => {
    const card = document.createElement('pt-card');
    card.setAttribute('accent', 'sambong');
    document.body.append(card);
    expect(card.shadowRoot!.querySelector('.lintel')!.className).toContain('sambong');

    const dlg = document.createElement('pt-dialog');
    dlg.setAttribute('accent', 'lagundi');
    document.body.append(dlg);
    expect(dlg.shadowRoot!.querySelector('.lintel')!.className).toContain('lagundi');

    const drw = document.createElement('pt-drawer');
    drw.setAttribute('accent', 'sambong');
    document.body.append(drw);
    expect(drw.shadowRoot!.querySelector('.lintel')!.className).toContain('sambong');

    const div = document.createElement('pt-weave-divider');
    div.setAttribute('accent', 'lagundi');
    document.body.append(div);
    expect(div.shadowRoot!.querySelector('.sep')!.className).toContain('lagundi');

    const chip = document.createElement('pt-chip');
    chip.setAttribute('tone', 'sambong');
    chip.setAttribute('selected', '');
    document.body.append(chip);
    expect(chip.shadowRoot!.querySelector('.chip')!.className).toContain('sambong');

    const av = document.createElement('pt-avatar');
    av.setAttribute('name', 'Elena Navarro');
    av.setAttribute('tone', 'lagundi');
    document.body.append(av);
    expect(av.shadowRoot!.querySelector('.av')!.className).toContain('lagundi');
  });

  test('dist/medical.css, dist/pinta.css, and tokens.dtcg.json expose 6-mode parity and clinical classes', () => {
    const medCss = readFileSync(resolve(ROOT, 'dist', 'medical.css'), 'utf8');
    expect(medCss).toContain('[data-theme="lunas"]');
    expect(medCss).toContain('[data-theme="bantay"]');
    expect(medCss).toContain('[data-theme="linaw"]');
    expect(medCss).toContain(':root[data-family="medical"]:not([data-theme])');

    const tokensCss = readFileSync(resolve(ROOT, 'dist', 'tokens.css'), 'utf8');
    expect(tokensCss).toContain(':root:not([data-theme]):not([data-family="medical"])');
    expect(tokensCss).toContain('--pt-pigment-sambong:#0B5D66');
    expect(tokensCss).toContain('--pt-pigment-lagundi:#28467A');

    const pintaCss = readFileSync(resolve(ROOT, 'dist', 'pinta.css'), 'utf8');
    expect(pintaCss).toContain('.pt-dosage');
    expect(pintaCss).toContain('slashed-zero');
    expect(pintaCss).toContain('.pt-tallman');

    const dtcg = JSON.parse(readFileSync(resolve(ROOT, 'tokens.dtcg.json'), 'utf8')) as {
      pigment: Record<string, unknown>;
      theme: Record<string, Record<string, unknown>>;
    };
    expect(dtcg.pigment.sambong).toBeTruthy();
    expect(dtcg.pigment.lagundi).toBeTruthy();
    const baseKeys = Object.keys(dtcg.theme.araw).sort();
    for (const mode of ['gabi', 'tirik', 'lunas', 'bantay', 'linaw']) {
      expect(Object.keys(dtcg.theme[mode]).sort()).toEqual(baseKeys);
    }
  });

  test('components hosting .sr / .pt-sr-only establish containing blocks and clip-path', () => {
    const checks: Array<[string, string]> = [
      ['src/components/pt-button.ts', 'display:inline-flex;position:relative;'],
      ['src/components/pt-table.ts', 'position:relative;overflow-x:auto;'],
      ['src/components/pt-card.ts', 'position:relative;display:flex;'],
      ['src/components/pt-skeleton.ts', '.wrap{position:relative;'],
      ['src/components/pt-toast.ts', ':host([stacked]){position:relative;'],
    ];
    for (const [rel, snippet] of checks) {
      expect(readFileSync(resolve(ROOT, rel), 'utf8')).toContain(snippet);
    }
    const pintaCss = readFileSync(resolve(ROOT, 'dist', 'pinta.css'), 'utf8');
    expect(pintaCss).toContain('clip-path:inset(50%)');
  });
});
