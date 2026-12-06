import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const directory = '.reference/contact';
await mkdir(directory, { recursive: true });

const browser = await launchChrome(9245);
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
    await browser.navigate('https://monopo.london/contact');
    await settle(5500);
    await browser.evaluate(`document.querySelector('.c-AppCookies-btn')?.click();`);
    await settle(900);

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
          styles: Object.fromEntries(['fontSize', 'lineHeight', 'fontWeight', 'color', 'backgroundColor', 'paddingTop', 'paddingBottom'].map(k => [k, s[k]])),
        };
      };
      const selectors = [
        '.c-Header',
        '.c-Header-logo',
        '.c-Contact',
        '.c-Contact-right',
        '.c-Contact-title',
        '.c-Contact-ruler',
        '.c-Contact-section--1',
        '.c-Contact-section--2',
        '.c-Contact-section--3',
        '.c-Contact-section-circles',
        '.c-Contact-section-circles--2',
        '.c-Contact-section-item',
        '.c-Contact-form',
        '.c-Contact-form-info',
        '.c-Footer',
      ];
      return {
        width: innerWidth,
        height: innerHeight,
        scrollHeight: document.documentElement.scrollHeight,
        overflowX: document.documentElement.scrollWidth - innerWidth,
        headerClasses: document.querySelector('.c-Header')?.className || '',
        bodyClasses: document.body.className,
        italicHtmls: [...document.querySelectorAll('.c-Contact-title span, .c-Contact-form-info-title')].map(el => el.innerHTML.trim()),
        elements: selectors.map(sel => ({ selector: sel, data: pick(document.querySelector(sel)) })),
      };
    })()`);

    await browser.screenshot(`${directory}/${name}-01-section1.png`);

    const stops = [
      ['02-section2', `document.querySelector('.c-Contact-section--2').getBoundingClientRect().top + scrollY`],
      ['03-section3', `document.querySelector('.c-Contact-section--3').getBoundingClientRect().top + scrollY`],
      ['04-footer', `document.documentElement.scrollHeight - innerHeight`],
    ];

    for (const [label, expr] of stops) {
      await browser.evaluate(`window.scrollTo(0, Math.max(0, ${expr}))`);
      await settle(1500);
      await browser.screenshot(`${directory}/${name}-${label}.png`);
    }

    console.log(`Captured ${name}: scrollHeight=${measurements[name].scrollHeight}`);
  }

  await writeFile(`${directory}/measurements.json`, JSON.stringify(measurements, null, 2));
  await writeFile(`${directory}/network-urls.json`, JSON.stringify([...requests].sort(), null, 2));
} finally {
  await browser.close();
}
