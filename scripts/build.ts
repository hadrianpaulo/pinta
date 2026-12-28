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

  // 2.5 SSR-safe environment entrypoint: dist/environment.js
  const envResult = await Bun.build({
    entrypoints: [join(SRC, 'core', 'environment.ts')],
    outdir: DIST,
    naming: 'environment.js',
    target: 'browser',
    format: 'esm',
    minify: true,
  });
  if (!envResult.success) {
    console.error('Environment bundle failed:', envResult.logs);
    process.exit(1);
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

  console.log(`Built Pinta dist/: pinta.js, environment.js, pinta.css, tokens.css, ${compFiles.length} component modules, dist/types, and custom-elements.json.`);
}

run();
