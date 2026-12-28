import { registerAll } from '../index';

/**
 * Returns true for any Pinta custom element tag (`pt-*`).
 * Pass this to Vite's `@vitejs/plugin-vue` `template.compilerOptions.isCustomElement`.
 */
export function isPintaCustomElement(tag: string): boolean {
  return tag.startsWith('pt-');
}

/**
 * Ready-to-spread Vue template compiler options for Vite / Nuxt / Vue CLI.
 */
export const pintaVueCompilerOptions = {
  isCustomElement: isPintaCustomElement,
} as const;

interface VueAppLike {
  config?: {
    compilerOptions?: {
      isCustomElement?: (tag: string) => boolean;
    };
  };
}

/**
 * Lightweight Vue 3 plugin that registers all Pinta elements and configures `isCustomElement`.
 */
export const pintaVuePlugin = {
  install(app?: VueAppLike): void {
    registerAll();
    if (app?.config) {
      app.config.compilerOptions = app.config.compilerOptions ?? {};
      const prev = app.config.compilerOptions.isCustomElement;
      app.config.compilerOptions.isCustomElement = (tag: string) =>
        isPintaCustomElement(tag) || Boolean(prev?.(tag));
    }
  },
};
