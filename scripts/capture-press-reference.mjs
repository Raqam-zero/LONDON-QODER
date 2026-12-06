import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const directory = '.reference/press';
await mkdir(directory, { recursive: true });

const browser = await launchChrome(9247);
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
    await browser.navigate('https://monopo.london/press');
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
          styles: Object.fromEntries(['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'color', 'backgroundColor', 'paddingTop', 'paddingBottom', 'marginTop', 'marginBottom', 'gap', 'gridTemplateColumns'].map(k => [k, s[k]])),
        };
      };
      const selectors = [
        '.c-Header',
        '.c-Press',
        '.c-Press-intro',
        '.c-Press-intro h1',
        '.c-Press-intro-content',
        '.c-Press-intro-list',
        '.c-Press-intro-link',
        '.Collapse-header',
        '.c-Press-featured',
        '.c-Press-featured-content',
        '.c-PressItem',
        '.c-PressItem-head',
        '.c-PressItem-img',
        '.c-PressItem-foot .t-h4',
        '.c-PressItem-foot-btn',
        '.c-Press-content--1',
        '.c-PressSeries',
        '.c-PressSeries-head',
        '.c-PressSeries-head-title',
        '.c-PressSeries-head-tag',
        '.c-PressSeries-titles-item h4',
        '.c-PressSeries-titles-item-index',
        '.c-Press-content--2',
        '.c-Press-more',
        '.c-Press-more button',
        '.c-Press-contact',
        '.c-Press-contact-title',
        '.c-Press-contact-description',
        '.c-Press-contact-links-item',
        '.c-Footer',
      ];
      return {
        width: innerWidth,
        height: innerHeight,
        scrollHeight: document.documentElement.scrollHeight,
        overflowX: document.documentElement.scrollWidth - innerWidth,
        headerClasses: document.querySelector('.c-Header')?.className || '',
        bodyBg: getComputedStyle(document.body).backgroundColor,
        pressItemsCount: document.querySelectorAll('.c-PressItem').length,
        italicHtmls: [...document.querySelectorAll('.c-Press-intro-link-label, .Collapse-header span, .c-PressSeries-titles-item h4, .c-Press-contact-links-item-label')].map(el => el.innerHTML.trim()),
        elements: selectors.map(sel => ({ selector: sel, data: pick(document.querySelector(sel)) })),
      };
    })()`);

    await browser.screenshot(`${directory}/${name}-01-intro.png`);

    const stops = [
      ['02-featured', `document.querySelector('.c-Press-featured').getBoundingClientRect().top + scrollY - 40`],
      ['03-grid1', `document.querySelector('.c-Press-content--1').getBoundingClientRect().top + scrollY - 40`],
      ['04-series-vol1', `document.querySelector('.c-PressSeries').getBoundingClientRect().top + scrollY + 20`],
      ['05-series-vol2', `document.querySelector('.c-PressSeries').getBoundingClientRect().top + scrollY + innerHeight`],
      ['06-grid2', `document.querySelector('.c-Press-content--2').getBoundingClientRect().top + scrollY - 40`],
      ['07-more', `document.querySelector('.c-Press-more').getBoundingClientRect().top + scrollY - innerHeight * 0.4`],
      ['08-contact', `document.querySelector('.c-Press-contact').getBoundingClientRect().top + scrollY - 40`],
      ['09-footer', `document.documentElement.scrollHeight - innerHeight`],
    ];

    for (const [label, expr] of stops) {
      await browser.evaluate(`window.scrollTo(0, Math.max(0, ${expr}))`);
      await settle(1400);
      await browser.screenshot(`${directory}/${name}-${label}.png`);
    }

    console.log(`Captured ${name}: scrollHeight=${measurements[name].scrollHeight}, items=${measurements[name].pressItemsCount}`);
  }

  await writeFile(`${directory}/measurements.json`, JSON.stringify(measurements, null, 2));
  await writeFile(`${directory}/network-urls.json`, JSON.stringify([...requests].sort(), null, 2));
} finally {
  await browser.close();
}
