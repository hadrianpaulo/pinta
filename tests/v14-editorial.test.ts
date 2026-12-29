import './setup';
import { beforeEach, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import '../src/index';
import { announce, THEME_INIT_SNIPPET } from '../src/core/environment';

const ROOT = resolve(import.meta.dir, '..');

beforeEach(() => {
  document.body.innerHTML = '';
  delete document.documentElement.dataset.theme;
  document.documentElement.lang = 'en';
  try { localStorage.clear(); } catch {}
});

describe('Pinta v1.4.0 editorial & SSR-first additions', () => {
  test('dist/theme-init.js applies saved theme synchronously (pinta-prefs and legacy theme)', () => {
    const script = readFileSync(resolve(ROOT, 'dist', 'theme-init.js'), 'utf8');

    localStorage.setItem('pinta-prefs', JSON.stringify({ theme: 'gabi' }));
    new Function(script)();
    expect(document.documentElement.dataset.theme).toBe('gabi');

    delete document.documentElement.dataset.theme;
    localStorage.clear();
    localStorage.setItem('theme', 'dark');
    new Function(script)();
    expect(document.documentElement.dataset.theme).toBe('gabi');
  });

  test('announce helper lazily creates live region and updates message', async () => {
    expect(THEME_INIT_SNIPPET).toContain('pinta-prefs');
    announce('Copied snippet', 'polite');
    const el = document.querySelector('[data-pt-announcer]')!;
    expect(el.getAttribute('aria-live')).toBe('polite');
    await new Promise((r) => setTimeout(r, 30));
    expect(el.textContent).toBe('Copied snippet');
  });

  test('pt-theme-toggle cycles and renders segmented buttons synced with pt-theme-change', () => {
    const el = document.createElement('pt-theme-toggle');
    el.setAttribute('include-auto', '');
    document.body.append(el);
    const btn = el.shadowRoot!.querySelector('button')!;
    expect(btn.textContent).toBe('Auto');
    btn.click();
    expect(document.documentElement.dataset.theme).toBe('araw');
    expect(el.shadowRoot!.querySelector('button')!.textContent).toBe('Araw');

    el.setAttribute('mode', 'segmented');
    const btns = Array.from(el.shadowRoot!.querySelectorAll('button'));
    expect(btns.length).toBe(4);
    expect(btns.find((b) => b.textContent === 'Araw')!.getAttribute('aria-pressed')).toBe('true');
  });

  test('pt-code-block exposes accessible region and lang label', () => {
    const cb = document.createElement('pt-code-block');
    cb.setAttribute('lang', 'ts');
    cb.innerHTML = '<pre>const x = 1;</pre>';
    document.body.append(cb);
    expect(cb.shadowRoot!.querySelector('.lg')!.textContent).toBe('ts');
    expect(cb.shadowRoot!.querySelector('.body')!.getAttribute('role')).toBe('region');
    expect(cb.shadowRoot!.querySelector('.cp')!.textContent).toBe('Copy');
  });

  test('pt-badge primary/tonal, pt-chip href, and pt-dialog full size work cleanly', () => {
    const badge = document.createElement('pt-badge');
    badge.setAttribute('tone', 'tonal');
    document.body.append(badge);
    expect(badge.shadowRoot!.querySelector('.badge')!.className).toContain('tonal');

    const chip = document.createElement('pt-chip');
    chip.setAttribute('href', '/tags/dbt/');
    chip.textContent = 'dbt';
    document.body.append(chip);
    const link = chip.shadowRoot!.querySelector('a.main')!;
    expect(link).toBeTruthy();
    expect(link.getAttribute('href')).toBe('/tags/dbt/');

    const dlg = document.createElement('pt-dialog');
    dlg.setAttribute('size', 'full');
    document.body.append(dlg);
    expect(dlg.shadowRoot!.querySelector('dialog')!.className).toContain('full');
  });

  test('dist/pinta.css includes zero-JS controls, rich prose, footer, and print styles', () => {
    const css = readFileSync(resolve(ROOT, 'dist', 'pinta.css'), 'utf8');
    for (const tok of [
      '.pt-btn-primary',
      '.pt-pill',
      '.pt-prose blockquote',
      '.pt-brand-mark',
      '.pt-footer',
      '.pt-footer-grid>*{min-width:0}',
      '.pt-shell,.pt-split,.pt-footer-grid{grid-template-columns:minmax(0,1fr)}',
      '--pt-toast-bottom',
      'html:has(pt-navbar[sticky]){scroll-padding-top:calc(60px + var(--pt-space-4))}',
      'html:has(.pt-bottom-nav){scroll-padding-bottom:',
      '.pt-bottom-nav :is(a,button):focus-visible{outline-offset:-2px}',
      '[aria-current="true"]',
      '@media print',
    ]) {
      expect(css).toContain(tok);
    }
  });

  test('narrow-viewport responsive guards exist in component dist outputs', () => {
    expect(readFileSync(resolve(ROOT, 'dist', 'components', 'pt-dialog.js'), 'utf8')).toContain('dialog,dialog.sm,dialog.lg,dialog.full');
    expect(readFileSync(resolve(ROOT, 'dist', 'components', 'pt-theme-toggle.js'), 'utf8')).toContain('flex-wrap:wrap');
    expect(readFileSync(resolve(ROOT, 'dist', 'components', 'pt-tooltip.js'), 'utf8')).toContain('calc(100vw - 1.5rem)');
    expect(readFileSync(resolve(ROOT, 'dist', 'components', 'pt-menu.js'), 'utf8')).toContain('calc(100vw - 1rem)');
    expect(readFileSync(resolve(ROOT, 'dist', 'components', 'pt-combobox.js'), 'utf8')).toContain('calc(100vw - 1rem)');
    expect(readFileSync(resolve(ROOT, 'dist', 'components', 'pt-toast.js'), 'utf8')).toContain('--pt-toast-bottom');
    expect(readFileSync(resolve(ROOT, 'dist', 'components', 'pt-file-input.js'), 'utf8')).toContain('overflow-wrap:anywhere');
  });
});
