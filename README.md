# Pinta (`@pinta/ui`)

Pinta is a zero-dependency Web Components UI kit with Modern Filipino visual design. It uses natural Philippine pigments, clear spacing, and layered surfaces inspired by *kapis* shell panes, *machuca* tiles, and *bahay na bato* houses. It runs with native browser APIs for fast loading on slow networks and full accessibility.

- **Docs:** https://hadrianpaulo.github.io/pinta/
- **Live demo:** https://hadrianpaulo.github.io/pinta/demo/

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

Import a single module like `./dist/components/pt-button.js` if you do not need the full kit.

## Themes and Design

- **Three themes:** `araw` (warm daylight), `gabi` (dark mode), and `tirik` (high-contrast outdoor mode at `19.38:1` AAA).
- **Card styles:** `capiz`, `machuca`, `bato`, and `outlined`, with optional top accent bars (`loko`, `tayum`, `anahaw`, `dulaw`).
- **Pigment tokens:** `apog`, `capiz`, `loko`, `tayum`, `anahaw`, `dulaw`, `narra`, and `kamagong`.

## Components

Pinta ships 20 custom-element modules (with zero runtime dependencies):

- **Layout and navigation:** `<pt-card>`, `<pt-navbar>`, `<pt-pagination>`, `<pt-tabs>`, and `<pt-weave-divider>`.
- **Forms:** `<pt-button>`, `<pt-checkbox>`, `<pt-input>`, `<pt-radio-group>` with `<pt-radio>`, `<pt-select>`, and `<pt-switch>`.
- **Feedback and overlays:** `<pt-dialog>`, `<pt-drawer>`, `<pt-network-banner>`, `<pt-skeleton>`, and `<pt-toast>`.
- **Data and media:** `<pt-accordion>`, `<pt-badge>`, `<pt-media>`, and `<pt-table>`.

## Accessibility and Performance

- **Touch targets:** Interactive controls use at least `44px` height for comfortable tapping on phones.
- **Small payload:** The full kit is `17.58 KB` JS and `2.51 KB` CSS with Brotli-11. Individual components are `0.58–2.06 KB`.
- **Zero external assets:** Pinta loads no web fonts, no CDNs, and no `backdrop-filter` rules.
- **Slow-network support:** `<pt-media>` keeps images deferred behind a tap-to-load placeholder. Lite mode stops animations and simplifies dividers.
- **Cross-browser CSS:** Lite mode uses inherited CSS custom properties instead of `:host-context()`. This works in Chrome, Safari, and Firefox.
- **Keyboard and screen readers:** Components support `Escape` dismiss, roving `tabindex`, focus traps, live regions, and `forced-colors: active`.

## Development Commands

```bash
bun run build      # Build dist/ bundles, split components, and TypeScript types
bun test           # Run contrast, component, a11y, and perf tests
bun run perf       # Check Brotli size budgets and run the mount benchmark
bun run check      # Run build, test, and perf together
bun run build:docs # Build the GitHub Pages site into site/
bun run visual     # Capture desktop and mobile Chromium screenshots
```

## More Documentation

- [GitHub Pages docs](https://hadrianpaulo.github.io/pinta/)
- [Live demo](https://hadrianpaulo.github.io/pinta/demo/) (local file: [demo/index.html](./demo/index.html))
- [Cultural research and design system](./docs/RESEARCH_AND_DESIGN.md)
- [Audit log and benchmarks](./docs/AUDIT_AND_BENCHMARKS.md)

## License

MIT License. See [LICENSE](./LICENSE).
