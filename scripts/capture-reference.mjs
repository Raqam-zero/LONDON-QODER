import { launchChrome, settle } from './cdp.mjs';
import { writeFile } from 'node:fs/promises';

const browser = await launchChrome();
const inspection = {};
const requests = new Set();
browser.on('Network.responseReceived', event => requests.add(event.response.url));
for (const [name, width, height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]) {
  await browser.viewport(width,height);
  await browser.navigate('https://monopo.london/');
  await settle(6500);
  inspection[name] = await browser.evaluate(`(() => {
    const selectors=['.p-Index','.p-Index-intro','.p-Index-title','.p-Index-description','.p-Index-slider','.p-Index-projects','.c-Header','.c-Footer','h1','h2','h3','canvas'];
    return {width:innerWidth,height:innerHeight,scrollHeight:document.documentElement.scrollHeight,body:document.body.innerText,images:[...document.images].map(i=>({src:i.currentSrc,width:i.naturalWidth,height:i.naturalHeight,class:i.className})),elements:selectors.flatMap(s=>[...document.querySelectorAll(s)].map(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return {selector:s,class:e.className,text:e.innerText?.slice(0,500),rect:{x:r.x,y:r.y,width:r.width,height:r.height},style:{font:c.font,fontSize:c.fontSize,lineHeight:c.lineHeight,color:c.color,padding:c.padding,position:c.position,transform:c.transform}}})),structure:[...document.querySelectorAll('main,section,[class*="p-Index"],[class*="c-Header"],[class*="c-Footer"]')].map(e=>({tag:e.tagName,class:e.className,text:e.children.length?undefined:e.innerText}))};
  })()`);
  await browser.screenshot(`.reference/${name}-hero.png`);
  for (const [state, y] of [['mid',Math.round(height*.75)],['work',height+250],['work-end',height*3],['footer',inspection[name].scrollHeight-height]]) {
    await browser.evaluate(`window.scrollTo(0,${y})`);
    await settle(2200);
    await browser.screenshot(`.reference/${name}-${state}.png`);
  }
  await browser.evaluate('window.scrollTo(0,0)');
  await settle(1200);
}
await writeFile('.reference/browser-inspection.json', JSON.stringify(inspection,null,2));
await writeFile('.reference/network-urls.json', JSON.stringify([...requests],null,2));
await browser.close();
console.log('Reference screenshots and computed measurements saved for all three viewports.');
