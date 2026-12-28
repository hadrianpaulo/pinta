# Changelog

All notable changes to Pinta (`@pinta/ui`) live here.

## 0.7.0 (2026-12-28)

- Added `<pt-otp-input>`, `<pt-combobox>`, and `<pt-date-input>` (now 31 modules and 36 tags).
- Added a live Theme and APCA Builder page (`docs-src/theme-builder.html`) with real-time WCAG 2.2, APCA-W3, and CSS export.
- Added W3C DTCG design token export (`tokens.dtcg.json`) for Figma and Tokens Studio.
- Added runnable React 19, Vue 3, and Astro starter templates under `examples/starters/`.
- Added a cross-browser Playwright CI matrix for Chromium, Firefox, and WebKit.

## 0.6.0 (2026-12-28)

- Added zero-dependency framework entrypoints (`@pinta/ui/react`, `@pinta/ui/vue`, `@pinta/ui/jsx`, `@pinta/ui/svelte`, `@pinta/ui/solid`).
- Generated `vscode.html-custom-data.json` and `web-types.json` for IDE autocomplete.
- Integrated eye-comfort color and typography updates: APCA-W3 perceptual contrast tests, softened `gabi` dark ink (`#EBE3D7`, `#C4B8AD`, `#F49E92`), dark-mode `0.012em` tracking, `.pt-prose` (`65ch`, `1.6` leading), and [docs/EYE_COMFORT_AND_TYPOGRAPHY.md](./docs/EYE_COMFORT_AND_TYPOGRAPHY.md).
- Fixed `<pt-card>` overlay clipping for nested tooltips and menus.

## 0.5.0 (2026-12-28)

- Added `<pt-tooltip>`, `<pt-menu>` with `<pt-menu-item>`, and `<pt-chip>`.
- Added the custom Modern Filipino README hero banner (`docs/assets/pinta-banner.jpg`).

## 0.4.0 (2026-12-28)

- Added `<pt-progress>`, `<pt-breadcrumbs>`, and `<pt-avatar>` with Tipid Data initials fallback.
- Added `custom-elements.json` (CEM v1.0.0), `node16`/`nodenext` `.js` specifiers in `dist/types/`, and `.github/workflows/release.yml`.
- Built the Barangay San Isidro e-Serbisyo sample app (`examples/barangay-portal/index.html`) and Playwright E2E suite (`bun run e2e`).

## 0.3.0 (2026-12-27)

- Added `<pt-alert>` and `<pt-textarea>`.
- Added SSR-safe `PintaElement`, global `isFilipino()`, `setLanguage()`, `setTheme('auto')`, `localStorage` persistence, and `HTMLElementTagNameMap` typings.
- Added `@pinta/ui/environment` standalone entrypoint and GitHub Actions PR CI.

## 0.2.0 (2026-12-27)

- Expanded to 20 modules (`<pt-select>`, `<pt-checkbox>`, `<pt-radio-group>`, `<pt-drawer>`, `<pt-navbar>`, `<pt-pagination>`, `<pt-table>`).
- Published the GitHub Pages documentation site (`docs-src/index.html` and `.github/workflows/pages.yml`).

## 0.1.0 (2026-12-27)

- Initial release with 13 Modern Filipino Web Components, `araw`/`gabi`/`tirik` themes, zero runtime dependencies, and strict Brotli budgets.
