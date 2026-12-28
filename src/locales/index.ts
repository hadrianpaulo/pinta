import { CEBUANO_LOCALE, registerCebuanoLocale } from './ceb';
import { ILOCANO_LOCALE, registerIlocanoLocale } from './ilo';
import { HILIGAYNON_LOCALE, registerHiligaynonLocale } from './hil';
import { WARAY_LOCALE, registerWarayLocale } from './war';

/** Map of all bundled Philippine regional locale packs. */
export const PINTA_LOCALES = {
  ceb: CEBUANO_LOCALE,
  ilo: ILOCANO_LOCALE,
  hil: HILIGAYNON_LOCALE,
  war: WARAY_LOCALE,
} as const;

export {
  CEBUANO_LOCALE,
  HILIGAYNON_LOCALE,
  ILOCANO_LOCALE,
  registerCebuanoLocale,
  registerHiligaynonLocale,
  registerIlocanoLocale,
  registerWarayLocale,
  WARAY_LOCALE,
};
