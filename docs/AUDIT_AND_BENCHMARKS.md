# Pinta (`pinta-ui`): Audit Log and Benchmarks

> **Historical snapshot:** Sections 1 to 3 archive the `v1.1.0` benchmark log. Current `v1.7.x` budgets (40 modules, 48 elements, 6 themes, plus opt-in contrast and PSGC modules) are enforced by `bun run perf`.

Here's the log of automated checks, review fixes, Chromium screenshot audits, and size budgets for Pinta v1.1.0 (32 component modules, 38 custom elements).

---

## 1. Iteration Summary

### Iterations 1–5: v0.1 Foundation

- Built 13 zero-dependency Web Components with three themes (`araw`, `gabi`, `tirik`).
- Added shared Constructable `CSSStyleSheet` caching, DSD `initTemplate()`, Lite mode without `:host-context()`, and safe CSS minification.
- Pass 1 Chromium visual audit caught a `[hidden]` override on `.affix`, a pressed-hover contrast bug, and blank mobile cards from unconditional `content-visibility: auto`.
- Made `content-visibility: auto` opt-in via `lazy`. All three reviewers approved `visual-pass-2/`.

### Iteration 6: v0.2 Component Expansion

Added seven new modules (bringing the total to 20 modules):

- **`<pt-select>`:** Native `<select>` wrapper with form association, error rings, and chevron parity.
- **`<pt-checkbox>`:** Form-associated checkbox with indeterminate state, `44px` hit row, and `aria-labelledby` separation.
- **`<pt-radio-group>` / `<pt-radio>`:** Form-associated radio group with roving `tabindex` and diamond checked mark.
- **`<pt-drawer>`:** Logical-inset sliding panel (`start | end | bottom`) with `100dvh`, focus trap, and `lang="fil"` support.
- **`<pt-navbar>`:** Sticky top bar that collapses to a `60px` single-row menu toggle at `<= 720px`.
- **`<pt-pagination>`:** Bilingual pagination (now `Nakaraan`, `Susunod`, `Pahina X ng Y` in `fil`; originally `Nauna`) with focus retention.
- **`<pt-table>`:** Scrollable labelled region wrapping native `<table>` markup with tabular numbers and a scroll cue.

### Iteration 7: v0.2 Visual Review and Pass 2 Sign-Off

Three specialist subagents reviewed the v0.2 code and rendered Chromium screenshots (`visual-v2-pass-1/` and `visual-v2-pass-2/`).

**Designer fixes:**
- Kept full pigment contrast on `<pt-button loading>` instead of lowering opacity to `.56`.
- Left-aligned `<pt-table>` `tbody th` cells and added a `34rem` mobile minimum width with a scroll cue.
- Collapsed `<pt-navbar>` mobile actions inside `.open` to stop left-edge clipping.
- Widened the horizontal `<pt-radio-group>` gap and added a right-edge fade on `<pt-tabs variant="capiz">`.
- Improved disabled button contrast in `<pt-pagination>` for the `tirik` theme.

**Engineer fixes:**
- Filtered `<pt-select>` `MutationObserver` updates, kept `<option selected>`, and added `validity` and `reportValidity()`.
- Fixed `<pt-radio-group>` `tabIndex` traps, clean clearing, `:focus-visible` outlines, `formDisabledCallback()`, `aria-required`, and `setValidity()`.
- Guarded `isConnected` for initial `open` attributes on `<pt-drawer>` and `<pt-dialog>`.
- Updated `<pt-drawer>` to `100dvh`, logical `inset-inline-*`, and a `getBoundingClientRect()` backdrop hit test.
- Fixed `<pt-pagination>` `siblings="0"` handling, focus retention, and explicit `aria-label` strings.
- Added `aria-labelledby` on `<pt-checkbox>` so screen readers do not read `.desc` twice.
- Fixed striped row `:hover` specificity in `<pt-table>`, and added `Escape` close with focus restore on `<pt-navbar>`.

**Historian fixes:**
- Replaced `"Tala Lumad Co-op"` and `"Jose Rizalino"` with `"Koronadal Rice Co-op"`, `"Arturo Corpuz"`, and `"Danilo Magbanua"`.
- Fixed spelling from `barong callado` to `barong calado`.
- Updated region codes to `ncr`, `region-i`, `region-vi`, and `region-xii`.
- Synced the `"Filter Ledger"` drawer with `Weak 3G only`, `Offline only`, and the SMS checkbox.
- Updated `#ledger-pager` and `<pt-drawer>` close labels to switch cleanly when `lang="fil"` is active.

**Pass 2 Chromium results (`visual-v2-pass-2/`, exit `0`):**
- Zero console errors, zero failed requests, and no horizontal overflow at `1280px` or `375px`.
- Lite mode applied `durFast: "0ms"`, `weaveHeight: "1px"`, `weaveMask: "none"`, and `skelAnim: "none"`.
- `smallTargets` flagged the inner `<select>` at `42px`. Its `.wrap` container provides the full `44px` touch target.
- All three reviewers returned **`VERDICT: APPROVE`** after inspecting the rendered PNGs.

---

## 2. Bundle Sizes (v1.1.0, Checked with `bun run perf`)

