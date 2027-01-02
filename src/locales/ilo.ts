import { registerLocale } from '../core/environment';

/** Ilocano (Ilokano) locale pack covering Pinta's built-in UI keys. */
export const ILOCANO_LOCALE: Record<string, string> = {
  'alert.close': 'Iserra ti pakdaar',
  'avatar.label': 'Avatar',
  'breadcrumbs.label': 'Breadcrumb',
  'button.loading': 'Aguray bassit…',
  'checkbox.required': 'I-check pay daytoy a box.',
  'code.copied': 'Nakopiaen',
  'code.copy': 'Kopiaen',
  'combobox.clear': 'Dalusan',
  'combobox.empty': 'Awan ti nasarakan',
  'combobox.loading': 'Ag-load…',
  'combobox.required': 'Pangngaasi ta agpilika iti maysa.',
  'date.invalid': 'Saan nga umiso ti petsa.',
  'date.required': 'Agpilika iti petsa.',
  'dialog.close': 'Iserra ti dialog',
  'dialog.label': 'Dialog',
  'drawer.close': 'Iserra ti panel',
  'drawer.label': 'Panel',
  'file.cta': 'Piliem ti file',
  'file.label': 'Ag-upload iti file',
  'file.required': 'Masapul ti file.',
  'input.required': 'Punnuem pay daytoy.',
  'navbar.label': 'Main menu',
  'navbar.toggle': 'Luktan wenno iserra ti menu',
  'net.offline': 'Awan ti signal. Dagiti laeng na-save ti makita.',
  'net.online': 'Online-en. Nakasagana nga ag-sync.',
  'net.retry': 'Padasem manen',
  'net.saver': 'Naka-on ti Tipid Data. Naisardeng pay dagiti dadakkel a ladawan tapno makatipid iti data.',
  'net.saverBtn': 'Tipid Data',
  'net.saverOff': 'Iddepem ti Tipid Data',
  'net.slow': 'Nakapuy ti signal. Pinaglag-an pay ti view.',
  'otp.label': 'OTP code',
  'otp.required': 'Kompletuem ti code.',
  'pagination.next': 'Sumaruno',
  'pagination.nextPage': 'Sumaruno a panid',
  'pagination.prev': 'Immun-una',
  'pagination.prevPage': 'Immun-una a panid',
  'progress.label': 'Progress',
  'radio.required': 'Agpilika iti maysa.',
  'select.required': 'Agpilika iti maysa.',
  'skeleton.loading': 'Madama nga ag-load iti content…',
  'table.label': 'Table ti data',
  'textarea.invalid': 'Saan nga umiso ti naikabil.',
  'theme.toggle': 'Sukatan ti tema',
  'toast.close': 'Iserra ti notification',
};

/** Registers the built-in Ilocano (`ilo`) locale pack in Pinta. */
export function registerIlocanoLocale(): void {
  registerLocale('ilo', ILOCANO_LOCALE);
}
