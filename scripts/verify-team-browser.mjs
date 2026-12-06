import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const outDir = '.reference/team/rebuild';
await mkdir(outDir, { recursive: true });

const port = 3026;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${baseUrl}/team`);
      if (res.ok) return;
    } catch {}
    await settle(250);
  }
  throw new Error('Next.js production server did not start');
}

const report = { consoleErrors: [], pageErrors: [], failedRequests: [], viewports: {} };

try {
  await waitForServer();
  const browser = await launchChrome(9242);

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
      await browser.navigate(`${baseUrl}/team`);
      await settle(2500);
      await browser.evaluate(`document.querySelector('.cookie-banner button')?.click();`);
      await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(width * 0.65), y: Math.round(height * 0.42) });
      await settle(900);

      await browser.screenshot(`${outDir}/${name}-01-hero.png`);

      const stops = [
        ['02-members', `document.querySelector('.team-members').getBoundingClientRect().top + scrollY - 80`],
        ['03-weare', `document.querySelector('.team-weare').getBoundingClientRect().top + scrollY`],
        ['04-tokyo', `document.querySelectorAll('.team-section')[0].getBoundingClientRect().top + scrollY - 40`],
        ['05-london', `document.querySelectorAll('.team-section')[1].getBoundingClientRect().top + scrollY - 40`],
        ['06-network', `document.querySelector('.team-network').getBoundingClientRect().top + scrollY`],
        ['07-community', `document.querySelectorAll('.team-section')[2].getBoundingClientRect().top + scrollY - 40`],
        ['08-studio', `document.querySelectorAll('.team-section')[3].getBoundingClientRect().top + scrollY - 40`],
        ['09-jobs', `document.querySelectorAll('.team-section')[4].getBoundingClientRect().top + scrollY - 40`],
        ['10-footer', `document.documentElement.scrollHeight - innerHeight`],
      ];

      for (const [label, expr] of stops) {
        await browser.evaluate(`window.scrollTo(0, Math.max(0, ${expr}))`);
        await settle(1000);
        await browser.screenshot(`${outDir}/${name}-${label}.png`);
      }

      let interactiveChecks = null;
      if (!touch) {
        await browser.evaluate(`window.scrollTo(0, document.querySelectorAll('.team-section')[3].getBoundingClientRect().top + scrollY - 40)`);
        await settle(800);
        const galRect = await browser.evaluate(`document.querySelector('.team-gallery').getBoundingClientRect().toJSON()`);
        await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(galRect.x + galRect.width * 0.75), y: Math.round(galRect.y + galRect.height * 0.5) });
        await settle(800);
        const cursorActive = await browser.evaluate(`document.querySelector('.team-cursor')?.classList.contains('is-next') ?? false`);
        await browser.screenshot(`${outDir}/${name}-hover-studio.png`);
        await browser.evaluate(`document.querySelector('.team-gallery-zone--next')?.click()`);
        await settle(500);
        const legendAfterClick = await browser.evaluate(`document.querySelector('.team-gallery-legend')?.textContent?.trim()`);
        const ringTransform = await browser.evaluate(`document.querySelector('[data-ring-index="0"]')?.style.transform || ''`);
        interactiveChecks = { cursorActive, legendAfterClick, ringRotated: ringTransform.includes('rotate(') };
      }

      const metrics = await browser.evaluate(`(() => {
        const imgs = [...document.querySelectorAll('img')];
        const brokenImages = imgs.filter(img => !img.complete || img.naturalWidth === 0).map(img => img.getAttribute('src'));
        const lottieCanvas = document.querySelector('.team-contact-circles canvas');
        const gradientCanvas = document.querySelector('.intro-gradient-canvas');
        return {
          width: innerWidth,
          height: innerHeight,
          scrollHeight: document.documentElement.scrollHeight,
          overflowX: document.documentElement.scrollWidth - innerWidth,
          imageCount: imgs.length,
          brokenImages,
          weAreAppeared: document.querySelector('.team-weare-title')?.classList.contains('is-appear') ?? false,
          lottieReady: innerWidth < 768 ? true : Boolean(lottieCanvas && lottieCanvas.width > 0 && lottieCanvas.height > 0),
          gradientReady: Boolean(gradientCanvas && gradientCanvas.width > 0 && gradientCanvas.height > 0),
          membersCount: document.querySelectorAll('.team-item').length,
          placesCount: document.querySelectorAll('.team-network-item').length,
          h1Size: getComputedStyle(document.querySelector('h1')).fontSize,
        };
      })()`);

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
  if (!data.gradientReady) failures.push(`${vp} gradient canvas not rendered`);
}
if (failures.length) {
  console.error('VERIFICATION FAILED:\n' + failures.join('\n'));
  process.exit(1);
}
console.log('ALL TEAM VERIFICATION CHECKS PASSED!');
