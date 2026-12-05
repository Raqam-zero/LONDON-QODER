'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import catalog from '../../public/work/catalog.json';
import WorkType from './WorkType';

export default function WorkCard({ project, collection=false, index=0, hidden=false }: { project: typeof catalog.projects[number]; collection?: boolean; index?: number; hidden?: boolean }) {
  const [loaded,setLoaded]=useState(false);
  const imageBox=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const reveal=useRef<HTMLImageElement>(null);
  useEffect(()=>{
    const box=imageBox.current!;
    const surface=canvas.current!;
    const context=surface.getContext('2d')!;
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0;
    let running=false;
    let inside=false;
    let x=0,y=0,smoothX=0,smoothY=0,scale=0;
    let leaveTime=0,leaveScale=0;
    const render=(time:number)=>{
      if(document.hidden){stop();return;}
      const rect=box.getBoundingClientRect();
      if(rect.bottom<0||rect.top>innerHeight){stop();return;}
      const ratio=Math.min(devicePixelRatio,2);
      const width=Math.round(rect.width*ratio),height=Math.round(rect.height*ratio);
      if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height;}
      context.setTransform(ratio,0,0,ratio,0,0);
      context.clearRect(0,0,rect.width,rect.height);
      const mouseX=x-rect.left,mouseY=y-rect.top;
      smoothX+=(mouseX-smoothX)*.1;smoothY+=(mouseY-smoothY)*.1;
      if(inside){const target=1+Math.max(Math.abs(mouseX-smoothX),Math.abs(mouseY-smoothY))/100;scale+=(target-scale)*.1;}
      else scale=leaveScale*Math.pow(1-Math.min(1,(time-leaveTime)/600),4);
      if(scale>0&&reveal.current?.complete&&reveal.current.naturalWidth){
        context.drawImage(reveal.current,0,0,rect.width,rect.height);
        context.save();context.globalCompositeOperation='destination-in';context.beginPath();context.arc(smoothX,smoothY,60*scale,0,Math.PI*2);context.fill();context.restore();
      }
      surface.dataset.radius=String(60*scale);
      if(!inside&&time-leaveTime>=600){stop();return;}
      frame=requestAnimationFrame(render);
    };
    const stop=()=>{cancelAnimationFrame(frame);running=false;context.clearRect(0,0,surface.width,surface.height);surface.dataset.radius='0';};
    const enter=(event:PointerEvent)=>{
      if(event.pointerType!=='mouse'||media.matches) return;
      inside=true;x=event.clientX;y=event.clientY;
      const rect=box.getBoundingClientRect();smoothX=x-rect.left;smoothY=y-rect.top;
      if(!running){running=true;frame=requestAnimationFrame(render);}
    };
    const move=(event:PointerEvent)=>{x=event.clientX;y=event.clientY;};
    const leave=()=>{inside=false;leaveTime=performance.now();leaveScale=scale;};
    box.addEventListener('pointerenter',enter);box.addEventListener('pointermove',move);box.addEventListener('pointerleave',leave);
    media.addEventListener('change',stop);
    return()=>{stop();box.removeEventListener('pointerenter',enter);box.removeEventListener('pointermove',move);box.removeEventListener('pointerleave',leave);media.removeEventListener('change',stop);};
  },[]);
  const sizes=collection?'(max-width: 767px) 70vw, (max-width: 979px) 29vw, 24vw':'(max-width: 767px) 93vw, 31vw';
  const cardStyle=collection?({animationDelay:`${index*.1}s`,'--i':index} as CSSProperties):undefined;
  return <Link href={`https://monopo.london/work/${project.uid}`} className={`work-card${collection?' is-collection':''}${hidden?' is-hidden':''}`} data-project={project.uid} draggable={false} style={cardStyle}>
    <div className="work-card-inner">
      <div className="work-card-image" ref={imageBox} style={{backgroundImage:`url(${project.image.blurDataURL})`}}>
        <Image className={`work-cover${loaded?' is-loaded':''}`} onLoad={()=>setLoaded(true)} src={project.image.src} width={project.image.width} height={project.image.height} alt={project.title} sizes={sizes} placeholder="blur" blurDataURL={project.image.blurDataURL} draggable={false}/>
        <Image className="work-reveal-source" ref={reveal} src={project.reveal.src} width={project.reveal.width} height={project.reveal.height} alt="" aria-hidden="true" sizes={sizes} draggable={false}/>
        <canvas ref={canvas} aria-hidden="true"/>
      </div>
      <div className="work-card-info"><ul className="work-card-categories micro">{project.categories.map(uid=><li key={uid}>{catalog.categories.find(category=>category.uid===uid)!.name}</li>)}</ul><h3><WorkType text={project.title}/></h3></div>
    </div>
  </Link>;
}
