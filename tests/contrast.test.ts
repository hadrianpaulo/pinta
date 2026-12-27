import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const TOKENS_PATH = resolve(import.meta.dir, '..', 'src', 'tokens', 'tokens.css');

function parseThemeVars(css: string, selector: string): Record<string, string> {
  const idx = css.indexOf(selector);
  if (idx < 0) throw new Error(`Selector not found: ${selector}`);
  const start = css.indexOf('{', idx);
  const end = css.indexOf('}', start);
  const block = css.slice(start + 1, end);
  const vars: Record<string, string> = {};
  for (const match of block.matchAll(/(--pt-[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

function resolveColor(vars: Record<string, string>, name: string): string {
  let val = vars[name];
  let guard = 0;
  while (val && val.startsWith('var(') && guard < 10) {
    const inner = val.slice(4, -1).split(',')[0].trim();
    val = vars[inner];
    guard += 1;
  }
  if (!val || !val.startsWith('#')) {
    throw new Error(`Could not resolve hex color for ${name} (got: ${val})`);
  }
  return val;
}

function luminance(hex: string): number {
  const clean = hex.slice(1);
  const [r, g, b] = clean.match(/../g)!.map((h) => {
    const v = Number.parseInt(h, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const l1 = Math.max(luminance(a), luminance(b));
  const l2 = Math.min(luminance(a), luminance(b));
  return (l1 + 0.05) / (l2 + 0.05);
}

const css = readFileSync(TOKENS_PATH, 'utf8');
const araw = parseThemeVars(css, '[data-theme="araw"]');
const gabi = { ...araw, ...parseThemeVars(css, '[data-theme="gabi"]') };
const tirik = { ...araw, ...parseThemeVars(css, '[data-theme="tirik"]') };

const themes = [
  { name: 'araw', vars: araw, minText: 4.5, minBorder: 3.0 },
  { name: 'gabi', vars: gabi, minText: 4.5, minBorder: 3.0 },
  { name: 'tirik', vars: tirik, minText: 7.0, minBorder: 4.5 },
];

describe('WCAG Contrast (parsed directly from src/tokens/tokens.css)', () => {
  for (const t of themes) {
    test(`${t.name}: primary text, muted text, buttons, tonal wash, and semantic badges`, () => {
      const checks: Array<[string, string, string, number]> = [
        ['ink / bg', '--pt-ink', '--pt-bg', t.minText],
        ['ink / surface', '--pt-ink', '--pt-surface', t.minText],
        ['ink / surface-raised', '--pt-ink', '--pt-surface-raised', t.minText],
        ['muted / bg', '--pt-ink-muted', '--pt-bg', t.minText],
        ['muted / surface', '--pt-ink-muted', '--pt-surface', t.minText],
        ['on-primary / primary', '--pt-on-primary', '--pt-primary', t.minText],
        ['on-primary / primary-hover', '--pt-on-primary', '--pt-primary-hover', t.minText],
        ['on-secondary / secondary', '--pt-on-secondary', '--pt-secondary', t.minText],
        ['tonal-fg / tonal-bg', '--pt-tonal-fg', '--pt-tonal-bg', t.minText],
        ['info-fg / info-bg', '--pt-info-fg', '--pt-info-bg', t.minText],
        ['success-fg / success-bg', '--pt-success-fg', '--pt-success-bg', t.minText],
        ['warning-fg / warning-bg', '--pt-warning-fg', '--pt-warning-bg', t.minText],
        ['danger-fg / danger-bg', '--pt-danger-fg', '--pt-danger-bg', t.minText],
        ['ink / danger-bg (input error)', '--pt-ink', '--pt-danger-bg', t.minText],
        ['border / bg', '--pt-border', '--pt-bg', t.minBorder],
        ['focus / bg', '--pt-focus', '--pt-bg', t.minBorder],
      ];

      for (const [label, fgTok, bgTok, min] of checks) {
        const fg = resolveColor(t.vars, fgTok);
        const bg = resolveColor(t.vars, bgTok);
        const ratio = contrast(fg, bg);
        expect(ratio, `${t.name} ${label} (${fg} vs ${bg}) = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
      }
    });
  }
});
