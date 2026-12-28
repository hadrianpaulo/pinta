![Pinta: Modern Filipino Web Components](./docs/assets/pinta-banner.jpg)

# Pinta (`@pinta/ui`)

Pinta is a zero-dependency Web Components UI kit built around Modern Filipino warmth and clarity. It pulls colors and textures from *kapis* shell panes, *machuca* tiles, and *bahay na bato* spaces. Everything runs on native browser APIs, so it stays light on low-end phones and slow connections.

- **Docs:** https://hadrianpaulo.github.io/pinta/
- **Theme & APCA Builder:** https://hadrianpaulo.github.io/pinta/theme-builder.html
- **Live demo:** https://hadrianpaulo.github.io/pinta/demo/
- **Sample app (Barangay Portal):** https://hadrianpaulo.github.io/pinta/examples/barangay-portal/

## Quick Start

1. Clone this repository.
2. Run `bun install` to install development tools.
3. Run `bun run build` to build `dist/`.
4. Link `dist/pinta.css` and import `dist/pinta.js` in your HTML page.

```html
<link rel="stylesheet" href="./dist/pinta.css">
<script type="module">
  import { initPintaEnvironment, setTheme } from './dist/pinta.js';
  initPintaEnvironment();
  setTheme('araw'); // 'araw' | 'gabi' | 'tirik'
</script>

<pt-card variant="bato" accent="loko" padding="lg">
  <h2 slot="header" class="pt-display">Magpadala · Transfer</h2>
  <pt-input label="Mobile Number" prefix="+63" inputmode="tel" placeholder="917 555 0142"></pt-input>
  <pt-input label="Amount" prefix="₱" suffix="PHP" inputmode="decimal" placeholder="1500.00"></pt-input>
  <pt-button variant="primary" type="submit">Continue</pt-button>
</pt-card>
```

Don't need the whole kit? Import a single module like `./dist/components/pt-button.js` instead. For SSR code that only needs environment helpers, import `@pinta/ui/environment`.

Use `setTheme('auto')` to follow OS light, dark, and high-contrast preferences. Use `setLanguage('fil')` to switch built-in component labels to Filipino.

## Framework Integration

Pinta runs natively in any framework and ships typed entrypoints plus `custom-elements.json`, `web-types.json`, and `vscode.html-custom-data.json`:

- **React 19 and 18:** Import `@pinta/ui/jsx` for JSX types and `@pinta/ui/react` for `registerPintaForReact()` and `bindPintaEvents(ref.current, { onPtChange })`.
- **Vue 3 and Vite:** Pass `pintaVueCompilerOptions` (or `isPintaCustomElement`) from `@pinta/ui/vue` to `@vitejs/plugin-vue`, then register `pintaVuePlugin`.
- **Svelte and Solid:** Import `@pinta/ui/svelte` or `@pinta/ui/solid` for intrinsic element and event types, then import `@pinta/ui`.
- **Angular and Astro:** Add `CUSTOM_ELEMENTS_SCHEMA` in Angular, or import `@pinta/ui` in an Astro `<script>` tag.

## Themes and Design

- **Three themes:** `araw` (warm daylight), `gabi` (dark mode), and `tirik` (high-contrast outdoor mode at `19.38:1` AAA).
- **Card styles:** `capiz`, `machuca`, `bato`, and `outlined`, with optional top accent bars (`loko`, `tayum`, `anahaw`, `dulaw`).
- **Pigment tokens:** `apog`, `capiz`, `loko`, `tayum`, `anahaw`, `dulaw`, `narra`, and `kamagong`.

## Components

Pinta ships 32 custom-element modules (38 tags, zero runtime dependencies, `@pinta/ui/elements` tree-shakeable exports, `custom-elements.json`, and `tokens.dtcg.json` for Figma):

- **Layout and navigation:** `<pt-breadcrumbs>`, `<pt-card>`, `<pt-menu>` with `<pt-menu-item>`, `<pt-navbar>`, `<pt-pagination>`, `<pt-tabs>`, and `<pt-weave-divider>`.
- **Forms:** `<pt-button>`, `<pt-checkbox>`, `<pt-chip>`, `<pt-combobox>`, `<pt-date-input>`, `<pt-file-input>`, `<pt-input>`, `<pt-otp-input>`, `<pt-radio-group>` with `<pt-radio>`, `<pt-select>`, `<pt-switch>`, and `<pt-textarea>`.
- **Feedback and overlays:** `<pt-alert>`, `<pt-dialog>`, `<pt-drawer>`, `<pt-network-banner>`, `<pt-progress>`, `<pt-skeleton>`, `<pt-toast>` with `<pt-toast-group>`, and `<pt-tooltip>`.
- **Data and media:** `<pt-accordion>`, `<pt-avatar>`, `<pt-badge>`, `<pt-media>`, and `<pt-table>`.

## Accessibility and Performance

- **Touch targets:** Interactive controls are at least `44px` tall, so they're easy to tap on phones.
- **Small payload:** The full kit ships at `27.28 KB` JS and `2.76 KB` CSS (`@layer pinta`) with Brotli-11. Individual components run `0.61–2.19 KB`.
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
- [Cultural research and design system](./docs/RESEARCH_AND_DESIGN.md)
- [Eye comfort and typography research](./docs/EYE_COMFORT_AND_TYPOGRAPHY.md)
- [Audit log and benchmarks](./docs/AUDIT_AND_BENCHMARKS.md)
- [Changelog](./CHANGELOG.md)
- [Framework starter templates](./examples/starters/)

## License

MIT License. See [LICENSE](./LICENSE).
