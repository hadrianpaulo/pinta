import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const DIST = join(ROOT, 'dist');
const SITE = join(ROOT, 'site');
const BASE_URL = 'https://hadrianpaulo.github.io/pinta';

async function run(): Promise<void> {
  // Always ensure dist/ is fresh
  const build = Bun.spawnSync(['bun', 'run', 'scripts/build.ts'], {
    cwd: ROOT,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  if (build.exitCode !== 0) process.exit(build.exitCode ?? 1);

  rmSync(SITE, { recursive: true, force: true });
  mkdirSync(join(SITE, 'assets', 'components'), { recursive: true });
  mkdirSync(join(SITE, 'assets', 'locales'), { recursive: true });
  mkdirSync(join(SITE, 'demo'), { recursive: true });
  mkdirSync(join(SITE, 'examples', 'barangay-portal'), { recursive: true });
  mkdirSync(join(SITE, 'examples', 'tindahan'), { recursive: true });
  mkdirSync(join(SITE, 'examples', 'botika-klinika'), { recursive: true });

  // Copy built assets into site/assets/
  for (const file of ['pinta.css', 'tokens.css', 'medical.css', 'pinta.js', 'environment.js', 'contrast.js', 'ph.js', 'psgc.js', 'theme-init.js']) {
    cpSync(join(DIST, file), join(SITE, 'assets', file));
  }
  if (existsSync(join(DIST, 'components'))) {
    cpSync(join(DIST, 'components'), join(SITE, 'assets', 'components'), { recursive: true });
  }
  if (existsSync(join(DIST, 'locales'))) {
    cpSync(join(DIST, 'locales'), join(SITE, 'assets', 'locales'), { recursive: true });
  }

  // Copy docs landing page + Theme & APCA Builder
  cpSync(join(ROOT, 'docs-src', 'index.html'), join(SITE, 'index.html'));
  cpSync(join(ROOT, 'docs-src', 'theme-builder.html'), join(SITE, 'theme-builder.html'));

  // Copy interactive demo and rewrite asset paths from ../dist/ to ../assets/
  const demoHtml = readFileSync(join(ROOT, 'demo', 'index.html'), 'utf8').replaceAll('../dist/', '../assets/');
  writeFileSync(join(SITE, 'demo', 'index.html'), demoHtml);

  // Copy Barangay Portal, Tindahan, and Botika & Klinika sample apps and rewrite ../../dist/ to ../../assets/
  const brgyHtml = readFileSync(join(ROOT, 'examples', 'barangay-portal', 'index.html'), 'utf8').replaceAll('../../dist/', '../../assets/');
  writeFileSync(join(SITE, 'examples', 'barangay-portal', 'index.html'), brgyHtml);
  const tindahanHtml = readFileSync(join(ROOT, 'examples', 'tindahan', 'index.html'), 'utf8').replaceAll('../../dist/', '../../assets/');
  writeFileSync(join(SITE, 'examples', 'tindahan', 'index.html'), tindahanHtml);
  const botikaPath = join(ROOT, 'examples', 'botika-klinika', 'index.html');
  if (existsSync(botikaPath)) {
    const botikaHtml = readFileSync(botikaPath, 'utf8').replaceAll('../../dist/', '../../assets/');
    writeFileSync(join(SITE, 'examples', 'botika-klinika', 'index.html'), botikaHtml);
  }

  // Emit llms.txt and llms-full.txt for AI coding agents and web-fetching tools
  const llmsTxt = `# Pinta (pinta-ui)

> Zero-dependency Modern Filipino UI Kit and standards-based Web Components (40 modules, 48 tags) built for WCAG 2.2 AA/AAA accessibility, APCA-W3 contrast, low-power devices, and slow connections.

## Quick Links
- [Documentation](${BASE_URL}/)
- [Theme and APCA Builder](${BASE_URL}/theme-builder.html)
- [Live Demo](${BASE_URL}/demo/)
- [Barangay Portal Sample](${BASE_URL}/examples/barangay-portal/)
- [Tindahan Ledger Sample](${BASE_URL}/examples/tindahan/)
- [Botika & Klinika Sample](${BASE_URL}/examples/botika-klinika/)
- [Full Agent Reference (llms-full.txt)](${BASE_URL}/llms-full.txt)
- [npm Package](https://www.npmjs.com/package/pinta-ui)
- [GitHub Repository](https://github.com/hadrianpaulo/pinta)

## Core Entrypoints
- \`pinta-ui\`: Full auto-registering bundle + helpers
- \`pinta-ui/pinta.css\`: Tokens + medical themes + \`@layer pinta\` layout, zero-JS button/form/bento/KPI/chart, and \`pt-table[stacked]\` primitives
- \`pinta-ui/tokens.css\`: Design tokens only (\`araw\`, \`gabi\`, \`tirik\`, Lite mode)
- \`pinta-ui/medical.css\`: Medical and pharmaceutical themes (\`lunas\`, \`bantay\`, \`linaw\`)
- \`pinta-ui/elements\`: Side-effect-free element classes for tree-shaking
- \`pinta-ui/environment\`: SSR-safe \`initPintaEnvironment\` (with \`shiftAuto\`), \`resolveAutoTheme\`, \`previewTheme\`, \`clearThemePreview\`, \`setTheme\`, \`setThemeFamily\`, \`setPowerMode\`, \`setLanguage\`, \`registerLocale\`, \`announce\`, \`THEME_INIT_SNIPPET\`
- \`pinta-ui/contrast\`: Standalone WCAG 2.2 and APCA-W3 contrast auditing helpers
- \`pinta-ui/theme-init.js\`: Zero-FOUC synchronous \`<head>\` initializer for SSR/SSG sites (restores \`family\`, \`theme\`, \`power\`, \`lang\`, and \`data-shift-auto\`)
- \`pinta-ui/ph\`: \`formatPHP\`, \`normalizePHMobile\`, \`isValidPHMobile\`, \`PH_REGIONS\`, \`getProvincesByRegion\`, \`getCitiesByProvince\`
- \`pinta-ui/ph/psgc\`: Opt-in full PSA 2026-Q3 PSGC dataset (18 regions, 82 provinces, 1,642 cities/municipalities)
- \`pinta-ui/locales/{ceb,ilo,hil,war}\`: Ready-to-import Philippine regional locale packs (44 keys)
- \`pinta-ui/react\`, \`pinta-ui/vue\`, \`pinta-ui/jsx\`, \`pinta-ui/svelte\`, \`pinta-ui/solid\`: Framework adapters (\`createReactWrappers\`, \`syncPintaProps\`) and types

## Highlights
- 40 component modules (48 custom elements), including \`<pt-combobox>\`, \`<pt-segmented>\`, \`<pt-stat>\`, \`<pt-tile-group>\`, \`<pt-timeline>\`, \`<pt-tallman>\`, \`<pt-bar-chart>\`, \`<pt-theme-toggle>\`, and \`<pt-code-block>\`.
- Zero-JS SSR classes: \`.pt-btn\` (\`sm\`/\`lg\`/\`danger\`/\`ghost\`/\`active\`), \`.pt-field\`/\`.pt-input\`/\`.pt-select\`/\`.pt-textarea\`/\`.pt-range\`/\`.pt-check\`, \`.pt-bento\`, \`.pt-kpi\`, \`.pt-chart\`, \`pt-table[stacked]\`, rich \`.pt-prose\`, \`.pt-footer\`, and \`@media print\`.

## Key Rules
- Use \`accent="sibukaw"\` (secular sappanwood red) in new code; \`loko\` is retained for v1.x compatibility only.
- Do not add external web fonts or \`backdrop-filter\`.
- Keep all interactive touch targets at least \`44px\`.
`;
  writeFileSync(join(SITE, 'llms.txt'), llmsTxt);

  const sections = ['AGENTS.md', 'docs/API_STABILITY.md', 'docs/RESEARCH_AND_DESIGN.md', 'docs/EYE_COMFORT_AND_TYPOGRAPHY.md']
    .map((rel) => readFileSync(join(ROOT, rel), 'utf8').trim())
    .join('\n\n---\n\n');
  writeFileSync(join(SITE, 'llms-full.txt'), sections + '\n');

  // Disable Jekyll processing on GitHub Pages
  writeFileSync(join(SITE, '.nojekyll'), '');

  console.log('Built GitHub Pages site at site/ (index.html, llms.txt, llms-full.txt, demo/index.html, examples/barangay-portal/index.html, examples/tindahan/index.html, examples/botika-klinika/index.html, assets/*).');
}

run();
