# Pinta (`pinta-ui`) Agent Guide

Use this guide when you generate apps with `pinta-ui` or change this repository. Keep instructions factual and check [custom-elements.json](./custom-elements.json) for exact attributes, slots, and events.

## 1. Quick Facts and Entrypoints

- **Package name:** `pinta-ui` (unscoped on npm; never use `@pinta/ui`).
- **Runtime dependencies:** None (`dependencies: {}`). Pinta uses native Web Components and `@layer pinta` CSS.
- **Machine-readable metadata:** [custom-elements.json](./custom-elements.json), [web-types.json](./web-types.json), [vscode.html-custom-data.json](./vscode.html-custom-data.json), and [tokens.dtcg.json](./tokens.dtcg.json).

| Import Path | Purpose |
| :--- | :--- |
| `pinta-ui` | Full bundle. Registers all 48 custom elements and exports helpers. |
| `pinta-ui/pinta.css` | Tokens, medical themes, plus `@layer pinta` utilities, layouts, and table styles. |
| `pinta-ui/tokens.css` | Design tokens only (`araw`, `gabi`, `tirik`, Lite mode). |
| `pinta-ui/medical.css` | Medical and pharmaceutical theme tokens (`lunas`, `bantay`, `linaw`). |
| `pinta-ui/elements` | Pure element classes with no top-level registration side effects. |
| `pinta-ui/environment` | SSR-safe helpers: `initPintaEnvironment`, `setTheme`, `setThemeFamily`, `setPowerMode`, `setLanguage`, `resolveAutoTheme`, `previewTheme`, `clearThemePreview`, `registerLocale`, `getLocaleString`, `announce`, `THEME_INIT_SNIPPET`. |
| `pinta-ui/theme-init.js` | Synchronous `<head>` script to apply saved theme before first paint (zero FOUC). |
| `pinta-ui/contrast` | Standalone WCAG 2.2 and APCA-W3 helpers: `calcWcagRatio`, `calcAPCA`, `wcagGrade`, `apcaGrade`, `auditTokenPair`. |
| `pinta-ui/ph` | Philippine helpers: `formatPHP`, `normalizePHMobile`, `isValidPHMobile`, `PH_REGIONS` (18 regions), `getProvincesByRegion`, `getCitiesByProvince`. |
| `pinta-ui/ph/psgc` | Opt-in full PSA `2026-Q3` PSGC dataset (18 regions, 82 provinces, 1,642 cities/municipalities). |
| `pinta-ui/locales/*` | Regional locale packs for Cebuano (`ceb`), Ilocano (`ilo`), Hiligaynon (`hil`), and Waray (`war`). |
| `pinta-ui/components/<tag>` | Single-component import that registers one module (for example `pinta-ui/components/pt-button`). |
| `pinta-ui/react` | React helpers: `registerPintaForReact()`, `bindPintaEvents()`, `syncPintaProps()`, `createReactWrappers()`. |
| `pinta-ui/vue` | Vue 3 helpers: `pintaVueCompilerOptions`, `isPintaCustomElement`, `pintaVuePlugin`. |
| `pinta-ui/jsx` | JSX intrinsic element types for React 19 and Preact. |
| `pinta-ui/svelte` | Svelte intrinsic element and `on:pt-*` event types. |
| `pinta-ui/solid` | SolidJS intrinsic element and `on:pt-*` event types. |

## 2. Core Setup, Themes, and Localization

Load `pinta-ui/pinta.css`, add `class="pt-app"` to `<body>`, and call `initPintaEnvironment()` on the client:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pinta-ui@1/dist/pinta.css">
<script type="module">
  import { initPintaEnvironment, setTheme, setPowerMode, setLanguage } from 'pinta-ui';
  initPintaEnvironment();
  setTheme('auto');        // 'araw' | 'gabi' | 'tirik' | 'auto'
  setPowerMode('standard'); // 'standard' | 'lite' (Tipid Data)
  setLanguage('en');       // 'en' | 'fil' | registered regional tag
