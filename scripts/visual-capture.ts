import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = resolve(import.meta.dir, '..');
const OUT_DIR = process.argv[2]
  ? resolve(process.argv[2])
  : '/root/.gemini/antigravity-cli/brain/2f8f404a-ed77-4f66-9431-e5e66ee4115c/scratch/visual-pass-1';
const CHROME_PATH = '/root/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
};

function startServer() {
  return Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(req: Request) {
      const url = new URL(req.url);
      let rel = decodeURIComponent(url.pathname);
      if (rel === '/') rel = '/demo/index.html';
      const safe = normalize(rel).replace(/^(\.\.(\/|\\|$))+/, '');
      const full = join(ROOT, safe);
      if (!full.startsWith(ROOT) || !existsSync(full)) {
        return new Response('Not Found', { status: 404 });
      }
      const type = MIME[extname(full)] ?? 'application/octet-stream';
      return new Response(readFileSync(full), { headers: { 'content-type': type } });
    },
  });
}

async function run(): Promise<void> {
  mkdirSync(OUT_DIR, { recursive: true });
  const server = startServer();
  const baseUrl = `http://127.0.0.1:${server.port}/demo/index.html`;

  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const errors: string[] = [];
  const failedRequests: string[] = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('requestfailed', (req) => failedRequests.push(`requestfailed: ${req.url()} (${req.failure()?.errorText})`));
    page.on('response', (res) => {
      if (res.status() >= 400) failedRequests.push(`HTTP ${res.status()}: ${res.url()}`);
    });

    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForTimeout(150);

    // 1. Desktop araw hero
    await page.screenshot({ path: join(OUT_DIR, '01-desktop-araw-hero.png'), fullPage: false });

    // 2. Desktop araw padala validation errors + toast
    await page.locator('#padala').scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);
    await page.locator('#submit-btn').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '02-desktop-araw-padala-errors.png'), fullPage: false });

    // Desktop measurements (overflow + touch targets)
    const desktopMetrics = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      const scrollWidth = document.documentElement.scrollWidth;
      const innerWidth = window.innerWidth;
      const smallTargets: Array<{ tag: string; text: string; h: number; w: number }> = [];
      const check = (el: Element, label: string) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        if (r.height < 43.5) {
          smallTargets.push({ tag: label, text: (el.textContent ?? '').trim().slice(0, 24), h: +r.height.toFixed(1), w: +r.width.toFixed(1) });
        }
      };
      document.querySelectorAll('pt-button, pt-tab, pt-switch, pt-select, pt-checkbox, pt-radio').forEach((el) => {
        const inner =
          el.tagName === 'PT-SELECT'
            ? el.shadowRoot?.querySelector('select')
            : el.shadowRoot?.querySelector('button, a, select, label, .tab, .row');
        check(inner ?? el, el.tagName.toLowerCase());
      });
      document.querySelectorAll('pt-accordion-item, pt-pagination, pt-navbar').forEach((el) => {
        el.shadowRoot?.querySelectorAll('button').forEach((b) => check(b, `${el.tagName.toLowerCase()} button`));
      });
      document.querySelectorAll('pt-network-banner').forEach((el) => {
        el.shadowRoot?.querySelectorAll('button').forEach((b) => check(b, 'pt-network-banner button'));
      });
      return { overflow, scrollWidth, innerWidth, smallTargets };
    });

    // 3. Reload clean, scroll catalog, load 2nd & 3rd pt-media (leave 1st deferred)
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForTimeout(150);
    await page.locator('#catalog').scrollIntoViewIfNeeded();
    await page.waitForTimeout(100);
    const mediaCards = page.locator('#catalog pt-media');
    await mediaCards.nth(1).locator('button.load').click();
    await mediaCards.nth(2).locator('button.load').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '03-desktop-araw-catalog.png'), fullPage: false });

    // 4. Desktop gabi full page + Filipino slow banner
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('[data-set-theme="gabi"]').click();
    await page.locator('[data-set-net="slow"]').click();
    await page.locator('[data-set-lang="fil"]').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '04-desktop-gabi-full.png'), fullPage: true });

    // 5. Desktop tirik AAA full page
    await page.locator('[data-set-theme="tirik"]').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '05-desktop-tirik-aaa.png'), fullPage: true });

    // 6. Reset to araw/online/en while on desktop, then switch to mobile 375x812
    await page.locator('[data-set-theme="araw"]').click();
    await page.locator('[data-set-net="online"]').click();
    await page.locator('[data-set-lang="en"]').click();
    await page.setViewportSize({ width: 375, height: 812 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '06-mobile-375-araw.png'), fullPage: true });

    const mobileOverflow = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));

    // 7. Mobile 375x812 lite mode (toggle via mobile menu!) + bottom-sheet dialog
    await page.locator('#site-nav button.toggle').click();
    await page.locator('#toggle-lite').click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    const liteStyles = await page.evaluate(() => {
      const rootStyle = getComputedStyle(document.documentElement);
      const durFast = rootStyle.getPropertyValue('--pt-dur-fast').trim();
      const weaveLine = document.querySelector('pt-weave-divider')?.shadowRoot?.querySelector('.line');
      const weaveHeight = weaveLine ? getComputedStyle(weaveLine).height : null;
      const weaveMask = weaveLine ? getComputedStyle(weaveLine).maskImage : null;
      const skelB = document.querySelector('pt-skeleton')?.shadowRoot?.querySelector('.b');
      const skelAnim = skelB ? getComputedStyle(skelB).animationName : null;
      return {
        dataPower: document.documentElement.dataset.power ?? null,
        durFast,
        weaveHeight,
        weaveMask,
        skelAnim,
      };
    });

    await page.locator('[data-open-item="Inabel Table Runner"]').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '07-mobile-375-dialog-lite.png'), fullPage: false });

    // 8. Desktop araw ledger (table + pagination + new form controls)
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.locator('#toggle-lite').click();
    await page.locator('#ledger').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '08-desktop-araw-ledger.png'), fullPage: false });

    // 9. Desktop araw drawer open over ledger
    await page.locator('#open-drawer-btn').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '09-desktop-araw-drawer.png'), fullPage: false });

    // 10. Mobile 375x812 expanded navbar + scrollable ledger
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('#site-nav button.toggle').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '10-mobile-375-ledger-nav.png'), fullPage: false });

    // 11. Mobile 375x812 scrollable ledger table + pagination
    await page.keyboard.press('Escape');
    await page.locator('#ledger').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '11-mobile-375-ledger-table.png'), fullPage: false });

    const report = {
      outDir: OUT_DIR,
      screenshots: [
        '01-desktop-araw-hero.png',
        '02-desktop-araw-padala-errors.png',
        '03-desktop-araw-catalog.png',
        '04-desktop-gabi-full.png',
        '05-desktop-tirik-aaa.png',
        '06-mobile-375-araw.png',
        '07-mobile-375-dialog-lite.png',
        '08-desktop-araw-ledger.png',
        '09-desktop-araw-drawer.png',
        '10-mobile-375-ledger-nav.png',
        '11-mobile-375-ledger-table.png',
      ],
      desktopMetrics,
      mobileOverflow,
      liteStyles,
      errors,
      failedRequests,
    };

    console.log(JSON.stringify(report, null, 2));

    if (errors.length || failedRequests.length) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.stop(true);
  }
}

run();
