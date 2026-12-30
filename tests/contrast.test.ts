import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const TOKENS_PATH = resolve(import.meta.dir, '..', 'src', 'tokens', 'tokens.css');
const MEDICAL_PATH = resolve(import.meta.dir, '..', 'src', 'tokens', 'medical.css');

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
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const l1 = Math.max(luminance(a), luminance(b));
  const l2 = Math.min(luminance(a), luminance(b));
  return (l1 + 0.05) / (l2 + 0.05);
}

/** APCA-W3 (0.0.98G-4g) perceptual lightness contrast (Lc). Positive = dark on light, negative = light on dark. */
function calcAPCA(txtHex: string, bgHex: string): number {
  const toY = (hex: string): number => {
    const [r, g, b] = hex.slice(1).match(/../g)!.map((h) => (Number.parseInt(h, 16) / 255) ** 2.4);
    const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
    return y > 0.022 ? y : y + (0.022 - y) ** 1.414;
  };
  const yTxt = toY(txtHex);
  const yBg = toY(bgHex);
  if (Math.abs(yBg - yTxt) < 0.0005) return 0;
  if (yBg > yTxt) {
    const sapc = (yBg ** 0.56 - yTxt ** 0.57) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  }
  const sapc = (yBg ** 0.65 - yTxt ** 0.62) * 1.14;
  return sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
}

const css = readFileSync(TOKENS_PATH, 'utf8');
const medicalCss = readFileSync(MEDICAL_PATH, 'utf8');
const araw = parseThemeVars(css, '[data-theme="araw"]');
const gabi = { ...araw, ...parseThemeVars(css, '[data-theme="gabi"]') };
const gabiHc = { ...gabi, ...parseThemeVars(css, ':root:not([data-theme]):not([data-family="medical"]) {') };
const tirik = { ...araw, ...parseThemeVars(css, '[data-theme="tirik"]') };
const lunas = { ...araw, ...parseThemeVars(medicalCss, '[data-theme="lunas"]') };
const bantay = { ...araw, ...parseThemeVars(medicalCss, '[data-theme="bantay"]') };
const bantayHc = { ...bantay, ...parseThemeVars(medicalCss, ':root[data-family="medical"]:not([data-theme]) {') };
const linaw = { ...araw, ...parseThemeVars(medicalCss, '[data-theme="linaw"]') };

const themes = [
  { name: 'araw', vars: araw, minText: 4.5, minBorder: 3.0, medical: false },
  { name: 'gabi', vars: gabi, minText: 4.5, minBorder: 3.0, medical: false },
  { name: 'gabi-hc', vars: gabiHc, minText: 7.0, minBorder: 4.5, medical: false },
  { name: 'tirik', vars: tirik, minText: 7.0, minBorder: 4.5, medical: false },
  { name: 'lunas', vars: lunas, minText: 4.5, minBorder: 3.0, medical: true },
  { name: 'bantay', vars: bantay, minText: 4.5, minBorder: 3.0, medical: true },
  { name: 'bantay-hc', vars: bantayHc, minText: 7.0, minBorder: 4.5, medical: true },
  { name: 'linaw', vars: linaw, minText: 7.0, minBorder: 4.5, medical: true },
];

