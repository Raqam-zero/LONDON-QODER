import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const outDir = '.reference/services/rebuild';
await mkdir(outDir, { recursive: true });

const port = 3025;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${baseUrl}/services`);
      if (res.ok) return;
    } catch {}
    await settle(250);
  }
  throw new Error('Next.js production server did not start');
}

const report = { consoleErrors: [], pageErrors: [], failedRequests: [], viewports: {} };

try {
  await waitForServer();
  const browser = await launchChrome(9228);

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
      await browser.navigate(`${baseUrl}/services`);
      await settle(2500);
      await browser.evaluate(`document.querySelector('.cookie-banner button')?.click();`);
      await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(width * 0.65), y: Math.round(height * 0.42) });
      await settle(1000);

      await browser.screenshot(`${outDir}/${name}-01-hero.png`);

      // Scroll through page to trigger all lazy images, AppearObject, CitiesParallax, CirclesLottie
      const stops = [
        ['02-services-intro', `document.querySelector('.services-section--alt').getBoundingClientRect().top + scrollY - 80`],
        ['03-points', `document.querySelector('.services-points').getBoundingClientRect().top + scrollY - 120`],
        ['04-callus-1', `document.querySelectorAll('.services-black')[0].getBoundingClientRect().top + scrollY`],
        ['05-callus-2', `document.querySelectorAll('.services-black .services-section')[1].getBoundingClientRect().top + scrollY - 40`],
        ['06-callus-2-img', `document.querySelectorAll('.services-callus-imgbig')[0].getBoundingClientRect().top + scrollY - 80`],
        ['08-works', `document.querySelector('.services-works').getBoundingClientRect().top + scrollY - 20`],
        ['09-clients', `document.querySelector('.services-black--alt').getBoundingClientRect().top + scrollY`],
        ['10-awards', `document.querySelector('.services-media').closest('.services-section').getBoundingClientRect().top + scrollY - 40`],
        ['11-contact', `document.querySelector('.services-contact-circles').closest('.services-section').getBoundingClientRect().top + scrollY - 60`],
        ['12-footer', `document.documentElement.scrollHeight - innerHeight`],
      ];

      for (const [label, expr] of stops) {
        await browser.evaluate(`window.scrollTo(0, Math.max(0, ${expr}))`);
        await settle(1100);
        await browser.screenshot(`${outDir}/${name}-${label}.png`);
      }

      let hoverChecks = null;
      if (!touch) {
        await browser.evaluate(`window.scrollTo(0, document.querySelectorAll('.services-callus-imgbig')[0].getBoundingClientRect().top + scrollY - 80)`);
        await settle(800);
        const yonexRect = await browser.evaluate(`document.querySelectorAll('.services-callus-imgbig')[0].getBoundingClientRect().toJSON()`);
        await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(yonexRect.x + yonexRect.width * 0.5), y: Math.round(yonexRect.y + yonexRect.height * 0.5) });
        await settle(900);
        const cursorActive = await browser.evaluate(`document.querySelector('.services-cursor')?.classList.contains('is-active') ?? false`);
        await browser.screenshot(`${outDir}/${name}-hover-yonex.png`);

        await browser.evaluate(`window.scrollTo(0, document.querySelector('.services-works').getBoundingClientRect().top + scrollY + 120)`);
        await settle(800);
        const cardRect = await browser.evaluate(`document.querySelector('.services-works-item-img').getBoundingClientRect().toJSON()`);
        await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(cardRect.x + cardRect.width * 0.5), y: Math.round(cardRect.y + cardRect.height * 0.45) });
        await settle(900);
        const brushRadius = await browser.evaluate(`Number(document.querySelector('.services-works-item-img canvas')?.dataset.radius || 0)`);
        await browser.screenshot(`${outDir}/${name}-hover-workcard.png`);
        hoverChecks = { cursorActive, brushRadius };
      }

      const metrics = await browser.evaluate(`(() => {
        const imgs = [...document.querySelectorAll('img')];
        const brokenImages = imgs.filter(img => !img.complete || img.naturalWidth === 0).map(img => img.getAttribute('src'));
        const lottieCanvas = document.querySelector('.services-contact-circles canvas');
        const gradientCanvas = document.querySelector('.intro-gradient-canvas');
        return {
          width: innerWidth,
          height: innerHeight,
          scrollHeight: document.documentElement.scrollHeight,
          overflowX: document.documentElement.scrollWidth - innerWidth,
          imageCount: imgs.length,
          brokenImages,
          pointsAppeared: document.querySelector('.services-points')?.classList.contains('is-appear') ?? false,
          lottieReady: Boolean(lottieCanvas && lottieCanvas.width > 0 && lottieCanvas.height > 0),
          gradientReady: Boolean(gradientCanvas && gradientCanvas.width > 0 && gradientCanvas.height > 0),
          awardsCount: document.querySelectorAll('.services-media-table-item').length,
          clientLogoCount: document.querySelectorAll('.services-logos-item img').length,
          recentWorkCount: document.querySelectorAll('.services-works-item').length,
          h1Size: getComputedStyle(document.querySelector('h1')).fontSize,
        };
      })()`);

      report.viewports[name] = { ...metrics, hoverChecks };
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
  if (!data.gradientReady) failures.push(`${vp} gradient canvas not rendered`);
}
if (failures.length) {
  console.error('VERIFICATION FAILED:\n' + failures.join('\n'));
  process.exit(1);
}
console.log('ALL SERVICES VERIFICATION CHECKS PASSED!');
