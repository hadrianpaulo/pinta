# Changelog

All notable changes to Pinta (`pinta-ui`) live here.

## 1.7.1 (2027-01-02)

- Synced documentation version label in `docs-src/index.html` to `v1.7`, added `createReactWrappers()` and `syncPintaProps()` examples, and wired the live PSGC demo to `pinta-ui/ph/psgc` (18 regions, 82 provinces, 1,642 cities).
- Updated `AGENTS.md` entrypoints, locale override key count (`44`), and React wrapper guidance.
- Updated `docs/API_STABILITY.md`, `docs/RESEARCH_AND_DESIGN.md`, and `docs/AUDIT_AND_BENCHMARKS.md` to reflect 40 modules, 48 tags, new CSS classes, and opt-in `contrast` and `ph/psgc` modules.
- Updated `demo/index.html` to enable `<pt-table stacked>` with mobile `data-label` attributes and added an interactive showcase for `<pt-segmented>`, `<pt-stat>`, `<pt-tile-group>`, `<pt-timeline>`, `<pt-tallman>`, and `<pt-bar-chart>`.
- Fixed `<pt-timeline orientation="horizontal">` keyboard scrollability (WCAG `scrollable-region-focusable`) by placing `role="list"`, `aria-label`, and conditional `tabindex="0"` on the scrollable `.rail` container.

## 1.7.0 (2027-01-02)

- Fixed `<pt-combobox>` blur-clear bug so `pt-change` fires whenever the selected value changes to empty.
- Added `accent="danger"` across `<pt-card>`, `<pt-dialog>`, and `<pt-drawer>` for clinical safety-hold emphasis.
- Added controlled `value` selection and header-only hidden `.panels` support to `<pt-tabs>`.
- Added `busy` guards, cancelable `pt-before-close` events, and shared modal stacking to `<pt-dialog>` and `<pt-drawer>`.
- Added `<pt-table stacked>` mobile card-row styling, zero-JS `.pt-btn-*` variants, form controls, `.pt-bento`, `.pt-kpi`, and `.pt-chart` utilities in `@layer pinta`.
- Added 6 new modules (8 tags): `<pt-segmented>`, `<pt-stat>`, `<pt-tile-group>` / `<pt-tile>`, `<pt-timeline>` / `<pt-timeline-item>`, `<pt-tallman>`, and `<pt-bar-chart>`.
- Added standalone `pinta-ui/contrast` (WCAG 2.2 and APCA-W3 helpers) and opt-in `pinta-ui/ph/psgc` (full PSA 2026-Q3 dataset with 1,642 cities).
- Added circadian `resolveAutoTheme()`, `shiftAuto`, `previewTheme()`, and `clearThemePreview()` in `pinta-ui/environment` and updated `theme-init.js`.
- Added `syncPintaProps()` and zero-dependency `createReactWrappers()` in `pinta-ui/react`.

## 1.6.0 (2027-01-02)

- Upgraded `<pt-combobox>` with zero-DOM `.options` support (50,000+ rows), diacritic-folded prefix-first search, DOM pooling, and `<mark>` match highlights.
- Added `<optgroup>` headers, option descriptions and keywords, disabled-option skipping, `clearable`, `loading`, `debounce`, `pt-search`, custom `filter`, and `PageDown`/`PageUp` navigation.
- Exported `PtComboboxOption` from `pinta-ui` and `pinta-ui/elements`, and added `combobox.clear` and `combobox.loading` to all four regional locale packs (44 keys).

## 1.5.2 (2026-12-30)

- Added `position: relative` on `<pt-button>`, `<pt-table>`, `<pt-card>`, `<pt-skeleton>`, and stacked `<pt-toast>`. This keeps `.sr` and `.pt-sr-only` boxes inside mobile viewports in Chromium and WebKit.
- Added `clip-path: inset(50%)` to `.sr` and `.pt-sr-only`.
- Added `min-width: 0` on `<pt-date-input>` and `<pt-textarea>` flex controls.

## 1.5.1 (2026-12-30)

- Added `min-width: 0` child protection to `.pt-stack > *` and `.pt-capiz-grid > *` inside `@layer pinta` to prevent mobile flex overflow in Chromium and WebKit.
- Added `max-width: 100%` and `min-width: 0` on `<pt-theme-toggle>` and mobile rail containers in `examples/botika-klinika/`.

## 1.5.0 (2026-12-30)

