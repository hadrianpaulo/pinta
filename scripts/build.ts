import { readdirSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');

/** Lightweight safe CSS minifier (preserves strings/data URIs and var() fallbacks). */
function minifyCss(css: string): string {
  const strings: string[] = [];
  const masked = css.replace(/(["'])(?:\\.|(?!\1).)*\1/g, (m) => {
    strings.push(m);
    return `__PTSTR_${strings.length - 1}__`;
  });
  const compact = masked
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~])\s*/g, (m, ch) => (ch === ':' ? (m.startsWith(' ') ? ' :' : ':') : ch))
    .replace(/([{;][a-zA-Z0-9_-]+)\s+:/g, '$1:')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/;}/g, '}')
    .trim();
  return compact.replace(/__PTSTR_(\d+)__/g, (_, i) => strings[Number(i)]);
}

/** Bun build plugin that minifies CSS-tagged template literals while preserving var() fallbacks. */
const cssTemplatePlugin = {
  name: 'pinta-css-template-minify',
  setup(build: { onLoad: (opts: { filter: RegExp }, cb: (args: { path: string }) => { contents: string; loader: 'ts' }) => void }) {
    build.onLoad({ filter: /\/src\/.*\.ts$/ }, (args) => {
      const source = readFileSync(args.path, 'utf8');
      if (!source.includes('/*css*/')) return { contents: source, loader: 'ts' };
      const transformed = source.replace(/\/\*css\*\/\s*`([\s\S]*?)`/g, (_, css: string) => {
        const min = minifyCss(css);
        return `\`${min.replace(/\\/g, '\\\\').replace(/`/g, '\\`')}\``;
      });
      return { contents: transformed, loader: 'ts' };
    });
  },
};

/** Plugin for side-effect-free dist/elements.js: strips top-level defineComponent() calls. */
const pureElementsPlugin = {
  name: 'pinta-pure-elements',
  setup(build: { onLoad: (opts: { filter: RegExp }, cb: (args: { path: string }) => { contents: string; loader: 'ts' }) => void }) {
    build.onLoad({ filter: /\/src\/.*\.ts$/ }, (args) => {
      let source = readFileSync(args.path, 'utf8');
      if (source.includes('/*css*/')) {
        source = source.replace(/\/\*css\*\/\s*`([\s\S]*?)`/g, (_, css: string) => {
          const min = minifyCss(css);
          return `\`${min.replace(/\\/g, '\\\\').replace(/`/g, '\\`')}\``;
        });
      }
      if (args.path.includes('/src/components/')) {
        source = source.replace(/^defineComponent\([^)]*\);\s*$/gm, '');
      }
      return { contents: source, loader: 'ts' };
    });
  },
};

function expandThemeMedia(css: string): string {
  const grab = (sel: string): string => {
    const idx = css.indexOf(sel);
    if (idx < 0) return '';
    const s = css.indexOf('{', idx);
    const e = css.indexOf('}', s);
    return s >= 0 && e > s ? css.slice(s + 1, e).trim() : '';
  };
  let out = css;
  const gabi = grab('[data-theme="gabi"]');
  if (gabi) {
    out = out.replace(
      '[data-theme="gabi"]',
      `@media (prefers-color-scheme: dark) { :root:not([data-theme]) { ${gabi} } }\n[data-theme="gabi"]`,
    );
  }
  const tirik = grab('[data-theme="tirik"]');
  if (tirik) {
    out = out.replace(
      '[data-theme="tirik"]',
      `@media (prefers-contrast: more) and (prefers-color-scheme: light) { :root:not([data-theme]) { ${tirik} } }\n[data-theme="tirik"]`,
    );
  }
  return out;
}

function inlineCssImports(filePath: string): string {
  const raw = readFileSync(filePath, 'utf8');
  return raw.replace(/@import\s+["']([^"']+)["'];/g, (_, target: string) => {
    const resolved = resolve(filePath, '..', target);
    const body = inlineCssImports(resolved);
    return target.endsWith('tokens.css') ? expandThemeMedia(body) : body;
  });
}

// Well-known literal union & boolean types for Pinta attributes
const BOOL_ATTRS = new Set([
  'disabled', 'loading', 'open', 'checked', 'indeterminate', 'required', 'readonly', 'compact', 'dot',
  'striped', 'sticky', 'dismissible', 'multiple', 'compress', 'pressed', 'selected', 'removable',
  'lazy', 'full-width', 'icon-only', 'stacked', 'interactive', 'active', 'eager', 'clearable', 'invalid',
]);