describe('WCAG Contrast (parsed directly from src/tokens/tokens.css & medical.css)', () => {
  for (const t of themes) {
    test(`${t.name}: primary text, muted text, buttons, tonal wash, and semantic badges`, () => {
      const checks: Array<[string, string, string, number]> = [
        ['ink / bg', '--pt-ink', '--pt-bg', t.minText],
        ['ink / surface', '--pt-ink', '--pt-surface', t.minText],
        ['ink / surface-raised', '--pt-ink', '--pt-surface-raised', t.minText],
        ['muted / bg', '--pt-ink-muted', '--pt-bg', t.minText],
        ['muted / surface', '--pt-ink-muted', '--pt-surface', t.minText],
        ['muted / surface-raised', '--pt-ink-muted', '--pt-surface-raised', t.minText],
        ['muted / surface-alt', '--pt-ink-muted', '--pt-surface-alt', t.minText],
        ['on-primary / primary', '--pt-on-primary', '--pt-primary', t.minText],
        ['on-primary / primary-hover', '--pt-on-primary', '--pt-primary-hover', t.minText],
        ['on-secondary / secondary', '--pt-on-secondary', '--pt-secondary', t.minText],
        ['tonal-fg / tonal-bg', '--pt-tonal-fg', '--pt-tonal-bg', t.minText],
        ['info-fg / info-bg', '--pt-info-fg', '--pt-info-bg', t.minText],
        ['success-fg / success-bg', '--pt-success-fg', '--pt-success-bg', t.minText],
        ['warning-fg / warning-bg', '--pt-warning-fg', '--pt-warning-bg', t.minText],
        ['danger-fg / danger-bg', '--pt-danger-fg', '--pt-danger-bg', t.minText],
        ['bg / danger-fg (danger button hover)', '--pt-bg', '--pt-danger-fg', t.minText],
        ['ink / danger-bg (input error)', '--pt-ink', '--pt-danger-bg', t.minText],
        ['accent-anahaw / surface', '--pt-accent-anahaw', '--pt-surface', t.minBorder],
        ['accent-dulaw / surface', '--pt-accent-dulaw', '--pt-surface', t.minBorder],
        ['accent-sambong / surface-raised', '--pt-accent-sambong', '--pt-surface-raised', t.minBorder],
        ['accent-lagundi / surface-raised', '--pt-accent-lagundi', '--pt-surface-raised', t.minBorder],
        ['border / bg', '--pt-border', '--pt-bg', t.minBorder],
        ['border / surface-raised', '--pt-border', '--pt-surface-raised', t.minBorder],
        ['border / surface-alt', '--pt-border', '--pt-surface-alt', t.minBorder],
        ['border / tonal-bg', '--pt-border', '--pt-tonal-bg', t.minBorder],
        ['primary / surface', '--pt-primary', '--pt-surface', 3.0],
        ['primary / surface-raised', '--pt-primary', '--pt-surface-raised', 3.0],
        ['secondary / surface', '--pt-secondary', '--pt-surface', 3.0],
        ['secondary / surface-raised', '--pt-secondary', '--pt-surface-raised', 3.0],
        ['focus / bg', '--pt-focus', '--pt-bg', t.minBorder],
      ];

      for (const [label, fgTok, bgTok, min] of checks) {
        const fg = resolveColor(t.vars, fgTok);
        const bg = resolveColor(t.vars, bgTok);
        const ratio = contrast(fg, bg);
        expect(ratio, `${t.name} ${label} (${fg} vs ${bg}) = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
      }
    });

    test(`${t.name}: APCA-W3 perceptual contrast (Lc >= 75 body, >= 60 UI) and halation guard`, () => {
      const bodyPairs: Array<[string, string, string]> = [
        ['ink / bg', '--pt-ink', '--pt-bg'],
        ['ink / surface', '--pt-ink', '--pt-surface'],
        ['ink / surface-raised', '--pt-ink', '--pt-surface-raised'],
      ];
      for (const [label, fgTok, bgTok] of bodyPairs) {
        const lc = Math.abs(calcAPCA(resolveColor(t.vars, fgTok), resolveColor(t.vars, bgTok)));
        expect(lc, `${t.name} APCA ${label} = Lc ${lc.toFixed(1)}`).toBeGreaterThanOrEqual(75);
      }

      const uiPairs: Array<[string, string, string]> = [
        ['muted / bg', '--pt-ink-muted', '--pt-bg'],
        ['on-primary / primary', '--pt-on-primary', '--pt-primary'],
        ['on-secondary / secondary', '--pt-on-secondary', '--pt-secondary'],
        ['tonal-fg / tonal-bg', '--pt-tonal-fg', '--pt-tonal-bg'],
        ['info-fg / info-bg', '--pt-info-fg', '--pt-info-bg'],
        ['success-fg / success-bg', '--pt-success-fg', '--pt-success-bg'],
        ['warning-fg / warning-bg', '--pt-warning-fg', '--pt-warning-bg'],
        ['danger-fg / danger-bg', '--pt-danger-fg', '--pt-danger-bg'],
      ];
      for (const [label, fgTok, bgTok] of uiPairs) {
        const lc = Math.abs(calcAPCA(resolveColor(t.vars, fgTok), resolveColor(t.vars, bgTok)));
        expect(lc, `${t.name} APCA ${label} = Lc ${lc.toFixed(1)}`).toBeGreaterThanOrEqual(60);
      }

      if (t.name === 'araw' || t.name === 'gabi' || t.name === 'lunas' || t.name === 'bantay') {
        const bg = resolveColor(t.vars, '--pt-bg').toUpperCase();
        const ink = resolveColor(t.vars, '--pt-ink').toUpperCase();
        expect(bg).not.toBe('#000000');
        expect(bg).not.toBe('#FFFFFF');
        expect(ink).not.toBe('#000000');
        expect(ink).not.toBe('#FFFFFF');
      }

      if (t.medical) {
        for (const tok of ['--pt-primary', '--pt-primary-hover', '--pt-tonal-fg', '--pt-secondary', '--pt-focus']) {
          const pHex = resolveColor(t.vars, tok).slice(1);
          const r = Number.parseInt(pHex.slice(0, 2), 16);
          const g = Number.parseInt(pHex.slice(2, 4), 16);
          const b = Number.parseInt(pHex.slice(4, 6), 16);
          expect(g > r && b > r, `${t.name} ${tok} (#${pHex}) must stay cool teal/blue to reserve red for safety stops`).toBe(true);
        }
        const uiRatio = contrast(resolveColor(t.vars, '--pt-primary'), resolveColor(t.vars, '--pt-surface'));
        expect(uiRatio, `${t.name} primary vs surface non-text UI = ${uiRatio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3.0);
        const secRatio = contrast(resolveColor(t.vars, '--pt-secondary'), resolveColor(t.vars, '--pt-surface'));
        expect(secRatio, `${t.name} secondary vs surface non-text UI = ${secRatio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3.0);
      }
    });
  }
});
