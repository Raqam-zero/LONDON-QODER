'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { navigation } from '../lib/projects';

function Clocks() {
  const [times,setTimes]=useState(['—','—','—']);
  useEffect(()=>{
    const update=()=>setTimes(['Europe/London','Asia/Tokyo','America/New_York'].map(timeZone=>new Date().toLocaleTimeString('en-US',{timeZone,hour:'2-digit',minute:'2-digit',hour12:true})));
    queueMicrotask(update);
    const timer=setInterval(update,30000);
    return ()=>clearInterval(timer);
  },[]);
  return <ul className="clock-list micro">{times.map((time,index)=><li key={index}><Link className={`nav-link${index===0?' is-current':''}`} href={['/','https://monopo.co.jp/','https://monopo.nyc/'][index]} aria-label={`${['London','Tokyo','New York'][index]}: ${time}`}>{time}</Link></li>)}</ul>;
}

function Content({ overlay=false, compact=false, expanded=false, backHref, onNavigate, toggle }: { overlay?: boolean; compact?: boolean; expanded?: boolean; backHref?: string; onNavigate?: () => void; toggle?: () => void }) {
  const pathname=usePathname();
  return <div className={`header-content container${overlay?' is-overlay':''}`}><div className="row">
    <div className="col col-6 header-logo"><Link href="/" aria-label="monopo london home" onClick={onNavigate}><Image src="/images/monopo-logo.svg" width={158} height={27.81} alt="monopo london" unoptimized preload /></Link></div>
    <div className="col col-16 header-inner" inert={compact&&!expanded}><div className="header-grid">
      <nav className="header-nav" aria-label={overlay?'Expanded navigation':'Main navigation'}>{[navigation.slice(0,3),navigation.slice(3)].map((group,index)=><ul className="nav-list micro" key={index}>{group.map(item=><li key={item.label}><Link className={`nav-link${item.href===pathname?' is-current':''}`} aria-current={item.href===pathname?'page':undefined} href={item.href} onClick={onNavigate}>{item.label}</Link></li>)}</ul>)}</nav>
      <div className="header-clocks"><Image className="mobile-clock-mark" src="/images/footer-circles.svg" width={36} height={18} alt="" unoptimized loading="eager" /><Clocks /></div>
    </div></div>
    {compact&&<div className="col col-2 work-header-control"><button className="work-header-toggle micro" onClick={toggle} aria-label={expanded?'Close header menu':'Open header menu'} aria-expanded={expanded}><span>Menu</span><span className="menu-bars"><i/><i/><i/></span></button></div>}
  </div>{!overlay&&backHref&&<Link href={backHref} className="header-back tertiary-link small" inert={expanded}><span className="tertiary-link-icon header-back-arrow">←</span><span className="tertiary-link-label">BACK TO THE WORK LIST</span></Link>}</div>;
}

export default function Navigation({ open, visible, toggle, close, compact=false, backHref }: { open: boolean; visible: boolean; toggle: () => void; close: () => void; compact?: boolean; backHref?: string }) {
  const inlineOpen=compact&&open&&!visible;
  const overlayOpen=open&&!inlineOpen;
  return <>
    <header className={`site-header${compact?' is-compact':''}${inlineOpen?' is-expanded':''}`}><Content compact={compact} expanded={inlineOpen} backHref={backHref} toggle={toggle} onNavigate={close} /></header>
    <div className={`navigation${visible?' is-visible':''}${overlayOpen?' is-open':''}`}>
      <button className="menu-backdrop" aria-label="Close navigation" onClick={close} tabIndex={-1} />
      <div className="menu-panel" id="site-navigation" role="dialog" aria-label="Navigation menu" aria-modal={overlayOpen} inert={!overlayOpen}><Content overlay onNavigate={close} /></div>
      <button className="menu-button" aria-label={overlayOpen?'Close menu':'Open menu'} aria-expanded={overlayOpen} aria-controls="site-navigation" onClick={toggle}><span className="menu-bars"><i/><i/><i/></span></button>
    </div>
  </>;
}
