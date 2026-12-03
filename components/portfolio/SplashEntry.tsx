'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import './splash-entry.css';

export function SplashEntry({children}:{children:ReactNode}){
  const [ready,setReady]=useState(false);
  const [stage,setStage]=useState<'intro'|'leaving'|'desktop'>('intro');
  const entry=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    let live=true;
    const picture=new Image();
    picture.src='/assets/persona-v2.webp';
    const done=()=>{if(live)setReady(true)};
    const fallback=window.setTimeout(done,1500);
    Promise.allSettled([picture.decode(),document.fonts.ready]).then(done);
    return()=>{live=false;clearTimeout(fallback)};
  },[]);
  useEffect(()=>{
    if(stage!=='leaving')return;
    const finish=()=>{
      setStage('desktop');
      if(!location.hash||location.hash==='#home'){
        document.querySelector<HTMLElement>('.desktop-shortcuts button')?.focus({preventScroll:true});
      }
    };
    const timer=window.setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?0:260);
    return()=>clearTimeout(timer);
  },[stage]);
  useEffect(()=>{
    if(stage!=='intro')return;
    function onKey(event:KeyboardEvent){
      if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.altKey)return;
      if(event.key==='Enter'||event.key===' '){event.preventDefault();entry.current?.click()}
    }
    window.addEventListener('keydown',onKey);
    return()=>window.removeEventListener('keydown',onKey);
  },[stage]);
  return <>{stage!=='intro'&&children}{stage!=='desktop'&&<button ref={entry} type="button" className="splash-entry" data-leaving={stage==='leaving'} onClick={()=>setStage('leaving')} aria-label="Enter Husnain’s portfolio">
    <span className="splash-group"><span className="splash-orbit" aria-hidden="true"><span className="splash-shield"/></span>
    <span className="splash-title">Husnain’s Portfolio</span>
    <span className="splash-hint" aria-live="polite">{ready?'Click anywhere to enter':'Loading…'}</span></span>
  </button>}</>;
}
