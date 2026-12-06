import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const port = 3005;
const base = `http://127.0.0.1:${port}`;
const outDir = '.reference/rebuild-slug';
await mkdir(outDir, { recursive: true });

// Start production server
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

let serverReady = false;
for (let i = 0; i < 60; i++) {
  try {
    const res = await fetch(base);
    if (res.ok) { serverReady = true; break; }
  } catch {}
  await settle(250);
}
if (!serverReady) {
  server.kill();
  throw new Error('Production next start server did not respond');
}

const browser = await launchChrome(9228);
const errors = [], warnings = [], failures = [], assertions = [];

browser.on('Runtime.exceptionThrown', e => errors.push(e.exceptionDetails.exception?.description || e.exceptionDetails.text));
browser.on('Runtime.consoleAPICalled', e => {
  if (e.type === 'error') errors.push(e.args.map(a => a.value || a.description).join(' '));
  else if (e.type === 'warning') warnings.push(e.args.map(a => a.value || a.description).join(' '));
});
browser.on('Network.responseReceived', e => {
  if (e.response.status >= 400 && !e.response.url.includes('player.vimeo.com')) {
    failures.push({ status: e.response.status, url: e.response.url });
  }
});
browser.on('Network.loadingFailed', e => {
  if (!e.canceled && e.type !== 'Media') failures.push({ error: e.errorText, type: e.type });
});

const assert = (name, cond) => assertions.push({ name, pass: Boolean(cond) });

const waitReady = selector => browser.evaluate(`new Promise((resolve, reject) => {
  const start = performance.now();
  const loop = () => {
    if (document.querySelector('${selector}.is-ready')) resolve(true);
    else if (performance.now() - start > 15000) reject(new Error('Timeout waiting for ${selector}.is-ready'));
    else requestAnimationFrame(loop);
  };
  loop();
})`);

const decodeAll = () => browser.evaluate(`(async () => {
  const total = document.documentElement.scrollHeight;
  for (let y = 0; y <= total; y += innerHeight * 1.2) {
    window.scrollTo(0, y);
    await new Promise(r => setTimeout(r, 120));
  }
  await Promise.all([...document.images].map(img => {
    img.loading = 'eager';
    return img.decode().catch(() => {});
  }));
  window.scrollTo(0, 0);
  await new Promise(r => setTimeout(r, 950));
  return [...document.images].map(img => ({ src: img.currentSrc || img.src, ok: img.complete && img.naturalWidth > 0 }));
})()`);

const checkOverflow = () => browser.evaluate(`Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth)`);

