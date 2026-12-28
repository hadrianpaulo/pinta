import './setup';
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import '../src/index';
import { getCachedSheet } from '../src/core/base';
import { detectLowPowerEnvironment } from '../src/core/environment';

const ROOT = resolve(import.meta.dir, '..');

function walk(dir: string, exts: string[]): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((x) => e.name.endsWith(x))) out.push(full);
  }
  return out;
}

describe('Pinta Low-Power, Cross-Browser & Build Hygiene', () => {
  test('reuses shared Constructable CSSStyleSheet across many instances', () => {
    const cards = Array.from({ length: 40 }, () => document.createElement('pt-card'));
    document.body.append(...cards);

    const sheet = getCachedSheet('pt-card');
    expect(sheet).toBeDefined();
    for (const c of cards) {
      expect(c.shadowRoot!.adoptedStyleSheets).toContain(sheet!);
      expect(c.shadowRoot!.adoptedStyleSheets.length).toBe(2); // [baseSheet, componentSheet]
    }
  });

  test('keeps Shadow DOM trees flat and minimal (<= 10 elements per standard component)', () => {
    const tags = ['pt-button', 'pt-card', 'pt-badge', 'pt-switch', 'pt-network-banner', 'pt-weave-divider', 'pt-toast', 'pt-table', 'pt-pagination', 'pt-radio'];
    for (const tag of tags) {
      const el = document.createElement(tag);
      document.body.append(el);
      expect(el.shadowRoot!.querySelectorAll('*').length, `${tag} shadow element count`).toBeLessThanOrEqual(10);
    }
  });

  test('uses zero :host-context() for Safari/iOS & Firefox Lite-mode compatibility', () => {
    for (const f of [...walk(join(ROOT, 'src'), ['.ts', '.css']), ...walk(join(ROOT, 'dist'), ['.js', '.css'])]) {
      const content = readFileSync(f, 'utf8');
      expect(content.includes(':host-context('), `Forbidden :host-context in ${f}`).toBe(false);
    }
  });

  test('built CSS preserves valid :not(...) and .pt-app :focus-visible selectors', () => {
    const tokens = readFileSync(join(ROOT, 'dist', 'tokens.css'), 'utf8');
    const pintaCss = readFileSync(join(ROOT, 'dist', 'pinta.css'), 'utf8');
    const pintaJs = readFileSync(join(ROOT, 'dist', 'pinta.js'), 'utf8');

    expect(tokens.includes(':not (')).toBe(false);
    expect(tokens.includes(':root:not([data-theme])')).toBe(true);
    expect(pintaCss.includes(':not (')).toBe(false);
    expect(pintaCss.includes('@layer pinta')).toBe(true);
    expect(pintaCss.includes('.pt-app :focus-visible')).toBe(true);
    expect(pintaCss.includes('.pt-shell')).toBe(true);
    expect(pintaCss.includes('.pt-split')).toBe(true);
    expect(pintaCss.includes('.pt-bar')).toBe(true);
    expect(pintaCss.includes('.pt-auth-shell')).toBe(true);
    expect(pintaJs.includes(':not (')).toBe(false);
  });

  test('disables motion, shadows, grids, and weave masks in lite mode tokens', () => {
    const tokens = readFileSync(join(ROOT, 'src', 'tokens', 'tokens.css'), 'utf8');
    const liteIdx = tokens.indexOf('[data-power="lite"]');
    const liteBlock = tokens.slice(liteIdx, tokens.indexOf('}', liteIdx));
    expect(liteBlock).toContain('--pt-dur-fast: 0ms;');
    expect(liteBlock).toContain('--pt-anim-override: none;');
    expect(liteBlock).toContain('--pt-weave-mask: none;');
    expect(liteBlock).toContain('--pt-capiz-grid-bg: none;');
  });

  test('does not conflate prefers-reduced-motion with Tipid Data image blocking', () => {
    const snap = detectLowPowerEnvironment();
    // On default test env without saveData/slowNet/lowMemory, recommendedLite must be false
    expect(snap.recommendedLite).toBe(false);
  });

  test('BASE_CSS enforces [hidden] over flex display and pt-button guards pressed hover contrast', () => {
    const base = readFileSync(join(ROOT, 'src', 'core', 'styles.ts'), 'utf8');
    const btn = readFileSync(join(ROOT, 'src', 'components', 'pt-button.ts'), 'utf8');
    const card = readFileSync(join(ROOT, 'src', 'components', 'pt-card.ts'), 'utf8');
    expect(base).toContain('[hidden],:host([hidden]){display:none!important}');
    expect(btn).toContain('.btn[aria-pressed="true"]:hover:not(:disabled):not([aria-disabled="true"])');
    expect(card).toContain(':host([lazy]){content-visibility:auto');
    expect(card).toContain('overflow:clip');
  });
});