const ATTR_UNIONS: Record<string, string[]> = {
  tone: ['neutral', 'primary', 'tonal', 'info', 'success', 'warning', 'danger'],
  accent: ['loko', 'sibukaw', 'tayum', 'anahaw', 'dulaw'],
  size: ['sm', 'md', 'lg', 'full'],
  mode: ['cycle', 'segmented'],
  placement: ['top', 'bottom', 'start', 'end'],
  pattern: ['calado', 'banig', 'capiz', 'inabel'],
  lang: ['en', 'fil'],
};

const TAG_VARIANT_UNIONS: Record<string, string[]> = {
  'pt-button': ['primary', 'secondary', 'tonal', 'outline', 'ghost', 'danger'],
  'pt-card': ['capiz', 'machuca', 'bato', 'outlined'],
  'pt-tabs': ['line', 'capiz'],
  'pt-table': ['capiz', 'bato'],
  'pt-skeleton': ['text', 'card', 'circle', 'rect'],
};

function attrTypeInfo(tagName: string, attr: string): { tsType: string; values?: string[] } {
  if (BOOL_ATTRS.has(attr)) return { tsType: 'boolean' };
  if (attr === 'variant' && TAG_VARIANT_UNIONS[tagName]) {
    const vals = TAG_VARIANT_UNIONS[tagName];
    return { tsType: vals.map((v) => `'${v}'`).join(' | '), values: vals };
  }
  if (ATTR_UNIONS[attr]) {
    const vals = ATTR_UNIONS[attr];
    return { tsType: vals.map((v) => `'${v}'`).join(' | '), values: vals };
  }
  return { tsType: 'string' };
}

function extractJsDocBefore(src: string, index: number): string {
  const before = src.slice(Math.max(0, index - 800), index);
  const m = before.match(/\/\*\*([\s\S]*?)\*\/\s*$/);
  if (!m) return '';
  return m[1]
    .split('\n')
    .map((l) => l.replace(/^\s*\*\s?/, '').trim())
    .filter((l) => l && !l.startsWith('@'))
    .join(' ')
    .trim();
}

