import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const outDir = '.reference/effects/rebuild';
await mkdir(outDir, { recursive: true });

const port = 3030;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${baseUrl}/`);
      if (res.ok) return;
    } catch {}
    await settle(250);
  }
  throw new Error('Next.js production server did not start');
}

async function testBrushOnSelector(browser, boxSelector, screenshotPath) {
  await browser.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(boxSelector)});
    el?.scrollIntoView({ block: 'center', behavior: 'instant' });
  })()`);
  await settle(700);

  const rect = await browser.evaluate(`document.querySelector(${JSON.stringify(boxSelector)})?.getBoundingClientRect().toJSON()`);
  if (!rect || rect.width <= 0) throw new Error(`Missing element for ${boxSelector}`);

  const startX = Math.round(rect.x + rect.width * 0.5);
  const startY = Math.round(rect.y + rect.height * 0.65);
  const endX = Math.round(rect.x + rect.width * 0.55);
  const endY = Math.round(rect.y + rect.height * 0.35);

  await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: startX, y: startY, pointerType: 'mouse' });
  await settle(200);
  for (let i = 1; i <= 6; i++) {
    const t = i / 6;
    await browser.command('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: Math.round(startX + (endX - startX) * t),
      y: Math.round(startY + (endY - startY) * t),
      pointerType: 'mouse',
    });
    await settle(40);
  }
  await settle(160);

  const result = await browser.evaluate(`(() => {
    const box = document.querySelector(${JSON.stringify(boxSelector)});
    const canvas = box?.querySelector('canvas.circle-brush-canvas');
    if (!canvas) return { found: false };
    const radius = Number(canvas.dataset.radius || '0');
    const ctx = canvas.getContext('2d');
    let nonEmptyPixels = 0;
    if (ctx && canvas.width > 0 && canvas.height > 0) {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 3; i < data.length; i += 64) {
        if (data[i] > 10) nonEmptyPixels++;
      }
    }
    return { found: true, width: canvas.width, height: canvas.height, radius, nonEmptyPixels };
  })()`);

  if (screenshotPath) await browser.screenshot(screenshotPath);

  // Move mouse away to confirm clean collapse
  await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5, pointerType: 'mouse' });
  await settle(750);
  const afterLeaveRadius = await browser.evaluate(`Number(document.querySelector(${JSON.stringify(boxSelector)})?.querySelector('canvas.circle-brush-canvas')?.dataset.radius || '0')`);

  return { ...result, afterLeaveRadius };
}

const report = { consoleErrors: [], pageErrors: [], failedRequests: {}, checks: {} };
const failedRequests = [];

