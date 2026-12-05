'use client';

import Image from 'next/image';
import Link from 'next/link';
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

function Content({ overlay=false, onNavigate }: { overlay?: boolean; onNavigate?: () => void }) {
  return <div className={`header-content container${overlay?' is-overlay':''}`}><div className="row">
    <div className="col col-6 header-logo"><Link href="/" aria-label="monopo london home" onClick={onNavigate}><Image src="/images/monopo-logo.svg" width={158} height={27.81} alt="monopo london" unoptimized preload /></Link></div>
    <div className="col col-16 header-inner"><div className="header-grid">
      <nav className="header-nav" aria-label={overlay?'Expanded navigation':'Main navigation'}>{[navigation.slice(0,3),navigation.slice(3)].map((group,index)=><ul className="nav-list micro" key={index}>{group.map(item=><li key={item.label}><Link className={`nav-link${item.href==='/'?' is-current':''}`} href={item.href} onClick={onNavigate}>{item.label}</Link></li>)}</ul>)}</nav>
      <div className="header-clocks"><Image className="mobile-clock-mark" src="/images/footer-circles.svg" width={36} height={18} alt="" unoptimized /><Clocks /></div>
    </div></div>
  </div></div>;
}

export default function Navigation({ open, visible, toggle, close }: { open: boolean; visible: boolean; toggle: () => void; close: () => void }) {
  return <>
    <header className="site-header"><Content /></header>
    <div className={`navigation${visible?' is-visible':''}${open?' is-open':''}`}>
      <button className="menu-backdrop" aria-label="Close navigation" onClick={close} tabIndex={-1} />
      <div className="menu-panel" id="site-navigation" role="dialog" aria-label="Navigation menu" aria-modal={open} inert={!open}><Content overlay onNavigate={close} /></div>
      <button className="menu-button" aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="site-navigation" onClick={toggle}><span className="menu-bars"><i/><i/><i/></span></button>
    </div>
  </>;
}