function inferPropType(key: string, valExpr: string): string {
  const v = valExpr.trim();
  if (/^['"`]/.test(v)) return 'string';
  if (/^\d/.test(v)) return 'number';
  if (v === 'true' || v === 'false' || /^(Boolean|!)/.test(v) || /^(open|checked|selected|lite|disabled)$/.test(key)) return 'boolean';
  if (/^(index|page|total|totalBytes|length)$/.test(key)) return 'number';
  if (key === 'files') return 'File[]';
  return 'string';
}

interface CemMember { kind: 'field' | 'method'; name: string; type?: { text: string }; description?: string; static?: boolean }
interface CemEvent { name: string; type: { text: string } }
interface CemAttr { name: string; type: { text: string }; values?: string[] }
interface CemDecl {
  kind: 'class';
  name: string;
  tagName: string;
  customElement: true;
  description: string;
  attributes: CemAttr[];
  members: CemMember[];
  events: CemEvent[];
  slots: Array<{ name: string }>;
  cssParts: Array<{ name: string }>;
  cssProperties: Array<{ name: string }>;
}

/** Extracts accurate CEM metadata by combining tsc-emitted .d.ts declarations with component source analysis. */
function analyzeComponentFile(filePath: string): { file: string; decls: CemDecl[] } {
  const file = filePath.split('/').pop()!;
  const src = readFileSync(filePath, 'utf8');
  const dtsPath = join(DIST, 'types', 'components', file.replace(/\.ts$/, '.d.ts'));
  const dts = readFileSync(dtsPath, 'utf8');
  const cssProps = Array.from(new Set(Array.from(src.matchAll(/--pt-[a-z0-9-]+/g)).map((m) => m[0]))).sort();

  const SKIP_METHODS = new Set(['constructor', 'connectedCallback', 'disconnectedCallback', 'attributeChangedCallback', 'adoptedCallback', 'formResetCallback', 'formDisabledCallback', 'formStateRestoreCallback']);
  const decls: CemDecl[] = [];
  const seenTags = new Set<string>();
  const defMatches = Array.from(src.matchAll(/defineComponent\(\s*['"](pt-[a-z0-9-]+)['"]\s*,\s*([A-Za-z0-9_]+)\s*\)/g));

  for (const [, tagName, className] of defMatches) {
    if (seenTags.has(tagName)) continue;
    seenTags.add(tagName);
    const startRe = new RegExp(`export\\s+class\\s+${className}\\b`);
    const startMatch = startRe.exec(src);
    const description = (startMatch ? extractJsDocBefore(src, startMatch.index) : '') || `Pinta ${className} custom element (<${tagName}>).`;

    let scope = src;
    if (startMatch) {
      const rest = src.slice(startMatch.index);
      const nextClass = rest.slice(1).search(/\nexport\s+class\s+|\ndefineComponent\(/);
      scope = nextClass > 0 ? rest.slice(0, nextClass + 1) : rest;
    }

    // Parse public members from tsc-emitted .d.ts (guaranteed type-checked by tsc!)
    const members: CemMember[] = [];
    const seenMembers = new Set<string>();
    const dtsClassRe = new RegExp(`export\\s+declare\\s+class\\s+${className}\\b[^{]*\\{([\\s\\S]*?)\\n\\}`);
    const dtsMatch = dtsClassRe.exec(dts);
    if (dtsMatch) {
      const body = dtsMatch[1];
      for (const m of body.matchAll(/^\s*(static\s+)?get\s+([a-zA-Z0-9_]+)\(\):\s*([^;]+);/gm)) {
        const [, isStat, name, typeText] = m;
        if (name.startsWith('_') || seenMembers.has(name)) continue;
        seenMembers.add(name);
        members.push({ kind: 'field', name, type: { text: typeText.trim() }, ...(isStat ? { static: true } : {}) });
      }
      for (const m of body.matchAll(/^\s*(static\s+)?([a-zA-Z0-9_]+)\(([^)]*)\):\s*([^;]+);/gm)) {
        const [, isStat, name, , retType] = m;
        if (name.startsWith('_') || SKIP_METHODS.has(name) || seenMembers.has(name)) continue;
        seenMembers.add(name);
        members.push({ kind: 'method', name, type: { text: retType.trim() }, ...(isStat ? { static: true } : {}) });
      }
    }

    const attrs = Array.from(
      new Set(
        Array.from(scope.matchAll(/observedAttributes\s*=\s*\[([\s\S]*?)\]/g))
          .flatMap((m) => Array.from(m[1].matchAll(/['"]([a-z0-9-]+)['"]/g)).map((a) => a[1])),
      ),
    );

    // Infer typed CustomEvent<Detail> payloads from this.emit('pt-...', { ... })
    const eventsMap = new Map<string, string>();
    for (const m of scope.matchAll(/this\.emit\(\s*['"](pt-[a-z0-9-]+)['"]\s*(?:,\s*\{([^}]*)\})?\s*\)/g)) {
      const [, evtName, objBody] = m;
      let detailType = 'Record<string, never>';
      if (objBody !== undefined) {
        const entries = objBody
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p) => {
            const colon = p.indexOf(':');
            if (colon < 0) return `${p}: ${inferPropType(p, p)}`;
            const k = p.slice(0, colon).trim();
            const v = p.slice(colon + 1).trim();
            return `${k}: ${inferPropType(k, v)}`;
          });
        detailType = entries.length ? `{ ${entries.join('; ')} }` : 'Record<string, never>';
      }
      eventsMap.set(evtName, `CustomEvent<${detailType}>`);
    }

    const parts = Array.from(
      new Set([
        ...Array.from(scope.matchAll(/part="([a-z0-9-]+)"/g)).map((m) => m[1]),
        ...Array.from(scope.matchAll(/setAttribute\(\s*['"]part['"]\s*,\s*['"]([a-z0-9-]+)['"]\s*\)/g)).map((m) => m[1]),
      ]),
    );
    const slots = Array.from(new Set(Array.from(scope.matchAll(/<slot(?:\s+name="([a-z0-9-]+)")?/g)).map((m) => m[1] ?? '')));

    decls.push({
      kind: 'class',
      name: className,
      tagName,
      customElement: true,
      description,
      attributes: attrs.map((name) => {
        const info = attrTypeInfo(tagName, name);
        return { name, type: { text: info.tsType }, ...(info.values ? { values: info.values } : {}) };
      }),
      members,
      events: Array.from(eventsMap.entries()).map(([name, text]) => ({ name, type: { text } })),
      slots: slots.map((name) => ({ name })),
      cssParts: parts.map((name) => ({ name })),
      cssProperties: cssProps.map((name) => ({ name })),
    });
  }

  return { file, decls };
}

async function run(): Promise<void> {
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(join(DIST, 'components'), { recursive: true });

  // 1. Minify CSS outputs (expand deduplicated theme media rules & inline @import)
  const tokensMin = minifyCss(expandThemeMedia(readFileSync(join(SRC, 'tokens', 'tokens.css'), 'utf8')));
  writeFileSync(join(DIST, 'tokens.css'), tokensMin);

  const pintaCssMin = minifyCss(inlineCssImports(join(SRC, 'tokens', 'pinta.css')));
  writeFileSync(join(DIST, 'pinta.css'), pintaCssMin);

  // 2. Full bundle (auto-registering): dist/pinta.js
  const mainResult = await Bun.build({
    entrypoints: [join(SRC, 'index.ts')],
    outdir: DIST,
    naming: 'pinta.js',
    target: 'browser',
    format: 'esm',
    minify: true,
    plugins: [cssTemplatePlugin],
  });
  if (!mainResult.success) {
    console.error('Main bundle failed:', mainResult.logs);
    process.exit(1);
  }

  // 2.2 Side-effect-free pure class bundle: dist/elements.js (for tree-shaking!)
  const elResult = await Bun.build({
    entrypoints: [join(SRC, 'elements.ts')],
    outdir: DIST,
    naming: 'elements.js',
    target: 'browser',
    format: 'esm',
    minify: true,
    plugins: [pureElementsPlugin],
  });
  if (!elResult.success) {
    console.error('Elements bundle failed:', elResult.logs);
    process.exit(1);
  }

  // 2.5 SSR-safe environment, PH helpers, locale packs, and tiny framework wrappers
  const envResult = await Bun.build({
    entrypoints: [join(SRC, 'core', 'environment.ts')],
    outdir: DIST,
    naming: 'environment.js',
    target: 'browser',
    format: 'esm',
    minify: true,
  });
  if (!envResult.success) {
    console.error('Bundle failed (environment.js):', envResult.logs);
    process.exit(1);
  }
  const phResult = await Bun.build({
    entrypoints: [join(SRC, 'core', 'ph.ts')],
    outdir: DIST,
    naming: 'ph.js',
    target: 'browser',
    format: 'esm',
    minify: true,
  });
  if (!phResult.success) {
    console.error('Bundle failed (ph.js):', phResult.logs);
    process.exit(1);
  }
  const initResult = await Bun.build({
    entrypoints: [join(SRC, 'core', 'theme-init.ts')],
    outdir: DIST,
    naming: 'theme-init.js',
    target: 'browser',
    format: 'iife',
    minify: true,
  });
  if (!initResult.success) {
    console.error('Bundle failed (theme-init.js):', initResult.logs);
    process.exit(1);
  }
  mkdirSync(join(DIST, 'locales'), { recursive: true });
  for (const loc of ['index', 'ceb', 'ilo', 'hil', 'war'] as const) {
    const res = await Bun.build({
      entrypoints: [join(SRC, 'locales', `${loc}.ts`)],
      outdir: join(DIST, 'locales'),
      naming: `${loc}.js`,
      target: 'browser',
      format: 'esm',
      minify: true,
      external: ['../core/environment'],
    });
    if (!res.success) {
      console.error(`Bundle failed (${loc}.js):`, res.logs);
      process.exit(1);
    }
    const locOut = join(DIST, 'locales', `${loc}.js`);
    writeFileSync(locOut, readFileSync(locOut, 'utf8').replaceAll('../core/environment', '../environment.js'));
  }
  for (const [entry, outName] of [
    [join(SRC, 'frameworks', 'react.ts'), 'react.js'],
    [join(SRC, 'frameworks', 'vue.ts'), 'vue.js'],
  ] as const) {
    const res = await Bun.build({
      entrypoints: [entry],
      outdir: DIST,
      naming: outName,
      target: 'browser',
      format: 'esm',
      minify: true,
      external: ['../index'],
    });
    if (!res.success) {
      console.error(`Bundle failed (${outName}):`, res.logs);
      process.exit(1);
    }
    const outPath = join(DIST, outName);
    writeFileSync(outPath, readFileSync(outPath, 'utf8').replaceAll('../index', './pinta.js'));
  }

  // 3. Per-component entrypoints: dist/components/pt-*.js
  const compFiles = readdirSync(join(SRC, 'components'))
    .filter((f) => f.endsWith('.ts'))
    .sort()
    .map((f) => join(SRC, 'components', f));

  const compResult = await Bun.build({
    entrypoints: compFiles,
    root: join(SRC, 'components'),
    outdir: join(DIST, 'components'),
    naming: { entry: '[name].[ext]', chunk: 'shared-[hash].[ext]' },
    splitting: true,
    target: 'browser',
    format: 'esm',
    minify: true,
    plugins: [cssTemplatePlugin],
  });
  if (!compResult.success) {
    console.error('Component bundles failed:', compResult.logs);
    process.exit(1);
  }

  // 4. TypeScript declarations + node16/nodenext .js specifier fix
  const tsc = Bun.spawnSync(['bunx', 'tsc', '--emitDeclarationOnly'], {
    cwd: ROOT,
    stdout: 'inherit',
    stderr: 'inherit',
  });
  if (tsc.exitCode !== 0) {
    console.error('TypeScript declaration emit failed.');
    process.exit(tsc.exitCode ?? 1);
  }
  const fixDts = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) fixDts(full);
      else if (entry.name.endsWith('.d.ts')) {
        const src = readFileSync(full, 'utf8');
        const fixed = src.replace(/(from\s+['"])(\.\.?\/[^'"]+?)(['"])/g, (m, pre, spec, post) =>
          spec.endsWith('.js') || spec.endsWith('.css') ? m : `${pre}${spec}.js${post}`,
        );
        if (fixed !== src) writeFileSync(full, fixed);
      }
    }
  };
  fixDts(join(DIST, 'types'));

  // 5. TypeScript AST-based Custom Elements Manifest (custom-elements.json)
  const analyzed = compFiles.map(analyzeComponentFile);
  const cemModules = analyzed.map(({ file, decls }) => ({
    kind: 'javascript-module',
    path: `dist/components/${file.replace(/\.ts$/, '.js')}`,
    declarations: decls.map((d) => ({
      kind: d.kind,
      name: d.name,
      tagName: d.tagName,
      customElement: d.customElement,
      description: d.description,
      attributes: d.attributes.map((a) => ({ name: a.name, type: a.type })),
      members: d.members,
      events: d.events,
      slots: d.slots,
      cssParts: d.cssParts,
      cssProperties: d.cssProperties,
    })),
    exports: decls.map((d) => ({ kind: 'custom-element-definition', name: d.tagName, declaration: { name: d.name } })),
  }));
  writeFileSync(
    join(ROOT, 'custom-elements.json'),
    JSON.stringify({ schemaVersion: '1.0.0', readme: 'README.md', modules: cemModules }, null, 2) + '\n',
  );

  // 6. IDE metadata (VS Code HTML Custom Data + JetBrains/Volar Web-Types) & strongly typed Framework .d.ts
  const allDecls = analyzed.flatMap((a) => a.decls);

  writeFileSync(
    join(ROOT, 'vscode.html-custom-data.json'),
    JSON.stringify(
      {
        version: 1.1,
        tags: allDecls.map((d) => ({
          name: d.tagName,
          description: d.description,
          attributes: d.attributes.map((a) => ({
            name: a.name,
            ...(a.values ? { values: a.values.map((v) => ({ name: v })) } : {}),
          })),
        })),
      },
      null,
      2,
    ) + '\n',
  );

  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as { version: string };
  writeFileSync(
    join(ROOT, 'web-types.json'),
    JSON.stringify(
      {
        $schema: 'https://raw.githubusercontent.com/JetBrains/web-types/master/schema/web-types.json',
        name: 'pinta-ui',
        version: pkg.version,
        'js-types-syntax': 'typescript',
        contributions: {
          html: {
            elements: allDecls.map((d) => ({
              name: d.tagName,
              description: d.description,
              attributes: d.attributes.map((a) => ({
                name: a.name,
                value: { type: a.type.text },
              })),
              js: {
                events: d.events.map((e) => ({ name: e.name, type: e.type.text })),
              },
              slots: d.slots.map((s) => ({ name: s.name || 'default' })),
            })),
          },
          css: {
            properties: Array.from(new Set(allDecls.flatMap((d) => d.cssProperties.map((p) => p.name))))
              .sort()
              .map((name) => ({ name })),
          },
        },
      },
      null,
      2,
    ) + '\n',
  );

  const fwTypesDir = join(DIST, 'types', 'frameworks');
  mkdirSync(fwTypesDir, { recursive: true });
  const attrPropLine = (d: CemDecl, evtPrefix: string) => {
    const attrs = d.attributes.map((a) => `'${a.name}'?: ${a.type.text}`).join('; ');
    const evts = d.events.map((e) => `'${evtPrefix}${e.name}'?: (e: ${e.type.text}) => void`).join('; ');
    const base = `children?: unknown; class?: string; className?: string; id?: string; slot?: string; style?: unknown; hidden?: boolean; lang?: string; ref?: unknown`;
    return `{ ${[base, attrs, evts].filter(Boolean).join('; ')} }`;
  };
  const jsxEntries = allDecls.map((d) => `  '${d.tagName}': ${attrPropLine(d, 'on')};`).join('\n');
  writeFileSync(
    join(fwTypesDir, 'jsx.d.ts'),
    `// Auto-generated Pinta JSX intrinsic element declarations (React 19, Preact, global JSX)\n// Note: React 19 attaches custom events from lowercase onpt-* props; React 18 uses bindPintaEvents(ref, { onPtChange }).\nexport interface PintaIntrinsicElements {\n${jsxEntries}\n}\ndeclare global {\n  namespace JSX {\n    interface IntrinsicElements extends PintaIntrinsicElements {}\n  }\n}\ndeclare module 'react' {\n  namespace JSX {\n    interface IntrinsicElements extends PintaIntrinsicElements {}\n  }\n}\n`,
  );
  const svelteEntries = allDecls.map((d) => `    '${d.tagName}': ${attrPropLine(d, 'on:')};`).join('\n');
  writeFileSync(
    join(fwTypesDir, 'svelte.d.ts'),
    `// Auto-generated Pinta Svelte intrinsic element declarations\ndeclare namespace svelteHTML {\n  interface IntrinsicElements {\n${svelteEntries}\n  }\n}\nexport {};\n`,
  );
  const solidEntries = allDecls.map((d) => `      '${d.tagName}': ${attrPropLine(d, 'on:')};`).join('\n');
  writeFileSync(
    join(fwTypesDir, 'solid.d.ts'),
    `// Auto-generated Pinta SolidJS JSX declarations\ndeclare module 'solid-js' {\n  namespace JSX {\n    interface IntrinsicElements {\n${solidEntries}\n    }\n  }\n}\nexport {};\n`,
  );

  // 7. W3C Design Tokens Community Group (tokens.dtcg.json) for Figma / Tokens Studio
  const rawTokensCss = readFileSync(join(SRC, 'tokens', 'tokens.css'), 'utf8');
  const parseCssBlock = (sel: string): Record<string, string> => {
    const idx = rawTokensCss.indexOf(sel);
    if (idx < 0) return {};
    const s = rawTokensCss.indexOf('{', idx);
    const e = rawTokensCss.indexOf('}', s);
    const out: Record<string, string> = {};
    for (const m of rawTokensCss.slice(s + 1, e).matchAll(/(--pt-[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
      out[m[1]] = m[2].trim();
    }
    return out;
  };
  const arawRaw = parseCssBlock('[data-theme="araw"]');
  const gabiRaw = parseCssBlock('[data-theme="gabi"]');
  const tirikRaw = parseCssBlock('[data-theme="tirik"]');
  const rgbaToHex8 = (v: string): string => {
    const m = v.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/i);
    if (!m) return v;
    const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
    return `#${h(Number(m[1]))}${h(Number(m[2]))}${h(Number(m[3]))}${h(Number(m[4]) * 255)}`;
  };
  const resolveVal = (v: string, map: Record<string, string>): string => {
    let cur = v;
    for (let i = 0; i < 6 && cur.startsWith('var('); i++) {
      const k = cur.slice(4, -1).split(',')[0].trim();
      cur = map[k] ?? cur;
    }
    return rgbaToHex8(cur);
  };
  const colorGroup = (map: Record<string, string>, baseMap: Record<string, string>, preserveAliases = false) => {
    const merged = { ...baseMap, ...map };
    const g: Record<string, { $value: string; $type: 'color' | 'dimension' }> = {};
    for (const [k, rawV] of Object.entries(merged)) {
      if (k.startsWith('--pt-pigment-')) continue;
      if (preserveAliases) {
        const aliasMatch = rawV.match(/^var\(--pt-pigment-([a-z0-9-]+)\)$/i);
        if (aliasMatch) {
          g[k.replace(/^--pt-/, '')] = { $value: `{pigment.${aliasMatch[1]}}`, $type: 'color' };
          continue;
        }
      }
      const val = resolveVal(rawV, merged);
      if (val.startsWith('#')) {
        g[k.replace(/^--pt-/, '')] = { $value: val, $type: 'color' };
      }
    }
    g.borderWidth = { $value: map['--pt-border-width'] ?? baseMap['--pt-border-width'] ?? '1px', $type: 'dimension' };
    return g;
  };
  const pigmentGroup: Record<string, { $value: string; $type: 'color' }> = {};
  for (const [k, v] of Object.entries(arawRaw)) {
    if (k.startsWith('--pt-pigment-') && v.startsWith('#')) {
      pigmentGroup[k.replace(/^--pt-pigment-/, '')] = { $value: v, $type: 'color' };
    }
  }
  const dtcg = {
    $description: 'Pinta (pinta-ui) W3C Design Tokens (DTCG) for Figma Variables, Tokens Studio, and Style Dictionary.',
    pigment: pigmentGroup,
    theme: {
      araw: colorGroup(arawRaw, arawRaw, true),
      gabi: colorGroup(gabiRaw, arawRaw, false),
      tirik: colorGroup(tirikRaw, arawRaw, false),
    },
    typography: {
      fontFamily: {
        sans: { $value: arawRaw['--pt-font-sans'] ?? 'system-ui, sans-serif', $type: 'fontFamily' },
        display: { $value: arawRaw['--pt-font-display'] ?? 'Georgia, serif', $type: 'fontFamily' },
        mono: { $value: arawRaw['--pt-font-mono'] ?? 'ui-monospace, monospace', $type: 'fontFamily' },
      },
      measure: { $value: arawRaw['--pt-measure'] ?? '65ch', $type: 'dimension', $extensions: { 'com.pinta.unit': 'ch' } },
      leadingBody: { $value: Number(arawRaw['--pt-leading-body'] ?? 1.6), $type: 'number' },
      trackingGabi: { $value: gabiRaw['--pt-tracking-body'] ?? '0.012em', $type: 'dimension' },
      scale: {
        xs: { $value: arawRaw['--pt-text-xs'] ?? '0.75rem', $type: 'dimension' },
        sm: { $value: arawRaw['--pt-text-sm'] ?? '0.875rem', $type: 'dimension' },
        base: { $value: arawRaw['--pt-text-base'] ?? '1rem', $type: 'dimension' },
        lg: { $value: arawRaw['--pt-text-lg'] ?? '1.125rem', $type: 'dimension' },
        xl: { $value: arawRaw['--pt-text-xl'] ?? '1.375rem', $type: 'dimension' },
        '2xl': { $value: '2rem', $type: 'dimension' },
        '3xl': { $value: '2.75rem', $type: 'dimension' },
      },
    },
    touchMin: { $value: arawRaw['--pt-touch-min'] ?? '44px', $type: 'dimension' },
    spacing: Object.fromEntries(
      Object.entries(arawRaw)
        .filter(([k]) => k.startsWith('--pt-space-'))
        .map(([k, v]) => [k.replace('--pt-space-', ''), { $value: v, $type: 'dimension' }]),
    ),
    radius: Object.fromEntries(
      Object.entries(arawRaw)
        .filter(([k]) => k.startsWith('--pt-radius-'))
        .map(([k, v]) => [k.replace('--pt-radius-', ''), { $value: v, $type: 'dimension' }]),
    ),
  };
  writeFileSync(join(ROOT, 'tokens.dtcg.json'), JSON.stringify(dtcg, null, 2) + '\n');

  console.log(
    `Built Pinta dist/: pinta.js, elements.js, environment.js, ph.js, locales/*, react.js, vue.js, pinta.css, tokens.css, ${compFiles.length} component modules, dist/types, custom-elements.json, vscode.html-custom-data.json, web-types.json, and tokens.dtcg.json.`,
  );
}

run();
