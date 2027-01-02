import { describe, expect, test } from 'bun:test';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { getLocaleString, registerLocale } from '../src/core/environment';

const ROOT = resolve(import.meta.dir, '..');

describe('Pinta v1.0 SSR, Tree-Shaking & Localization Readiness', () => {
  test('all dist/ entrypoints import cleanly in a pure JS runtime without window or document', () => {
    const compFiles = readdirSync(join(ROOT, 'dist', 'components'))
      .filter((f) => f.startsWith('pt-') && f.endsWith('.js'))
      .map((f) => `./dist/components/${f}`);
    const targets = [
      './dist/pinta.js',
      './dist/elements.js',
      './dist/environment.js',
      './dist/contrast.js',
      './dist/ph.js',
      './dist/psgc.js',
      './dist/react.js',
      './dist/vue.js',
      ...compFiles,
    ];
    const code = `
      if (typeof window !== 'undefined' || typeof document !== 'undefined') {
        throw new Error('Expected DOM-less SSR runtime');
      }
      const targets = ${JSON.stringify(targets)};
      for (const t of targets) {
        await import(t);
      }
      console.log('SSR_OK:' + targets.length);
    `;
    const res = Bun.spawnSync(['bun', '-e', code], { cwd: ROOT, stdout: 'pipe', stderr: 'pipe' });
    expect(res.exitCode).toBe(0);
  });

  test('registerLocale supports Philippine regional languages (Cebuano/Ilocano) with base-tag fallback', () => {
    registerLocale('ceb', {
      'dialog.close': 'Sirad-i ang dialog',
      'combobox.empty': 'Walay nakita',
    });
    expect(getLocaleString('dialog.close', 'Close dialog', 'ceb')).toBe('Sirad-i ang dialog');
    expect(getLocaleString('combobox.empty', 'No matches', 'ceb-PH')).toBe('Walay nakita');
    expect(getLocaleString('missing.key', 'Fallback', 'ceb')).toBe('Fallback');
  });
});
