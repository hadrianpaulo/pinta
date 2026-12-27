# Pinta (`@pinta/ui`)

A **zero-dependency Modern Filipino UI Kit and standards-based Web Components library** designed with modern Filipino warmth and intuitiveness first—grounded in *kapis* diffused light, *machuca* hand-pressed tile framing, *bahay na bato* vertical elevation, *calado* openwork, and natural Philippine pigments (*Apog*, *Capiz*, *Loko*, *Tayum*, *Anahaw*, *Dulaw*, aged *Narra*, *Kamagong*).

Built natively with `HTMLElement`, Shadow DOM, shared Constructable `CSSStyleSheet`s (1 shared `BASE_CSS` + 1 sheet per component), `ElementInternals`, and real Declarative Shadow DOM hydration.

---

## Highlights

- **Modern Filipino Craft & Effortless Intuitiveness**
  - Three WCAG-verified themes: **`araw`** (daylight), **`gabi`** (*Kamagong* dark), and **`tirik`** (high-noon outdoor sunlight AAA, `19.38:1` text contrast).
  - Four architectural card voices (`capiz`, `machuca`, `bato`, `outlined`) with flush top pigment lintels (`accent="loko|tayum|anahaw|dulaw"`) and opt-in `lazy` (`content-visibility: auto`) for long feeds.
  - Distinct `<pt-button>` hierarchy (`primary`, `tonal`, `secondary`, `outline`, `ghost`, tonal-outline `danger`, `pressed` toggle state, `loading` with live-region announcement).
  - Zero-shift `<pt-input>` with integrated `+63` / `₱` / `PHP` end-caps and tabular `maxlength` counter.
  - `<pt-tabs variant="capiz">` framed sliding-shutter tabs, responsive bottom-sheet `<pt-dialog>`, logical-inset `<pt-drawer>`, collapsible `<pt-navbar>`, bilingual `<pt-pagination>`, scrollable `<pt-table>`, and dynamic `<pt-weave-divider>` (`inabel`, `banig`, `capiz`, `calado`).
  - Full form suite: `<pt-input>`, `<pt-select>`, `<pt-checkbox>`, `<pt-radio-group>`/`<pt-radio>`, and `<pt-switch>`.
- **Cross-Browser Accessibility & Low-Data Performance**
  - Zero `:host-context()` (full Safari/iOS & Firefox Lite-mode support via inherited CSS custom properties).
  - `>= 44px` minimum touch targets, `forced-colors: active` safe markers, persistent live regions (`<pt-toast>`, `<pt-input>`), Escape dismiss, and pause-on-hover/focus (WCAG 2.2.1).
  - Zero external web fonts, zero `backdrop-filter`, zero external CDN URLs.
  - `<pt-media>` renders pure-CSS square *kapis* lattice placeholders with zero `<img>` fetches until tapped, and reacts live to `pt-power-change` (`lang="en"` or `lang="fil"`).

---

## Quick Start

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

---

## Scripts & Documentation

```bash
bun run build      # Safe CSS minification, bundle + split components (shared-*.js), emit .d.ts
bun test           # Run contrast, component, DSD, a11y, and perf regression suites
bun run perf       # Enforce Brotli budgets, zero backdrop-filter, zero external URLs & benchmark
bun run check      # Run build + test + perf together
bun run build:docs # Build GitHub Pages docs site into site/
bun run visual     # Capture 11 desktop/mobile Chromium screenshots & layout audit
```

- **Documentation (GitHub Pages)**: https://hadrianpaulo.github.io/pinta/
- **Live Interactive Demo**: https://hadrianpaulo.github.io/pinta/demo/ (local: [demo/index.html](./demo/index.html))
- [Cultural Research & Design Specification](./docs/RESEARCH_AND_DESIGN.md)
- [Audit, Iteration Log & Benchmarks](./docs/AUDIT_AND_BENCHMARKS.md)
