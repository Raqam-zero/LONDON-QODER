import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const outDir = '.reference/contact/rebuild';
await mkdir(outDir, { recursive: true });

const port = 3027;
const baseUrl = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port), '-H', '127.0.0.1'], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${baseUrl}/contact`);
      if (res.ok) return;
    } catch {}
    await settle(250);
  }
  throw new Error('Next.js production server did not start');
}

const report = { consoleErrors: [], pageErrors: [], failedRequests: [], viewports: {} };

try {
  await waitForServer();
  const browser = await launchChrome(9246);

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
      await browser.navigate(`${baseUrl}/contact`);
      await settle(2200);
      await browser.evaluate(`document.querySelector('.cookie-banner button')?.click();`);
      await settle(1000);

      await browser.screenshot(`${outDir}/${name}-01-section1.png`);

      const section1State = await browser.evaluate(`(() => {
        const stage = document.querySelector('.contact-stage');
        const title = document.querySelector('.contact-title');
        const activeWords = [...document.querySelectorAll('.contact-word-item.is-active')].map(el => el.textContent.trim());
        const cursor = document.querySelector('.contact-ruler-cursor');
        return {
          isSection0: stage?.classList.contains('is-section-0') ?? false,
          titleColor: title ? getComputedStyle(title).color : null,
          activeWords,
          cursorTransform: cursor?.style.transform || '',
        };
      })()`);

      await browser.evaluate(`window.scrollTo(0, document.querySelector('.contact-section--2').getBoundingClientRect().top + scrollY)`);
      await settle(1100);
      await browser.screenshot(`${outDir}/${name}-02-section2.png`);

      const section2State = await browser.evaluate(`(() => {
        const stage = document.querySelector('.contact-stage');
        const title = document.querySelector('.contact-title');
        const activeWords = [...document.querySelectorAll('.contact-word-item.is-active')].map(el => el.textContent.trim());
        const cursor = document.querySelector('.contact-ruler-cursor');
        return {
          isSection1: stage?.classList.contains('is-section-1') ?? false,
          titleColor: title ? getComputedStyle(title).color : null,
          activeWords,
          cursorTransform: cursor?.style.transform || '',
        };
      })()`);

      let formCheck = null;
      if (!touch) {
        await browser.evaluate(`(() => {
          const setVal = (selector, val) => {
            const el = document.querySelector(selector);
            const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
            const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
            setter.call(el, val);
            el.dispatchEvent(new Event('input', { bubbles: true }));
          };
          setVal('#firstname', 'Alex');
          setVal('#lastname', 'Morgan');
          setVal('#email', 'alex@example.com');
          setVal('#phone', '+44 20 7946 0958');
          setVal('#message', 'Interested in a brand identity and web platform.');
          document.querySelector('#contactform button[type="submit"]').click();
        })()`);
        await settle(800);
        formCheck = await browser.evaluate(`(() => {
          const form = document.querySelector('#contactform');
          const validMsg = document.querySelector('.contact-form-valid');
          return {
            isValid: form?.classList.contains('is-valid') ?? false,
            isError: form?.classList.contains('is-error') ?? false,
            validVisible: validMsg ? getComputedStyle(validMsg).opacity : null,
            validText: validMsg?.textContent?.trim() || '',
          };
        })()`);
      }

      await browser.evaluate(`window.scrollTo(0, document.querySelector('.contact-section--3').getBoundingClientRect().top + scrollY)`);
      await settle(1100);
      await browser.screenshot(`${outDir}/${name}-03-section3.png`);

      const section3State = await browser.evaluate(`(() => {
        const stage = document.querySelector('.contact-stage');
        const title = document.querySelector('.contact-title');
        const activeWords = [...document.querySelectorAll('.contact-word-item.is-active')].map(el => el.textContent.trim());
        const cursor = document.querySelector('.contact-ruler-cursor');
        return {
          isSection2: stage?.classList.contains('is-section-2') ?? false,
          titleColor: title ? getComputedStyle(title).color : null,
          activeWords,
          cursorTransform: cursor?.style.transform || '',
        };
      })()`);

      await browser.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight - innerHeight)`);
      await settle(900);
      await browser.screenshot(`${outDir}/${name}-04-footer.png`);

      const metrics = await browser.evaluate(`(() => {
        const imgs = [...document.querySelectorAll('img')];
        const brokenImages = imgs.filter(img => !img.complete || img.naturalWidth === 0).map(img => img.getAttribute('src'));
        const lotties = [...document.querySelectorAll('.contact-circles')].map(el => {
          const canvas = el.querySelector('canvas');
          const visible = getComputedStyle(el).display !== 'none' && getComputedStyle(el.parentElement).display !== 'none';
          return {
            visible,
            ready: !visible || Boolean(canvas && canvas.width > 0 && canvas.height > 0),
          };
        });
        return {
          width: innerWidth,
          height: innerHeight,
          scrollHeight: document.documentElement.scrollHeight,
          overflowX: document.documentElement.scrollWidth - innerWidth,
          imageCount: imgs.length,
          brokenImages,
          lottiesReady: lotties.length === 3 && lotties.every(l => l.ready),
          lotties,
          h1Size: getComputedStyle(document.querySelector('h1')).fontSize,
        };
      })()`);

      report.viewports[name] = {
        ...metrics,
        section1State,
        section2State,
        section3State,
        formCheck,
      };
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
  if (!data.lottiesReady) failures.push(`${vp} lotties not rendered: ${JSON.stringify(data.lotties)}`);
}

const desktop = report.viewports.desktop;
if (desktop) {
  if (!desktop.section1State.isSection0 || desktop.section1State.titleColor !== 'rgb(0, 0, 0)') {
    failures.push(`desktop section1 state mismatch: ${JSON.stringify(desktop.section1State)}`);
  }
  if (!desktop.section2State.isSection1 || desktop.section2State.titleColor !== 'rgb(255, 255, 255)') {
    failures.push(`desktop section2 state mismatch: ${JSON.stringify(desktop.section2State)}`);
  }
  if (desktop.section2State.activeWords.join(' ') !== 'work with') {
    failures.push(`desktop section2 WordSwap mismatch: ${JSON.stringify(desktop.section2State.activeWords)}`);
  }
  if (!desktop.formCheck?.isValid || desktop.formCheck?.isError) {
    failures.push(`desktop form submit failed: ${JSON.stringify(desktop.formCheck)}`);
  }
  if (!desktop.section3State.isSection2 || desktop.section3State.activeWords.join(' ') !== 'hear from') {
    failures.push(`desktop section3 state mismatch: ${JSON.stringify(desktop.section3State)}`);
  }
}

if (failures.length) {
  console.error('VERIFICATION FAILED:\n' + failures.join('\n'));
  process.exit(1);
}
console.log('ALL CONTACT VERIFICATION CHECKS PASSED!');
