/**
 * Full Philippine Standard Geographic Code (PSGC) dataset and lookup helpers (`pinta-ui/ph/psgc`).
 * Backed by PSA `2026-Q3` data (CC BY 4.0). Zero dependencies and SSR-safe.
 */

import {
  PSGC_CITY_ROWS,
  PSGC_META,
  PSGC_PROVINCE_ROWS,
  PSGC_REGION_ROWS,
} from './psgc-data';

export { PSGC_META };

export interface PsgcRegion {
  code: string;
  name: string;
}

export interface PsgcProvince {
  code: string;
  regionCode: string;
  name: string;
  independent?: boolean;
}

export interface PsgcCity {
  code: string;
  provinceCode: string;
  regionCode: string;
  name: string;
}

export interface GetPsgcProvincesOptions {
  /** Include NCR, BARMM Special Geographic Area, and independent city pseudo-groups (default `true`). */
  includeIndependent?: boolean;
  /** Label used for non-NCR, non-SGA independent city groups (default `'Independent Cities'`). */
  independentLabel?: string;
}

const NCR_CODE = '1300000000';
const BARMM_SGA_CODE = '1999900000';

const cityCollator = new Intl.Collator('en-PH');

/** All 18 Philippine regions from the PSA PSGC dataset. */
export const PSGC_REGIONS: readonly PsgcRegion[] = PSGC_REGION_ROWS.map(([code, name]) => ({
  code,
  name,
}));

/** All 82 Philippine provinces from the PSA PSGC dataset. */
export const PSGC_PROVINCES: readonly PsgcProvince[] = PSGC_PROVINCE_ROWS.map(
  ([code, name, regionCode]) => ({
    code,
    regionCode,
    name,
  }),
);

/** All 1,642 Philippine cities and municipalities sorted in `en-PH` locale order. */
export const PSGC_CITIES: readonly PsgcCity[] = PSGC_CITY_ROWS.map(
  ([code, name, regionCode, provinceCode]) => ({
    code,
    provinceCode,
    regionCode,
    name,
  }),
).sort((a, b) => cityCollator.compare(a.name, b.name) || a.code.localeCompare(b.code));

const REGION_CODE_SET = new Set(PSGC_REGIONS.map((r) => r.code));
const PROVINCE_CODE_SET = new Set(PSGC_PROVINCES.map((p) => p.code));

/** Resolves an exact 10-digit region code or 2-digit prefix (e.g. `'04'` -> `'0400000000'`). */
function resolveRegionCode(regionCode: string): string | null {
  const trimmed = String(regionCode ?? '').trim();
  if (!trimmed) return null;
  if (REGION_CODE_SET.has(trimmed)) return trimmed;
  if (/^\d{2}$/.test(trimmed)) {
    const match = PSGC_REGIONS.find((r) => r.code.startsWith(trimmed));
    return match ? match.code : null;
  }
  return null;
}

/** Normalizes a place name for loose lookup by stripping leading `"city of "` or trailing `" city"`. */
function normalizePlaceName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^city\s+of\s+/, '')
    .replace(/\s+city$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Returns provinces belonging to `regionCode` (accepts a 10-digit PSGC code or 2-digit prefix).
 * When `includeIndependent` is true (default), includes pseudo-province groups for NCR
 * (`'Metro Manila'`), BARMM SGA (`'Special Geographic Area'`), and independent cities so
 * cascading dropdowns are never empty.
 */
export function getPsgcProvincesByRegion(
  regionCode: string,
  opts?: GetPsgcProvincesOptions,
): PsgcProvince[] {
  const resolved = resolveRegionCode(regionCode);
  if (!resolved) return [];

  const includeIndependent = opts?.includeIndependent ?? true;
  const independentLabel = opts?.independentLabel ?? 'Independent Cities';

  const result: PsgcProvince[] = PSGC_PROVINCES.filter((p) => p.regionCode === resolved).map(
    (p) => ({ ...p }),
  );

  if (includeIndependent) {
    const extraCodes = new Set<string>();
    for (const city of PSGC_CITIES) {
      if (city.regionCode === resolved && !PROVINCE_CODE_SET.has(city.provinceCode)) {
        extraCodes.add(city.provinceCode);
      }
    }
    const sortedExtras = Array.from(extraCodes).sort();
    for (const code of sortedExtras) {
      let name = independentLabel;
      if (code === NCR_CODE) name = 'Metro Manila';
      else if (code === BARMM_SGA_CODE) name = 'Special Geographic Area';
      result.push({
        code,
        regionCode: resolved,
        name,
        independent: true,
      });
    }
  }

  return result;
}

/**
 * Returns cities and municipalities belonging to `provinceCode` (sorted in `en-PH` locale order).
 * Optionally narrows results to `regionCode` (10-digit code or 2-digit prefix).
 */
export function getPsgcCitiesByProvince(provinceCode: string, regionCode?: string): PsgcCity[] {
  const prov = String(provinceCode ?? '').trim();
  if (!prov) return [];

  if (regionCode !== undefined && String(regionCode).trim() !== '') {
    const resolved = resolveRegionCode(regionCode);
    if (!resolved) return [];
    return PSGC_CITIES.filter((c) => c.provinceCode === prov && c.regionCode === resolved).map(
      (c) => ({ ...c }),
    );
  }

  return PSGC_CITIES.filter((c) => c.provinceCode === prov).map((c) => ({ ...c }));
}

/**
 * Returns all cities and municipalities belonging to `regionCode` (accepts a 10-digit PSGC code
 * or 2-digit prefix), sorted in `en-PH` locale order.
 */
export function getPsgcCitiesByRegion(regionCode: string): PsgcCity[] {
  const resolved = resolveRegionCode(regionCode);
  if (!resolved) return [];
  return PSGC_CITIES.filter((c) => c.regionCode === resolved).map((c) => ({ ...c }));
}

/**
 * Finds a PSGC place by exact `code` first, then exact case-insensitive name, then normalized
 * name with leading `"city of "` or trailing `" city"` stripped.
 */
export function findPsgcPlace<T extends { code: string; name: string }>(
  places: readonly T[],
  codeOrName: string,
): T | undefined {
  const query = String(codeOrName ?? '').trim();
  if (!query) return undefined;

  const byCode = places.find((p) => p.code === query);
  if (byCode) return byCode;

  const lower = query.toLowerCase();
  const byExactName = places.find((p) => p.name.trim().toLowerCase() === lower);
  if (byExactName) return byExactName;

  const target = normalizePlaceName(query);
  if (!target) return undefined;

  return places.find((p) => normalizePlaceName(p.name) === target);
}
