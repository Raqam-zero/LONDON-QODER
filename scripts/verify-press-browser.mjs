import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const outDir = '.reference/press/rebuild';
await mkdir(outDir, { recursive: true });

const port = 3028;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${baseUrl}/press`);
      if (res.ok) return;
    } catch {}
    await settle(250);
  }
  throw new Error('Next.js production server did not start');
}

const report = { consoleErrors: [], pageErrors: [], failedRequests: [], viewports: {} };

try {
  await waitForServer();
  const browser = await launchChrome(9248);

  browser.on('Runtime.consoleAPICalled', event => {
    if (event.type === 'error') {
      report.consoleErrors.push(event.args.map(a => a.value ?? a.description).join(' '));
    }
  });
  browser.on('Runtime.exceptionThrown', event => {
    report.pageErrors.push(event.exceptionDetails?.text || JSON.stringify(event.exceptionDetails));
  });
  browser.on('Network.responseReceived', event => {
    if (event.response.status >= 400) {
      report.failedRequests.push({ status: event.response.status, url: event.response.url });
    }
  });
  browser.on('Network.loadingFailed', event => {
    if (!event.canceled) {
      report.failedRequests.push({ errorText: event.errorText, type: event.type });
    }
  });

  try {
    for (const [name, width, height, touch] of [
      ['desktop', 1440, 900, false],
      ['tablet', 768, 1024, true],
      ['mobile', 390, 844, true],
    ]) {
      await browser.viewport(width, height);
      await browser.command('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: touch ? 5 : 1 });
      await browser.navigate(`${baseUrl}/press`);
      await settle(2400);
      await browser.evaluate(`document.querySelector('.cookie-banner button')?.click();`);
      await settle(1000);

      await browser.screenshot(`${outDir}/${name}-01-intro.png`);

      const stops = [
        ['02-featured', `document.querySelector('.press-featured').getBoundingClientRect().top + scrollY - 40`],
        ['03-grid1', `document.querySelector('.press-content--1').getBoundingClientRect().top + scrollY - 40`],
        ['04-series-vol1', `document.querySelector('.press-series').getBoundingClientRect().top + scrollY + 20`],
        ['05-series-vol2', `document.querySelector('.press-series').getBoundingClientRect().top + scrollY + innerHeight`],
        ['06-grid2', `document.querySelector('.press-content--2').getBoundingClientRect().top + scrollY - 40`],
        ['07-more', `document.querySelector('.press-more').getBoundingClientRect().top + scrollY - innerHeight * 0.4`],
        ['08-contact', `document.querySelector('.press-contact').getBoundingClientRect().top + scrollY - 40`],
        ['09-footer', `document.documentElement.scrollHeight - innerHeight`],
      ];

      let seriesVol2Title = '';
      for (const [label, expr] of stops) {
        await browser.evaluate(`window.scrollTo(0, Math.max(0, ${expr}))`);
        await settle(1100);
        if (label === '05-series-vol2') {
          seriesVol2Title = await browser.evaluate(`document.querySelector('.press-series-titles-item.is-active h4')?.textContent?.trim() || ''`);
        }
        await browser.screenshot(`${outDir}/${name}-${label}.png`);
      }

      const metrics = await browser.evaluate(`(() => {
        const imgs = [...document.querySelectorAll('img')];
        const brokenImages = imgs.filter(img => !img.complete || img.naturalWidth === 0).map(img => img.getAttribute('src'));
        const lottieCanvas = document.querySelector('.press-contact-title-circles canvas');
        return {
          width: innerWidth,
          height: innerHeight,
          scrollHeight: document.documentElement.scrollHeight,
          overflowX: document.documentElement.scrollWidth - innerWidth,
          imageCount: imgs.length,
          brokenImages,
          initialItemsCount: document.querySelectorAll('.press-item').length,
          lottieReady: Boolean(lottieCanvas && lottieCanvas.width > 0 && lottieCanvas.height > 0),
          h1Size: getComputedStyle(document.querySelector('h1')).fontSize,
        };
      })()`);

      let interactiveChecks = null;
      if (name === 'desktop') {
        // Test CircleMask canvas & DISCOVER cursor
        await browser.evaluate(`window.scrollTo(0, document.querySelector('.press-series').getBoundingClientRect().top + scrollY + 20)`);
        await settle(600);
        const deckRect = await browser.evaluate(`document.querySelector('.press-series-images-inner').getBoundingClientRect().toJSON()`);
        await browser.command('Input.dispatchMouseEvent', {
          type: 'mouseMoved',
          x: Math.round(deckRect.x + deckRect.width * 0.5),
          y: Math.round(deckRect.y + deckRect.height * 0.5),
        });
        await settle(500);
        const discoverCursorActive = await browser.evaluate(`document.querySelector('.press-cursor')?.classList.contains('is-active') ?? false`);

        // Test Load More (+6 items: 18 -> 24)
        await browser.evaluate(`document.querySelector('.press-more-btn')?.click();`);
        await settle(600);
        const afterLoadMoreCount = await browser.evaluate(`document.querySelectorAll('.press-item').length`);

        // Test Category filter (Events -> 5 items)
        await browser.evaluate(`(() => {
          const btn = [...document.querySelectorAll('.press-intro-link')].find(el => /events/i.test(el.textContent));
          btn?.click();
        })()`);
        await settle(600);
        const eventsCount = await browser.evaluate(`document.querySelectorAll('.press-item').length`);

        // Reset back to All
        await browser.evaluate(`document.querySelector('.press-intro-link')?.click();`);
        await settle(500);
        const resetCount = await browser.evaluate(`document.querySelectorAll('.press-item').length`);

        const circleCanvasReady = await browser.evaluate(`(() => {
          const c = document.querySelector('.press-circle-canvas');
          return Boolean(c && c.width > 0 && c.height > 0);
        })()`);

        interactiveChecks = {
          seriesVol2Title,
          discoverCursorActive,
          circleCanvasReady,
          afterLoadMoreCount,
          eventsCount,
          resetCount,
        };
      } else if (name === 'mobile') {
        await browser.evaluate(`window.scrollTo(0, 0)`);
        await settle(400);
        await browser.evaluate(`document.querySelector('.press-collapse-header')?.click();`);
        await settle(900);
        const accordionOpened = await browser.evaluate(`document.querySelector('.press-collapse')?.classList.contains('is-active') ?? false`);
        interactiveChecks = { seriesVol2Title, accordionOpened };
      }

      report.viewports[name] = { ...metrics, interactiveChecks };
      console.log(`Verified ${name}:`, JSON.stringify(report.viewports[name]));
    }
  } finally {
    await browser.close();
  }
} finally {
  server.kill('SIGTERM');
}

await writeFile(`${outDir}/verification-report.json`, JSON.stringify(report, null, 2));

const failures = [];
if (report.consoleErrors.length) failures.push(`Console errors: ${report.consoleErrors.join('; ')}`);
if (report.pageErrors.length) failures.push(`Page errors: ${report.pageErrors.join('; ')}`);
if (report.failedRequests.length) failures.push(`Failed requests: ${JSON.stringify(report.failedRequests)}`);

for (const [vp, data] of Object.entries(report.viewports)) {
  if (data.overflowX !== 0) failures.push(`${vp} overflowX=${data.overflowX}`);
  if (data.brokenImages.length) failures.push(`${vp} brokenImages=${JSON.stringify(data.brokenImages)}`);
  if (!data.lottieReady) failures.push(`${vp} lottie canvas not rendered`);
  if (data.initialItemsCount !== 18) failures.push(`${vp} expected 18 initial items, got ${data.initialItemsCount}`);
}

const d = report.viewports.desktop?.interactiveChecks;
if (d) {
  if (!/sustainability in fashion/i.test(d.seriesVol2Title)) failures.push(`desktop seriesVol2 mismatch: ${d.seriesVol2Title}`);
  if (!d.discoverCursorActive) failures.push('desktop DISCOVER cursor did not activate');
  if (!d.circleCanvasReady) failures.push('desktop CircleMask canvas not sized');
  if (d.afterLoadMoreCount !== 24) failures.push(`desktop loadMore expected 24, got ${d.afterLoadMoreCount}`);
  if (d.eventsCount !== 5) failures.push(`desktop Events filter expected 5, got ${d.eventsCount}`);
  if (d.resetCount !== 18) failures.push(`desktop All reset expected 18, got ${d.resetCount}`);
}
if (!report.viewports.mobile?.interactiveChecks?.accordionOpened) {
  failures.push('mobile CATEGORIES accordion did not open');
}

if (failures.length) {
  console.error('VERIFICATION FAILED:\n' + failures.join('\n'));
  process.exit(1);
}
console.log('ALL PRESS VERIFICATION CHECKS PASSED!');
