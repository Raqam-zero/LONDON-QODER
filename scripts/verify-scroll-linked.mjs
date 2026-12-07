import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const outDir = '.reference/effects/scroll-linked';
await mkdir(outDir, { recursive: true });

const port = 3033;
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

async function verifyImageParallaxAndBulge(browser, selector) {
  const topY = await browser.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return null;
    return Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY - innerHeight * 0.75));
  })()`);
  if (topY === null) return { found: false };

  await browser.evaluate(`window.scrollTo(0, ${topY})`);
  await settle(350);
  const y1 = await browser.evaluate(`parseFloat(document.querySelector(${JSON.stringify(selector)})?.dataset.parallaxY || 'NaN')`);

  // Rapid scroll step to observe live velocity bulge AND continuous parallax change
  await browser.evaluate(`window.scrollTo(0, ${topY + 450})`);
  await settle(60);
  const mid = await browser.evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    return {
      y2: parseFloat(el?.dataset.parallaxY || 'NaN'),
      bulge: parseFloat(el?.dataset.scrollBulge || '0'),
      overflowX: document.documentElement.scrollWidth - innerWidth,
    };
  })()`);

  // Wait for velocity bulge to settle back to 0 cleanly
  await settle(1100);
  const settledBulge = await browser.evaluate(`parseFloat(document.querySelector(${JSON.stringify(selector)})?.dataset.scrollBulge || '0')`);

  return {
    found: true,
    y1,
    y2: mid.y2,
    parallaxDelta: Math.round((mid.y2 - y1) * 100) / 100,
    peakBulge: mid.bulge,
    settledBulge,
    overflowX: mid.overflowX,
  };
}

const report = { consoleErrors: [], pageErrors: [], failedRequests: [], pages: {} };

