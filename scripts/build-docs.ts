import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const DIST = join(ROOT, 'dist');
const SITE = join(ROOT, 'site');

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
  mkdirSync(join(SITE, 'demo'), { recursive: true });
  mkdirSync(join(SITE, 'examples', 'barangay-portal'), { recursive: true });
  mkdirSync(join(SITE, 'examples', 'tindahan'), { recursive: true });

  // Copy built assets into site/assets/
  for (const file of ['pinta.css', 'tokens.css', 'pinta.js']) {
    cpSync(join(DIST, file), join(SITE, 'assets', file));
  }
  if (existsSync(join(DIST, 'components'))) {
    cpSync(join(DIST, 'components'), join(SITE, 'assets', 'components'), { recursive: true });
  }

  // Copy docs landing page + Theme & APCA Builder
  cpSync(join(ROOT, 'docs-src', 'index.html'), join(SITE, 'index.html'));
  cpSync(join(ROOT, 'docs-src', 'theme-builder.html'), join(SITE, 'theme-builder.html'));

  // Copy interactive demo and rewrite asset paths from ../dist/ to ../assets/
  const demoHtml = readFileSync(join(ROOT, 'demo', 'index.html'), 'utf8').replaceAll('../dist/', '../assets/');
  writeFileSync(join(SITE, 'demo', 'index.html'), demoHtml);

  // Copy Barangay Portal and Tindahan sample apps and rewrite ../../dist/ to ../../assets/
  const brgyHtml = readFileSync(join(ROOT, 'examples', 'barangay-portal', 'index.html'), 'utf8').replaceAll('../../dist/', '../../assets/');
  writeFileSync(join(SITE, 'examples', 'barangay-portal', 'index.html'), brgyHtml);
  const tindahanHtml = readFileSync(join(ROOT, 'examples', 'tindahan', 'index.html'), 'utf8').replaceAll('../../dist/', '../../assets/');
  writeFileSync(join(SITE, 'examples', 'tindahan', 'index.html'), tindahanHtml);

  // Disable Jekyll processing on GitHub Pages
  writeFileSync(join(SITE, '.nojekyll'), '');

  console.log('Built GitHub Pages site at site/ (index.html, demo/index.html, examples/barangay-portal/index.html, examples/tindahan/index.html, assets/*).');
}

run();
