import { readdirSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const SRC = join(ROOT, 'src');
const DIST = join(ROOT, 'dist');

/** Lightweight safe CSS minifier (preserves strings/data URIs). */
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

/** Bun build plugin that minifies CSS-tagged template literals inside JS/TS sources. */
const cssTemplatePlugin = {
  name: 'pinta-css-template-minify',
  setup(build: { onLoad: (opts: { filter: RegExp }, cb: (args: { path: string }) => { contents: string; loader: 'ts' }) => void }) {
    build.onLoad({ filter: /\/src\/.*\.ts$/ }, (args) => {
      const source = readFileSync(args.path, 'utf8');
      if (!source.includes('/*css*/')) {
        return { contents: source, loader: 'ts' };
      }
      const transformed = source.replace(/\/\*css\*\/\s*`([\s\S]*?)`/g, (_, css: string) => {
        const min = minifyCss(css).replace(
          /var\((--pt-(?:space-\d+|radius-(?:sm|md|lg|pill)|text-(?:xs|sm|base|lg|xl)|touch-min|border-width|focus-width|focus-offset|dur-fast)),[^)]+\)/g,
          'var($1)',
        );
        return `\`${min.replace(/\\/g, '\\\\').replace(/`/g, '\\`')}\``;
      });
      return { contents: transformed, loader: 'ts' };
    });
  },
};

function inlineCssImports(filePath: string): string {
  const raw = readFileSync(filePath, 'utf8');
  return raw.replace(/@import\s+["']([^"']+)["'];/g, (_, target: string) => {
    const resolved = resolve(filePath, '..', target);
    return inlineCssImports(resolved);
  });
}

