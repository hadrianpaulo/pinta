import { registerLocale } from '../core/environment';

/** Waray (Waray-Waray) locale pack covering Pinta's built-in UI keys. */
export const WARAY_LOCALE: Record<string, string> = {
  'alert.close': 'Sadhi an pahibaro',
  'avatar.label': 'Avatar',
  'breadcrumbs.label': 'Breadcrumb',
  'button.loading': 'Hulat la…',
  'checkbox.required': 'I-check anay ini nga box.',
  'code.copied': 'Nakopya na',
  'code.copy': 'Kopyaha',
  'combobox.clear': 'Paraa',
  'combobox.empty': 'Waray nakit-an',
  'combobox.loading': 'Naglo-load…',
  'combobox.required': 'Alayon pagpili hin usa.',
  'date.invalid': 'Diri sakto an petsa.',
  'date.required': 'Pagpili hin petsa.',
  'dialog.close': 'Sadhi an dialog',
  'dialog.label': 'Dialog',
  'drawer.close': 'Sadhi an panel',
  'drawer.label': 'Panel',
  'file.cta': 'Pilia an file',
  'file.label': 'Mag-upload hin file',
  'file.required': 'Kinahanglan hin file.',
  'input.required': 'Butangi anay ini.',
  'navbar.label': 'Main menu',
  'navbar.toggle': 'Abrihi o sadhi an menu',
  'net.offline': 'Waray signal. An mga na-save la anay an makikita.',
  'net.online': 'Online na. Andam na mag-sync.',
  'net.retry': 'Sarihi utro',
  'net.saver': 'Naka-on an Tipid Data. Gin-undang anay an dagko nga ladawan para makatipid hin data.',
  'net.saverBtn': 'Tipid Data',
  'net.saverOff': 'Parunga an Tipid Data',
  'net.slow': 'Maluya an signal. Ginpagaan anay an view.',
  'otp.label': 'OTP code',
  'otp.required': 'Kumpletuha an code.',
  'pagination.next': 'Sunod',
  'pagination.nextPage': 'Sunod nga pakli',
  'pagination.prev': 'Naglabay',
  'pagination.prevPage': 'Naglabay nga pakli',
  'progress.label': 'Progress',
  'radio.required': 'Pagpili hin usa.',
  'select.required': 'Pagpili hin usa.',
  'skeleton.loading': 'Naglo-load hin content…',
  'table.label': 'Table han data',
  'textarea.invalid': 'Diri sakto an iginsurat.',
  'theme.toggle': 'Balyoa an tema',
  'toast.close': 'Sadhi an notification',
};

/** Registers the built-in Waray (`war`) locale pack in Pinta. */
export function registerWarayLocale(): void {
  registerLocale('war', WARAY_LOCALE);
}
