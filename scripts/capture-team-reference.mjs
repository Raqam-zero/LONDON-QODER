import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const directory = '.reference/team';
await mkdir(directory, { recursive: true });

const browser = await launchChrome(9240);
const requests = new Set();
const measurements = {};
browser.on('Network.requestWillBeSent', event => requests.add(event.request.url));

try {
  for (const [name, width, height, touch] of [
    ['desktop', 1440, 900, false],
    ['tablet', 768, 1024, true],
    ['mobile', 390, 844, true],
  ]) {
    await browser.viewport(width, height);
    await browser.command('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: touch ? 5 : 1 });
    await browser.navigate('https://monopo.london/team');
    await settle(6000);
    await browser.evaluate(`document.querySelector('.c-AppCookies-btn')?.click();`);
    await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(width * 0.65), y: Math.round(height * 0.42) });
    await settle(1000);

    measurements[name] = await browser.evaluate(`(() => {
      const pick = (el) => {
        if (!el) return null;
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          tag: el.tagName,
          className: typeof el.className === 'string' ? el.className : '',
          text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 140),
          rect: { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) },
          styles: Object.fromEntries(['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'color', 'backgroundColor', 'marginTop', 'marginBottom', 'paddingTop', 'paddingBottom'].map(k => [k, s[k]])),
        };
      };
      const selectors = [
        '.c-Team-intro',
        '.c-Team-intro-title',
        '.c-Team-intro-title-line--0',
        '.c-Team-intro-title-line--1',
        '.c-Team-intro-title-line--2',
        '.c-Team-intro-foot',
        '.c-Team-intro-foot-info',
        '.c-Team-members',
        '.c-Team-title',
        '.c-Team-item',
        '.c-Team-item-img',
        '.c-Team-item-info-title',
        '.c-Team-weare',
        '.c-Team-weare-title',
        '.c-Team-weare-foot',
        '.c-Team-section',
        '.c-Team-section-title',
        '.c-Team-network',
        '.c-Team-network-img',
        '.c-Team-network-info',
        '.c-PixiGallery',
        '.c-Team-contact-info',
        '.c-Team-contact-circles',
        '.c-Footer',
      ];
      return {
        width: innerWidth,
        height: innerHeight,
        scrollHeight: document.documentElement.scrollHeight,
        overflowX: document.documentElement.scrollWidth - innerWidth,
        italicHtmls: [...document.querySelectorAll('h1 span, .c-Team-title h2, .c-Team-weare-title-line > span, .c-Team-section-title, .c-Team-contact-info-title')].map(el => el.innerHTML.trim()),
        elements: selectors.map(sel => ({ selector: sel, data: pick(document.querySelector(sel)) })),
      };
    })()`);

    await browser.screenshot(`${directory}/${name}-01-hero.png`);

    const stops = [
      ['02-members', `document.querySelector('.c-Team-members').getBoundingClientRect().top + scrollY - 80`],
      ['03-weare', `document.querySelector('.c-Team-weare').getBoundingClientRect().top + scrollY`],
      ['04-tokyo', `document.querySelectorAll('.c-Team-section')[0].getBoundingClientRect().top + scrollY - 40`],
      ['05-london', `document.querySelectorAll('.c-Team-section')[1].getBoundingClientRect().top + scrollY - 40`],
      ['06-network', `document.querySelector('.c-Team-network').getBoundingClientRect().top + scrollY`],
      ['07-community', `document.querySelectorAll('.c-Team-section')[2].getBoundingClientRect().top + scrollY - 40`],
      ['08-studio', `document.querySelectorAll('.c-Team-section')[3].getBoundingClientRect().top + scrollY - 40`],
      ['09-jobs', `document.querySelectorAll('.c-Team-section')[4].getBoundingClientRect().top + scrollY - 40`],
      ['10-footer', `document.documentElement.scrollHeight - innerHeight`],
    ];

    for (const [label, expr] of stops) {
      await browser.evaluate(`window.scrollTo(0, Math.max(0, ${expr}))`);
      await settle(1500);
      await browser.screenshot(`${directory}/${name}-${label}.png`);
    }

    if (!touch) {
      await browser.evaluate(`window.scrollTo(0, document.querySelectorAll('.c-Team-section')[3].getBoundingClientRect().top + scrollY - 40)`);
      await settle(900);
      const galRect = await browser.evaluate(`document.querySelector('.c-PixiGallery').getBoundingClientRect().toJSON()`);
      await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(galRect.x + galRect.width * 0.75), y: Math.round(galRect.y + galRect.height * 0.5) });
      await settle(900);
      await browser.screenshot(`${directory}/${name}-hover-studio.png`);
    }

    console.log(`Captured ${name}: scrollHeight=${measurements[name].scrollHeight}`);
  }

  await writeFile(`${directory}/measurements.json`, JSON.stringify(measurements, null, 2));
  await writeFile(`${directory}/network-urls.json`, JSON.stringify([...requests].sort(), null, 2));
} finally {
  await browser.close();
}