async function run(): Promise<void> {
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(join(DIST, 'components'), { recursive: true });

  // 1. Minify CSS outputs (inline @import so dist/pinta.css is a single request!)
  const tokensMin = minifyCss(readFileSync(join(SRC, 'tokens', 'tokens.css'), 'utf8'));
  writeFileSync(join(DIST, 'tokens.css'), tokensMin);

  const pintaCssMin = minifyCss(inlineCssImports(join(SRC, 'tokens', 'pinta.css')));
  writeFileSync(join(DIST, 'pinta.css'), pintaCssMin);

  // 2. Full bundle: dist/pinta.js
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

  // 2.5 SSR-safe environment + tiny framework wrappers (share ./pinta.js instead of duplicating 148 KB)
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

  // 5. Custom Elements Manifest (custom-elements.json) for IDE & framework tooling
  const cemModules = compFiles.sort().map((filePath) => {
    const file = filePath.split('/').pop()!;
    const src = readFileSync(filePath, 'utf8');
    const decls: Array<Record<string, unknown>> = [];
    const defMatches = Array.from(src.matchAll(/defineComponent\(\s*['"](pt-[a-z0-9-]+)['"]\s*,\s*([A-Za-z0-9_]+)\s*\)/g));
    for (const [, tagName, className] of defMatches) {
      const startRe = new RegExp(`export\\s+class\\s+${className}\\b`);
      const startMatch = startRe.exec(src);
      let scope = src;
      if (startMatch) {
        const rest = src.slice(startMatch.index);
        const nextClass = rest.slice(1).search(/\nexport\s+class\s+|\ndefineComponent\(/);
        scope = nextClass > 0 ? rest.slice(0, nextClass + 1) : rest;
      }
      const attrs = Array.from(
        new Set(
          Array.from(scope.matchAll(/observedAttributes\s*=\s*\[([\s\S]*?)\]/g))
            .flatMap((m) => Array.from(m[1].matchAll(/['"]([a-z0-9-]+)['"]/g)).map((a) => a[1])),
        ),
      );
      const events = Array.from(new Set(Array.from(scope.matchAll(/this\.emit\(\s*['"](pt-[a-z0-9-]+)['"]/g)).map((m) => m[1])));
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
        attributes: attrs.map((name) => ({ name })),
        events: events.map((name) => ({ name, type: { text: 'CustomEvent' } })),
        slots: slots.map((name) => ({ name })),
        cssParts: parts.map((name) => ({ name })),
      });
    }
    return {
      kind: 'javascript-module',
      path: `dist/components/${file.replace(/\.ts$/, '.js')}`,
      declarations: decls,
      exports: decls.map((d) => ({ kind: 'custom-element-definition', name: d.tagName, declaration: { name: d.name } })),
    };
  });
  writeFileSync(
    join(ROOT, 'custom-elements.json'),
    JSON.stringify({ schemaVersion: '1.0.0', readme: 'README.md', modules: cemModules }, null, 2) + '\n',
  );

  // 6. IDE metadata (VS Code HTML Custom Data + JetBrains/Volar Web-Types) & Framework JSX/Svelte/Solid/Vue .d.ts
  const allDecls = cemModules.flatMap((m) =>
    m.declarations as Array<{
      name: string;
      tagName: string;
      attributes: Array<{ name: string }>;
      events: Array<{ name: string }>;
      slots: Array<{ name: string }>;
      cssParts: Array<{ name: string }>;
    }>,
  );

  writeFileSync(
    join(ROOT, 'vscode.html-custom-data.json'),
    JSON.stringify(
      {
        version: 1.1,
        tags: allDecls.map((d) => ({
          name: d.tagName,
          description: `Pinta ${d.name} custom element (<${d.tagName}>).`,
          attributes: d.attributes.map((a) => ({ name: a.name })),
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
        name: '@pinta/ui',
        version: pkg.version,
        'js-types-syntax': 'typescript',
        contributions: {
          html: {
            elements: allDecls.map((d) => ({
              name: d.tagName,
              description: `Pinta ${d.name} custom element.`,
              attributes: d.attributes.map((a) => ({ name: a.name })),
              js: { events: d.events.map((e) => ({ name: e.name })) },
              slots: d.slots.map((s) => ({ name: s.name || 'default' })),
            })),
          },
        },
      },
      null,
      2,
    ) + '\n',
  );

  const fwTypesDir = join(DIST, 'types', 'frameworks');
  mkdirSync(fwTypesDir, { recursive: true });
  const attrPropLine = (d: (typeof allDecls)[number], evtPrefix: string) => {
    const attrs = d.attributes.map((a) => `'${a.name}'?: string | boolean | number`).join('; ');
    const evts = d.events.map((e) => `'${evtPrefix}${e.name}'?: (e: CustomEvent) => void`).join('; ');
    const base = `children?: unknown; class?: string; className?: string; id?: string; slot?: string; style?: unknown; hidden?: boolean; lang?: string; ref?: unknown`;
    return `{ ${[base, attrs, evts].filter(Boolean).join('; ')} }`;
  };
  const jsxEntries = allDecls.map((d) => `  '${d.tagName}': ${attrPropLine(d, 'on')};`).join('\n');
  writeFileSync(
    join(fwTypesDir, 'jsx.d.ts'),
    `// Auto-generated Pinta JSX intrinsic element declarations (React 19, Preact, global JSX)\nexport interface PintaIntrinsicElements {\n${jsxEntries}\n}\ndeclare global {\n  namespace JSX {\n    interface IntrinsicElements extends PintaIntrinsicElements {}\n  }\n}\ndeclare module 'react' {\n  namespace JSX {\n    interface IntrinsicElements extends PintaIntrinsicElements {}\n  }\n}\n`,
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
  const resolveVal = (map: Record<string, string>, v: string): string => {
    let cur = v;
    for (let i = 0; i < 6 && cur.startsWith('var('); i += 1) {
      const k = cur.slice(4, -1).split(',')[0].trim();
      cur = map[k] ?? arawRaw[k] ?? cur;
    }
    return cur;
  };
  const rgbaToHex = (v: string): string => {
    const m = v.match(/^rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)$/i);
    if (!m) return v;
    const hex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
    return `#${hex(Number(m[1]))}${hex(Number(m[2]))}${hex(Number(m[3]))}${hex(Number(m[4]) * 255)}`;
  };
  const toColorGroup = (map: Record<string, string>, mode: 'pigments' | 'semantic') => {
    const g: Record<string, { $value: string; $type: string }> = {};
    for (const [k, v] of Object.entries(map)) {
      const isPig = k.startsWith('--pt-pigment-');
      if (mode === 'pigments' && !isPig) continue;
      if (mode === 'semantic' && isPig) continue;
      const val = resolveVal(map, v);
      if (val.startsWith('#') || val.startsWith('rgba(')) {
        const key = mode === 'pigments' ? k.replace(/^--pt-pigment-/, '') : k.replace(/^--pt-/, '');
        g[key] = { $value: rgbaToHex(val), $type: 'color' };
      }
    }
    return g;
  };
  const toDimGroup = (prefix: string, type = 'dimension') => {
    const g: Record<string, { $value: string; $type: string }> = {};
    for (const [k, v] of Object.entries(arawRaw)) {
      if (!k.startsWith(prefix)) continue;
      const clean = v.startsWith('clamp(') ? (v.split(',').pop()?.replace(')', '').trim() ?? v) : v;
      g[k.replace(prefix, '')] = { $value: clean, $type: type };
    }
    return g;
  };
  writeFileSync(
    join(ROOT, 'tokens.dtcg.json'),
    JSON.stringify(
      {
        $description: 'Pinta (@pinta/ui) W3C Design Tokens for Figma and Tokens Studio.',
        pigment: toColorGroup(arawRaw, 'pigments'),
        theme: {
          araw: toColorGroup(arawRaw, 'semantic'),
          gabi: toColorGroup(gabiRaw, 'semantic'),
          tirik: toColorGroup(tirikRaw, 'semantic'),
        },
        space: toDimGroup('--pt-space-'),
        radius: toDimGroup('--pt-radius-'),
        typography: {
          size: toDimGroup('--pt-text-'),
          leadingBody: { $value: Number(arawRaw['--pt-leading-body'] ?? 1.6), $type: 'number' },
          trackingLight: { $value: '0rem', $type: 'dimension' },
          trackingDark: { $value: '0.012rem', $type: 'dimension' },
          $extensions: { pinta: { measure: arawRaw['--pt-measure'] ?? '65ch' } },
        },
        motion: toDimGroup('--pt-dur-', 'duration'),
      },
      null,
      2,
    ) + '\n',
  );

  console.log(`Built Pinta dist/: pinta.js, environment.js, react.js, vue.js, pinta.css, tokens.css, ${compFiles.length} component modules, dist/types, custom-elements.json, vscode.html-custom-data.json, web-types.json, and tokens.dtcg.json.`);
}

run();
