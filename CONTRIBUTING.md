# Contributing to Pinta (`pinta-ui`)

Thank you for helping improve Pinta. We keep the library small, accessible, and dependency-free.

## Local Setup

```bash
bun install
bun run check      # Build, typecheck (src/scripts/tests), tests, and Brotli budgets
bun run build:docs # Build GitHub Pages docs into site/
bun run e2e        # Run real Chromium E2E, RTL, and axe-core WCAG checks
```

## Engineering Rules

- **Zero runtime dependencies:** `package.json` must keep `"dependencies": {}`.
- **Zero external requests:** Do not load remote web fonts, icon CDNs, or remote stylesheets.
- **No `backdrop-filter` or `:host-context(`:** Both hurt low-power GPUs or break Safari and Firefox Lite mode.
- **Touch targets and contrast:** Keep interactive controls at `44px` minimum height and pass WCAG 2.2 AA/AAA plus APCA-W3 checks in `tests/contrast.test.ts`.
- **Brotli budgets:** Keep `dist/pinta.js <= 41.0 KB`, `dist/pinta.css <= 6.2 KB`, standard components `<= 2.55 KB`, `pt-file-input <= 2.95 KB`, `pt-tile-group <= 3.7 KB`, `pt-combobox <= 5.2 KB`, `contrast.js <= 1.2 KB`, and `psgc.js <= 14.0 KB`.
- **Browser tests:** Set `PINTA_BROWSER=firefox bun run e2e` if Chromium is not installed.
- **Prose style:** Write short, direct sentences without em-dashes.

## Pull Request Checklist

1. Run `bun run check` and confirm all tests and budgets pass.
2. Run `bun run e2e` for UI or accessibility changes.
3. Update [CHANGELOG.md](./CHANGELOG.md) for user-visible changes.
