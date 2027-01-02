# Pinta v1.x API Stability, Localization, and CDN Guide

Starting with `v1.0.0`, Pinta follows strict Semantic Versioning (SemVer).

## 1. Frozen v1.0 Public Surface

Breaking changes to these interfaces require a major version bump (`2.0.0`):

- **Custom element tags:** All 48 `pt-*` tags listed in [custom-elements.json](../custom-elements.json) (38 from `v1.0`, `pt-code-block` and `pt-theme-toggle` added in `v1.4`, plus `pt-segmented`, `pt-stat`, `pt-tile-group`, `pt-tile`, `pt-timeline`, `pt-timeline-item`, `pt-tallman`, and `pt-bar-chart` added in `v1.7`).
- **Attributes, properties, and methods:** Documented attributes, getters/setters, `checkValidity()`, `reportValidity()`, and Form-Associated Custom Element callbacks. On `<pt-code-block>`, use `language` instead of global `lang` for code syntax hints. Also includes controlled `value` selection on `<pt-tabs>` and `busy` guards on `<pt-dialog>` and `<pt-drawer>`.
- **Custom events:** All `pt-*` events (including cancelable `pt-before-close`) and their `detail` payload shapes.
- **CSS tokens and parts:** Public `--pt-*` custom properties in [tokens.css](../src/tokens/tokens.css) and [medical.css](../src/tokens/medical.css) (including `sibukaw`, `sambong`, and `lagundi`), plus `part="..."` shadow parts.
- **CSS layout and clinical classes:** `@layer pinta` classes (`.pt-btn` variants, `.pt-field`, `.pt-input`, `.pt-select`, `.pt-textarea`, `.pt-range`, `.pt-check`, `.pt-container`, `.pt-stack`, `.pt-stack-sm`, `.pt-stack-lg`, `.pt-form-grid`, `.pt-bento`, `.pt-sticky-col`, `.pt-utility-bar`, `.pt-kpi`, `.pt-chart`, `.pt-cluster`, `.pt-capiz-grid`, `.pt-prose`, `.pt-shell`, `.pt-split`, `.pt-bar`, `.pt-auth-shell`, `.pt-display-sans`, `.pt-dosage`, `.pt-tallman`, and `pt-table[stacked]`).
- **JS helpers:** Circadian and preview helpers in `pinta-ui/environment` (`resolveAutoTheme`, `previewTheme`, `clearThemePreview`), WCAG/APCA helpers in `pinta-ui/contrast`, and React helpers in `pinta-ui/react` (`createReactWrappers()`, `syncPintaProps()`).
- **Package exports:** `.`, `./elements`, `./environment`, `./theme-init.js`, `./contrast`, `./ph`, `./ph/psgc`, `./locales`, `./locales/*`, `./react`, `./vue`, `./jsx`, `./svelte`, `./solid`, `./tokens.css`, `./medical.css`, `./pinta.css`, `./components/*`, `./custom-elements.json`, `./web-types.json`, `./vscode.html-custom-data.json`, `./tokens.dtcg.json`, `./AGENTS.md`, and `./package.json`.

## 2. Deprecation Policy

- Deprecated attributes, tokens, or helpers stay supported for at least one full minor cycle before removal in the next major release.
- Every deprecation and migration step is listed in [CHANGELOG.md](../CHANGELOG.md).

## 3. Regional Localization (`registerLocale`)

Pinta ships with English (`en`) and Filipino (`fil`) built in. You can register regional Philippine languages (Cebuano `ceb`, Ilocano `ilo`, Hiligaynon `hil`, or Waray `war`) at runtime:

```js
import { registerLocale, setLanguage } from 'pinta-ui/environment';

registerLocale('ceb', {
  'dialog.close': 'Sirad-i ang dialog',
  'combobox.empty': 'Walay nakita',
});
setLanguage('ceb');
```

Built-in override keys (44) include `alert.close`, `avatar.label`, `breadcrumbs.label`, `button.loading`, `checkbox.required`, `code.copied`, `code.copy`, `combobox.clear`, `combobox.empty`, `combobox.loading`, `combobox.required`, `date.invalid`, `date.required`, `dialog.close`, `dialog.label`, `drawer.close`, `drawer.label`, `file.cta`, `file.label`, `file.required`, `input.required`, `navbar.label`, `navbar.toggle`, `net.offline`, `net.online`, `net.retry`, `net.saver`, `net.saverBtn`, `net.saverOff`, `net.slow`, `otp.label`, `otp.required`, `pagination.next`, `pagination.nextPage`, `pagination.prev`, `pagination.prevPage`, `progress.label`, `radio.required`, `select.required`, `skeleton.loading`, `table.label`, `textarea.invalid`, `theme.toggle`, and `toast.close`.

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
