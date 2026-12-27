# Pinta (`@pinta/ui`) — Audit, Iteration Log & Benchmarks

This report documents the automated verification, multi-persona review fixes, accessibility hardening, real headless Chromium visual inspection, and low-power / low-connectivity performance budgets for **Pinta v0.2** (19 primitives / 20 component modules).

---

## 1. Iteration Summary

### Iterations 1–5 — v0.1 Foundation & First Visual Sign-Off
- Built 13 zero-dependency Modern Filipino Web Components (`araw`, `gabi`, `tirik` AAA themes), Constructable `CSSStyleSheet` singletons, DSD `initTemplate()`, cross-browser Lite mode (zero `:host-context()`), and safe CSS minification.
- Pass 1 Chromium visual audit caught and fixed `[hidden]` override on `.affix`, pressed+hover contrast inversion, and unconditional `content-visibility: auto` blanking mobile cards (made opt-in via `lazy`). Reached 3/3 `APPROVE` on `visual-pass-2/`.

### Iteration 6 — v0.2 Component Expansion (7 New Components -> 19 Primitives / 20 Modules)
Added:
- **`<pt-select>`**: Form-associated native `<select>` wrapper with zero-shift error rings and chevron parity.
- **`<pt-checkbox>`**: Form-associated checkbox with indeterminate bar, `44px` hit row, and `aria-labelledby` separation.
- **`<pt-radio-group>` / `<pt-radio>`**: Form-associated radio group with roving `tabindex` and rotated *Inabel* diamond checked mark.
- **`<pt-drawer>`**: Logical-inset *volada* sliding panel (`start | end | bottom`) with `100dvh`, `5px` top lintel, focus trap, and `lang="fil"` support.
- **`<pt-navbar>`**: Sticky *bahay na bato* top bar that collapses to a compact `60px` single-row menu toggle on `<= 720px`.
- **`<pt-pagination>`**: Modular *banig* pagination (`Nauna`/`Susunod`/`Pahina X ng Y` in `fil`) with focus retention.
- **`<pt-table>`**: Scrollable labelled region wrapping native `<table>` semantics with *capiz* headers, tabular peso amounts, and right-edge scroll cue.

### Iteration 7 — v0.2 Multi-Persona Visual Review & Pass 2 Sign-Off
Three fresh specialist subagents audited the new v0.2 code and rendered Chromium PNGs (`visual-v2-pass-1/` -> `visual-v2-pass-2/`).

**Defects caught in v0.2 Pass 1 and fixed:**
1. **Designer**: `<pt-button loading>` `opacity: .56` dropped contrast (`~3.01:1` in `araw`, `~3.59:1` in `tirik`) -> kept full pigment contrast on `[aria-busy="true"]`; fixed `<pt-table>` `tbody th` centering + mobile `min-width: 34rem` & scroll cue; collapsed `<pt-navbar>` mobile `.actions` cleanly into `.open` (eliminating left-edge clipping on `Araw`); widened horizontal `<pt-radio-group>` gap; added `<pt-tabs variant="capiz">` right-edge scroll fade; improved `<pt-pagination>` disabled legibility in `tirik`.
2. **Engineer**: Fixed `<pt-select>` `MutationObserver` host-attr churn + `<option selected>` preservation + `validity`/`reportValidity()`; fixed `<pt-radio-group>` disabled/missing value `tabIndex` trap + clean clearing + `:focus-visible` on `:host` + `formDisabledCallback()`/`aria-required`/`setValidity()`; guarded `isConnected` on `<pt-drawer>` & `<pt-dialog>` initial `open` attribute; switched `<pt-drawer>` to `100dvh`, logical `inset-inline-*`, and `getBoundingClientRect()` backdrop hit test; fixed `<pt-pagination>` `siblings="0"` falsy bug, focus restore, and explicit `aria-label`s; fixed `<pt-checkbox>` `aria-labelledby` so `.desc` is not announced twice; fixed `<pt-table>` striped row `:hover` specificity; added `Escape` close + focus restore on `<pt-navbar>`.
3. **Historian**: Replaced `"Tala Lumad Co-op"` and `"Jose Rizalino"` with `"Koronadal Rice Co-op"`, `"Arturo Corpuz"`, and `"Danilo Magbanua"`; fixed `barong callado` -> `barong calado`; aligned official region codes (`ncr`, `region-i`, `region-vi`, `region-xii`) and toast label output; synced `"Filter Ledger"` drawer with `Weak 3G only` / `Offline only` statuses and wired SMS checkbox; switched `#ledger-pager` live to `Nauna` / `Susunod` / `Pahina 1 ng 2` on `FIL` toggle; added `pt-drawer` `lang="fil"` close-label parity.

