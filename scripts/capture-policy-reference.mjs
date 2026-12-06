import { mkdir, writeFile } from 'node:fs/promises';
import { launchChrome, settle } from './cdp.mjs';

const directory = '.reference/policy';
await mkdir(directory, { recursive: true });

const browser = await launchChrome(9249);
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
    await browser.navigate('https://monopo.london/policy');
    await settle(5000);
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
          styles: Object.fromEntries(['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing', 'color', 'backgroundColor', 'paddingTop', 'paddingBottom', 'marginTop', 'marginBottom'].map(k => [k, s[k]])),
        };
      };
      const selectors = [
        '.c-Header',
        '.c-Policy',
        '.c-Policy h1',
        '.c-Policy .t-wysiwyg',
        '.c-Policy .t-wysiwyg h2',
        '.c-Policy .t-wysiwyg h3',
        '.c-Policy .t-wysiwyg h4',
        '.c-Policy .t-wysiwyg p',
        '.c-Policy .t-wysiwyg ul',
        '.c-Policy .t-wysiwyg li',
        '.c-Policy .t-wysiwyg a',
        '.c-Footer',
      ];
      return {
        width: innerWidth,
        height: innerHeight,
        scrollHeight: document.documentElement.scrollHeight,
        overflowX: document.documentElement.scrollWidth - innerWidth,
        headerClasses: document.querySelector('.c-Header')?.className || '',
        bodyBg: getComputedStyle(document.body).backgroundColor,
        bodyColor: getComputedStyle(document.body).color,
        h1Html: document.querySelector('h1')?.innerHTML?.trim() || '',
        wysiwygHtml: document.querySelector('.t-wysiwyg')?.innerHTML?.slice(0, 1200) || '',
        elements: selectors.map(sel => ({ selector: sel, data: pick(document.querySelector(sel)) })),
      };
    })()`);

    await browser.screenshot(`${directory}/${name}-01-top.png`);

    await browser.evaluate(`window.scrollTo(0, Math.round((document.documentElement.scrollHeight - innerHeight) * 0.45))`);
    await settle(1200);
    await browser.screenshot(`${directory}/${name}-02-mid.png`);

    await browser.evaluate(`window.scrollTo(0, document.documentElement.scrollHeight - innerHeight)`);
    await settle(1200);
    await browser.screenshot(`${directory}/${name}-03-footer.png`);

    console.log(`Captured ${name}: scrollHeight=${measurements[name].scrollHeight}, overflowX=${measurements[name].overflowX}`);
  }

  await writeFile(`${directory}/measurements.json`, JSON.stringify(measurements, null, 2));
  await writeFile(`${directory}/network-urls.json`, JSON.stringify([...requests].sort(), null, 2));
} finally {
  await browser.close();
}
