'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import catalog from '../../public/work/catalog.json';
import WorkCard from './WorkCard';
import WorkType from './WorkType';

export default function WorkCollections() {
  const [current,setCurrent]=useState(0);
  const [title,setTitle]=useState(0);
  const [oldTitle,setOldTitle]=useState(-1);
  const [changing,setChanging]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const slider=useRef<HTMLDivElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>()=>{if(timer.current) clearTimeout(timer.current);},[]);
  useEffect(()=>{
    const update=()=>{
      const element=heading.current;
      if(!element) return;
      const active=element.querySelector<HTMLElement>('.work-collection-title.is-active');
      if(active) element.style.height=`${active.offsetHeight}px`;
    };
    update();
    void document.fonts.ready.then(update);
    window.addEventListener('resize',update);
    return()=>window.removeEventListener('resize',update);
  },[title]);
  const next=()=>{
    if(changing) return;
    const index=(current+1)%catalog.collections.length;
    setChanging(true);setOldTitle(current);setTitle(index);
    timer.current=setTimeout(()=>{setCurrent(index);setChanging(false);setOldTitle(-1);slider.current!.scrollLeft=0;},matchMedia('(prefers-reduced-motion: reduce)').matches?0:600);
  };
  return <section className="work-collections container" aria-label="What we could do together"><div className="row work-collections-row"><div className="col work-collection-column">
    <div className="work-collection-head"><div className="work-collection-titles">
      <p className="text">What we could do together</p>
      <h2 className="h2" aria-live="polite" ref={heading}>{catalog.collections.map((collection,index)=><span key={collection.title} className={`work-collection-title${index===title?' is-active':index===oldTitle?' is-out':''}`} aria-hidden={index!==title}><WorkType text={collection.title}/></span>)}
      </h2>
    </div><button type="button" className="work-collection-refresh" onClick={next} aria-label="Discover more collections" disabled={changing}><span className="work-refresh-label small">Click here to discover<br/>more collections</span><span className="work-refresh-icon"><Image src="/work/refresh.svg" width={24} height={28} alt="" unoptimized /></span></button></div>
    <div className={`row work-collection-slider${changing?' is-changing':''}`} ref={slider} tabIndex={0} role="region" aria-label={`${catalog.collections[current].title} projects`}>
      {catalog.collections[current].projects.map((uid,index)=><WorkCard key={`${current}-${uid}`} collection index={index} hidden={changing} project={catalog.projects.find(project=>project.uid===uid)!}/>)}
    </div>
  </div></div></section>;
}
