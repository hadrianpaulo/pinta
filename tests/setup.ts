import { Window } from 'happy-dom';

const win = new Window({ url: 'http://localhost/' });
const g = globalThis as Record<string, unknown>;

const keys = [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'Element',
  'Node',
  'DocumentFragment',
  'HTMLButtonElement',
  'HTMLAnchorElement',
  'HTMLInputElement',
  'HTMLTextAreaElement',
  'HTMLDialogElement',
  'HTMLFormElement',
  'CustomEvent',
  'Event',
  'KeyboardEvent',
  'MouseEvent',
  'FocusEvent',
  'customElements',
  'CSSStyleSheet',
  'ShadowRoot',
  'localStorage',
];

for (const key of keys) {
  if (key === 'window') g.window = win;
  else if (key === 'document') g.document = win.document;
  else if (key === 'navigator') g.navigator = win.navigator;
  else g[key] = (win as unknown as Record<string, unknown>)[key];
}

export { win };
