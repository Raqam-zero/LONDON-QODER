import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const directory = '.reference/services';
await mkdir(directory, { recursive: true });

const browser = await launchChrome(9226);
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
    await browser.navigate('https://monopo.london/services');
    await settle(6500);
    await browser.evaluate(`document.querySelector('.c-AppCookies-btn')?.click();`);
    await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(width * 0.65), y: Math.round(height * 0.42) });
    await settle(1200);

    measurements[name] = await browser.evaluate(`(() => {
      const pick = (el) => {
        if (!el) return null;
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          tag: el.tagName,
          className: typeof el.className === 'string' ? el.className : '',
          text: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 160),
          rect: { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) },
          styles: Object.fromEntries(['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'color', 'backgroundColor', 'marginTop', 'marginBottom', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'width', 'height', 'position', 'display'].map(k => [k, s[k]])),
        };
      };
      const selectors = [
        '.c-Header',
        '.c-Services-intro',
        '.c-Services-intro-title',
        '.c-Services-intro-title-line--0',
        '.c-Services-intro-title-line--1',
        '.c-Services-intro-info',
        '.c-IntroGradient-ruler',
        '.c-Services-section--alt',
        '.c-Services-section-info--sticky',
        '.c-Services-section--alt .t-h2',
        '.c-Services-points',
        '.c-Services-points-item-number',
        '.c-Services-points-item-label',
        '.c-Services-points .t-h4',
        '.c-Services-black',
        '.c-Services-cities',
        '.c-Services-cities .t-h2',
        '.c-Services-section-title',
        '.c-Services-section-justify',
        '.c-Services-callus-img',
        '.c-Services-callus-imgbig',
        '.c-Services-callus-quote',
        '.c-Services-callus-quote-author',
        '.c-Services-works',
        '.c-Services-works-head',
        '.c-Services-works-item',
        '.c-Services-works-item-img',
        '.c-Services-works-item-info-title',
        '.c-Services-black--alt',
        '.c-Services-logos',
        '.c-Services-logos-item',
        '.c-Services-media-table-item',
        '.c-Services-media-table-item-arrow',
        '.c-Services-contact-circles',
        '.c-Services-contact-item',
        '.c-Footer',
      ];
      return {
        width: innerWidth,
        height: innerHeight,
        scrollHeight: document.documentElement.scrollHeight,
        overflowX: document.documentElement.scrollWidth - innerWidth,
        recentWorks: [...document.querySelectorAll('.c-Services-works-item')].map(el => ({
          href: el.getAttribute('href'),
          title: el.querySelector('.c-Services-works-item-info-title')?.textContent?.trim(),
          titleHtml: el.querySelector('.c-Services-works-item-info-title')?.innerHTML?.trim(),
          categories: [...el.querySelectorAll('.c-Services-works-item-info-categories li')].map(li => li.textContent.trim()),
          imgSrc: el.querySelector('img')?.getAttribute('data-src') || el.querySelector('img')?.getAttribute('src'),
        })),
        italicHtmls: [...document.querySelectorAll('h1 span, .c-Services-section-title, .c-Services-works-title')].map(el => el.innerHTML.trim()),
        clientLogos: [...document.querySelectorAll('.c-Services-logos-item img')].map(img => ({ src: img.src, w: img.naturalWidth, h: img.naturalHeight, rectW: Math.round(img.getBoundingClientRect().width), rectH: Math.round(img.getBoundingClientRect().height) })),
        elements: selectors.map(sel => ({ selector: sel, data: pick(document.querySelector(sel)) })),
      };
    })()`);

    await browser.screenshot(`${directory}/${name}-01-hero.png`);

    const stops = [
      ['02-services-intro', `document.querySelector('.c-Services-section--alt').getBoundingClientRect().top + scrollY - 80`],
      ['03-points', `document.querySelector('.c-Services-points').getBoundingClientRect().top + scrollY - 120`],
      ['04-callus-1', `document.querySelectorAll('.c-Services-black')[0].getBoundingClientRect().top + scrollY`],
      ['05-callus-2', `document.querySelectorAll('.c-Services-black .c-Services-section')[1].getBoundingClientRect().top + scrollY - 40`],
      ['06-callus-2-img', `document.querySelectorAll('.c-Services-callus-imgbig')[0].getBoundingClientRect().top + scrollY - 80`],
      ['07-callus-3', `document.querySelectorAll('.c-Services-black .c-Services-section')[2].getBoundingClientRect().top + scrollY - 40`],
      ['08-works', `document.querySelector('.c-Services-works').getBoundingClientRect().top + scrollY - 20`],
      ['09-clients', `document.querySelector('.c-Services-black--alt').getBoundingClientRect().top + scrollY`],
      ['10-awards', `document.querySelector('.c-Services-media').closest('.c-Services-section').getBoundingClientRect().top + scrollY - 40`],
      ['11-contact', `document.querySelector('.c-Services-contact-circles').closest('.c-Services-section').getBoundingClientRect().top + scrollY - 60`],
      ['12-footer', `document.documentElement.scrollHeight - innerHeight`],
    ];

    for (const [label, expr] of stops) {
      await browser.evaluate(`window.scrollTo(0, Math.max(0, ${expr}))`);
      await settle(1600);
      await browser.screenshot(`${directory}/${name}-${label}.png`);
    }

    if (!touch) {
      // Hover Yonex image for CursorTrigger ("VIEW PROJECT") + hover zoom
      await browser.evaluate(`window.scrollTo(0, document.querySelectorAll('.c-Services-callus-imgbig')[0].getBoundingClientRect().top + scrollY - 80)`);
      await settle(1200);
      const yonexRect = await browser.evaluate(`document.querySelectorAll('.c-Services-callus-imgbig')[0].getBoundingClientRect().toJSON()`);
      await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(yonexRect.x + yonexRect.width * 0.5), y: Math.round(yonexRect.y + yonexRect.height * 0.5) });
      await settle(1000);
      await browser.screenshot(`${directory}/${name}-hover-yonex.png`);

      // Hover first Recent work card for brush reveal
      await browser.evaluate(`window.scrollTo(0, document.querySelector('.c-Services-works').getBoundingClientRect().top + scrollY + 120)`);
      await settle(1200);
      const cardRect = await browser.evaluate(`document.querySelector('.c-Services-works-item-img').getBoundingClientRect().toJSON()`);
      await browser.command('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(cardRect.x + cardRect.width * 0.5), y: Math.round(cardRect.y + cardRect.height * 0.45) });
      await settle(1000);
      await browser.screenshot(`${directory}/${name}-hover-workcard.png`);
    }

    console.log(`Captured ${name}: scrollHeight=${measurements[name].scrollHeight}`);
  }

  await writeFile(`${directory}/measurements.json`, JSON.stringify(measurements, null, 2));
  await writeFile(`${directory}/network-urls.json`, JSON.stringify([...requests].sort(), null, 2));
} finally {
  await browser.close();
}
