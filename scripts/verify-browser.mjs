import { launchChrome, settle } from './cdp.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const base=process.argv[2]||'http://127.0.0.1:3000';
await mkdir('.reference/rebuild',{recursive:true});
const browser=await launchChrome(9224);
const errors=[];
const warnings=[];
const failures=[];
const results={};
browser.on('Runtime.exceptionThrown',event=>errors.push(event.exceptionDetails.text+': '+(event.exceptionDetails.exception?.description||'')));
browser.on('Runtime.consoleAPICalled',event=>{if(['error','warning'].includes(event.type)) (event.type==='error'?errors:warnings).push(event.args.map(arg=>arg.value||arg.description).join(' '));});
browser.on('Network.responseReceived',event=>{if(event.response.status>=400)failures.push({status:event.response.status,url:event.response.url});});
browser.on('Network.loadingFailed',event=>{if(!event.canceled)failures.push({error:event.errorText,type:event.type});});
const ready=()=>browser.evaluate(`new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Scene did not initialize within 60 seconds')),60000);const check=()=>{if(document.querySelector('.site.is-ready')){clearTimeout(timeout);resolve(true);}else requestAnimationFrame(check);};check();})`);
const measure=()=>browser.evaluate(`({width:innerWidth,height:innerHeight,overflowX:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),scrollY,scrollHeight:document.documentElement.scrollHeight,images:[...document.images].map(i=>({src:i.currentSrc,complete:i.complete,width:i.naturalWidth,height:i.naturalHeight})),active:document.querySelector('.project-title.is-active h2')?.innerText,classes:document.querySelector('.site').className})`);
const key=async(key,code=key,windowsVirtualKeyCode=key==='Escape'?27:9,modifiers=0)=>{
  await browser.command('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode,modifiers});
  await browser.command('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode,modifiers});
};
try {
  for(const [name,width,height,touch] of [['desktop',1440,900,false],['mobile',390,844,true],['tablet',768,1024,true]]) {
    await browser.viewport(width,height);
    await browser.command('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1});
    await browser.navigate(base);
    await ready();
    await browser.evaluate('localStorage.removeItem("monopo-cookie-accepted")');
    await browser.navigate(base);
    await ready();await settle(2000);
    results[name]={states:[]};
    results[name].cookieInitiallyVisible=await browser.evaluate('document.querySelector(".cookie-banner").classList.contains("is-active")');
    await browser.screenshot(`.reference/rebuild/${name}-cookies.png`);
    await browser.evaluate('document.querySelector(".cookie-inner button").click()');await settle(900);
    await browser.screenshot(`.reference/rebuild/${name}-hero.png`);
    if(!touch){await browser.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:width-100,y:180});await settle(1800);await browser.screenshot(`.reference/rebuild/${name}-clean-hero.png`);}
    results[name].states.push({name:'hero',...await measure()});
    for(let i=0;i<4;i++){
      await browser.evaluate(`window.scrollTo(0,${(i+1)*height})`);await settle(1800);
      await browser.screenshot(`.reference/rebuild/${name}-project-${i+1}.png`);
      results[name].states.push({name:`project-${i+1}`,...await measure()});
      if(i===0&&!touch){
        await browser.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:800,y:450});await settle(800);
        results[name].hoverCursorVisible=await browser.evaluate('document.querySelector(".project-cursor").classList.contains("is-active")');
        await browser.screenshot('.reference/rebuild/desktop-project-hover.png');
        await browser.command('Input.dispatchMouseEvent',{type:'mouseMoved',x:width-100,y:180});await settle(700);
        await browser.evaluate(`window.scrollTo(0,${1.5*height})`);await settle(1800);
        await browser.screenshot('.reference/rebuild/desktop-project-wipe.png');
        results[name].states.push({name:'project-wipe',...await measure()});
      }
    }
    await browser.evaluate('document.querySelector(".menu-button").click()');await settle(1000);
    await browser.screenshot(`.reference/rebuild/${name}-menu.png`);
    results[name].states.push({name:'menu',...await measure()});
    results[name].menuOpen=await browser.evaluate('document.querySelector(".menu-button").getAttribute("aria-expanded")==="true"');
    await key('Tab','Tab',9,8);
    results[name].keyboardWrapsToCloseButton=await browser.evaluate('document.activeElement.matches(".menu-button")');
    await key('Tab');
    results[name].keyboardWrapsToFirstLink=await browser.evaluate('document.activeElement===document.querySelector(".menu-panel a")');
    await key('Escape');await settle(700);
    results[name].escapeClosesMenu=await browser.evaluate('document.querySelector(".menu-button").getAttribute("aria-expanded")==="false"&&document.activeElement.matches(".menu-button")');
    await browser.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)');await settle(1600);
    await browser.screenshot(`.reference/rebuild/${name}-footer.png`);
    results[name].states.push({name:'footer',...await measure()});
    await browser.evaluate('document.querySelector(".footer-top").click()');await settle(1600);
    results[name].topButtonReturnsToTop=await browser.evaluate('Math.abs(scrollY)<2');
    await browser.evaluate('document.querySelector(".scroll-arrow").click()');await settle(1000);
    results[name].downButtonReachesWork=await browser.evaluate(`Math.abs(scrollY-${height})<2`);
    await browser.navigate(base);await ready();await settle(1000);
    results[name].cookiePersistsAfterReload=await browser.evaluate('localStorage.getItem("monopo-cookie-accepted")==="yes"&&!document.querySelector(".cookie-banner").classList.contains("is-active")');
    if(!touch){
      await browser.viewport(1024,768);await settle(1000);
      results[name].resizeUpdatesCanvas=await browser.evaluate('document.querySelector(".gradient-canvas").width===1024&&document.querySelector(".hero").offsetHeight===768&&document.documentElement.scrollWidth===innerWidth');
      await browser.viewport(width,height);await settle(500);
    }
    console.log(`Captured and tested ${name} ${width}×${height}`);
  }
  await browser.viewport(1440,900);
  await browser.command('Emulation.setTouchEmulationEnabled',{enabled:false});
  await browser.command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await browser.navigate(base);await ready();await settle(1000);
  results.reducedMotion={states:[{name:'hero',...await measure()}],usesStaticFallback:await browser.evaluate('document.querySelector(".site").classList.contains("is-fallback")')};
  await browser.screenshot('.reference/rebuild/reduced-motion-hero.png');
} catch(error) {
  errors.push(error.stack||String(error));
} finally {
  await writeFile('.reference/rebuild/browser-report.json',JSON.stringify({base,results,errors,warnings,failures},null,2));
  await browser.close();
}
const stateFailures=Object.entries(results).flatMap(([name,result])=>result.states.filter(state=>state.overflowX!==0||state.images.some(image=>!image.complete||!image.width)).map(state=>`${name}/${state.name}`));
const interactionFailures=Object.entries(results).flatMap(([name,result])=>Object.entries(result).filter(([key,value])=>key!=='states'&&value!==true).map(([key])=>`${name}/${key}`));
console.log(JSON.stringify({errors,warnings,failures,stateFailures,interactionFailures,interactions:Object.fromEntries(Object.entries(results).map(([name,result])=>[name,Object.fromEntries(Object.entries(result).filter(([key])=>key!=='states'))]))},null,2));
if(errors.length||warnings.length||failures.length||stateFailures.length||interactionFailures.length||Object.keys(results).length!==4)process.exitCode=1;
