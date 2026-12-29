# Pinta v1.x API Stability, Localization, and CDN Guide

Starting with `v1.0.0`, Pinta follows strict Semantic Versioning (SemVer).

## 1. Frozen v1.0 Public Surface

Breaking changes to these interfaces require a major version bump (`2.0.0`):

- **Custom element tags:** All 38 `pt-*` tags listed in [custom-elements.json](../custom-elements.json).
- **Attributes, properties, and methods:** Documented attributes, getters/setters, `checkValidity()`, `reportValidity()`, and Form-Associated Custom Element callbacks.
- **Custom events:** All `pt-*` events and their `detail` payload shapes.
- **CSS tokens, parts, and layout classes:** Public `--pt-*` custom properties in [tokens.css](../src/tokens/tokens.css) (including secular alias `--pt-pigment-sibukaw` and `accent="sibukaw"` added in `v1.2.0`), `part="..."` shadow parts, and `@layer pinta` layout primitives (`.pt-container`, `.pt-stack`, `.pt-cluster`, `.pt-capiz-grid`, `.pt-prose`, `.pt-shell`, `.pt-split`, `.pt-bar`, `.pt-auth-shell`, `.pt-display-sans`).
- **Package exports:** `.`, `./elements`, `./environment`, `./theme-init.js`, `./ph`, `./locales`, `./locales/*`, `./react`, `./vue`, `./jsx`, `./svelte`, `./solid`, `./tokens.css`, `./pinta.css`, `./components/*`, `./custom-elements.json`, `./web-types.json`, `./vscode.html-custom-data.json`, `./tokens.dtcg.json`, `./AGENTS.md`, and `./package.json`.

## 2. Deprecation Policy

- Deprecated attributes, tokens, or helpers stay supported for at least one full minor cycle before removal in the next major release.
- Every deprecation and migration step is listed in [CHANGELOG.md](../CHANGELOG.md).

## 3. Regional Localization (`registerLocale`)

Pinta ships with English (`en`) and Filipino (`fil`) built in. You can register regional Philippine languages (such as Cebuano `ceb`, Ilocano `ilo`, or Hiligaynon `hil`) at runtime:

```js
import { registerLocale, setLanguage } from 'pinta-ui/environment';

registerLocale('ceb', {
  'dialog.close': 'Sirad-i ang dialog',
  'combobox.empty': 'Walay nakita',
});
setLanguage('ceb');
```

Built-in override keys (35) include `alert.close`, `avatar.label`, `breadcrumbs.label`, `button.loading`, `checkbox.required`, `code.copied`, `code.copy`, `combobox.empty`, `combobox.required`, `date.invalid`, `date.required`, `dialog.close`, `dialog.label`, `drawer.close`, `drawer.label`, `file.cta`, `file.label`, `file.required`, `input.required`, `navbar.label`, `navbar.toggle`, `otp.label`, `otp.required`, `pagination.next`, `pagination.nextPage`, `pagination.prev`, `pagination.prevPage`, `progress.label`, `radio.required`, `select.required`, `skeleton.loading`, `table.label`, `textarea.invalid`, `theme.toggle`, and `toast.close`.

Ready-to-import locale packs are available at `pinta-ui/locales/ceb`, `pinta-ui/locales/ilo`, `pinta-ui/locales/hil`, and `pinta-ui/locales/war` (or all at once from `pinta-ui/locales`).

## 4. Zero-Build CDN and Import Map Usage

Load Pinta directly from jsDelivr or unpkg with zero build step:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pinta-ui@1/dist/pinta.css">
<script type="importmap">
  {
    "imports": {
      "pinta-ui": "https://cdn.jsdelivr.net/npm/pinta-ui@1/dist/pinta.js",
      "pinta-ui/elements": "https://cdn.jsdelivr.net/npm/pinta-ui@1/dist/elements.js"
    }
  }
</script>
<script type="module">
  import { initPintaEnvironment } from 'pinta-ui';
  initPintaEnvironment();
</script>
```
