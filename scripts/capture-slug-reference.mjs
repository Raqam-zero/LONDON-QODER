import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const outDir = '.reference/live-audit';
await mkdir(outDir, { recursive: true });

const browser = await launchChrome(9226);
const netUrls = new Set();
browser.on('Network.requestWillBeSent', e => netUrls.add(e.request.url));

try {
  // 1. Live /work with real WebGL!
  await browser.viewport(1440, 900);
  await browser.command('Emulation.setTouchEmulationEnabled', { enabled: false });
  await browser.navigate('https://monopo.london/work');
  await settle(5500);
  await browser.evaluate(`document.querySelector('.c-AppCookies-btn')?.click();`);
  await settle(1000);

  const workAudit = await browser.evaluate(`({
    webgl: !!document.createElement('canvas').getContext('webgl2'),
    gradientShadowCanvas: (() => {
      const g = document.querySelector('monopo-gradient');
      const c = g?.shadowRoot?.querySelector('canvas') || g?.querySelector('canvas');
      return { tag: !!g, attrs: g ? Object.fromEntries([...g.attributes].map(a=>[a.name,a.value])) : null, hasShadow: !!g?.shadowRoot, canvasW: c?.width, canvasH: c?.height, rect: g?.getBoundingClientRect()?.toJSON() };
    })(),
    pixiCanvases: [...document.querySelectorAll('canvas')].map(c => ({ class: c.className, w: c.width, h: c.height, rect: c.getBoundingClientRect().toJSON() })),
    rulerRect: document.querySelector('.c-Works-filters-ruler')?.getBoundingClientRect()?.toJSON(),
    listRect: document.querySelector('.c-Works-filters-list')?.getBoundingClientRect()?.toJSON(),
    filterItems: [...document.querySelectorAll('.c-Works-filters-list li')].map(li => ({ text: li.textContent.trim(), rect: li.getBoundingClientRect().toJSON() })),
    rulerCms: [...document.querySelectorAll('.c-Works-filters-ruler-cm')].map(cm => cm.getBoundingClientRect().toJSON()),
    footerTitleHTML: document.querySelector('.c-Footer-title')?.innerHTML,
    newsBadge: document.querySelector('.c-Header-nav-link small')?.outerHTML || null,
  })`);
  await writeFile(`${outDir}/work-audit.json`, JSON.stringify(workAudit, null, 2));
  console.log('LIVE /work webgl:', workAudit.webgl, 'gradient:', JSON.stringify(workAudit.gradientShadowCanvas), 'newsBadge:', workAudit.newsBadge);
  console.log('LIVE /work rulerRect vs listRect:', JSON.stringify({ ruler: workAudit.rulerRect, list: workAudit.listRect }));

  await browser.screenshot(`${outDir}/work-desktop-hero.png`);
  await browser.evaluate(`window.scrollTo(0, innerHeight * 0.82)`);
  await settle(1500);
  await browser.screenshot(`${outDir}/work-desktop-grid.png`);
  await browser.evaluate(`window.scrollTo(0, document.querySelector('.c-Works-collection').getBoundingClientRect().top + scrollY - 40)`);
  await settle(1500);
  await browser.screenshot(`${outDir}/work-desktop-collections.png`);
  await browser.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight - innerHeight)`);
  await settle(1500);
  const footerAtBottom = await browser.evaluate(`({
    scrollY,
    maxScroll: document.documentElement.scrollHeight - innerHeight,
    footerRect: document.querySelector('.c-Footer')?.getBoundingClientRect()?.toJSON(),
    footerInnerRect: document.querySelector('.c-Footer-inner')?.getBoundingClientRect()?.toJSON(),
    footerInnerTransform: getComputedStyle(document.querySelector('.c-Footer-inner')).transform,
    externals: [...document.querySelectorAll('.c-Footer-externals a')].map(a => ({
      text: a.textContent.trim(),
      rect: a.getBoundingClientRect().toJSON(),
      iconRect: a.querySelector('.t-link-tertiary-icon')?.getBoundingClientRect()?.toJSON(),
      labelRect: a.querySelector('.t-link-tertiary-label')?.getBoundingClientRect()?.toJSON(),
      labelColor: getComputedStyle(a.querySelector('.t-link-tertiary-label')).color,
      iconColor: getComputedStyle(a.querySelector('.t-link-tertiary-icon')).color,
    })),
  })`);
  await writeFile(`${outDir}/footer-audit.json`, JSON.stringify(footerAtBottom, null, 2));
  await browser.screenshot(`${outDir}/work-desktop-footer.png`);

  // 2. Live /work/yonex-ezone-espresso-brown across Desktop (1440x900), Tablet (768x1024), Mobile (390x844)!
  const slugMeasurements = {};
  for (const [vpName, w, h, touch] of [['desktop', 1440, 900, false], ['tablet', 768, 1024, true], ['mobile', 390, 844, true]]) {
    await browser.viewport(w, h);
    await browser.command('Emulation.setTouchEmulationEnabled', { enabled: touch, ...(touch ? { maxTouchPoints: 5 } : {}) });
    await browser.navigate('https://monopo.london/work/yonex-ezone-espresso-brown');
    await settle(5500);
    await browser.evaluate(`document.querySelector('.c-AppCookies-btn')?.click();`);
    await settle(800);

    slugMeasurements[vpName] = await browser.evaluate(`({
      width: innerWidth,
      height: innerHeight,
      scrollHeight: document.documentElement.scrollHeight,
      headerBack: (() => {
        const el = document.querySelector('.c-Header-back');
        return el ? { text: el.textContent.trim(), rect: el.getBoundingClientRect().toJSON(), display: getComputedStyle(el).display } : null;
      })(),
      sections: [...document.querySelectorAll('.c-Project > div > section, .c-Project > section, .c-Project-intro, .c-Project-subintro, .c-Project-credits, .c-PixiRelatedProjects')].map(s => ({
        class: s.className,
        rect: s.getBoundingClientRect().toJSON(),
        styles: Object.fromEntries(['paddingTop','paddingBottom','marginTop','marginBottom','backgroundColor','color'].map(k => [k, getComputedStyle(s)[k]]))
      })),
      introElements: Object.fromEntries(['h1','.c-Project-intro-live','.c-Project-intro-inner-left','.c-Project-intro-inner-right','.c-Project-intro-inner-right-img'].map(sel => {
        const el = document.querySelector(sel);
        return [sel, el ? { rect: el.getBoundingClientRect().toJSON(), fontSize: getComputedStyle(el).fontSize } : null];
      }))
    })`);

    await browser.screenshot(`${outDir}/slug-${vpName}-hero.png`);
    await browser.evaluate(`window.scrollTo(0, document.querySelector('.c-Project-subintro').getBoundingClientRect().top + scrollY - 80)`);
    await settle(1500);
    await browser.screenshot(`${outDir}/slug-${vpName}-subintro.png`);
    await browser.evaluate(`window.scrollTo(0, document.querySelector('.c-Project-text').getBoundingClientRect().top + scrollY - 80)`);
    await settle(1500);
    await browser.screenshot(`${outDir}/slug-${vpName}-text-twocol.png`);
    await browser.evaluate(`window.scrollTo(0, document.querySelector('.c-Project-video').getBoundingClientRect().top + scrollY - 80)`);
    await settle(1500);
    await browser.screenshot(`${outDir}/slug-${vpName}-video.png`);
    await browser.evaluate(`window.scrollTo(0, document.querySelector('.c-Project-credits').getBoundingClientRect().top + scrollY - 40)`);
    await settle(1500);
    await browser.screenshot(`${outDir}/slug-${vpName}-credits.png`);
    await browser.evaluate(`window.scrollTo(0, document.querySelector('.c-PixiRelatedProjects').getBoundingClientRect().top + scrollY - 80)`);
    await settle(1500);
    if (!touch) {
      const linkRect = await browser.evaluate(`document.querySelector('.c-PixiRelatedProjects .js-project')?.getBoundingClientRect()?.toJSON()`);
      if (linkRect) {
        await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: linkRect.x + linkRect.width / 2, y: linkRect.y + linkRect.height / 2 });
        await settle(1000);
      }
    }
    await browser.screenshot(`${outDir}/slug-${vpName}-related.png`);
  }

  // Also capture audio player on ghost-messaging-app-brand-identity and gallery on canada-goose-the-art-of-film-berlin-2021!
  await browser.viewport(1440, 900);
  await browser.command('Emulation.setTouchEmulationEnabled', { enabled: false });
  await browser.navigate('https://monopo.london/work/ghost-messaging-app-brand-identity');
  await settle(4500);
  await browser.screenshot(`${outDir}/slug-ghost-audio-hero.png`);

  await browser.navigate('https://monopo.london/work/canada-goose-the-art-of-film-berlin-2021');
  await settle(4500);
  await browser.evaluate(`window.scrollTo(0, document.querySelector('.c-Project-gallery').getBoundingClientRect().top + scrollY - 80)`);
  await settle(1500);
  const galRect = await browser.evaluate(`document.querySelector('.c-PixiGallery-next')?.getBoundingClientRect()?.toJSON()`);
  if (galRect) {
    await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: galRect.x + galRect.width / 2, y: galRect.y + galRect.height / 2 });
    await settle(1000);
  }
  await browser.screenshot(`${outDir}/slug-canadagoose-gallery.png`);

  await writeFile(`${outDir}/slug-measurements.json`, JSON.stringify(slugMeasurements, null, 2));
  await writeFile(`${outDir}/network-urls.json`, JSON.stringify([...netUrls], null, 2));
  console.log('ALL LIVE CAPTURES COMPLETE!');
} finally {
  await browser.close();
}