</script>
```

- **Themes:** `araw` (warm daylight default), `gabi` (*Kamagong* dark mode), `tirik` (outdoor sunlight `19.38:1` AAA), `lunas` (medical daylight neutral), `bantay` (medical night-shift slate), `linaw` (medical AAA clarity), and `auto` (OS preference). Use `setThemeFamily('medical')` or `data-family="medical"` on `<html>` to scope OS dark and high-contrast media queries to `bantay` and `linaw`.
- **Power mode:** `lite` (*Tipid Data*) sets motion to `0ms`, removes decorative shadows/masks, and defers `<pt-media>` and `<pt-avatar>` image fetches.
- **Regional locales:** Register languages like Cebuano (`ceb`) with `registerLocale(tag, map)` or `pinta-ui/locales/{ceb,ilo,hil,war}` before calling `setLanguage(tag)`. All 44 override keys live in [docs/API_STABILITY.md](./docs/API_STABILITY.md).

## 3. Components and CSS Layout Primitives

Pinta ships **40 modules (48 custom elements)**:

- **Layout and navigation:** `<pt-breadcrumbs>`, `<pt-card>` (`accent="sibukaw|tayum|anahaw|dulaw|sambong|lagundi|danger"`), `<pt-menu>` + `<pt-menu-item>`, `<pt-navbar>`, `<pt-pagination>`, `<pt-segmented>`, `<pt-tabs>` (with controlled `value`), `<pt-timeline>` + `<pt-timeline-item>`, `<pt-weave-divider>`.
- **Forms (Form-Associated Custom Elements):** `<pt-button>`, `<pt-checkbox>`, `<pt-chip>`, `<pt-combobox>`, `<pt-date-input>`, `<pt-file-input>`, `<pt-input>`, `<pt-otp-input>`, `<pt-radio-group>` + `<pt-radio>`, `<pt-select>`, `<pt-switch>`, `<pt-textarea>`, `<pt-tile-group>` + `<pt-tile>`.
- **Feedback and overlays:** `<pt-alert>`, `<pt-dialog>` (`size="full"`, `busy`, `pt-before-close`), `<pt-drawer>`, `<pt-network-banner>`, `<pt-progress>`, `<pt-skeleton>`, `<pt-toast>` + `<pt-toast-group>`, `<pt-tooltip>`.
- **Data, clinical, editorial, and media:** `<pt-accordion>` + `<pt-accordion-item>`, `<pt-avatar>`, `<pt-badge>`, `<pt-bar-chart>`, `<pt-code-block>`, `<pt-media>`, `<pt-stat>`, `<pt-table>` (`stacked`), `<pt-tallman>`, `<pt-theme-toggle>`.

Use these `@layer pinta` classes from `pinta-ui/pinta.css`:

- **App, controls, and text:** `.pt-app`, `.pt-btn` (`sm|lg|primary|secondary|tonal|outline|danger|ghost|active`), `.pt-field`, `.pt-label`, `.pt-hint`, `.pt-error`, `.pt-input`, `.pt-select`, `.pt-textarea`, `.pt-range`, `.pt-check`, `.pt-pill`, `.pt-brand-mark`, `.pt-display`, `.pt-display-sans`, `.pt-dosage`, `.pt-tallman`, `.pt-prose`, `.pt-skip-link`, `.pt-sr-only`, `.pt-no-print`.
- **Layout and dashboards:** `.pt-container`, `.pt-stack`, `.pt-stack-sm`, `.pt-stack-lg`, `.pt-form-grid`, `.pt-bento`, `.pt-sticky-col`, `.pt-utility-bar`, `.pt-kpi`, `.pt-chart`, `.pt-cluster`, `.pt-capiz-grid`, `.pt-shell`, `.pt-split`, `.pt-bar`, `.pt-auth-shell`, `.pt-bottom-nav`, `.pt-footer`, and `pt-table[stacked]`.

## 4. Framework Integration Patterns

- **React 19:** Import `pinta-ui/jsx` and `pinta-ui`. Bind custom events with lowercase `onpt-*` props (for example `onpt-change`).
- **React 18:** Call `registerPintaForReact()` once. Attach listeners with `bindPintaEvents(ref.current, { onPtChange })`.
- **Typed React 18/19 wrappers:** Call `createReactWrappers(React)` or `syncPintaProps()` from `pinta-ui/react` for automatic custom-event and boolean/object prop syncing.
- **Vue 3 and Vite:** Pass `pintaVueCompilerOptions` (or `isPintaCustomElement`) from `pinta-ui/vue` to `@vitejs/plugin-vue`. Install `pintaVuePlugin`.
- **Svelte and Solid:** Import `pinta-ui/svelte` or `pinta-ui/solid` for types and listen with `on:pt-*`.
- **Angular and Astro:** Add `CUSTOM_ELEMENTS_SCHEMA` in Angular. Import `pinta-ui` inside an Astro client `<script>` tag.

## 5. Rules and Pitfalls for Generated Apps

- **Use `sibukaw` in new code:** Always prefer `accent="sibukaw"` and `--pt-pigment-sibukaw` (secular sappanwood red). `loko` is a T'boli *t'nalak* dye term kept only for `v1.x` compatibility and slated for `v2.0` deprecation.
- **Keep zero fonts and zero blur:** Do not add Google Fonts, font CDNs, or `backdrop-filter`. Pinta uses system font stacks and zero-blur contrast layers.
- **Match heading tone to app type:** Use `.pt-display-sans` for fintech, merchant, and SaaS screens. Use `.pt-display` for editorial or heritage pages.
- **Keep tables readable:** Do not squeeze a 3+ column currency `<pt-table>` inside a narrow `.pt-split` column inside `.pt-shell`. Give wide tables a full-width row.
- **Tree-shake cleanly:** Import single modules (`pinta-ui/components/pt-button`) or pure classes (`pinta-ui/elements` with `defineComponent`) when bundle size matters.
- **Avoid hardcoded validation language:** Use Pinta's `this.t()` keys and `registerLocale()` instead of relying on browser-locale `validationMessage` for `fil` or `ceb`.
- **Use accurate Philippine context:** For barangay RA 11261 forms, allow `6+` months residency (`min="0.5" step="0.5"`). Use real Philippine administrative regions rather than mixing municipalities with region labels.
- **Keep `44px` touch targets:** Do not shrink `<pt-button>`, `<pt-otp-input>` cells, or icon controls below `--pt-touch-min` (`44px`).

## 6. Contributing to This Repository

Key directories:

- `src/core/`: Base element, `deepActiveElement()`, SSR-safe environment helpers.
- `src/tokens/`: Source `tokens.css` and `@layer pinta` `pinta.css`.
- `src/components/`: 40 Web Component modules.
- `src/frameworks/`: React and Vue runtime adapters.
- `scripts/`: Build, docs site builder, perf budgets, and Playwright E2E checks.
- `tests/`: Unit, contrast, accessibility, SSR, and performance tests.
- `docs/`, `docs-src/`, `demo/`, `examples/`: Documentation, GitHub Pages source, live demo, and sample apps.

Hard invariants (do not break):

- **Zero runtime dependencies:** `dependencies` in `package.json` must stay `{}`.
- **Cross-browser CSS:** Never use `:host-context(` or `backdrop-filter`.
- **Reserve red in medical apps:** In `data-family="medical"` apps, keep primary buttons in *Sambong* teal (`--pt-primary`) and reserve red (`tone="danger"`, `--pt-danger-*`) for drug allergies, contraindications, and safety stops.
- **Tokens CSS comment trap:** Never put literal `[data-theme="..."]` strings inside CSS comments in `src/tokens/tokens.css` or `src/tokens/medical.css` (build and test parsers match the first occurrence).
- **Accessibility and contrast:** Pass `tests/contrast.test.ts` (WCAG 2.2 AA/AAA plus APCA-W3 `|Lc| >= 75` body, `>= 60` UI) and `axe-core` WCAG 2.2 AA scans.
- **Performance budgets (Brotli-11):** `dist/pinta.js <= 41.0 KB`, `dist/pinta.css <= 6.2 KB`, `dist/tokens.css <= 1.9 KB`, `dist/medical.css <= 1.25 KB`, `dist/contrast.js <= 1.2 KB`, `dist/psgc.js <= 14.0 KB`, shared chunk `<= 2.0 KB`, standard components `<= 2.55 KB`, `pt-file-input <= 2.95 KB`, `pt-tile-group <= 3.7 KB`, `pt-combobox <= 5.2 KB`.
- **Writing style:** Zero em-dashes (`U+2014` or HTML entity) across code and docs. Pass STE100 strict checks on all Markdown files.
- **SemVer freeze:** Do not remove or break `1.x` tags, attributes, events, tokens, or exports documented in [docs/API_STABILITY.md](./docs/API_STABILITY.md).

Run these commands before committing:

```bash
bun run check                         # build, typecheck, tests, and Brotli budgets
bun run build:docs                    # rebuild GitHub Pages output in site/
PINTA_BROWSER=firefox bun run e2e     # Playwright E2E, axe-core, RTL, and screenshots
```
