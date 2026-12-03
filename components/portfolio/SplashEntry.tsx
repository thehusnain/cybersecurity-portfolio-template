'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {applyWallpaper,resolveWallpaper,wallpaperKey} from './wallpapers';
import './splash-entry.css';
import {fractureSplash} from './splash-fracture';

import {usePortfolioContent} from './PortfolioContent';

function SplashMark({ready}:{ready:boolean}){
  return <span className="splash-group"><span className="splash-orbit" aria-hidden="true"><span className="splash-shield"/></span>
    <span className="splash-title">Husnain’s Portfolio</span>
    <span className="splash-hint">{ready?'Click anywhere to enter':'Loading…'}</span></span>;
}

export function SplashEntry({children}:{children:ReactNode}){
  const [ready,setReady]=useState(false);
  const [stage,setStage]=useState<'intro'|'leaving'|'desktop'>('intro');
  const [shards,setShards]=useState<ReturnType<typeof fractureSplash>>([]);
  const {logging}=usePortfolioContent();
  const [shareIP,setShareIP]=useState(false);
  const logged=useRef(false);
  const entered=useRef(false);
  const sound=useRef<HTMLAudioElement|null>(null);
  const entry=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    let live=true;
    let saved=null;
    try{saved=localStorage.getItem(wallpaperKey)}catch{}
    const paper=resolveWallpaper(saved);
    applyWallpaper(paper);
    const chime=new Audio('/sounds/desktop-entry.wav');chime.preload='auto';sound.current=chime;
    const picture=new Image();
    picture.src='/assets/desktop/wallpapers/'+paper.id+'.webp';
    const finish=()=>{
      if(!live)return;
      setReady(true);
    };
    picture.decode().then(finish,finish);
    return()=>{live=false;chime.pause();sound.current=null};
  },[]);
  useEffect(()=>{
    if(stage!=='leaving')return;
    const finish=()=>{
      setStage('desktop');
      if(!location.hash||location.hash==='#home'){
        document.querySelector<HTMLElement>('.desktop-shortcuts button')?.focus({preventScroll:true});
      }
    };
    const timer=window.setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?0:850);
    return()=>clearTimeout(timer);
  },[stage]);
  useEffect(()=>{
    if(stage!=='intro')return;
    function onKey(event:KeyboardEvent){
      if(event.target instanceof HTMLInputElement||event.defaultPrevented||event.metaKey||event.ctrlKey||event.altKey)return;
      if(event.key==='Enter'||event.key===' '){event.preventDefault();entry.current?.click()}
    }
    window.addEventListener('keydown',onKey);
    return()=>window.removeEventListener('keydown',onKey);
  },[stage]);
  return <>{stage!=='intro'&&children}{stage!=='desktop'&&<button ref={entry} type="button" className="splash-entry" data-leaving={stage==='leaving'} onClick={event=>{
      if(entered.current)return;
      entered.current=true;
      const el=event.currentTarget;
      const mark=el.querySelector<HTMLElement>('.splash-group');
      if(mark&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const {width,height,left,top}=el.getBoundingClientRect();
        const impact=event.detail?{x:event.clientX-left,y:event.clientY-top}:{x:width/2,y:height/2};
        const orbit=mark.querySelector('.splash-orbit');
        if(orbit)el.style.setProperty('--orbit-angle',getComputedStyle(orbit,'::before').transform);
        setShards(fractureSplash(width,height,impact,mark.getBoundingClientRect()));
      }
      const chime=sound.current;
      if(chime){
        let volume=.7;
        try{const saved=localStorage.getItem('sheriff-desk-volume');if(saved!==null&&Number.isFinite(Number(saved)))volume=Math.max(0,Math.min(1,Number(saved)))}catch{}
        chime.volume=volume;
        if(volume>0)void chime.play().catch(()=>{});
      }
      if(logging&&shareIP&&!logged.current){logged.current=true;void fetch('/api/visit',{method:'POST',headers:{'x-visit-consent':'yes'},keepalive:true}).catch(()=>{})}
      setStage('leaving');
    }} aria-label="Enter Husnain’s portfolio">
    {stage==='intro'?<SplashMark ready={ready}/>:<span className="splash-fragments" aria-hidden="true">
      {shards.map((shard,index)=><span key={index} className="splash-fragment" style={shard.style}>
        {shard.containsMark&&<span className="splash-imprint" style={{left:-shard.left,top:-shard.top}}><SplashMark ready={ready}/></span>}
      </span>)}
    </span>}
  </button>}{stage==='intro'&&logging&&<label className="splash-privacy"><input type="checkbox" checked={shareIP} onChange={e=>setShareIP(e.target.checked)}/> Share my IP in Husnain’s private visitor log for seven days</label>}</>;
}
