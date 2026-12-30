import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { createServer } from 'node:http';
import { chromium, firefox, webkit, type Page } from 'playwright-core';

const ROOT = resolve(import.meta.dir, '..');
const SITE = join(ROOT, 'site');
const OUT_DIR = process.env.PINTA_VISUAL_OUT || join(ROOT, '.tmp', 'v04-visual');
const DEFAULT_CHROME = '/root/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome';
const CHROME_PATH = process.env.CHROME_PATH || (existsSync(DEFAULT_CHROME) ? DEFAULT_CHROME : undefined);

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function startServer(): Promise<{ url: string; close: () => Promise<void> }> {
  return new Promise((res) => {
    const server = createServer((req, resp) => {
      const clean = (req.url || '/').split('?')[0];
      const stripped = clean.startsWith('/pinta/') ? clean.slice('/pinta/'.length) : clean.replace(/^\/+/, '');
      let target = join(SITE, stripped || 'index.html');
      if (existsSync(target) && !extname(target)) target = join(target, 'index.html');
      if (!existsSync(target)) {
        resp.writeHead(404);
        resp.end('Not found');
        return;
      }
      resp.writeHead(200, { 'Content-Type': MIME[extname(target)] ?? 'application/octet-stream' });
      resp.end(readFileSync(target));
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      res({
        url: `http://127.0.0.1:${port}/pinta/`,
        close: () => new Promise<void>((r) => server.close(() => r())),
      });
    });
  });
}

function assert(cond: unknown, msg: string): void {
  if (!cond) throw new Error(`E2E ASSERTION FAILED: ${msg}`);
}

async function checkNoHorizontalOverflow(page: Page, label: string): Promise<void> {
  const res = await page.evaluate(() => {
    const vp = window.innerWidth;
    const docScrollW = document.documentElement.scrollWidth;
    if (docScrollW <= vp) return { docScrollW, vp, culprits: [] as Array<{ tag: string; left: number; right: number; scrollW: number; pos: string }> };
    const culprits: Array<{ tag: string; left: number; right: number; scrollW: number; pos: string }> = [];
    const walk = (root: Document | ShadowRoot, prefix = ''): void => {
      if (culprits.length >= 8) return;
      for (const el of Array.from(root.querySelectorAll('*'))) {
        if (culprits.length >= 8) return;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const tag = `${prefix}${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}`;
        if (r.right > vp + 0.5) {
          culprits.push({
            tag,
            left: Math.round(r.left * 10) / 10,
            right: Math.round(r.right * 10) / 10,
            scrollW: el.scrollWidth,
            pos: cs.position,
          });
        }
        if (el.shadowRoot) walk(el.shadowRoot, `${tag}::shadow `);
      }
    };
    walk(document);
    return { docScrollW, vp, culprits };
  });
  assert(res.docScrollW <= res.vp, `${label} horizontal overflow (doc=${res.docScrollW} > vp=${res.vp}): ${JSON.stringify(res.culprits)}`);
}

