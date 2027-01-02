export type WcagGrade = 'AAA' | 'AA' | 'AA Large' | 'Fail';
export type ApcaGrade = 'Pass (Body)' | 'Pass (UI)' | 'Fail';

export interface TokenPairAudit {
  ratio: number;
  wcag: WcagGrade;
  lc: number;
  apca: ApcaGrade;
}

/** Expands 3-digit `#rgb` or 6-digit `#rrggbb` hex strings into 6 hex digits. */
function normalizeHex(hex: string): string {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`;
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return clean;
  }
  throw new RangeError(`Invalid hex color: ${hex}`);
}

function parseRgbChannels(hex: string): [number, number, number] {
  const clean = normalizeHex(hex);
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return [r, g, b];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseRgbChannels(hex).map((v) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Calculates the WCAG 2.2 relative luminance contrast ratio between two hex colors.
 * Returns a value from 1.0 to 21.0. Supports 3-digit `#rgb` and 6-digit `#rrggbb` inputs.
 */
export function calcWcagRatio(fgHex: string, bgHex: string): number {
  const lFg = relativeLuminance(fgHex);
  const lBg = relativeLuminance(bgHex);
  const l1 = Math.max(lFg, lBg);
  const l2 = Math.min(lFg, lBg);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * Calculates APCA-W3 (0.0.98G-4g) perceptual lightness contrast (Lc).
 * Positive values indicate dark text on a light background; negative values indicate light text on a dark background.
 * Supports 3-digit `#rgb` and 6-digit `#rrggbb` inputs.
 */
export function calcAPCA(txtHex: string, bgHex: string): number {
  const toY = (hex: string): number => {
    const [r, g, b] = parseRgbChannels(hex).map((v) => v ** 2.4);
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

/**
 * Grades a WCAG 2.2 contrast ratio for text or non-text UI components.
 * For UI pairs (`isUi = true`): `>= 4.5` is `AAA`, `>= 3.0` is `AA`, otherwise `Fail`.
 * For text pairs: `>= 7.0` is `AAA`, `>= 4.5` is `AA`, `>= 3.0` is `AA Large`, otherwise `Fail`.
 */
export function wcagGrade(ratio: number, isUi = false): WcagGrade {
  if (isUi) {
    if (ratio >= 4.5) return 'AAA';
    if (ratio >= 3.0) return 'AA';
    return 'Fail';
  }
  if (ratio >= 7.0) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3.0) return 'AA Large';
  return 'Fail';
}

/**
 * Grades an APCA-W3 Lc contrast value for body text or UI components.
 * `|lc| >= 75` is `Pass (Body)`, `|lc| >= (isUi ? 45 : 60)` is `Pass (UI)`, otherwise `Fail`.
 */
export function apcaGrade(lc: number, isUi = false): ApcaGrade {
  const abs = Math.abs(lc);
  if (abs >= 75) return 'Pass (Body)';
  if (abs >= (isUi ? 45 : 60)) return 'Pass (UI)';
  return 'Fail';
}

/**
 * Audits a foreground/background hex color pair against both WCAG 2.2 and APCA-W3 thresholds.
 */
export function auditTokenPair(fgHex: string, bgHex: string, isUi = false): TokenPairAudit {
  const ratio = calcWcagRatio(fgHex, bgHex);
  const lc = calcAPCA(fgHex, bgHex);
  return {
    ratio,
    wcag: wcagGrade(ratio, isUi),
    lc,
    apca: apcaGrade(lc, isUi),
  };
}