try {
  // 1. Verify /work + Footer fixes on Desktop 1440x900 & Mobile 390x844
  await browser.viewport(1440, 900);
  await browser.command('Emulation.setTouchEmulationEnabled', { enabled: false });
  await browser.navigate(`${base}/work`);
  await waitReady('.work-page');
  await settle(1000);
  await browser.evaluate(`document.querySelector('.cookie-inner button')?.click()`);
  await settle(1000);

  const workCheck = await browser.evaluate(`(() => {
    const canvas = document.querySelector('.work-intro .intro-gradient-canvas');
    const gl = canvas?.getContext('webgl2') || canvas?.getContext('webgl');
    const px = new Uint8Array(4);
    if (gl) gl.readPixels(Math.floor(canvas.width / 3), Math.floor(canvas.height / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const ruler = document.querySelector('.work-filter-ruler')?.getBoundingClientRect();
    const firstHref = document.querySelector('.work-catalog .work-card')?.getAttribute('href');
    const footerItalics = document.querySelectorAll('.footer-heading h2 i').length;
    const ext = document.querySelector('.footer-externals .tertiary-link');
    const iconRect = ext?.querySelector('.tertiary-link-icon')?.getBoundingClientRect();
    const labelEl = ext?.querySelector('.tertiary-link-label');
    const labelRect = labelEl?.getBoundingClientRect();
    return {
      canvasW: canvas?.width,
      canvasH: canvas?.height,
      nonBlackGradient: (px[0] + px[1] + px[2]) > 20,
      rulerHeight: ruler?.height,
      firstHref,
      footerItalics,
      extGap: labelRect && iconRect ? Math.round(labelRect.left - iconRect.right) : -1,
      extLabelColor: labelEl ? getComputedStyle(labelEl).color : '',
    };
  })()`);
  assert('work/hero-gradient-rendered', workCheck.canvasW === 1440 && workCheck.canvasH === 585 && workCheck.nonBlackGradient);
  assert('work/ruler-height-260', Math.abs(workCheck.rulerHeight - 260) <= 1);
  assert('work/internal-card-href', workCheck.firstHref === '/work/yonex-ezone-espresso-brown');
  assert('footer/heading-italics', workCheck.footerItalics === 4);
  assert('footer/external-gap-5px', workCheck.extGap === 5);
  assert('footer/external-label-white', workCheck.extLabelColor === 'rgb(255, 255, 255)');
  assert('work/desktop-overflow-0', (await checkOverflow()) === 0);

  await browser.screenshot(`${outDir}/work-desktop-hero.png`);
  await browser.evaluate(`window.scrollTo(0, innerHeight * 0.82)`);
  await settle(800);
  await browser.screenshot(`${outDir}/work-desktop-grid.png`);
  await browser.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight - innerHeight)`);
  await settle(800);
  await browser.screenshot(`${outDir}/work-desktop-footer.png`);

  // 2. Verify /work/yonex-ezone-espresso-brown across Desktop (1440x900), Tablet (768x1024), Mobile (390x844)
  for (const [vp, w, h, touch] of [['desktop', 1440, 900, false], ['tablet', 768, 1024, true], ['mobile', 390, 844, true]]) {
    await browser.viewport(w, h);
    await browser.command('Emulation.setTouchEmulationEnabled', { enabled: touch, ...(touch ? { maxTouchPoints: 5 } : {}) });
    await browser.navigate(`${base}/work/yonex-ezone-espresso-brown`);
    await waitReady('.project-page');
    await settle(900);

    const imgs = await decodeAll();
    assert(`slug-yonex/${vp}/all-images-loaded`, imgs.length > 20 && imgs.every(i => i.ok));
    assert(`slug-yonex/${vp}/overflow-0`, (await checkOverflow()) === 0);

    await browser.screenshot(`${outDir}/slug-${vp}-hero.png`);

    const subY = await browser.evaluate(`document.querySelector('.project-subintro').getBoundingClientRect().top + scrollY - 80`);
    await browser.evaluate(`window.scrollTo(0, ${subY})`);
    await settle(600);
    await browser.screenshot(`${outDir}/slug-${vp}-subintro.png`);

    const textY = await browser.evaluate(`document.querySelector('.project-text').getBoundingClientRect().top + scrollY - 80`);
    await browser.evaluate(`window.scrollTo(0, ${textY})`);
    await settle(600);
    await browser.screenshot(`${outDir}/slug-${vp}-text-twocol.png`);

    const vidY = await browser.evaluate(`document.querySelector('.project-video').getBoundingClientRect().top + scrollY - 80`);
    await browser.evaluate(`window.scrollTo(0, ${vidY})`);
    await settle(600);
    await browser.screenshot(`${outDir}/slug-${vp}-video.png`);

    const credY = await browser.evaluate(`document.querySelector('.project-credits').getBoundingClientRect().top + scrollY - 40`);
    await browser.evaluate(`window.scrollTo(0, ${credY})`);
    await settle(600);
    await browser.screenshot(`${outDir}/slug-${vp}-credits.png`);

    const relY = await browser.evaluate(`document.querySelector('.project-related').getBoundingClientRect().top + scrollY - 80`);
    await browser.evaluate(`window.scrollTo(0, ${relY})`);
    await settle(600);
    if (!touch) {
      const r = await browser.evaluate(`document.querySelector('.project-related-item a')?.getBoundingClientRect()?.toJSON()`);
      if (r) {
        await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x + r.width / 2, y: r.y + r.height / 2 });
        await settle(800);
      }
    }
    await browser.screenshot(`${outDir}/slug-${vp}-related.png`);

    await browser.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight - innerHeight)`);
    await settle(600);
    await browser.screenshot(`${outDir}/slug-${vp}-footer.png`);
  }

  // Desktop interactive assertions on /work/yonex-ezone-espresso-brown
  await browser.viewport(1440, 900);
  await browser.command('Emulation.setTouchEmulationEnabled', { enabled: false });
  await browser.navigate(`${base}/work/yonex-ezone-espresso-brown`);
  await waitReady('.project-page');
  await settle(700);
  const yonexMeta = await browser.evaluate(`({
    headerBackHref: document.querySelector('.header-back')?.getAttribute('href'),
    headerBackTop: document.querySelector('.header-back')?.getBoundingClientRect()?.top,
    accentColor: getComputedStyle(document.querySelector('.project-info-heading')).color,
    indices: [...document.querySelectorAll('.project-text-index')].map(e => e.textContent),
    relatedCount: document.querySelectorAll('.project-related-item a').length,
  })`);
  assert('slug-yonex/header-back', yonexMeta.headerBackHref === '/work' && Math.abs(yonexMeta.headerBackTop - 35) <= 1);
  assert('slug-yonex/accent-color', yonexMeta.accentColor === 'rgb(99, 166, 255)');
  assert('slug-yonex/text-indices', yonexMeta.indices[0] === '/01' && yonexMeta.indices.length >= 6);
  assert('slug-yonex/related-5', yonexMeta.relatedCount === 5);

  // Test Vimeo cover click
  const vimeoY = await browser.evaluate(`document.querySelector('.project-video').getBoundingClientRect().top + scrollY - 80`);
  await browser.evaluate(`window.scrollTo(0, ${vimeoY})`);
  await settle(400);
  await browser.evaluate(`document.querySelector('.project-vimeo-play').click()`);
  await settle(500);
  assert('slug-yonex/vimeo-iframe-mounts', await browser.evaluate(`!!document.querySelector('.project-vimeo-iframe') && document.querySelector('.project-vimeo-cover').classList.contains('is-hidden')`));

  // Test Footer TOP button
  await browser.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight - innerHeight)`);
  await settle(400);
  await browser.evaluate(`document.querySelector('.footer-top').click()`);
  await settle(1500);
  assert('slug-yonex/footer-back-to-top', await browser.evaluate(`scrollY < 2`));

  // 3. Verify Ghost Messaging audio player
  await browser.navigate(`${base}/work/ghost-messaging-app-brand-identity`);
  await waitReady('.project-page');
  await settle(800);
  assert('slug-ghost/player-present', await browser.evaluate(`!!document.querySelector('.project-player-btn') && getComputedStyle(document.querySelector('.project-player')).mixBlendMode === 'difference'`));
  assert('slug-ghost/overflow-0', (await checkOverflow()) === 0);
  await browser.screenshot(`${outDir}/slug-ghost-audio-hero.png`);

  // 4. Verify Canada Goose gallery + directional cursor
  await browser.navigate(`${base}/work/canada-goose-the-art-of-film-berlin-2021`);
  await waitReady('.project-page');
  await settle(800);
  const galY = await browser.evaluate(`document.querySelector('.project-gallery').getBoundingClientRect().top + scrollY - 80`);
  await browser.evaluate(`window.scrollTo(0, ${galY})`);
  await settle(600);
  assert('slug-gallery/initial-legend', await browser.evaluate(`document.querySelector('.project-gallery-legend').textContent.replace(/\\s+/g,'') === '01/05'`));
  const nextHit = await browser.evaluate(`document.querySelector('.project-gallery-hit.is-next').getBoundingClientRect().toJSON()`);
  await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: nextHit.x + nextHit.width / 2, y: nextHit.y + nextHit.height / 2 });
  await settle(600);
  assert('slug-gallery/cursor-next-active', await browser.evaluate(`document.querySelector('.project-gallery-cursor').classList.contains('is-next')`));
  await browser.screenshot(`${outDir}/slug-canadagoose-gallery.png`);
  await browser.evaluate(`document.querySelector('.project-gallery-hit.is-next').click()`);
  await settle(400);
  assert('slug-gallery/next-click-legend', await browser.evaluate(`document.querySelector('.project-gallery-legend').textContent.replace(/\\s+/g,'') === '02/05'`));
  assert('slug-gallery/overflow-0', (await checkOverflow()) === 0);

  // 5. Verify Homepage -> /work/[slug] -> /work client navigation & Homepage Footer fix
  await browser.navigate(base);
  await settle(3500);
  const homeCheck = await browser.evaluate(`({
    showcaseHref: document.querySelector('.work-image-region')?.getAttribute('href'),
    extLabelColor: getComputedStyle(document.querySelector('.footer-externals .tertiary-link-label')).color,
    overflowX: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
  })`);
  assert('home/showcase-internal-href', homeCheck.showcaseHref === '/work/yonex-ezone-espresso-brown');
  assert('home/footer-external-white', homeCheck.extLabelColor === 'rgb(255, 255, 255)');
  assert('home/overflow-0', homeCheck.overflowX === 0);

  // Responsive width sweep on /work/yonex-ezone-espresso-brown
  for (const w of [320, 375, 390, 430, 767, 768, 979, 980, 1024, 1440, 1920]) {
    await browser.viewport(w, 900);
    await settle(250);
    assert(`sweep-${w}px/overflow-0`, (await checkOverflow()) === 0);
  }
} finally {
  await browser.close();
  server.kill();
}

const failedAssertions = assertions.filter(a => !a.pass);
await writeFile(`${outDir}/report.json`, JSON.stringify({ assertions, failedAssertions, errors, warnings, failures }, null, 2));
console.log(`Assertions: ${assertions.length - failedAssertions.length}/${assertions.length} passed`);
console.log(`Errors: ${errors.length}, Warnings: ${warnings.length}, HTTP/Net failures: ${failures.length}`);
if (failedAssertions.length || errors.length || failures.length) {
  console.error('FAILED:', { failedAssertions, errors, failures });
  process.exit(1);
}
