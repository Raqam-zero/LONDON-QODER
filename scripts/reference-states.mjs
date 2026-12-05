import { launchChrome, settle } from './cdp.mjs';
import { readFile, writeFile, readdir } from 'node:fs/promises';
const browser=await launchChrome(9223);
const measurements={};
for(const [name,width,height,touch] of [['desktop',1440,900,false],['tablet-touch',768,1024,true],['mobile-touch',390,844,true]]) {
  await browser.viewport(width,height);
  await browser.command('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1});
  await browser.navigate('https://monopo.london/');await settle(5500);
  await browser.evaluate('document.querySelector(".c-AppCookies-btn")?.click()');
  await browser.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:width-100,y:180});await settle(1800);
  await browser.screenshot(`.reference/${name}-clean-hero.png`);
  measurements[name]=await browser.evaluate(`({touch:document.documentElement.className,body:document.body.className,items:[...document.querySelectorAll('.c-PixiIntro-title,.c-Home-sticky,.c-Home-project-image,.c-Footer-inner,.c-Navigation-burger')].map(e=>{const r=e.getBoundingClientRect();return {class:e.className,x:r.x,y:r.y,width:r.width,height:r.height,display:getComputedStyle(e).display}})})`);
  for(let i=0;i<4;i++) {await browser.evaluate(`window.scrollTo(0,${(i+1)*height})`);await settle(1700);await browser.screenshot(`.reference/${name}-project-${i+1}.png`);}
  await browser.evaluate('document.querySelector(".c-Navigation-burger")?.click()');await settle(1200);await browser.screenshot(`.reference/${name}-menu.png`);
  await browser.evaluate('document.querySelector(".c-Navigation-burger")?.click()');
}
const files=(await readdir('public/images')).concat(['../favicon.png']);
const dimensions=[];
await browser.navigate('about:blank');
for(const file of files){
  const buffer=await readFile(`public/images/${file}`),ext=file.split('.').pop(),mime=ext==='svg'?'image/svg+xml':ext==='jpg'?'image/jpeg':'image/png';
  const result=await browser.evaluate(`new Promise(resolve=>{const i=new Image();i.onload=()=>resolve({width:i.naturalWidth,height:i.naturalHeight});i.onerror=()=>resolve({error:true});i.src='data:${mime};base64,${buffer.toString('base64')}';})`);
  dimensions.push({file:`public/images/${file}`,bytes:buffer.length,...result});
}
await writeFile('.reference/asset-dimensions.json',JSON.stringify(dimensions,null,2));
await writeFile('.reference/state-measurements.json',JSON.stringify(measurements,null,2));
await browser.close();console.log(JSON.stringify({dimensions,measurements},null,2));
