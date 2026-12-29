import { registerLocale } from '../core/environment';

/** Hiligaynon (Ilonggo) locale pack covering Pinta's built-in UI keys. */
export const HILIGAYNON_LOCALE: Record<string, string> = {
  'alert.close': 'Isira ang pahibalo',
  'avatar.label': 'Avatar',
  'breadcrumbs.label': 'Breadcrumb',
  'button.loading': 'Hulat anay…',
  'checkbox.required': 'I-check anay ini nga box.',
  'code.copied': 'Nakopya na',
  'code.copy': 'Kopyaha',
  'combobox.empty': 'Wala sang nakita',
  'combobox.required': 'Palihog magpili sang isa.',
  'date.invalid': 'Indi husto ang petsa.',
  'date.required': 'Magpili sang petsa.',
  'dialog.close': 'Isira ang dialog',
  'dialog.label': 'Dialog',
  'drawer.close': 'Isira ang panel',
  'drawer.label': 'Panel',
  'file.cta': 'Pilia ang file',
  'file.label': 'Mag-upload sang file',
  'file.required': 'Kinahanglan sang file.',
  'input.required': 'Pun-i anay ini.',
  'navbar.label': 'Main menu',
  'navbar.toggle': 'Buksi ukon isira ang menu',
  'otp.label': 'OTP code',
  'otp.required': 'Kompletuha ang code.',
  'pagination.next': 'Sunod',
  'pagination.nextPage': 'Sunod nga pahina',
  'pagination.prev': 'Nagligad',
  'pagination.prevPage': 'Nagligad nga pahina',
  'progress.label': 'Progress',
  'radio.required': 'Magpili sang isa.',
  'select.required': 'Magpili sang isa.',
  'skeleton.loading': 'Naga-load sang content…',
  'table.label': 'Table sang data',
  'textarea.invalid': 'Indi husto ang ginsulat.',
  'theme.toggle': 'Ilisi ang tema',
  'toast.close': 'Isira ang notification',
};

/** Registers the built-in Hiligaynon (`hil`) locale pack in Pinta. */
export function registerHiligaynonLocale(): void {
  registerLocale('hil', HILIGAYNON_LOCALE);
}
