import { registerLocale } from '../core/environment';

/** Cebuano (Bisaya) locale pack covering Pinta's built-in UI keys. */
export const CEBUANO_LOCALE: Record<string, string> = {
  'alert.close': 'Sirad-i ang pahibalo',
  'avatar.label': 'Avatar',
  'breadcrumbs.label': 'Breadcrumb',
  'button.loading': 'Hulat usa…',
  'checkbox.required': 'I-check una kini nga box.',
  'code.copied': 'Nakopya na',
  'code.copy': 'Kopyaha',
  'combobox.clear': 'Hawani',
  'combobox.empty': 'Walay nakita',
  'combobox.loading': 'Nag-load…',
  'combobox.required': 'Palihog pagpili og usa.',
  'date.invalid': 'Dili sakto ang petsa.',
  'date.required': 'Pagpili og petsa.',
  'dialog.close': 'Sirad-i ang dialog',
  'dialog.label': 'Dialog',
  'drawer.close': 'Sirad-i ang panel',
  'drawer.label': 'Panel',
  'file.cta': 'Pilia ang file',
  'file.label': 'Mag-upload og file',
  'file.required': 'Kinahanglan og file.',
  'input.required': 'Sulati una kini.',
  'navbar.label': 'Main menu',
  'navbar.toggle': 'Ablihi o sirad-i ang menu',
  'net.offline': 'Walay signal. Ang mga na-save lang usa ang makita.',
  'net.online': 'Online na. Andam na mag-sync.',
  'net.retry': 'Sulayi pag-usab',
  'net.saver': 'Naka-on ang Tipid Data. Gipaundang usa ang dagkong hulagway aron makatipid og data.',
  'net.saverBtn': 'Tipid Data',
  'net.saverOff': 'Palonga ang Tipid Data',
  'net.slow': 'Hinay ang signal. Gipagaan usa ang view.',
  'otp.label': 'OTP code',
  'otp.required': 'Kompletoha ang code.',
  'pagination.next': 'Sunod',
  'pagination.nextPage': 'Sunod nga panid',
  'pagination.prev': 'Miagi',
  'pagination.prevPage': 'Miaging panid',
  'progress.label': 'Progress',
  'radio.required': 'Palihog pagpili og usa.',
  'select.required': 'Palihog pagpili og usa.',
  'skeleton.loading': 'Nag-load og content…',
  'table.label': 'Table sa data',
  'textarea.invalid': 'Dili sakto ang gisulat.',
  'theme.toggle': 'Ilisi ang tema',
  'toast.close': 'Sirad-i ang notification',
};

/** Registers the built-in Cebuano (`ceb`) locale pack in Pinta. */
export function registerCebuanoLocale(): void {
  registerLocale('ceb', CEBUANO_LOCALE);
}
