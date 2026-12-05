import { launchChrome, settle } from './cdp.mjs';
import { writeFile } from 'node:fs/promises';
const browser = await launchChrome(9226);
const report = {};
try {
  for(const [name,width,height,touch] of [['desktop',1440,900,false],['tablet',768,1024,true],['mobile',390,844,true]]) {
    await browser.viewport(width,height);
    await browser.command('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1});
    await browser.navigate('https://monopo.london/work');await settle(5000);
    await browser.evaluate(`document.querySelector('.c-AppCookies-btn')?.click()`);await settle(1000);
    report[name] = await browser.evaluate(`({cookies:document.querySelector('.c-AppCookies')?.outerHTML,header:document.querySelector('.c-Header')?.innerText,gradient:document.querySelector('monopo-gradient')?.outerHTML.slice(0,2000),styles:[...document.querySelectorAll('.c-Works-intro,.c-Works-intro-body,.c-Works-collection,.c-Works-collection-head,.c-Works-collection-content,.c-Footer,.c-Header-burger')].map(e=>({class:e.className,rect:e.getBoundingClientRect().toJSON()}))})`);
    await browser.screenshot(`.reference/work/${name}-hero-clean.png`);
    await browser.evaluate(`window.scrollTo(0,document.querySelector('.c-Works-collection').getBoundingClientRect().top+scrollY-40)`);await settle(2200);
    await browser.screenshot(`.reference/work/${name}-collections-clean.png`);
    await browser.evaluate(`document.querySelector('.c-Works-collection-refresh').click()`);await settle(1600);
    await browser.screenshot(`.reference/work/${name}-collection-next.png`);
    await browser.evaluate(`window.scrollTo(0,document.documentElement.scrollHeight)`);await settle(1800);
    await browser.screenshot(`.reference/work/${name}-footer-clean.png`);
    await browser.evaluate(`window.scrollTo(0,document.querySelector('.c-Works-content').getBoundingClientRect().top+scrollY)`);await settle(1500);
    if(touch&&width<768) await browser.evaluate(`const e=document.querySelector('select');e.value='brand-design';e.dispatchEvent(new Event('change',{bubbles:true}))`);
    else await browser.evaluate(`[...document.querySelectorAll('.c-Works-filters-list button')].find(e=>e.textContent.includes('Brand design')).click()`);
    await settle(1800);await browser.screenshot(`.reference/work/${name}-filter.png`);
    report[name].filtered = await browser.evaluate(`({count:document.querySelectorAll('.c-Works-content .c-Works-item').length,scrollY})`);
    await browser.evaluate(`document.querySelector('.c-Header-burger')?.click();document.querySelector('.c-Navigation-burger')?.click()`);await settle(1200);
    await browser.screenshot(`.reference/work/${name}-menu.png`);
    report[name].menu=await browser.evaluate(`({header:document.querySelector('.c-Header')?.className,navigation:document.querySelector('.c-Navigation')?.className})`);
    console.log(`Additional reference states: ${name}`);
  }
  await writeFile('.reference/work/states.json',JSON.stringify(report,null,2));
} finally { await browser.close(); }
