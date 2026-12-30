/**
 * Philippine formatting and PSGC cascading address helpers (`pinta-ui/ph`).
 * Zero dependencies and SSR-safe.
 */

export interface PHRegion {
  code: string;
  name: string;
  shortName: string;
}

export interface PHProvince {
  code: string;
  regionCode: string;
  name: string;
}

export interface PHCity {
  code: string;
  provinceCode: string;
  name: string;
}

/** Formats a numeric value as Philippine Peso (`₱1,500.00`). */
export function formatPHP(amount: number, opts?: { decimals?: number; symbol?: boolean }): string {
  const decimals = opts?.decimals ?? 2;
  const symbol = opts?.symbol ?? true;
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = Math.abs(safe).toLocaleString('en-PH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const sign = safe < 0 ? '-' : '';
  return symbol ? `${sign}₱${formatted}` : `${sign}${formatted}`;
}

export interface PHMobileResult {
  valid: boolean;
  e164: string;
  national: string;
  local: string;
}

/**
 * Normalizes Philippine mobile numbers (`09XX`, `+639XX`, `639XX`, or `9XX`).
 * Accepts digits with spaces, hyphens, or parentheses.
 */
export function normalizePHMobile(raw: string): PHMobileResult {
  const digits = String(raw ?? '').replace(/\D/g, '');
  let core = '';
  if (digits.length === 10 && digits.startsWith('9')) core = digits;
  else if (digits.length === 11 && digits.startsWith('09')) core = digits.slice(1);
  else if (digits.length === 12 && digits.startsWith('639')) core = digits.slice(2);
  if (!core) return { valid: false, e164: '', national: '', local: '' };
  return {
    valid: true,
    e164: `+63${core}`,
    national: `+63 ${core.slice(0, 3)} ${core.slice(3, 6)} ${core.slice(6)}`,
    local: `0${core}`,
  };
}

/** Returns true when `raw` is a valid 10-digit Philippine mobile number (`+63 9XX...`). */
export function isValidPHMobile(raw: string): boolean {
  return normalizePHMobile(raw).valid;
}

/** All 18 official Philippine regions (PSGC, including NIR under RA 12000 and BARMM). */
export const PH_REGIONS: readonly PHRegion[] = [
  { code: '13', name: 'National Capital Region (NCR)', shortName: 'NCR' },
  { code: '14', name: 'Cordillera Administrative Region (CAR)', shortName: 'CAR' },
  { code: '01', name: 'Ilocos Region (Region I)', shortName: 'Region I' },
  { code: '02', name: 'Cagayan Valley (Region II)', shortName: 'Region II' },
  { code: '03', name: 'Central Luzon (Region III)', shortName: 'Region III' },
  { code: '04', name: 'CALABARZON (Region IV-A)', shortName: 'Region IV-A' },
  { code: '17', name: 'MIMAROPA Region', shortName: 'MIMAROPA' },
  { code: '05', name: 'Bicol Region (Region V)', shortName: 'Region V' },
  { code: '06', name: 'Western Visayas (Region VI)', shortName: 'Region VI' },
  { code: '18', name: 'Negros Island Region (NIR)', shortName: 'NIR' },
  { code: '07', name: 'Central Visayas (Region VII)', shortName: 'Region VII' },
  { code: '08', name: 'Eastern Visayas (Region VIII)', shortName: 'Region VIII' },
  { code: '09', name: 'Zamboanga Peninsula (Region IX)', shortName: 'Region IX' },
  { code: '10', name: 'Northern Mindanao (Region X)', shortName: 'Region X' },
  { code: '11', name: 'Davao Region (Region XI)', shortName: 'Region XI' },
  { code: '12', name: 'SOCCSKSARGEN (Region XII)', shortName: 'Region XII' },
  { code: '16', name: 'Caraga (Region XIII)', shortName: 'Region XIII' },
  { code: '19', name: 'Bangsamoro Autonomous Region in Muslim Mindanao (BARMM)', shortName: 'BARMM' },
];

/**
 * Curated starter provinces mapped to PSGC region codes (replace with full PSGC API if needed).
 * Note: NCR districts collapse under `'1339'` (`Metro Manila`) for simple cascading selects.
 * Isabela City (Basilan) belongs to Region IX, whereas Lamitan City is in BARMM (`'19'`).
 */
export const PH_PROVINCES: readonly PHProvince[] = [
  { code: '1339', regionCode: '13', name: 'Metro Manila' },
  { code: '1411', regionCode: '14', name: 'Benguet' },
  { code: '1401', regionCode: '14', name: 'Abra' },
  { code: '0128', regionCode: '01', name: 'Ilocos Norte' },
  { code: '0129', regionCode: '01', name: 'Ilocos Sur' },
  { code: '0231', regionCode: '02', name: 'Isabela' },
  { code: '0308', regionCode: '03', name: 'Bataan' },
  { code: '0354', regionCode: '03', name: 'Pampanga' },
  { code: '0410', regionCode: '04', name: 'Batangas' },
  { code: '0421', regionCode: '04', name: 'Cavite' },
  { code: '0434', regionCode: '04', name: 'Laguna' },
  { code: '1753', regionCode: '17', name: 'Palawan' },
  { code: '0505', regionCode: '05', name: 'Albay' },
  { code: '0619', regionCode: '06', name: 'Capiz' },
  { code: '0630', regionCode: '06', name: 'Iloilo' },
  { code: '0604', regionCode: '06', name: 'Aklan' },
  { code: '1845', regionCode: '18', name: 'Negros Occidental' },
  { code: '1846', regionCode: '18', name: 'Negros Oriental' },
  { code: '0722', regionCode: '07', name: 'Cebu' },
  { code: '0712', regionCode: '07', name: 'Bohol' },
  { code: '0837', regionCode: '08', name: 'Leyte' },
  { code: '0860', regionCode: '08', name: 'Samar' },
  { code: '0973', regionCode: '09', name: 'Zamboanga del Sur' },
  { code: '1043', regionCode: '10', name: 'Misamis Oriental' },
  { code: '1124', regionCode: '11', name: 'Davao del Sur' },
  { code: '1263', regionCode: '12', name: 'South Cotabato' },
  { code: '1602', regionCode: '16', name: 'Agusan del Norte' },
  { code: '1936', regionCode: '19', name: 'Lanao del Sur' },
  { code: '1907', regionCode: '19', name: 'Basilan' },
];

/** Curated starter cities and municipalities mapped to PSGC province codes. */
export const PH_CITIES: readonly PHCity[] = [
  { code: '133900', provinceCode: '1339', name: 'Manila' },
  { code: '137404', provinceCode: '1339', name: 'Quezon City' },
  { code: '137602', provinceCode: '1339', name: 'Makati' },
  { code: '137607', provinceCode: '1339', name: 'Taguig' },
  { code: '141102', provinceCode: '1411', name: 'Baguio City' },
  { code: '140101', provinceCode: '1401', name: 'Bangued' },
  { code: '012812', provinceCode: '0128', name: 'Laoag City' },
  { code: '012934', provinceCode: '0129', name: 'Vigan City' },
  { code: '023114', provinceCode: '0231', name: 'Ilagan City' },
  { code: '030803', provinceCode: '0308', name: 'Balanga City' },
  { code: '035401', provinceCode: '0354', name: 'Angeles City' },
  { code: '041029', provinceCode: '0410', name: 'Taal' },
  { code: '042103', provinceCode: '0421', name: 'Bacoor City' },
  { code: '043413', provinceCode: '0434', name: 'Lumban' },
  { code: '175316', provinceCode: '1753', name: 'Puerto Princesa City' },
  { code: '050506', provinceCode: '0505', name: 'Legazpi City' },
  { code: '061914', provinceCode: '0619', name: 'Roxas City' },
  { code: '063022', provinceCode: '0630', name: 'Iloilo City' },
  { code: '060407', provinceCode: '0604', name: 'Kalibo' },
  { code: '184501', provinceCode: '1845', name: 'Bacolod City' },
  { code: '184610', provinceCode: '1846', name: 'Dumaguete City' },
  { code: '072217', provinceCode: '0722', name: 'Cebu City' },
  { code: '071242', provinceCode: '0712', name: 'Tagbilaran City' },
  { code: '083747', provinceCode: '0837', name: 'Tacloban City' },
  { code: '086002', provinceCode: '0860', name: 'Basey' },
  { code: '097332', provinceCode: '0973', name: 'Zamboanga City' },
  { code: '104305', provinceCode: '1043', name: 'Cagayan de Oro City' },
  { code: '112402', provinceCode: '1124', name: 'Davao City' },
  { code: '126306', provinceCode: '1263', name: 'Koronadal City' },
  { code: '126319', provinceCode: '1263', name: 'Lake Sebu' },
  { code: '160202', provinceCode: '1602', name: 'Butuan City' },
  { code: '193617', provinceCode: '1936', name: 'Marawi City' },
  { code: '190702', provinceCode: '1907', name: 'Lamitan City' },
];

/** Returns provinces belonging to `regionCode`. */
export function getProvincesByRegion(regionCode: string): PHProvince[] {
  return PH_PROVINCES.filter((p) => p.regionCode === regionCode);
}

/** Returns cities and municipalities belonging to `provinceCode`. */
export function getCitiesByProvince(provinceCode: string): PHCity[] {
  return PH_CITIES.filter((c) => c.provinceCode === provinceCode);
}
