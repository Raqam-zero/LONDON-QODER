import { launchChrome, settle } from './cdp.mjs';
import { mkdir, writeFile, readFile } from 'node:fs/promises';

const base=process.argv[2]||'http://127.0.0.1:3000';
await mkdir('.reference/work/rebuild',{recursive:true});
const browser=await launchChrome(9227);
const errors=[],warnings=[],failures=[],assertions=[];
const results={};
const catalog=JSON.parse(await readFile('public/work/catalog.json','utf8'));
browser.on('Runtime.exceptionThrown',event=>errors.push(event.exceptionDetails.exception?.description||event.exceptionDetails.text));
browser.on('Runtime.consoleAPICalled',event=>{if(['error','warning'].includes(event.type))(event.type==='error'?errors:warnings).push(event.args.map(arg=>arg.value||arg.description).join(' '));});
browser.on('Network.responseReceived',event=>{if(event.response.status>=400)failures.push({status:event.response.status,url:event.response.url});});
browser.on('Network.loadingFailed',event=>{if(!event.canceled)failures.push({error:event.errorText,type:event.type});});
const check=(name,value)=>assertions.push({name,pass:!!value});
const ready=()=>browser.evaluate(`new Promise((resolve,reject)=>{const start=performance.now();const check=()=>{if(document.querySelector('.work-page.is-ready'))resolve(true);else if(performance.now()-start>20000)reject(new Error('Work did not become ready'));else requestAnimationFrame(check);};check();})`);
const decode=()=>browser.evaluate(`Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;}).map(e=>{e.loading='eager';return e.decode();}))`);
const measure=()=>browser.evaluate(`({width:innerWidth,height:innerHeight,scrollY,scrollHeight:document.documentElement.scrollHeight,overflowX:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),images:[...document.images].map(e=>({src:e.currentSrc,loaded:e.complete&&e.naturalWidth>0})),geometry:[...document.querySelectorAll('#work-heading,.work-intro,.work-intro-body,.work-catalog .work-card-image,.work-collections,.work-collection-head,.footer')].slice(0,7).map(e=>({class:e.className,rect:e.getBoundingClientRect().toJSON(),font:getComputedStyle(e).fontSize}))})`);
const capture=async(name,state,scroll)=>{
  if(scroll!==undefined)await browser.evaluate(`window.scrollTo(0,${scroll})`);
  await settle(1000);await decode();await settle(250);
  await browser.screenshot(`.reference/work/rebuild/${name}-${state}.png`);
  const measurement=await measure();results[name].states.push({state,...measurement});check(`${name}/${state}/overflow`,measurement.overflowX===0);
};
const key=async(key,modifiers=0)=>{
  const code=key==='Escape'?27:9;
  await browser.command('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode:code,modifiers});
  await browser.command('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:code,modifiers});
};
try {
  for(const [name,width,height,touch] of [['desktop',1440,900,false],['mobile',390,844,true],['tablet',768,1024,true]]) {
    await browser.viewport(width,height);
    await browser.command('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1});
    await browser.navigate(`${base}/work`);await ready();await settle(1600);
    results[name]={states:[]};
    await browser.evaluate('localStorage.removeItem("monopo-cookie-accepted")');
    await browser.navigate(`${base}/work`);await ready();await settle(1600);
    check(`${name}/cookie-initial`,await browser.evaluate(`document.querySelector('.cookie-banner').classList.contains('is-active')`));
    await capture(name,'cookies');
    await browser.evaluate(`document.querySelector('.cookie-inner button').click()`);await settle(900);
    await capture(name,'hero',0);
    check(`${name}/project-count`,await browser.evaluate(`document.querySelectorAll('.work-catalog .work-card').length===35`));
    check(`${name}/active-nav`,await browser.evaluate(`document.querySelector('.footer-nav a[aria-current="page"]').getAttribute('href')==='/work'`));
    if(width<768)check(`${name}/first-image-gap`,await browser.evaluate(`Math.abs(document.querySelector('.work-card-image').getBoundingClientRect().top-document.querySelector('.work-filter-select').getBoundingClientRect().bottom-60)<1`));
    if(!touch){
      await browser.evaluate(`document.querySelector('.work-header-toggle').click()`);await settle(900);
      await browser.screenshot(`.reference/work/rebuild/${name}-inline-menu.png`);
      check(`${name}/inline-menu`,await browser.evaluate(`document.querySelector('.site-header').classList.contains('is-expanded')&&!document.querySelector('.navigation').classList.contains('is-open')`));
      await key('Escape');
    }
    await capture(name,'grid',height*.82);
    if(!touch){
      const rect=await browser.evaluate(`document.querySelector('.work-card-image').getBoundingClientRect().toJSON()`);
      await browser.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:rect.x+rect.width/2,y:Math.max(80,rect.y+rect.height/3)});await settle(1000);
      check(`${name}/brush-reveal`,await browser.evaluate(`Number(document.querySelector('.work-card canvas').dataset.radius)>50`));
      await browser.screenshot('.reference/work/rebuild/desktop-hover.png');
      await browser.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:width-20,y:40});await settle(700);
      check(`${name}/brush-leave`,await browser.evaluate(`Number(document.querySelector('.work-card canvas').dataset.radius)===0`));
    }
    const total=await browser.evaluate(`document.documentElement.scrollHeight`);
    for(let y=height;y<total;y+=height*1.5){await browser.evaluate(`window.scrollTo(0,${y})`);await settle(220);}
    await browser.evaluate(`Promise.all([...document.images].map(e=>{e.loading='eager';return e.decode();}))`);
    const fullyLoaded=await measure();check(`${name}/all-images-loaded`,fullyLoaded.images.every(image=>image.loaded));
    await settle(900);
    check(`${name}/cover-loading-fade`,await browser.evaluate(`[...document.querySelectorAll('.work-cover')].every(image=>getComputedStyle(image).opacity==='1')`));
    await capture(name,'middle',`document.querySelectorAll('.work-catalog .work-card')[9].getBoundingClientRect().top+scrollY-150`);
    await capture(name,'collections',`document.querySelector('.work-collections').getBoundingClientRect().top+scrollY-40`);
    for(let index=1;index<=4;index++){
      await browser.evaluate(`document.querySelector('.work-collection-refresh').click()`);await settle(1500);await decode();
      const actual=await browser.evaluate(`[...document.querySelectorAll('.work-collection-slider .work-card')].map(e=>e.dataset.project)`);
      check(`${name}/collection-${index}`,JSON.stringify(actual)===JSON.stringify(catalog.collections[index%4].projects));
      check(`${name}/collection-title-${index}`,await browser.evaluate(`(()=>{const heading=document.querySelector('.work-collection-titles h2');const active=heading.querySelector('.work-collection-title.is-active');const first=heading.querySelector('.work-collection-title');return !!active&&Math.abs(heading.getBoundingClientRect().height-first.getBoundingClientRect().height)<1&&getComputedStyle(active).opacity==='1'&&Math.abs(Number(getComputedStyle(active).transform.split(',')[5].replace(')','')))<1;})()`));
      if(index===1)await capture(name,'collection-next');
    }
    if(width<768){
      const rect=await browser.evaluate(`document.querySelector('.work-collection-slider').getBoundingClientRect().toJSON()`);
      await browser.command('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width*.85,y:rect.y+120}]});
      for(let step=1;step<=10;step++)await browser.command('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rect.x+rect.width*(.85-step*.06),y:rect.y+120}]});
      await browser.command('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await settle(900);
      check(`${name}/slider`,await browser.evaluate(`document.querySelector('.work-collection-slider').scrollLeft>100&&document.documentElement.scrollWidth===innerWidth`));
      await browser.screenshot(`.reference/work/rebuild/${name}-slider.png`);
    }
    await capture(name,'footer',`document.documentElement.scrollHeight`);
    await browser.evaluate(`document.querySelector('.footer-top').click()`);await settle(1500);
    check(`${name}/back-to-top`,await browser.evaluate(`scrollY<2`));
    await browser.evaluate(`document.querySelector('.work-scroll-arrow').click()`);await settle(900);
    check(`${name}/intro-arrow`,await browser.evaluate(`Math.abs(scrollY-innerHeight*.65)<2`));
    for(const category of catalog.categories){
      await browser.evaluate(`{const select=document.querySelector('#work-category');select.value=${JSON.stringify(category.uid)};select.dispatchEvent(new Event('change',{bubbles:true}));}`);await settle(1700);
      const count=await browser.evaluate(`document.querySelectorAll('.work-catalog .work-card').length`);
      check(`${name}/filter-${category.uid}`,count===catalog.projects.filter(p=>p.categories.includes(category.uid)).length);
      if(category.uid==='brand-design')await capture(name,'filter');
    }
    await browser.evaluate(`document.querySelector('.menu-button').click()`);await settle(1000);
    check(`${name}/overlay`,await browser.evaluate(`document.querySelector('.navigation').classList.contains('is-open')`));
    await browser.screenshot(`.reference/work/rebuild/${name}-menu.png`);
    await key('Tab',8);check(`${name}/keyboard-wrap-backward`,await browser.evaluate(`document.activeElement.matches('.menu-button')`));
    await key('Tab');check(`${name}/keyboard-wrap-forward`,await browser.evaluate(`document.activeElement===document.querySelector('.menu-panel a')`));
    await key('Escape');check(`${name}/escape`,await browser.evaluate(`document.querySelector('.menu-button').getAttribute('aria-expanded')==='false'&&document.activeElement.matches('.menu-button')`));
    await browser.navigate(`${base}/work`);await ready();await settle(1200);
    check(`${name}/cookie-persist`,await browser.evaluate(`!document.querySelector('.cookie-banner').classList.contains('is-active')`));
    await browser.viewport(width===1440?1024:width===390?430:820,height);await settle(700);
    check(`${name}/resize-overflow`,await browser.evaluate(`document.documentElement.scrollWidth===innerWidth`));
    console.log(`Verified ${name} ${width}×${height}`);
  }
  await browser.viewport(1440,900);await browser.command('Emulation.setTouchEmulationEnabled',{enabled:false});
  await browser.command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await browser.navigate(`${base}/work`);await ready();await settle(500);
  check('reduced-motion/loaded',await browser.evaluate(`getComputedStyle(document.querySelector('.work-card-inner')).transform==='none'&&document.documentElement.scrollWidth===innerWidth`));
  const assets=JSON.parse(await readFile('public/work/assets.json','utf8'));
  check('all-local-assets-http200',(await browser.evaluate(`Promise.all(${JSON.stringify(assets.map(a=>a.local))}.map(async url=>(await fetch(url,{method:'HEAD'})).status))`)).every(status=>status===200));
  await browser.command('Emulation.setEmulatedMedia',{features:[]});
  await browser.navigate(base);await settle(5500);
  check('homepage/local-work-link',await browser.evaluate(`document.querySelector('.all-projects').getAttribute('href')==='/work'`));
  await browser.evaluate(`document.querySelector('.all-projects').click()`);await ready();
  check('homepage/work-route',await browser.evaluate(`location.pathname==='/work'&&document.querySelectorAll('.work-catalog .work-card').length===35`));
} catch(error) {errors.push(error.stack||String(error));}
finally {
  await writeFile('.reference/work/rebuild/browser-report.json',JSON.stringify({base,results,assertions,errors,warnings,failures},null,2));
  await browser.close();
}
const failed=assertions.filter(assertion=>!assertion.pass);
console.log(JSON.stringify({checks:assertions.length,failed,errors,warnings,failures},null,2));
if(failed.length||errors.length||warnings.length||failures.length||Object.keys(results).length!==3)process.exitCode=1;
