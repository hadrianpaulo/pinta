![Pinta: Modern Filipino Web Components](./docs/assets/pinta-banner.jpg)

# Pinta (`pinta-ui`)

Pinta is a zero-dependency Web Components UI kit built around Modern Filipino warmth and clarity. It pairs *bahay kubo* layout rhythm with lowland *kapis* shell panes, *machuca* tile framing, and *bahay na bato* spaces. Everything runs on native browser APIs, so it stays light on low-end phones and slow connections.

- **Docs:** https://hadrianpaulo.github.io/pinta/
- **Theme & APCA Builder:** https://hadrianpaulo.github.io/pinta/theme-builder.html
- **Live demo:** https://hadrianpaulo.github.io/pinta/demo/
- **Sample app (Barangay Portal):** https://hadrianpaulo.github.io/pinta/examples/barangay-portal/
- **Sample app (Tindahan Ledger):** https://hadrianpaulo.github.io/pinta/examples/tindahan/
- **Sample app (Botika & Klinika e-Reseta):** https://hadrianpaulo.github.io/pinta/examples/botika-klinika/

## Quick Start

Install from npm:

```bash
npm install pinta-ui
```

Or use Pinta with zero build step via CDN:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pinta-ui@1/dist/pinta.css">
<script type="module">
  import { initPintaEnvironment, setTheme } from 'https://cdn.jsdelivr.net/npm/pinta-ui@1/dist/pinta.js';
  initPintaEnvironment();
  setTheme('araw'); // 'araw' | 'gabi' | 'tirik' | 'lunas' | 'bantay' | 'linaw'
</script>

<pt-card variant="bato" accent="sibukaw" padding="lg">
  <h2 slot="header" class="pt-display">Magpadala · Transfer</h2>
  <pt-input label="Mobile Number" prefix="+63" inputmode="tel" placeholder="917 555 0142"></pt-input>
  <pt-input label="Amount" prefix="₱" suffix="PHP" inputmode="decimal" placeholder="1500.00"></pt-input>
  <pt-button variant="primary" type="submit">Continue</pt-button>