try {
  await waitForServer();
  const browser = await launchChrome(9251);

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
      failedRequests.push({ status: event.response.status, url: event.response.url });
    }
  });
  browser.on('Network.loadingFailed', event => {
    if (!event.canceled) {
      failedRequests.push({ errorText: event.errorText, type: event.type });
    }
  });

  try {
    await browser.viewport(1440, 900);
    await browser.command('Emulation.setTouchEmulationEnabled', { enabled: false, maxTouchPoints: 1 });

    // 1. Test RouteTransition gradient from / -> /work
    await browser.navigate(`${baseUrl}/`);
    await settle(2200);
    await browser.evaluate(`document.querySelector('.cookie-banner button')?.click();`);
    await settle(600);

    // Click the header "Work" link
    await browser.evaluate(`document.querySelector('.site-header a[href="/work"]')?.click();`);
    await settle(600);

    const midTransition = await browser.evaluate(`(() => {
      const el = document.querySelector('.app-transition');
      const canvas = document.querySelector('.app-transition-canvas');
      let nonBlack = false;
      if (canvas && canvas.width > 0 && canvas.height > 0) {
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (gl) {
          const px = new Uint8Array(4 * 16);
          const cx = Math.floor(canvas.width / 2);
          const cy = Math.floor(canvas.height / 2);
          gl.readPixels(cx, cy, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, px);
          for (let i = 0; i < px.length; i += 4) {
            if (px[i] > 12 || px[i + 1] > 12 || px[i + 2] > 12) nonBlack = true;
          }
        }
      }
      return {
        isActive: el?.classList.contains('is-active') ?? false,
        opacity: el ? getComputedStyle(el).opacity : null,
        canvasW: canvas?.width || 0,
        canvasH: canvas?.height || 0,
        nonBlack,
      };
    })()`);
    await browser.screenshot(`${outDir}/route-transition-mid.png`);

    await settle(2200);
    const afterTransition = await browser.evaluate(`({
      pathname: window.location.pathname,
      isActive: document.querySelector('.app-transition')?.classList.contains('is-active') ?? false,
      overflowX: document.documentElement.scrollWidth - innerWidth,
    })`);

    report.checks.routeTransition = { midTransition, afterTransition };
    console.log('RouteTransition:', JSON.stringify(report.checks.routeTransition));

    // 2. Test CircleBrush on /work (main grid + INTEGRATED CAMPAIGNS collection)
    await settle(600);
    report.checks.workGridBrush = await testBrushOnSelector(browser, '.work-project-grid .work-card-image', `${outDir}/work-brush-hover.png`);
    report.checks.workCollectionBrush = await testBrushOnSelector(browser, '.work-collection-slider .work-card:nth-child(2) .work-card-image', `${outDir}/work-collections-brush-hover.png`);
    console.log('Work brushes:', JSON.stringify({ grid: report.checks.workGridBrush, collection: report.checks.workCollectionBrush }));

    // 3. Navigate via RouteTransition to /services and test ServicesWorks brush
    await browser.navigate(`${baseUrl}/services`);
    await settle(2000);
    report.checks.servicesBrush = await testBrushOnSelector(browser, '.services-works-item-img', `${outDir}/services-brush-hover.png`);
    console.log('Services brush:', JSON.stringify(report.checks.servicesBrush));

    // 4. Navigate to /press and test PressItem brush
    await browser.navigate(`${baseUrl}/press`);
    await settle(2000);
    report.checks.pressBrush = await testBrushOnSelector(browser, '.press-item-img', `${outDir}/press-brush-hover.png`);
    console.log('Press brush:', JSON.stringify(report.checks.pressBrush));

    // 5. Navigate to /work/yonex-ezone-espresso-brown and test CaseStudy RevealImage brush
    await browser.navigate(`${baseUrl}/work/yonex-ezone-espresso-brown`);
    await settle(2200);
    report.checks.caseStudyBrush = await testBrushOnSelector(browser, '.project-media-box:has(canvas.circle-brush-canvas)', `${outDir}/casestudy-brush-hover.png`);
    console.log('CaseStudy brush:', JSON.stringify(report.checks.caseStudyBrush));
  } finally {
    await browser.close();
  }
} finally {
  server.kill('SIGTERM');
}

report.failedRequests = failedRequests;
await writeFile(`${outDir}/verification-report.json`, JSON.stringify(report, null, 2));

const failures = [];
if (report.consoleErrors.length) failures.push(`Console errors: ${report.consoleErrors.join('; ')}`);
if (report.pageErrors.length) failures.push(`Page errors: ${report.pageErrors.join('; ')}`);
if (failedRequests.length) failures.push(`Failed requests: ${JSON.stringify(failedRequests)}`);

const rt = report.checks.routeTransition;
if (!rt?.midTransition?.isActive || !rt?.midTransition?.nonBlack) {
  failures.push(`RouteTransition did not render active WebGL gradient: ${JSON.stringify(rt)}`);
}
if (rt?.afterTransition?.pathname !== '/work' || rt?.afterTransition?.isActive) {
  failures.push(`RouteTransition did not complete cleanly: ${JSON.stringify(rt)}`);
}

for (const [key, res] of Object.entries({
  workGridBrush: report.checks.workGridBrush,
  workCollectionBrush: report.checks.workCollectionBrush,
  servicesBrush: report.checks.servicesBrush,
  pressBrush: report.checks.pressBrush,
  caseStudyBrush: report.checks.caseStudyBrush,
})) {
  if (!res?.found || res.radius < 40 || res.nonEmptyPixels < 10 || res.afterLeaveRadius !== 0) {
    failures.push(`${key} failed: ${JSON.stringify(res)}`);
  }
}

if (failures.length) {
  console.error('EFFECTS VERIFICATION FAILED:\n' + failures.join('\n'));
  process.exit(1);
}
console.log('ALL GLOBAL ROUTE TRANSITION & CIRCLE BRUSH CHECKS PASSED!');