| Artifact | Raw | Gzip-9 | Brotli-11 | Budget (Brotli) | Status |
| :--- | ---: | ---: | ---: | ---: | :---: |
| `dist/pinta.js` (full kit, 32 modules) | 165.31 KB | 35.98 KB | **28.00 KB** | 30.00 KB | PASS |
| `dist/pinta.css` (`@layer pinta` + layouts) | 14.18 KB | 3.43 KB | **2.90 KB** | 4.50 KB | PASS |
| `dist/tokens.css` (design tokens only) | 8.40 KB | 1.91 KB | **1.59 KB** | 1.80 KB | PASS |
| `dist/components/shared-*.js` (shared core) | 4.18 KB | 1.79 KB | **1.54 KB** | 1.80 KB | PASS |
| `dist/components/pt-badge.js` | 1.60 KB | 0.76 KB | **0.61 KB** | 2.20 KB | PASS |
| `dist/components/pt-table.js` | 1.76 KB | 0.83 KB | **0.67 KB** | 2.20 KB | PASS |
| `dist/components/pt-breadcrumbs.js` | 2.24 KB | 1.04 KB | **0.85 KB** | 2.20 KB | PASS |
| `dist/components/pt-skeleton.js` | 2.43 KB | 1.12 KB | **0.93 KB** | 2.20 KB | PASS |
| `dist/components/pt-alert.js` | 2.95 KB | 1.26 KB | **1.03 KB** | 2.20 KB | PASS |
| `dist/components/pt-weave-divider.js` | 3.04 KB | 1.23 KB | **1.04 KB** | 2.20 KB | PASS |
| `dist/components/pt-navbar.js` | 3.57 KB | 1.35 KB | **1.10 KB** | 2.20 KB | PASS |
| `dist/components/pt-tooltip.js` | 3.29 KB | 1.32 KB | **1.10 KB** | 2.20 KB | PASS |
| `dist/components/pt-chip.js` | 3.42 KB | 1.33 KB | **1.11 KB** | 2.20 KB | PASS |
| `dist/components/pt-avatar.js` | 3.20 KB | 1.42 KB | **1.19 KB** | 2.20 KB | PASS |
| `dist/components/pt-card.js` | 4.28 KB | 1.54 KB | **1.31 KB** | 2.20 KB | PASS |
| `dist/components/pt-media.js` | 4.18 KB | 1.63 KB | **1.38 KB** | 2.20 KB | PASS |
| `dist/components/pt-switch.js` | 4.79 KB | 1.68 KB | **1.40 KB** | 2.20 KB | PASS |
| `dist/components/pt-accordion.js` | 4.28 KB | 1.69 KB | **1.41 KB** | 2.20 KB | PASS |
| `dist/components/pt-progress.js` | 3.78 KB | 1.67 KB | **1.41 KB** | 2.20 KB | PASS |
| `dist/components/pt-pagination.js` | 4.34 KB | 1.73 KB | **1.49 KB** | 2.20 KB | PASS |
| `dist/components/pt-date-input.js` | 4.88 KB | 1.85 KB | **1.56 KB** | 2.20 KB | PASS |
| `dist/components/pt-network-banner.js` | 5.60 KB | 1.89 KB | **1.62 KB** | 2.20 KB | PASS |
| `dist/components/pt-menu.js` | 5.06 KB | 1.96 KB | **1.64 KB** | 2.20 KB | PASS |
| `dist/components/pt-checkbox.js` | 5.93 KB | 2.00 KB | **1.66 KB** | 2.20 KB | PASS |
| `dist/components/pt-textarea.js` | 6.23 KB | 2.15 KB | **1.83 KB** | 2.20 KB | PASS |
| `dist/components/pt-button.js` | 7.16 KB | 2.33 KB | **1.97 KB** | 2.20 KB | PASS |
| `dist/components/pt-dialog.js` | 6.54 KB | 2.29 KB | **1.98 KB** | 2.20 KB | PASS |
| `dist/components/pt-toast.js` | 6.58 KB | 2.26 KB | **1.99 KB** | 2.20 KB | PASS |
| `dist/components/pt-tabs.js` | 7.12 KB | 2.33 KB | **2.04 KB** | 2.20 KB | PASS |
| `dist/components/pt-otp-input.js` | 6.61 KB | 2.42 KB | **2.07 KB** | 2.20 KB | PASS |
| `dist/components/pt-select.js` | 7.09 KB | 2.44 KB | **2.08 KB** | 2.20 KB | PASS |
| `dist/components/pt-drawer.js` | 6.96 KB | 2.42 KB | **2.09 KB** | 2.20 KB | PASS |
| `dist/components/pt-radio.js` | 7.85 KB | 2.48 KB | **2.13 KB** | 2.20 KB | PASS |
| `dist/components/pt-input.js` | 7.61 KB | 2.46 KB | **2.14 KB** | 2.20 KB | PASS |
| `dist/components/pt-file-input.js` | 6.50 KB | 2.75 KB | **2.37 KB** | 2.65 KB | PASS |
| `dist/components/pt-combobox.js` | 8.22 KB | 3.01 KB | **2.58 KB** | 2.65 KB | PASS |

**Total full-kit page payload (JS + CSS, Brotli-11):** **`30.90 KB`**. This includes zero web fonts, zero runtime dependencies, zero `backdrop-filter`, and zero `:host-context()`.

---

## 3. Runtime Benchmark and Tests

- **HappyDOM benchmark** (500 `<pt-card>` + 500 `<pt-button>`): `555.2 ms` to `1008.3 ms` depending on host load. Two component sheets parsed plus one shared `BASE_CSS` sheet. Shadow DOM nodes: `card=7`, `button=9`.
- **Tests:** **`62 pass`, `0 fail`** (`529` assertions) across five test files ([contrast.test.ts](../tests/contrast.test.ts), [components.test.ts](../tests/components.test.ts), [a11y.test.ts](../tests/a11y.test.ts), [perf.test.ts](../tests/perf.test.ts), and [ssr.test.ts](../tests/ssr.test.ts)). Real-browser `axe-core` WCAG 2.2 AA and RTL checks run in [e2e-visual.ts](../scripts/e2e-visual.ts).