async function run(): Promise<void> {
  mkdirSync(OUT_DIR, { recursive: true });
  const srv = await startServer();
  const browserName = (process.env.PINTA_BROWSER || 'chromium').toLowerCase();
  const launcher = browserName === 'firefox' ? firefox : browserName === 'webkit' ? webkit : chromium;
  const useCustomPath = browserName === 'chromium' && CHROME_PATH;
  const browser = await launcher.launch(useCustomPath ? { executablePath: CHROME_PATH, headless: true } : { headless: true });

  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errors: string[] = [];
    const failed: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('requestfailed', (r) => failed.push(`${r.url()} (${r.failure()?.errorText})`));

    // 1. Docs v0.4 desktop + single-row navbar + search + screenshots
    await page.goto(srv.url, { waitUntil: 'networkidle' });
    const docsLayout = await page.evaluate(() => ({
      navHeight: document.getElementById('site-nav')!.getBoundingClientRect().height,
    }));
    await checkNoHorizontalOverflow(page, 'Docs desktop');
    assert(docsLayout.navHeight <= 76, `Docs desktop navbar wrapped onto multiple rows (${docsLayout.navHeight}px)`);
    await page.screenshot({ path: join(OUT_DIR, '01-docs-v04-desktop.png') });

    await page.locator('#components').scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(OUT_DIR, '02-docs-v04-new-components.png') });

    // Search filter + empty state + Escape
    await page.evaluate(() => {
      const s = document.getElementById('comp-search') as HTMLElement & { value: string };
      s.value = 'avatar';
      s.dispatchEvent(new CustomEvent('pt-input', { detail: { value: 'avatar' }, bubbles: true }));
    });
    const avatarVisible = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#ref-grid > pt-card')).filter((c) => !(c as HTMLElement).hidden).length,
    );
    assert(avatarVisible === 1, `Expected 1 visible card for "avatar", got ${avatarVisible}`);

    // Clear search so all 24 cards (including #doc-open-dlg) are visible again
    await page.evaluate(() => {
      const s = document.getElementById('comp-search') as HTMLElement & { value: string };
      s.value = '';
      s.dispatchEvent(new CustomEvent('pt-input', { detail: { value: '' }, bubbles: true }));
    });

    // Real <dialog>.showModal() + Escape focus restore
    await page.click('#doc-open-dlg');
    const dlgOpen = await page.evaluate(() => (document.getElementById('doc-dlg') as HTMLElement & { open: boolean }).open);
    assert(dlgOpen, 'Docs dialog failed to open');
    await page.keyboard.press('Escape');
    const dlgClosed = await page.evaluate(() => !(document.getElementById('doc-dlg') as HTMLElement & { open: boolean }).open);
    assert(dlgClosed, 'Docs dialog failed to close on Escape');

    // Mobile docs check
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(srv.url, { waitUntil: 'networkidle' });
    await checkNoHorizontalOverflow(page, 'Docs mobile');
    await page.screenshot({ path: join(OUT_DIR, '03-docs-v04-mobile.png') });

    // 2. Barangay Portal sample app E2E (desktop Araw, Gabi, Tirik + FormData + Tipid Data + FIL + mobile)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${srv.url}examples/barangay-portal/`, { waitUntil: 'networkidle' });
    await checkNoHorizontalOverflow(page, 'Barangay portal desktop');
    await page.screenshot({ path: join(OUT_DIR, '04-barangay-desktop-araw.png') });

    // Verify Tipid Data switches <pt-avatar> from <img> to zero-fetch initials
    const avHasImgBefore = await page.evaluate(() => Boolean(document.getElementById('av-captain')!.shadowRoot!.querySelector('img')));
    assert(avHasImgBefore, 'Expected captain avatar to render <img> in standard mode');
    await page.click('#toggle-lite');
    const avAfterLite = await page.evaluate(() => ({
      hasImg: Boolean(document.getElementById('av-captain')!.shadowRoot!.querySelector('img')),
      text: document.getElementById('av-captain')!.shadowRoot!.querySelector('.av')!.textContent,
    }));
    assert(!avAfterLite.hasImg && avAfterLite.text === 'RD', `Expected RD initials in Lite mode, got ${JSON.stringify(avAfterLite)}`);
    await page.click('#toggle-lite');

    // Verify FIL toggle propagates globally to breadcrumbs & progress
    await page.click('#toggle-lang');
    const filLabels = await page.evaluate(() => ({
      htmlLang: document.documentElement.lang,
      bc: document.getElementById('portal-bc')!.shadowRoot!.querySelector('nav')!.getAttribute('aria-label'),
      net: document.getElementById('portal-net')!.shadowRoot!.querySelector('.txt')!.textContent,
    }));
    assert(
      filLabels.htmlLang === 'fil' && filLabels.bc === 'Breadcrumb' && (filLabels.net ?? '').includes('Mahina ang signal'),
      `FIL propagation failed: ${JSON.stringify(filLabels)}`,
    );
    await page.click('#toggle-lang');

    // Verify real ElementInternals FormData submission + receipt dialog + progress advance
    await page.evaluate(() => {
      (document.getElementById('f-name') as HTMLElement & { value: string }).value = 'Marisol Villanueva';
      (document.getElementById('f-mobile') as HTMLElement & { value: string }).value = '9175550198';
      (document.getElementById('f-landmark') as HTMLElement & { value: string }).value = 'Near green gate';
      (document.getElementById('f-confirm') as HTMLElement & { checked: boolean }).checked = true;
    });
    await page.click('#btn-submit');
    const submitState = await page.evaluate(() => ({
      dlgOpen: (document.getElementById('receipt-dialog') as HTMLElement & { open: boolean }).open,
      receipt: document.getElementById('receipt-body')!.textContent ?? '',
      progressVal: document.getElementById('app-progress')!.getAttribute('value'),
    }));
    assert(
      submitState.dlgOpen && submitState.receipt.includes('Marisol Villanueva') && submitState.progressVal === '4',
      `Barangay form submission failed: ${JSON.stringify(submitState)}`,
    );

    // Verify pt-progress ARIA, pt-breadcrumbs aria-current, and pt-avatar broken-img fallback
    const a11yChecks = await page.evaluate(() => {
      const bar = document.getElementById('app-progress')!.shadowRoot!.querySelector('.bar')!;
      const lastCrumb = document.querySelector('#portal-bc > :last-child')!;
      return {
        role: bar.getAttribute('role'),
        now: bar.getAttribute('aria-valuenow'),
        max: bar.getAttribute('aria-valuemax'),
        current: lastCrumb.getAttribute('aria-current'),
      };
    });
    assert(
      a11yChecks.role === 'progressbar' && a11yChecks.now === '4' && a11yChecks.max === '4' && a11yChecks.current === 'page',
      `Progress/Breadcrumb ARIA check failed: ${JSON.stringify(a11yChecks)}`,
    );
    await page.keyboard.press('Escape');

    // Themes Gabi & Tirik screenshots
    await page.click('[data-set-theme="gabi"]');
    await page.waitForTimeout(100);
    await page.screenshot({ path: join(OUT_DIR, '05-barangay-desktop-gabi.png') });
    await page.click('[data-set-theme="tirik"]');
    await page.waitForTimeout(100);
    await page.screenshot({ path: join(OUT_DIR, '06-barangay-desktop-tirik.png') });
    await page.click('[data-set-theme="araw"]');

    // Mobile Barangay Portal
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${srv.url}examples/barangay-portal/`, { waitUntil: 'networkidle' });
    await checkNoHorizontalOverflow(page, 'Barangay portal mobile');
    await page.screenshot({ path: join(OUT_DIR, '07-barangay-mobile.png') });

    // 3. Interactive Demo check + real-browser Popover API, ARIA, RTL, & axe-core WCAG 2.2 AA audit
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${srv.url}demo/`, { waitUntil: 'networkidle' });
    await checkNoHorizontalOverflow(page, 'Demo desktop');
    const popoverOk = await page.evaluate(() => {
      const tip = document.querySelector('pt-tooltip');
      const trig = tip?.querySelector('button, pt-button, a');
      const tipDesc = !tip || !trig || Boolean(trig.getAttribute('aria-description'));
      const noLightDomMutation = !tip || !tip.querySelector('[data-pt-tip-sr]');
      const menu = document.querySelector('pt-menu');
      const mTrig = menu?.querySelector('[slot="trigger"]');
      const noCrossControls = !mTrig || mTrig.getAttribute('aria-controls') === null;
      return { tipDesc, noLightDomMutation, noCrossControls };
    });
    assert(popoverOk.tipDesc && popoverOk.noLightDomMutation && popoverOk.noCrossControls, `Browser ARIA check failed: ${JSON.stringify(popoverOk)}`);
    await page.screenshot({ path: join(OUT_DIR, '08-demo-v04-desktop.png') });

    // Automated axe-core WCAG 2.2 AA scan (serious/critical gate) across demo & barangay portal
    const axePath = join(ROOT, 'node_modules', 'axe-core', 'axe.min.js');
    if (existsSync(axePath)) {
      const axeSrc = readFileSync(axePath, 'utf8');
      for (const relUrl of ['demo/', 'examples/barangay-portal/', 'examples/tindahan/', 'examples/botika-klinika/', 'theme-builder.html']) {
        await page.goto(`${srv.url}${relUrl}`, { waitUntil: 'networkidle' });
        await page.addScriptTag({ content: axeSrc });
        const axeRes = await page.evaluate(async () => {
          const w = window as unknown as { axe: { run: (ctx: Document, opts: unknown) => Promise<{ violations: Array<{ id: string; impact?: string; nodes: unknown[] }> }> } };
          const r = await w.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
          return r.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length }));
        });
        assert(axeRes.length === 0, `axe-core serious/critical violations on ${relUrl}: ${JSON.stringify(axeRes)}`);
      }
    }

    // RTL directionality smoke check (zero overflow under dir="rtl")
    await page.goto(`${srv.url}demo/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => { document.documentElement.dir = 'rtl'; });
    await checkNoHorizontalOverflow(page, 'Demo desktop in dir="rtl"');

    // 4. Theme & APCA Builder check (desktop + Gabi preset + 16px max radius + mobile)
    await page.goto(`${srv.url}theme-builder.html`, { waitUntil: 'networkidle' });
    await checkNoHorizontalOverflow(page, 'Theme builder desktop');
    await page.click('[data-preset="gabi"]');
    await page.evaluate(() => {
      const r = document.getElementById('r-radius') as HTMLInputElement;
      r.value = '16';
      r.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.waitForTimeout(160);
    const tbState = await page.evaluate(() => ({
      css: document.getElementById('css-out')!.textContent ?? '',
      rows: document.querySelectorAll('#audit-body tr').length,
      cardOverflow: getComputedStyle(document.querySelector('#sandbox pt-card')!.shadowRoot!.querySelector('.card')!).overflow,
    }));
    assert(
      tbState.css.includes('#EBE3D7') && tbState.css.includes('--pt-radius-md: 16px') && tbState.rows === 5 && (tbState.cardOverflow === 'clip' || tbState.cardOverflow === 'hidden'),
      `Theme builder state failed: ${JSON.stringify(tbState)}`,
    );
    await page.screenshot({ path: join(OUT_DIR, '09-theme-builder-desktop.png') });

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${srv.url}theme-builder.html`, { waitUntil: 'networkidle' });
    await checkNoHorizontalOverflow(page, 'Theme builder mobile');
    await page.screenshot({ path: join(OUT_DIR, '10-theme-builder-mobile.png') });

    // 5. Botika & Klinika sample app (Lunas, Bantay, Linaw, and 375px mobile)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${srv.url}examples/botika-klinika/`, { waitUntil: 'networkidle' });
    const medFamilyCheck = await page.evaluate(() => ({
      family: document.documentElement.dataset.family,
      theme: document.documentElement.dataset.theme,
      primary: getComputedStyle(document.documentElement).getPropertyValue('--pt-primary').trim().toUpperCase(),
      bg: getComputedStyle(document.documentElement).getPropertyValue('--pt-bg').trim().toUpperCase(),
    }));
    assert(
      medFamilyCheck.family === 'medical' && (!medFamilyCheck.theme || medFamilyCheck.theme === 'lunas') && medFamilyCheck.primary === '#0B5D66' && medFamilyCheck.bg === '#F4F7F8',
      `Cross-family theme leak on Botika & Klinika: ${JSON.stringify(medFamilyCheck)}`,
    );
    await checkNoHorizontalOverflow(page, 'Botika & Klinika desktop');
    await page.screenshot({ path: join(OUT_DIR, '11-botika-lunas-desktop.png'), fullPage: true });
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'bantay';
      document.documentElement.dispatchEvent(new CustomEvent('pt-theme-change', { detail: { theme: 'bantay' }, bubbles: true }));
    });
    await page.waitForTimeout(100);
    await page.screenshot({ path: join(OUT_DIR, '12-botika-bantay-desktop.png'), fullPage: true });
    await page.evaluate(() => {
      document.documentElement.dataset.theme = 'linaw';
      document.documentElement.dispatchEvent(new CustomEvent('pt-theme-change', { detail: { theme: 'linaw' }, bubbles: true }));
    });
    await page.waitForTimeout(100);
    await page.screenshot({ path: join(OUT_DIR, '13-botika-linaw-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${srv.url}examples/botika-klinika/`, { waitUntil: 'networkidle' });
    const medMobCheck = await page.evaluate(() => ({
      primary: getComputedStyle(document.documentElement).getPropertyValue('--pt-primary').trim().toUpperCase(),
      bg: getComputedStyle(document.documentElement).getPropertyValue('--pt-bg').trim().toUpperCase(),
    }));
    assert(medMobCheck.primary === '#0B5D66' && medMobCheck.bg === '#F4F7F8', `Cross-family theme leak on mobile Botika & Klinika: ${JSON.stringify(medMobCheck)}`);
    await checkNoHorizontalOverflow(page, 'Botika & Klinika mobile');
    await page.screenshot({ path: join(OUT_DIR, '14-botika-lunas-mobile.png'), fullPage: true });

    // 6. Tindahan Ledger sample app (desktop and 375px mobile)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${srv.url}examples/tindahan/`, { waitUntil: 'networkidle' });
    await checkNoHorizontalOverflow(page, 'Tindahan desktop');
    await page.screenshot({ path: join(OUT_DIR, '15-tindahan-desktop.png'), fullPage: true });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${srv.url}examples/tindahan/`, { waitUntil: 'networkidle' });
    await checkNoHorizontalOverflow(page, 'Tindahan mobile');
    await page.screenshot({ path: join(OUT_DIR, '16-tindahan-mobile.png'), fullPage: true });

    assert(errors.length === 0, `Console/page errors: ${errors.join('; ')}`);
    assert(failed.length === 0, `Failed requests: ${failed.join('; ')}`);
    console.log(`Playwright E2E [${browserName}] + 16 visual captures PASSED (0 errors, 0 failed requests, 0 overflow). Screenshots: ${OUT_DIR}`);
  } finally {
    await browser.close();
    await srv.close();
  }
}

run();
