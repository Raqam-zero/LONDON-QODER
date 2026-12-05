'use client';

import Image from 'next/image';
import Lenis from 'lenis';
import { useEffect, useRef, useState } from 'react';
import catalog from '../../public/work/catalog.json';
import Navigation from './Navigation';
import Footer from './Footer';
import WorkIntro from './WorkIntro';
import WorkCard from './WorkCard';
import WorkCollections from './WorkCollections';

export default function Work() {
  const root=useRef<HTMLDivElement>(null);
  const lenis=useRef<Lenis|null>(null);
  const filterTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const openedScroll=useRef(0);
  const [ready,setReady]=useState(false);
  const [cookies,setCookies]=useState(false);
  const [category,setCategory]=useState('');
  const [selected,setSelected]=useState('');
  const [filtering,setFiltering]=useState(false);
  const [menuOpen,setMenuOpen]=useState(false);
  const [menuVisible,setMenuVisible]=useState(false);
  const filtered=catalog.projects.filter(project=>!category||project.categories.includes(category));
  useEffect(()=>{
    const element=root.current!;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
    element.classList.add(touch?'is-touch':'is-pointer');
    let cancelled=false;
    let height=innerHeight,width=innerWidth;
    element.style.setProperty('--stage-height',`${height}px`);
    const instance=new Lenis({smoothWheel:!reduced.matches});
    lenis.current=instance;
    const onScroll=()=>{
      const visible=innerWidth<768||scrollY>innerHeight/2;
      setMenuVisible(visible);
      if(innerWidth>=768&&Math.abs(scrollY-openedScroll.current)>innerHeight/2) setMenuOpen(false);
      if(!touch&&!reduced.matches){
        element.querySelectorAll<HTMLElement>('.work-catalog .work-card:nth-child(even) .work-card-inner').forEach(card=>{card.style.transform=`translate3d(0,${-.1*instance.animatedScroll}px,0)`;});
        const footer=element.querySelector<HTMLElement>('.footer')!;
        const inner=element.querySelector<HTMLElement>('.footer-inner')!;
        inner.style.transform=`translateY(${.5*(instance.animatedScroll-footer.offsetTop+innerHeight-inner.offsetHeight)}px)`;
      }
    };
    const resize=()=>{
      if(!touch||width!==innerWidth) height=innerHeight;
      width=innerWidth;element.style.setProperty('--stage-height',`${height}px`);instance.resize();onScroll();
    };
    const motionChange=()=>{
      instance.options.smoothWheel=!reduced.matches;
      if(reduced.matches) element.querySelectorAll<HTMLElement>('.work-card-inner,.footer-inner').forEach(card=>card.style.removeProperty('transform'));
      onScroll();
    };
    instance.on('scroll',onScroll);
    window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',resize);reduced.addEventListener('change',motionChange);
    let frame=0;
    const render=(time:number)=>{if(!document.hidden)instance.raf(time);frame=requestAnimationFrame(render);};
    frame=requestAnimationFrame(render);
    void document.fonts.ready.then(()=>{
      if(cancelled) return;
      element.classList.add('is-ready');setReady(true);setCookies(localStorage.getItem('monopo-cookie-accepted')!=='yes');onScroll();
    });
    return()=>{cancelled=true;cancelAnimationFrame(frame);instance.destroy();lenis.current=null;window.removeEventListener('scroll',onScroll);window.removeEventListener('resize',resize);reduced.removeEventListener('change',motionChange);if(filterTimer.current)clearTimeout(filterTimer.current);};
  },[]);
  useEffect(()=>{
    if(!menuOpen) return;
    const selector=menuVisible?'.menu-panel a':'.site-header .header-inner a';
    root.current!.querySelector<HTMLElement>(selector)?.focus();
    const onKey=(event:KeyboardEvent)=>{
      const control=root.current!.querySelector<HTMLButtonElement>(menuVisible?'.menu-button':'.work-header-toggle')!;
      if(event.key==='Escape'){setMenuOpen(false);control.focus();}
      if(event.key==='Tab'){
        const items=[...root.current!.querySelectorAll<HTMLElement>(selector),control];
        const index=items.indexOf(document.activeElement as HTMLElement);
        if(event.shiftKey&&index<=0){event.preventDefault();items.at(-1)!.focus();}
        else if(!event.shiftKey&&index===items.length-1){event.preventDefault();items[0].focus();}
      }
    };
    window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);
  },[menuOpen,menuVisible]);
  const scrollTo=(target:number,duration=.6)=>lenis.current?.scrollTo(target,{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:duration,easing:t=>t<.5?8*t**4:1-(-2*t+2)**4/2});
  const changeCategory=(value:string)=>{
    if(filterTimer.current)clearTimeout(filterTimer.current);
    setSelected(value);setFiltering(true);scrollTo(innerHeight*.65);
    filterTimer.current=setTimeout(()=>{setCategory(value);setFiltering(false);requestAnimationFrame(()=>lenis.current?.resize());},matchMedia('(prefers-reduced-motion: reduce)').matches?0:800);
  };
  const toggleMenu=()=>{openedScroll.current=scrollY;setMenuOpen(value=>!value);};
  const closeMenu=()=>{setMenuOpen(false);root.current?.querySelector<HTMLButtonElement>(menuVisible?'.menu-button':'.work-header-toggle')?.focus();};
  const acceptCookies=()=>{localStorage.setItem('monopo-cookie-accepted','yes');setCookies(false);};
  return <div ref={root} className="site work-page">
    <Navigation compact open={menuOpen} visible={menuVisible} toggle={toggleMenu} close={closeMenu}/>
    <main><WorkIntro onScroll={()=>scrollTo(innerHeight*.65)}/>
      <section className="work-catalog container" id="all-projects" aria-label="All projects"><div className="row">
        <aside className="col work-sidebar"><div className="work-filters"><div className="work-filter-ruler" aria-hidden="true">{Array.from({length:36},(_,i)=><i key={i} className={i%5===0?'major':''}/>)}</div>
          <ul className="work-filter-list">{[{uid:'',name:'All'},...catalog.categories].map(item=><li key={item.uid}><button className={`micro${category===item.uid?' is-active':''}`} aria-pressed={category===item.uid} onClick={()=>changeCategory(item.uid)}>{item.name}</button></li>)}</ul>
          <div className="work-filter-select"><label className="work-sr-only" htmlFor="work-category">Filter projects by category</label><select className="micro" id="work-category" value={selected} onChange={event=>changeCategory(event.target.value)}>{[{uid:'',name:'All'},...catalog.categories].map(item=><option key={item.uid} value={item.uid}>{item.name}</option>)}</select></div>
        </div></aside>
        <div className="col work-project-column"><div className={`row work-project-grid${filtering?' is-filtering':''}`} aria-busy={filtering}>{filtered.map(project=><WorkCard key={project.uid} project={project}/>)}</div><p className="work-sr-only" role="status">{filtered.length} projects</p></div>
      </div></section>
      <WorkCollections/>
    </main>
    <Footer onTop={()=>scrollTo(0,1.2)}/>
    <div className={`cookie-banner${cookies?' is-active':''}`} role="region" aria-label="Cookie notice" inert={!cookies}><div className="cookie-inner text"><p>This website uses cookies.<br/><a href="https://monopolondon.cdn.prismic.io/monopolondon/15c780b4-65bd-44e6-affe-2c90529c046c_Cookie-Policy-monopo.london.pdf" target="_blank" rel="noopener noreferrer">Learn more.</a></p><button className="pill" onClick={acceptCookies}><span>Accept</span></button></div></div>
    <div className={`preloader${ready?' is-finished':''}`} aria-hidden="true"><Image src="/images/monopo-logo.svg" alt="" width={158} height={27.81} unoptimized preload/></div>
  </div>;
}