try {
  await waitForServer();
  const browser = await launchChrome(9254);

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
    await browser.viewport(1440, 900);
    await browser.command('Emulation.setTouchEmulationEnabled', { enabled: false, maxTouchPoints: 1 });

    // 1. Home: continuous ruler scrub mid-way between Project 1 and Project 2
    await browser.navigate(`${baseUrl}/`);
    await settle(2200);
    await browser.evaluate(`window.scrollTo(0, 1350)`);
    await settle(600);
    const homeRulerMid = await browser.evaluate(`({
      transform: document.querySelector('.ruler-marker')?.style.transform || '',
      scrub: document.querySelector('.ruler-marker')?.dataset.scrub || '',
      overflowX: document.documentElement.scrollWidth - innerWidth,
    })`);
    report.pages.home = { homeRulerMid };
    console.log('Home:', JSON.stringify(report.pages.home));

    // 2. Work: parallax + bulge + even-card parallax
    await browser.navigate(`${baseUrl}/work`);
    await settle(1600);
    const workParallax = await verifyImageParallaxAndBulge(browser, '.work-card-image');
    const workEvenCard = await browser.evaluate(`document.querySelector('.work-catalog .work-card:nth-child(2) .work-card-inner')?.style.transform || ''`);
    report.pages.work = { workParallax, workEvenCard };
    console.log('Work:', JSON.stringify(report.pages.work));

    // 3. Services: CitiesParallax + image parallax + bulge
    await browser.navigate(`${baseUrl}/services`);
    await settle(1600);
    const servicesParallax = await verifyImageParallaxAndBulge(browser, '.services-callus-img');
    await browser.evaluate(`(() => {
      const c = document.querySelector('[data-cities-parallax="true"]');
      c?.scrollIntoView({ block: 'center', behavior: 'instant' });
    })()`);
    await settle(300);
    const citiesTransform = await browser.evaluate(`document.querySelector('[data-cities-parallax="true"] > *')?.style.transform || ''`);
    report.pages.services = { servicesParallax, citiesTransform };
    console.log('Services:', JSON.stringify(report.pages.services));

    // 4. Team: TeamWeAre horizontal scrub + TeamCircles rotation + image parallax + bulge
    await browser.navigate(`${baseUrl}/team`);
    await settle(1600);
    const teamParallax = await verifyImageParallaxAndBulge(browser, '.team-item-img');
    await browser.evaluate(`(() => {
      const w = document.querySelector('.team-weare-title');
      window.scrollTo(0, Math.max(0, w.getBoundingClientRect().top + scrollY - innerHeight * 0.7));
    })()`);
    await settle(300);
    const weAreLine0 = await browser.evaluate(`document.querySelector('.team-weare-line--0')?.style.transform || ''`);
    const weAreLine1 = await browser.evaluate(`document.querySelector('.team-weare-line--1')?.style.transform || ''`);
    await browser.evaluate(`document.querySelector('[data-team-circles="true"]')?.scrollIntoView({ block: 'center', behavior: 'instant' })`);
    await settle(300);
    const ring0 = await browser.evaluate(`document.querySelector('[data-ring-index="0"]')?.style.transform || ''`);
    report.pages.team = { teamParallax, weAreLine0, weAreLine1, ring0 };
    console.log('Team:', JSON.stringify(report.pages.team));

    // 5. Press: PressSeries 3D Z-stack + PressItem parallax + bulge
    await browser.navigate(`${baseUrl}/press`);
    await settle(1600);
    const pressParallax = await verifyImageParallaxAndBulge(browser, '.press-item-img');
    await browser.evaluate(`window.scrollTo(0, document.querySelector('.press-series').getBoundingClientRect().top + scrollY + 450)`);
    await settle(300);
    const seriesCardTransform = await browser.evaluate(`document.querySelector('.press-series-images-item')?.style.transform || ''`);
    report.pages.press = { pressParallax, seriesCardTransform };
    console.log('Press:', JSON.stringify(report.pages.press));

    // 6. Contact: continuous ruler scrub mid-way between section 1 and 2
    await browser.navigate(`${baseUrl}/contact`);
    await settle(1600);
    await browser.evaluate(`window.scrollTo(0, 450)`);
    await settle(300);
    const contactRulerMid = await browser.evaluate(`({
      transform: document.querySelector('.contact-ruler-cursor')?.style.transform || '',
      scrub: document.querySelector('.contact-ruler-cursor')?.dataset.scrub || '',
      overflowX: document.documentElement.scrollWidth - innerWidth,
    })`);
    report.pages.contact = { contactRulerMid };
    console.log('Contact:', JSON.stringify(report.pages.contact));

    // 7. Case Study: image parallax + bulge
    await browser.navigate(`${baseUrl}/work/yonex-ezone-espresso-brown`);
    await settle(1600);
    const caseStudyParallax = await verifyImageParallaxAndBulge(browser, '.project-media-box');
    report.pages.caseStudy = { caseStudyParallax };
    console.log('CaseStudy:', JSON.stringify(report.pages.caseStudy));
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

const checkParallax = (name, res) => {
  if (!res?.found || Math.abs(res.parallaxDelta) < 2 || res.peakBulge <= 0 || res.settledBulge !== 0 || res.overflowX !== 0) {
    failures.push(`${name} parallax/bulge failed: ${JSON.stringify(res)}`);
  }
};

checkParallax('work', report.pages.work?.workParallax);
checkParallax('services', report.pages.services?.servicesParallax);
checkParallax('team', report.pages.team?.teamParallax);
checkParallax('press', report.pages.press?.pressParallax);
checkParallax('caseStudy', report.pages.caseStudy?.caseStudyParallax);

if (!report.pages.home?.homeRulerMid?.transform.includes('translateY(') || report.pages.home?.homeRulerMid?.scrub !== 'true') {
  failures.push(`home ruler scrub failed: ${JSON.stringify(report.pages.home)}`);
}
if (!report.pages.contact?.contactRulerMid?.transform.includes('translateY(') || report.pages.contact?.contactRulerMid?.scrub !== 'true') {
  failures.push(`contact ruler scrub failed: ${JSON.stringify(report.pages.contact)}`);
}
if (!report.pages.team?.weAreLine0?.includes('translate3d(') || !report.pages.team?.weAreLine1?.includes('translate3d(')) {
  failures.push(`team WE ARE horizontal scrub failed: ${JSON.stringify(report.pages.team)}`);
}
if (!report.pages.services?.citiesTransform?.includes('translateX(')) {
  failures.push(`services CitiesParallax failed: ${JSON.stringify(report.pages.services)}`);
}
if (!report.pages.team?.ring0?.includes('rotate(')) {
  failures.push(`team TeamCircles rotation failed: ${JSON.stringify(report.pages.team)}`);
}
if (!report.pages.press?.seriesCardTransform?.includes('translate3d(')) {
  failures.push(`press PressSeries 3D scrub failed: ${JSON.stringify(report.pages.press)}`);
}

if (failures.length) {
  console.error('SCROLL-LINKED VERIFICATION FAILED:\n' + failures.join('\n'));
  process.exit(1);
}
console.log('ALL SCROLL-LINKED ANIMATIONS VERIFIED ACROSS ALL PAGES!');
