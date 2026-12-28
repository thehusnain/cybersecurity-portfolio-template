'use client';
import {useEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react';
import {CatLoader} from './CatLoader';
import {useDeskPreference} from './desk-preferences';
import {useVisitCount} from './visit-count';
import {preloadMedia} from './preload-media';
import {PawPrint} from 'lucide-react';
import './splash-entry.css';

export function SplashEntry({children,media}:{children:ReactNode;media:string[]}){
  const [timedOut,setTimedOut]=useState(false);
  const [ready,setReady]=useState(false);
  const [requested,setRequested]=useState(false);
  const open=timedOut||(ready&&requested);
  useVisitCount(open);
  const volume=Number(useDeskPreference('hf-volume','0.7'));
  const chime=useRef<HTMLAudioElement|null>(null);
  useEffect(()=>{
    const controller=new AbortController();
    // A stalled connection must never lock the visitor out of the desktop.
    const deadline=window.setTimeout(()=>setTimedOut(true),15000);
    void preloadMedia(media,controller.signal).finally(()=>{
      clearTimeout(deadline);
      if(!controller.signal.aborted)setReady(true);
    });
    return ()=>{clearTimeout(deadline);controller.abort();};
  },[media]);
  function enter(){
    if(requested)return;
    const sound=chime.current;
    if(sound&&volume>0){
      sound.volume=Math.min(1,volume)*.65;
      void sound.play().catch(()=>{});
    }
    setRequested(true);
  }
  const entry=useRef<HTMLButtonElement>(null);
  const last=useRef({x:0,y:0,step:0});
  useEffect(()=>{
    if(open||requested)return;
    entry.current?.focus({preventScroll:true});
    const timer=window.setTimeout(()=>setRequested(true),10000);
    return ()=>clearTimeout(timer);
  },[open,requested]);
  useEffect(()=>{
    if(!open)return;
    document.documentElement.dataset.splashComplete='true';
    window.dispatchEvent(new Event('portfolio:splash-complete'));
    document.querySelector<HTMLElement>('#main')?.focus({preventScroll:true});
    return ()=>{delete document.documentElement.dataset.splashComplete};
  },[open]);
  function follow(e:PointerEvent<HTMLButtonElement>){
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const {clientX:x,clientY:y}=e;
    const el=e.currentTarget;
    el.style.setProperty('--look-x',((x/innerWidth-.5)*20)+'px');
    el.style.setProperty('--look-y',((y/innerHeight-.5)*14)+'px');
    const dx=x-last.current.x,dy=y-last.current.y;
    if(Math.hypot(dx,dy)<55)return;
    const step=last.current.step+1;
    const stamp=el.querySelectorAll<SVGElement>('.paw-trace svg')[step%10];
    const angle=Math.atan2(dy,dx)+Math.PI/2;
    stamp.style.transform='translate('+x+'px,'+y+'px) rotate('+angle+'rad) translateX('+(step%2?8:-8)+'px)';
    stamp.getAnimations().forEach(a=>a.cancel());
    stamp.animate([
      {opacity:.9},
      {opacity:.75,offset:.25},
      {opacity:0},
    ],{duration:1650,easing:'ease-out'});
    last.current={x,y,step};
  }
  return <>
    <div className="splash-underlay" inert={!open}>{children}</div>
    <audio ref={chime} src="/sounds/splash.mp3" preload="auto"/>
    {!open&&<button ref={entry} type="button" className="splash-entry" onClick={enter} onPointerMove={follow}
      aria-label="Enter Husnain’s portfolio">
      <span className="splash-art" aria-hidden="true">
        <span className="paw-trace">{Array.from({length:10},(_,i)=><PawPrint key={i}/>)}</span>
      </span>
      <span className="splash-group">
        <CatLoader label={ready?"Portfolio ready":"Portfolio loading"} ready={ready}/>
        <span className="splash-hint">{requested?'Opening desktop…':'Click anywhere to continue'}</span>
      </span>
    </button>}
  </>;
}