- Added the opt-in Medical and Pharmaceutical Theme Suite in `pinta-ui/medical.css` (also imported by `pinta.css`): `lunas` (neutral daylight porcelain), `bantay` (night-shift slate dark), and `linaw` (AAA high contrast), scoped with `data-family="medical"`.
- Added DOH/PITAHC RA 8423 botanical pigment tokens `--pt-pigment-sambong` (`#0B5D66`) and `--pt-pigment-lagundi` (`#28467A`) plus `sambong` and `lagundi` accents/tones across `<pt-card>`, `<pt-dialog>`, `<pt-drawer>`, `<pt-weave-divider>`, `<pt-chip>`, and `<pt-avatar>`.
- Added `setThemeFamily()` and `PintaThemeFamily` in `pinta-ui/environment`, updated `theme-init.js` and `THEME_INIT_SNIPPET`, and added `family="medical"` support to `<pt-theme-toggle>`.
- Added clinical typography utilities `.pt-dosage` (slashed-zero tabular lining numerals) and `.pt-tallman` (FDA/ISMP Tall-Man Lettering highlight) inside `@layer pinta`.
- Expanded `tokens.dtcg.json` to six full-parity modes and added the Theme Builder presets (`Lunas`, `Bantay`, `Linaw AAA`), the `examples/botika-klinika/` e-Reseta sample app, and `tests/medical-themes.test.ts`.
- Enforced the "Reserve Red" clinical invariant (`G > R && B > R` on medical primary tokens) inside `tests/contrast.test.ts`.
- Fixed cross-family theme leakage across `environment.ts`, `theme-init.ts`, and `<pt-theme-toggle>`, preserving `data-family="medical"` on load and keeping focus steady.
- Fixed bundle externalization in `scripts/build.ts` (`dist/react.js` and `dist/vue.js` now stay under 1 KB), compiler-backed event types, and CI checks for generated `.d.ts` files.
- Hardened FACE `_formDisabled`, `checkValidity()`, `reportValidity()`, modal focus traps, `Escape` isolation, and RTL styling. Added `net.*` localization (42 keys). `<pt-combobox>` clears unmatched text and value on blur.
- Re-tuned `gabi` and `bantay` border and muted contrast tokens, added `gabi-hc` contrast tests, updated docs catalogs, and hardened the Botika & Klinika sample app.

## 1.4.2 (2026-12-29)

- Added `language` attribute on `<pt-code-block>` as the WCAG-compliant alternative to global HTML `lang` (fixes `axe-core` `valid-lang` when displaying programming languages such as `sql`, `yaml`, or `text`). Retained `lang` fallback for `v1.x` compatibility.
- Added descriptive `aria-label` on `<pt-code-block>`'s copy button (`Copy <regionLabel>`) for clearer screen-reader context.
- Bundled earlier `main` fixes for `.pt-bottom-nav` active/focus state, sticky-navbar `scroll-padding-top`, mobile table wrapping, and persisted control state sync.

## 1.4.1 (2026-12-29)

- Added mobile `max-width: 860px` single-column stacking and `min-width: 0` child protection to `.pt-footer-grid`.
- Fixed narrow-viewport (`320px`) guards across `<pt-dialog size="full">`, `<pt-theme-toggle>`, `<pt-tooltip>`, `<pt-menu>`, `<pt-combobox>`, `<pt-file-input>`, `.pt-btn`, and `.pt-pill`.
- Added `--pt-toast-bottom` offset when `.pt-has-bottom-nav` is active so mobile toasts float above `.pt-bottom-nav`.

## 1.4.0 (2026-12-29)

- Added synchronous zero-FOUC theme initialization via `pinta-ui/theme-init.js` and `THEME_INIT_SNIPPET`, plus `announce()` live-region helper in `pinta-ui/environment`.
- Added `<pt-theme-toggle>` (`mode="cycle|segmented"`, `include-auto`) and `<pt-code-block>` (accessible scroll region, copy feedback, and SR announcement), bringing Pinta to 34 modules (40 custom elements).
- Added `<pt-badge tone="primary|tonal">`, `<pt-chip href>` linkable topic pills, and `<pt-dialog size="full">` for media and diagram lightboxes.
- Added zero-JS `.pt-btn`, `.pt-pill`, `.pt-brand-mark`, `.pt-footer`, rich `.pt-prose` article typography, richer `:not(:defined)` pre-hydration styles, and `@media print` paper rules inside `@layer pinta`.
- Expanded all four regional locale packs (`ceb`, `ilo`, `hil`, `war`) to 35 keys (`code.copy`, `code.copied`, `theme.toggle`).