</pt-card>
```

Don't need the whole kit? Import a single component like `pinta-ui/components/pt-button`, pure classes from `pinta-ui/elements`, or SSR helpers from `pinta-ui/environment`.

## Figma and Tokens Studio

Pinta ships W3C Design Tokens in [tokens.dtcg.json](./tokens.dtcg.json) (`pinta-ui/tokens.dtcg.json`):

1. Open **Tokens Studio for Figma** (or Figma Variables JSON import) and import `tokens.dtcg.json`.
2. Bind `pigment` as your Primitive collection and map `theme.araw`, `theme.gabi`, `theme.tirik`, `theme.lunas`, `theme.bantay`, and `theme.linaw` as six semantic Modes (all keys match across modes).
3. Use the [Theme & APCA Builder](https://hadrianpaulo.github.io/pinta/theme-builder.html) to tune colors, check WCAG/APCA scores live, and download a custom `.dtcg.json` or scoped CSS file.

Use `setTheme('auto')` to follow OS light, dark, and high-contrast preferences. Use `setLanguage('fil')` to switch built-in component labels to Filipino, or `registerLocale()` for regional languages like Cebuano (`ceb`).

## Framework Integration

Pinta runs natively in any framework and ships typed entrypoints plus `custom-elements.json`, `web-types.json`, and `vscode.html-custom-data.json`:

- **React 19 and 18:** Import `pinta-ui/jsx` for JSX types and `pinta-ui/react` for `registerPintaForReact()` and `bindPintaEvents(ref.current, { onPtChange })`.
- **Vue 3 and Vite:** Pass `pintaVueCompilerOptions` (or `isPintaCustomElement`) from `pinta-ui/vue` to `@vitejs/plugin-vue`, then register `pintaVuePlugin`.
- **Svelte and Solid:** Import `pinta-ui/svelte` or `pinta-ui/solid` for intrinsic element and event types, then import `pinta-ui`.
- **Angular and Astro:** Add `CUSTOM_ELEMENTS_SCHEMA` in Angular, or import `pinta-ui` in an Astro `<script>` tag.

## Themes and Design

- **Six themes:** `araw` (warm daylight), `gabi` (dark mode), and `tirik` (outdoor `19.38:1` AAA). Optional medical suite (`pinta-ui/medical.css`): `lunas` (daylight), `bantay` (night shift), and `linaw` (AAA).
- **Card styles:** `capiz`, `machuca`, `bato`, and `outlined`, with optional top accent bars (`sibukaw` / `loko`, `tayum`, `anahaw`, `dulaw`, `sambong`, `lagundi`).
- **Pigment tokens:** `apog`, `capiz`, `sibukaw` (secular alias for T'boli `loko`, retained for v1.x compatibility), `tayum`, `anahaw`, `dulaw`, `sambong`, `lagundi`, `narra`, and `kamagong`.

## Components

Pinta ships 40 custom-element modules (48 tags, zero runtime dependencies, `pinta-ui/elements` tree-shakeable exports, `custom-elements.json`, and `tokens.dtcg.json` for Figma):

- **Layout and navigation:** `<pt-breadcrumbs>`, `<pt-card>` (with `accent="danger"`), `<pt-menu>` with `<pt-menu-item>`, `<pt-navbar>`, `<pt-pagination>`, `<pt-segmented>`, `<pt-tabs>` (with controlled `value`), `<pt-timeline>` with `<pt-timeline-item>`, and `<pt-weave-divider>`.
- **Forms:** `<pt-button>`, `<pt-checkbox>`, `<pt-chip>`, `<pt-combobox>`, `<pt-date-input>`, `<pt-file-input>`, `<pt-input>`, `<pt-otp-input>`, `<pt-radio-group>` with `<pt-radio>`, `<pt-select>`, `<pt-switch>`, `<pt-textarea>`, and `<pt-tile-group>` with `<pt-tile>`.
- **Feedback and overlays:** `<pt-alert>`, `<pt-dialog>` (with `size="full"`, `busy`, `pt-before-close`), `<pt-drawer>`, `<pt-network-banner>`, `<pt-progress>`, `<pt-skeleton>`, `<pt-toast>` with `<pt-toast-group>`, and `<pt-tooltip>`.
- **Data, clinical, editorial, and media:** `<pt-accordion>`, `<pt-avatar>`, `<pt-badge>`, `<pt-bar-chart>`, `<pt-code-block>`, `<pt-media>`, `<pt-stat>`, `<pt-table>` (with `stacked` mobile cards), `<pt-tallman>`, and `<pt-theme-toggle>`.
- **CSS layout, SSR controls, clinical text, and print primitives (`@layer pinta`):** `.pt-btn` (`sm`, `lg`, `danger`, `ghost`, `active`), `.pt-field`, `.pt-input`, `.pt-select`, `.pt-textarea`, `.pt-range`, `.pt-check`, `.pt-pill`, `.pt-bento`, `.pt-kpi`, `.pt-chart`, `pt-table[stacked]`, rich `.pt-prose`, `.pt-dosage`, `.pt-tallman`, `.pt-shell`, `.pt-split`, `.pt-bar`, `.pt-bottom-nav`, and `@media print`.
- **Contrast, circadian theme init, and live announcer:** `pinta-ui/contrast`, `pinta-ui/theme-init.js`, `resolveAutoTheme()`, `shiftAuto`, `previewTheme()`, and `announce()` in `pinta-ui/environment`.
- **Philippine helpers and regional locale packs:** `pinta-ui/ph`, opt-in `pinta-ui/ph/psgc` (full PSA 2026-Q3 dataset with 1,642 cities), and `pinta-ui/locales/{ceb,ilo,hil,war}` (44 built-in UI keys).

## Accessibility and Performance

- **Touch targets:** Interactive controls are at least `44px` tall, so they're easy to tap on phones.
- **Small payload:** Full kit ships at `40.14 KB` JS and `5.77 KB` CSS (`@layer pinta`) with Brotli-11. Single components run `0.64–4.83 KB`. Opt-in `pinta-ui/ph/psgc` is `12.21 KB` and `pinta-ui/contrast` is `0.62 KB`.
- **Zero external assets:** Pinta doesn't load web fonts, CDNs, or `backdrop-filter` rules.
- **Slow-network friendly:** `<pt-media>` holds images behind a tap-to-load placeholder. Lite mode stops animations and flattens dividers.
- **Cross-browser CSS:** Lite mode uses inherited CSS custom properties instead of `:host-context()`, so it works across Chrome, Safari, and Firefox.
- **Keyboard and screen readers:** Components include `Escape` dismiss, roving `tabindex`, focus traps, live regions, and `forced-colors: active` support.

## Development Commands

```bash
bun run build      # Build dist/ bundles, split components, and TypeScript types
bun test           # Run contrast, component, a11y, and perf tests
bun run perf       # Check Brotli size budgets and run the mount benchmark
bun run check      # Run build, test, and perf together
bun run build:docs # Build the GitHub Pages site into site/
bun run e2e        # Run real Chromium E2E checks and capture screenshots
bun run visual     # Capture desktop and mobile Chromium screenshots
```

## More Documentation

- [GitHub Pages docs](https://hadrianpaulo.github.io/pinta/)
- [Live demo](https://hadrianpaulo.github.io/pinta/demo/) (local file: [demo/index.html](./demo/index.html))
- [v1.x API stability, localization, and CDN guide](./docs/API_STABILITY.md)
- [AI agent guide (AGENTS.md)](./AGENTS.md) and [llms.txt](https://hadrianpaulo.github.io/pinta/llms.txt)
- [Cultural research and design system](./docs/RESEARCH_AND_DESIGN.md)
- [Eye comfort and typography research](./docs/EYE_COMFORT_AND_TYPOGRAPHY.md)
- [Audit log and benchmarks](./docs/AUDIT_AND_BENCHMARKS.md)
- [Contributing](./CONTRIBUTING.md) and [Security policy](./SECURITY.md)
- [Changelog](./CHANGELOG.md)
- [Framework starter templates](./examples/starters/)

## License

MIT License. See [LICENSE](./LICENSE).