**Pass 2 Chromium verification (`visual-v2-pass-2/`, exit `0`):**
- `errors`: `[]`, `failedRequests`: `[]`, horizontal overflow: `false` at `1280px` and `375px`
- `liteStyles`: `dataPower: "lite"`, `durFast: "0ms"`, `weaveHeight: "1px"`, `weaveMask: "none"`, `skelAnim: "none"`
- Note: `smallTargets` in `visual-capture.ts` reported inner `<select>` at `42px` because its bordered `.wrap` touch container provides the full `44px` height.
- **Final unanimous verdicts after multimodal PNG inspection:**
  - Modern Filipino UI/UX Designer: **`VERDICT: APPROVE`**
  - Web Platform & A11y Engineer: **`VERDICT: APPROVE`**
  - Philippine Cultural & Design Historian: **`VERDICT: APPROVE`**

---

## 2. Final Bundle Sizes (v0.2, Verified via `bun run perf`)

| Artifact | Raw | Gzip-9 | Brotli-11 | Budget (Brotli) | Status |
| :--- | ---: | ---: | ---: | ---: | :---: |
| `dist/pinta.js` (full kit, 20 modules) | 100.31 KB | 22.52 KB | **17.57 KB** | 20.00 KB | PASS |
| `dist/pinta.css` (3 themes + utilities + table) | 11.94 KB | 2.98 KB | **2.51 KB** | 4.50 KB | PASS |
| `dist/tokens.css` (design tokens only) | 7.67 KB | 1.81 KB | **1.53 KB** | 1.80 KB | PASS |
| `dist/components/shared-*.js` (shared core) | 3.51 KB | 1.59 KB | **1.32 KB** | 1.80 KB | PASS |
| `dist/components/pt-table.js` | 1.53 KB | 0.72 KB | **0.58 KB** | 2.20 KB | PASS |
| `dist/components/pt-badge.js` | 1.58 KB | 0.74 KB | **0.59 KB** | 2.20 KB | PASS |
| `dist/components/pt-skeleton.js` | 2.18 KB | 1.03 KB | **0.84 KB** | 2.20 KB | PASS |
| `dist/components/pt-weave-divider.js` | 2.96 KB | 1.19 KB | **1.01 KB** | 2.20 KB | PASS |
| `dist/components/pt-navbar.js` | 3.29 KB | 1.24 KB | **1.02 KB** | 2.20 KB | PASS |
| `dist/components/pt-card.js` | 4.04 KB | 1.48 KB | **1.24 KB** | 2.20 KB | PASS |
| `dist/components/pt-media.js` | 3.96 KB | 1.57 KB | **1.32 KB** | 2.20 KB | PASS |
| `dist/components/pt-switch.js` | 4.53 KB | 1.60 KB | **1.32 KB** | 2.20 KB | PASS |
| `dist/components/pt-accordion.js` | 4.22 KB | 1.66 KB | **1.37 KB** | 2.20 KB | PASS |
| `dist/components/pt-toast.js` | 4.50 KB | 1.63 KB | **1.38 KB** | 2.20 KB | PASS |
| `dist/components/pt-pagination.js` | 4.12 KB | 1.66 KB | **1.42 KB** | 2.20 KB | PASS |
| `dist/components/pt-network-banner.js` | 5.43 KB | 1.86 KB | **1.58 KB** | 2.20 KB | PASS |
| `dist/components/pt-checkbox.js` | 5.69 KB | 1.93 KB | **1.60 KB** | 2.20 KB | PASS |
| `dist/components/pt-button.js` | 6.45 KB | 2.13 KB | **1.78 KB** | 2.20 KB | PASS |
| `dist/components/pt-dialog.js` | 6.32 KB | 2.21 KB | **1.90 KB** | 2.20 KB | PASS |
| `dist/components/pt-tabs.js` | 7.02 KB | 2.30 KB | **1.99 KB** | 2.20 KB | PASS |
| `dist/components/pt-select.js` | 6.87 KB | 2.37 KB | **2.01 KB** | 2.20 KB | PASS |
| `dist/components/pt-drawer.js` | 6.82 KB | 2.37 KB | **2.05 KB** | 2.20 KB | PASS |
| `dist/components/pt-input.js` | 7.33 KB | 2.37 KB | **2.06 KB** | 2.20 KB | PASS |
| `dist/components/pt-radio.js` | 7.45 KB | 2.40 KB | **2.06 KB** | 2.20 KB | PASS |

**Total full-kit page payload (JS + CSS, Brotli-11):** **`20.08 KB`** — **0 external web fonts**, **0 third-party dependencies**, **0 `backdrop-filter`**, **0 `:host-context()`**.

---

## 3. Runtime Benchmark & Test Totals

- **HappyDOM microbenchmark** (500 `<pt-card>` + 500 `<pt-button>`): `555.2 ms`, **2 component sheets parsed** (+ 1 global shared `BASE_CSS` sheet), Shadow DOM nodes: `card=7`, `button=9`.
- **Test suite**: **`40 pass`, `0 fail`** across [contrast.test.ts](../tests/contrast.test.ts), [components.test.ts](../tests/components.test.ts), [a11y.test.ts](../tests/a11y.test.ts), and [perf.test.ts](../tests/perf.test.ts).