## 1.3.0 (2026-12-28)

- Added `.pt-bottom-nav` (with `.pt-has-bottom-nav`) mobile thumb-zone bar in `@layer pinta` and wired it into `examples/tindahan/index.html`.
- Completed `this.t()` localization across all form and identity controls (32 built-in keys), and added tree-shakeable regional locale packs at `pinta-ui/locales/{ceb,ilo,hil,war}`.
- Added zero-dependency Philippine helpers at `pinta-ui/ph` (`formatPHP`, `normalizePHMobile`, `isValidPHMobile`, 18 `PH_REGIONS` including NIR and BARMM, and PSGC cascading lookups).
- Emitted `llms.txt` and `llms-full.txt` in `scripts/build-docs.ts` and exposed `AGENTS.md` in the npm package.
- Added docs sections for Tailwind CSS v4 coexistence, PSGC cascading address demo, `.pt-bottom-nav`, and a zero-dependency CodePen launcher.
- Added a CI `starters` job that packs `pinta-ui` and builds the React, Vue, and Astro starters against the local tarball.

## 1.2.0 (2026-12-28)

- Completed a four-persona cultural, historical, linguistic, and visual design audit with unanimous Pass 3 approval.
- Added `--pt-pigment-sibukaw` and `accent="sibukaw"` (`Biancaea sappan`, sappanwood red) as the recommended secular alias across tokens and components while retaining `loko` for `v1.x` SemVer compatibility with explicit T'boli attribution.
- Re-tuned `gabi` dark mode (`#B84036` primary, `#3C69A0` secondary with `#FAF7F2` ink, `#A89B8E` strong borders), added `.pt-display-sans`, lowered `.pt-display` weight to `600`, inset `.card.machuca .lintel`, calmed `<pt-weave-divider>`, changed `<pt-badge dot>` to circles, and switched `<pt-chip selected>` to tonal styling.
- Replaced textbook Filipino calques and Cebuano `ug`/Tagalog-leak errors across 16 components and expanded `registerLocale()` coverage to 26 keys.
- Fixed `<pt-otp-input>` cell shrinking (`flex: 0 0 44px`), `<pt-date-input>` empty-required validation order, RA 11261 legal copy in the Barangay Portal, full-width Tindahan ledger layout, and regional/historical attribution docs.

## 1.1.4 (2026-12-28)

- Migrated npm publishing to tokenless GitHub Actions OIDC Trusted Publishing with Node 24 and canonical `git+https` repository metadata.

## 1.1.3 (2026-12-28)

- Renamed the npm package to unscoped `pinta-ui` across source, scripts, examples, starters, and docs so it publishes without an npm organization.

## 1.1.2 (2026-12-28)

- Fixed `<pt-card>` accent lintel and top media clipping at large `--pt-radius-md` values by restoring `overflow: clip` (with `overflow: hidden` fallback) on `.card` and removing the broken lintel `border-radius` calculation.
- Added a `16px` radius Theme Builder E2E assertion in `scripts/e2e-visual.ts` and an `overflow:clip` assertion in `tests/perf.test.ts`.

## 1.1.1 (2026-12-28)

- Fixed `<pt-button>` click synthesis in Firefox (Gecko) by adding `pointer-events: none` to its inner label and spinner spans.
- Added the Tindahan micro-merchant dogfood app (`examples/tindahan/index.html`) showcasing v1.1 layouts, `registerLocale('ceb')`, and native FormData controls.

## 1.1.0 (2026-12-28)

- Added four CSS-only layout primitives inside `@layer pinta` ([src/tokens/pinta.css](./src/tokens/pinta.css)): `.pt-shell` (with sticky `.pt-shell-aside`), `.pt-split`, `.pt-bar`, and `.pt-auth-shell`.
- Added a Page Layouts reference section with copy-paste snippets to the documentation site (`docs-src/index.html`).

## 1.0.0 (2026-12-28)

