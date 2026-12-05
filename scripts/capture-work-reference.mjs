import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { launchChrome, settle } from './cdp.mjs';

const directory = '.reference/work';
await mkdir(directory, { recursive: true });
const html = await readFile(`${directory}/index.html`, 'utf8');
const urls = [...new Set([...html.matchAll(/(?:src|href)="([^"]+(?:\.js|\.css)[^"]*)"/g)].map(match => new URL(match[1], 'https://monopo.london').href))];
await Promise.all(urls.map(async url => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  await writeFile(`${directory}/${path.basename(new URL(url).pathname)}`, await response.text());
}));
const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(match => match[1]).join('\n');
await writeFile(`${directory}/inline.pretty.css`, css.replaceAll('}', '}\n').replaceAll('{', ' {\n  ').replaceAll(';', ';\n  '));
const browser = await launchChrome(9225);
const requests = new Set();
const measurements = {};
browser.on('Network.requestWillBeSent', event => requests.add(event.request.url));
try {
  for (const [name, width, height, touch] of [['desktop',1440,900,false],['tablet',768,1024,true],['mobile',390,844,true]]) {
    await browser.viewport(width,height);
    await browser.command('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1});
    await browser.navigate('https://monopo.london/work');
    await settle(6500);
    await browser.evaluate(`document.querySelector('.c-AppCookies-btn')?.click();`);
    await browser.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:width-30,y:height-30});
    await settle(1200);
    measurements[name] = await browser.evaluate(`({width:innerWidth,height:innerHeight,scrollHeight:document.documentElement.scrollHeight,filters:[...document.querySelectorAll('select')].map(e=>({html:e.outerHTML,rect:e.getBoundingClientRect().toJSON()})),elements:[...document.querySelectorAll('h1,.c-Works,.c-Works-item,.c-Works-item-info,.c-Works-item-info-title,.c-Works-item-info-categories,.c-Works-item-image,.c-Works-collection,.c-Works-collection-head-title,.c-Footer')].slice(0,22).map(e=>({class:e.className,text:e.textContent.slice(0,140),rect:e.getBoundingClientRect().toJSON(),styles:Object.fromEntries(['fontSize','lineHeight','padding','margin','width','height','position','display','color','backgroundColor'].map(k=>[k,getComputedStyle(e)[k]]))}))})`);
    await browser.screenshot(`${directory}/${name}-hero.png`);
    for(const [state,expression] of [['grid',`innerHeight*.82`],['middle',`document.querySelectorAll('.c-Works-item')[9]?.getBoundingClientRect().top+scrollY-150`],['collections',`document.querySelector('.c-Works-collection').getBoundingClientRect().top+scrollY-40`],['footer',`document.documentElement.scrollHeight-innerHeight`]]) {
      await browser.evaluate(`window.scrollTo(0,${expression})`);
      await settle(2000);
      await browser.screenshot(`${directory}/${name}-${state}.png`);
    }
    if(!touch) {
      await browser.evaluate(`window.scrollTo(0,innerHeight*.82)`);await settle(1000);
      const rect = await browser.evaluate(`document.querySelector('.c-Works-item').getBoundingClientRect().toJSON()`);
      await browser.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:rect.x+rect.width/2,y:Math.max(80,rect.y+rect.height/3)});await settle(1200);
      await browser.screenshot(`${directory}/${name}-hover.png`);
    }
    console.log(`Reference captured: ${name}`);
  }
  await writeFile(`${directory}/measurements.json`, JSON.stringify(measurements,null,2));
  await writeFile(`${directory}/network-urls.json`, JSON.stringify([...requests],null,2));
} finally { await browser.close(); }
