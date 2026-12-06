import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const outDir = '.reference/policy/rebuild';
await mkdir(outDir, { recursive: true });

const port = 3029;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${baseUrl}/policy`);
      if (res.ok) return;
    } catch {}
    await settle(250);
  }
  throw new Error('Next.js production server did not start');
}

const report = { consoleErrors: [], pageErrors: [], failedRequests: [], viewports: {} };

try {
  await waitForServer();
  const browser = await launchChrome(9250);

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
      await browser.navigate(`${baseUrl}/policy`);
      await settle(2400);
      await browser.evaluate(`document.querySelector('.cookie-banner button')?.click();`);
      await settle(1000);

      await browser.screenshot(`${outDir}/${name}-01-top.png`);

      await browser.evaluate(`window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.45))`);
      await settle(900);
      await browser.screenshot(`${outDir}/${name}-02-mid.png`);

      await browser.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight - innerHeight)`);
      await settle(900);
      await browser.screenshot(`${outDir}/${name}-03-footer.png`);

      const metrics = await browser.evaluate(`(() => {
        const imgs = [...document.querySelectorAll('img')];
        const brokenImages = imgs.filter(img => !img.complete || img.naturalWidth === 0).map(img => img.getAttribute('src'));
        const gradientCanvas = document.querySelector('.intro-gradient-canvas');
        const emailLink = document.querySelector('.policy-wysiwyg a[href^="mailto:"]');
        const footerCurrent = document.querySelector('.footer-nav a[href="/policy"]')?.getAttribute('aria-current');
        return {
          width: innerWidth,
          height: innerHeight,
          scrollHeight: document.documentElement.scrollHeight,
          overflowX: document.documentElement.scrollWidth - innerWidth,
          imageCount: imgs.length,
          brokenImages,
          gradientReady: Boolean(gradientCanvas && gradientCanvas.width > 0 && gradientCanvas.height > 0),
          h1Size: getComputedStyle(document.querySelector('h1')).fontSize,
          pSize: getComputedStyle(document.querySelector('.policy-wysiwyg p')).fontSize,
          h4Count: document.querySelectorAll('.policy-wysiwyg h4').length,
          h3Count: document.querySelectorAll('.policy-wysiwyg h3').length,
          emailLinkHref: emailLink?.getAttribute('href') || null,
          footerCurrent,
        };
      })()`);

      report.viewports[name] = metrics;
      console.log(`Verified ${name}:`, JSON.stringify(metrics));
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
  if (!data.gradientReady) failures.push(`${vp} WebGL IntroGradient canvas not rendered`);
  if (data.emailLinkHref !== 'mailto:contact@monopo.london') failures.push(`${vp} email link missing`);
  if (data.footerCurrent !== 'page') failures.push(`${vp} footer aria-current expected "page", got ${data.footerCurrent}`);
}

if (failures.length) {
  console.error('VERIFICATION FAILED:\n' + failures.join('\n'));
  process.exit(1);
}
console.log('ALL POLICY VERIFICATION CHECKS PASSED!');