- Froze the v1.0.0 public API across all 32 modules (38 custom elements), tokens, parts, and framework exports under strict SemVer ([docs/API_STABILITY.md](./docs/API_STABILITY.md)).
- Fixed `<pt-date-input>`, `<pt-combobox>`, and `<pt-otp-input>` live `ElementInternals.setValidity()` synchronization, localized validation copy, and added uniform `name` setters plus `checkValidity()` and `reportValidity()`.
- Upgraded `<pt-combobox>` to Popover API top-layer positioning, `max-results` capping (default 50) for large Philippine barangay lists, and blur-value sync.
- Fixed five `<pt-file-input>` edge cases: re-selecting removed files, disabled drop guards, `accept` filtering on drag-and-drop, clean `.jpg` extension replacement on compression, and filename-specific remove labels.
- Improved `<pt-otp-input>` single-keystroke Backspace, `<pt-menu>` Tab and `focusout` dismissal, `<pt-tooltip>` zero light-DOM mutation (`aria-description`) with scroll tracking, `PtToast.notify()` auto-registration under `pinta-ui/elements`, and `<pt-table>` `'capiz' | 'bato'` types.
- Deduplicated `src/tokens/tokens.css` (expanding OS dark and high-contrast media blocks at build time) and converted `src/tokens/pinta.css` alignment rules to logical properties for `dir="rtl"`.
- Added `registerLocale()` and `getLocaleString()` for Cebuano, Ilocano, Hiligaynon, and custom locales.
- Added DOM-less SSR import tests (`tests/ssr.test.ts`), automated `axe-core` WCAG 2.2 AA E2E gates, RTL overflow checks, `./package.json` export, [CONTRIBUTING.md](./CONTRIBUTING.md), and [SECURITY.md](./SECURITY.md).

## 0.8.0 (2026-12-28)

- Fixed cross-root ARIA references in `<pt-tooltip>` (same-root light-DOM tooltip node, preserving existing `aria-describedby` tokens) and `<pt-menu>` (removed cross-root `aria-controls` and forwarded `aria-haspopup`/`aria-expanded` through `<pt-button>`).
- Migrated `<pt-tooltip>`, `<pt-menu>`, and `<pt-toast-group>` to the native Popover API (`popover="manual"`) so overlays do not clip inside `overflow: hidden` or `auto` containers.
- Shared `deepActiveElement()` from `src/core/base.ts` across `<pt-menu>`, `<pt-dialog>`, and `<pt-drawer>` so keyboard navigation works inside nested Shadow DOM roots.
- Added `formStateRestoreCallback()` and `name` setters across `<pt-input>`, `<pt-select>`, `<pt-checkbox>`, `<pt-switch>`, and `<pt-radio-group>`.
- Preserved `var(--pt-*, fallback)` CSS fallbacks in standalone component bundles and wrapped `pinta.css` utilities and table rules in `@layer pinta`.
- Added `<pt-toast-group>` with `PtToast.notify()` stacking and `<pt-file-input>` with Tipid Data size warnings and optional client-side image compression (now 32 modules and 38 tags).
- Added side-effect-free `pinta-ui/elements` exports (`dist/elements.js`), rich compiler-backed CEM/IDE/JSX typings (literal unions, typed `CustomEvent<Detail>`, members, descriptions, and `--pt-*` CSS properties), and `tsconfig.check.json` covering `src/`, `scripts/`, and `tests/`.

## 0.7.0 (2026-12-28)

- Added `<pt-otp-input>`, `<pt-combobox>`, and `<pt-date-input>` (now 31 modules and 36 tags).
- Added a live Theme and APCA Builder page (`docs-src/theme-builder.html`) with real-time WCAG 2.2, APCA-W3, and CSS export.
- Added W3C DTCG design token export (`tokens.dtcg.json`) for Figma and Tokens Studio.
- Added runnable React 19, Vue 3, and Astro starter templates under `examples/starters/`.
- Added a cross-browser Playwright CI matrix for Chromium, Firefox, and WebKit.

## 0.6.0 (2026-12-28)

- Added zero-dependency framework entrypoints (`pinta-ui/react`, `pinta-ui/vue`, `pinta-ui/jsx`, `pinta-ui/svelte`, `pinta-ui/solid`).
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
- Added `pinta-ui/environment` standalone entrypoint and GitHub Actions PR CI.

## 0.2.0 (2026-12-27)

- Expanded to 20 modules (`<pt-select>`, `<pt-checkbox>`, `<pt-radio-group>`, `<pt-drawer>`, `<pt-navbar>`, `<pt-pagination>`, `<pt-table>`).
- Published the GitHub Pages documentation site (`docs-src/index.html` and `.github/workflows/pages.yml`).

## 0.1.0 (2026-12-27)

- Initial release with 13 Modern Filipino Web Components, `araw`/`gabi`/`tirik` themes, zero runtime dependencies, and strict Brotli budgets.
