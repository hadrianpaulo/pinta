import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const ROOT = resolve(import.meta.dir, '..');
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');

interface Row {
  name: string;
  raw: number;
  gzip: number;
  brotli: number;
  budgetBr?: number;
}

function measure(name: string, filePath: string, budgetBr?: number): Row {
  const buf = readFileSync(filePath);
  const gzip = gzipSync(buf, { level: 9 }).length;
  const brotli = brotliCompressSync(buf, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  }).length;
  return { name, raw: buf.length, gzip, brotli, budgetBr };
}

function fmtKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function walkFiles(dir: string, exts: string[]): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, exts));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

async function runBenchmark(): Promise<{ elapsedMs: number; sheetCount: number; cardNodes: number; btnNodes: number }> {
  const { Window } = await import('happy-dom');
  const win = new Window();
  const g = globalThis as Record<string, unknown>;
  g.window = win;
  g.document = win.document;
  g.HTMLElement = win.HTMLElement;
  g.HTMLButtonElement = win.HTMLButtonElement;
  g.HTMLAnchorElement = win.HTMLAnchorElement;
  g.HTMLInputElement = win.HTMLInputElement;
  g.HTMLDialogElement = win.HTMLDialogElement;
  g.CustomEvent = win.CustomEvent;
  g.Event = win.Event;
  g.customElements = win.customElements;
  g.CSSStyleSheet = win.CSSStyleSheet;
  g.Node = win.Node;

  const { getCachedSheetCount } = await import(join(SRC, 'core', 'base.ts'));
  await import(join(SRC, 'components', 'pt-card.ts'));
  await import(join(SRC, 'components', 'pt-button.ts'));

  const container = win.document.createElement('div');
  win.document.body.append(container);

  const beforeSheets = getCachedSheetCount();
  const t0 = performance.now();
  const frag = win.document.createDocumentFragment();
  for (let i = 0; i < 500; i += 1) {
    const card = win.document.createElement('pt-card');
    card.setAttribute('variant', i % 2 === 0 ? 'capiz' : 'machuca');
    const btn = win.document.createElement('pt-button');
    btn.textContent = 'Open';
    card.append(btn);
    frag.append(card);
  }
  container.append(frag);
  const elapsedMs = performance.now() - t0;
  const sheetCount = getCachedSheetCount() - beforeSheets;

  const sampleCard = container.querySelector('pt-card')!;
  const sampleBtn = container.querySelector('pt-button')!;
  const cardNodes = sampleCard.shadowRoot ? sampleCard.shadowRoot.querySelectorAll('*').length : 0;
  const btnNodes = sampleBtn.shadowRoot ? sampleBtn.shadowRoot.querySelectorAll('*').length : 0;

  return { elapsedMs, sheetCount, cardNodes, btnNodes };
}

async function run(): Promise<void> {
  const failures: string[] = [];

  const rows: Row[] = [
    measure('dist/pinta.js', join(DIST, 'pinta.js'), 41.0 * 1024),
    measure('dist/pinta.css', join(DIST, 'pinta.css'), 6.2 * 1024),
    measure('dist/tokens.css', join(DIST, 'tokens.css'), 1.9 * 1024),
    measure('dist/medical.css', join(DIST, 'medical.css'), 1.25 * 1024),
    measure('dist/contrast.js', join(DIST, 'contrast.js'), 1.2 * 1024),
    measure('dist/psgc.js', join(DIST, 'psgc.js'), 14.0 * 1024),
  ];

  const compDir = join(DIST, 'components');
  const compFiles = readdirSync(compDir).filter((f) => f.endsWith('.js')).sort();
  for (const file of compFiles) {
    const budget = file.startsWith('shared-')
      ? 2.0 * 1024
      : file === 'pt-combobox.js'
        ? 5.2 * 1024
        : file === 'pt-tile-group.js'
          ? 3.7 * 1024
          : file === 'pt-file-input.js'
            ? 2.95 * 1024
            : 2.55 * 1024;
    rows.push(measure(`dist/components/${file}`, join(compDir, file), budget));
  }

  console.log('\nPinta Bundle & Budget Report');
  console.log('─'.repeat(74));
  console.log(
    `${'Artifact'.padEnd(36)} ${'Raw'.padStart(9)} ${'Gzip-9'.padStart(9)} ${'Brotli-11'.padStart(10)} ${'Status'.padStart(7)}`,
  );
  console.log('─'.repeat(74));
  for (const r of rows) {
    const ok = r.budgetBr === undefined || r.brotli <= r.budgetBr;
    if (!ok) {
      failures.push(`${r.name}: ${fmtKb(r.brotli)} exceeds budget ${fmtKb(r.budgetBr!)}`);
    }
    console.log(
      `${r.name.padEnd(36)} ${fmtKb(r.raw).padStart(9)} ${fmtKb(r.gzip).padStart(9)} ${fmtKb(r.brotli).padStart(10)} ${(ok ? 'PASS' : 'FAIL').padStart(7)}`,
    );
  }
  console.log('─'.repeat(74));

  // Audit: zero backdrop-filter declarations anywhere in src/ or dist/ (ignoring comments)
  for (const file of [...walkFiles(SRC, ['.ts', '.css']), ...walkFiles(DIST, ['.js', '.css'])]) {
    const content = readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    if (/backdrop-filter\s*:/i.test(content)) {
      failures.push(`Forbidden backdrop-filter declaration found in ${file}`);
    }
  }

  // Audit: zero external http(s) font/CSS/JS URLs in dist/ or demo/index.html
  const externalCheckFiles = [...walkFiles(DIST, ['.js', '.css']), join(ROOT, 'demo', 'index.html')].filter((f) =>
    existsSync(f),
  );
  for (const file of externalCheckFiles) {
    const content = readFileSync(file, 'utf8');
    const urls = content.match(/https?:\/\/[^\s"'`)>]+/g) ?? [];
    const bad = urls.filter((u) => !u.startsWith('http://www.w3.org/') && !u.startsWith('https://psa.gov.ph/'));
    if (bad.length) {
      failures.push(`External URL found in ${file}: ${bad.join(', ')}`);
    }
  }

  // Microbenchmark: 500 pt-card + 500 pt-button
  const bench = await runBenchmark();
  console.log(
    `Instantiation (500 pt-card + 500 pt-button): ${bench.elapsedMs.toFixed(1)} ms | new sheets parsed: ${bench.sheetCount} (expect <= 2) | shadow nodes: card=${bench.cardNodes}, button=${bench.btnNodes}`,
  );
  if (bench.sheetCount > 2) {
    failures.push(`Stylesheet singleton broken: parsed ${bench.sheetCount} sheets for 2 component types`);
  }

  if (failures.length) {
    console.error('\nBudget / Audit FAILURES:');
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log('All Pinta performance budgets and hygiene checks PASSED.');
}

run();
