import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  formatPHP,
  getCitiesByProvince,
  getProvincesByRegion,
  isValidPHMobile,
  normalizePHMobile,
  PH_REGIONS,
} from '../src/core/ph';
import {
  CEBUANO_LOCALE,
  HILIGAYNON_LOCALE,
  ILOCANO_LOCALE,
  registerCebuanoLocale,
  registerHiligaynonLocale,
  registerIlocanoLocale,
  registerWarayLocale,
  WARAY_LOCALE,
} from '../src/locales';
import { getLocaleString, setLanguage } from '../src/core/environment';

const ROOT = resolve(import.meta.dir, '..');

describe('pinta-ui/ph helpers', () => {
  test('formatPHP formats positive, zero, negative, and custom decimal values', () => {
    expect(formatPHP(1500)).toBe('₱1,500.00');
    expect(formatPHP(-1500)).toBe('-₱1,500.00');
    expect(formatPHP(-1500, { symbol: false })).toBe('-1,500.00');
    expect(formatPHP(0)).toBe('₱0.00');
    expect(formatPHP(1234.5, { decimals: 0 })).toBe('₱1,235');
    expect(formatPHP(99.5, { symbol: false })).toBe('99.50');
    expect(formatPHP(Number.NaN)).toBe('₱0.00');
  });

  test('normalizePHMobile and isValidPHMobile handle 09XX, +63, 63, and 9XX formats', () => {
    expect(normalizePHMobile('0917 555 0142')).toEqual({
      valid: true,
      e164: '+639175550142',
      national: '+63 917 555 0142',
      local: '09175550142',
    });
    expect(normalizePHMobile('+63 917-555-0142').local).toBe('09175550142');
    expect(normalizePHMobile('639175550142').e164).toBe('+639175550142');
    expect(normalizePHMobile('9175550142').national).toBe('+63 917 555 0142');
    expect(isValidPHMobile('08175550142')).toBe(false);
    expect(isValidPHMobile('0917')).toBe(false);
  });

  test('PH_REGIONS includes all 18 regions including NIR and BARMM with cascading lookups', () => {
    expect(PH_REGIONS.length).toBe(18);
    expect(PH_REGIONS.some((r) => r.shortName === 'NIR')).toBe(true);
    expect(PH_REGIONS.some((r) => r.shortName === 'BARMM')).toBe(true);
    expect(getProvincesByRegion('06').some((p) => p.name === 'Capiz')).toBe(true);
    expect(getProvincesByRegion('18').some((p) => p.name === 'Negros Occidental')).toBe(true);
    expect(getCitiesByProvince('1263').map((c) => c.name)).toContain('Koronadal City');
    expect(getCitiesByProvince('0860').map((c) => c.name)).toContain('Basey');
    expect(getCitiesByProvince('0421').find((c) => c.name === 'Bacoor City')?.code).toBe('042103');
    expect(getCitiesByProvince('0434').find((c) => c.name === 'Lumban')?.code).toBe('043413');
    expect(getCitiesByProvince('0860').find((c) => c.name === 'Basey')?.code).toBe('086002');
    expect(getCitiesByProvince('1263').find((c) => c.name === 'Lake Sebu')?.code).toBe('126319');
  });
});

describe('pinta-ui/locales regional packs', () => {
  const packs = [
    ['ceb', CEBUANO_LOCALE, registerCebuanoLocale],
    ['ilo', ILOCANO_LOCALE, registerIlocanoLocale],
    ['hil', HILIGAYNON_LOCALE, registerHiligaynonLocale],
    ['war', WARAY_LOCALE, registerWarayLocale],
  ] as const;

  test('all 4 regional packs share the exact same 44 keys', () => {
    const baseKeys = Object.keys(CEBUANO_LOCALE).sort();
    expect(baseKeys.length).toBe(44);
    for (const [code, dict] of packs) {
      expect(Object.keys(dict).sort(), `${code} keys mismatch`).toEqual(baseKeys);
    }
  });

  test('register*Locale functions populate getLocaleString cleanly', () => {
    for (const [code, dict, register] of packs) {
      register();
      expect(getLocaleString('dialog.close', 'Close dialog', code)).toBe(dict['dialog.close']);
      expect(getLocaleString('checkbox.required', 'Please check this box.', code)).toBe(dict['checkbox.required']);
      expect(getLocaleString('input.required', 'Required.', `${code}-PH`)).toBe(dict['input.required']);
    }
    setLanguage('en');
  });

  test('dist/ph.js and dist/locales/*.js import cleanly in DOM-less SSR runtime and share locale registry', () => {
    const code = `
      if (typeof window !== 'undefined' || typeof document !== 'undefined') throw new Error('Expected SSR');
      await import('./dist/ph.js');
      const { getLocaleString } = await import('./dist/environment.js');
      const { registerCebuanoLocale } = await import('./dist/locales/ceb.js');
      registerCebuanoLocale();
      if (getLocaleString('dialog.close', 'fallback', 'ceb') !== 'Sirad-i ang dialog') {
        throw new Error('Locale registry was not shared across dist bundles');
      }
      for (const f of ['index','ceb','ilo','hil','war']) {
        await import('./dist/locales/' + f + '.js');
      }
      console.log('OK');
    `;
    const res = Bun.spawnSync(['bun', '-e', code], { cwd: ROOT, stdout: 'pipe', stderr: 'pipe' });
    expect(res.exitCode).toBe(0);
  });

  test('dist/pinta.css includes .pt-bottom-nav inside @layer pinta', () => {
    const css = readFileSync(resolve(ROOT, 'dist', 'pinta.css'), 'utf8');
    expect(css).toContain('.pt-bottom-nav');
    expect(css).toContain('.pt-has-bottom-nav');
  });
});
