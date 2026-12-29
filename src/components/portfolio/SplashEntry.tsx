'use client';
import {useEffect,useRef,useState,type PointerEvent,type ReactNode} from 'react';
import {CatLoader} from './CatLoader';
import {useDeskPreference} from './desk-preferences';
import {useVisitCount} from './visit-count';
import {preloadMedia} from './preload-media';
import {PawPrint} from 'lucide-react';
import './splash-entry.css';

export function SplashEntry({children,media}:{children:ReactNode;media:string[]}){
  const [open,setOpen]=useState(false);
  const [ready,setReady]=useState(false);
  const entry=useRef<HTMLButtonElement>(null);
  const chime=useRef<HTMLAudioElement>(null);
  const last=useRef({x:0,y:0,step:0});
  useVisitCount(open);
  const volume=Number(useDeskPreference('hf-volume','0.7'));

  useEffect(()=>{
    const controller=new AbortController();
    // Only the mounted desktop can dismiss the splash. Optional downloads
    // run in the background and never block the first interaction.
    const frame=requestAnimationFrame(()=>{
      setReady(true);
      entry.current?.focus({preventScroll:true});
    });
    const timer=window.setTimeout(()=>setOpen(true),4000);
    void preloadMedia(media,controller.signal).catch(()=>{ /* Apps can load on demand. */ });
    return ()=>{
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      controller.abort();
    };
  },[media]);

  function enter(){
    setOpen(true);
    const sound=chime.current;
    if(sound&&Number.isFinite(volume)&&volume>0){
      sound.volume=Math.min(1,volume)*.65;
      void sound.play().catch(()=>{});
    }
  }
  useEffect(()=>{
    if(!open)return;
    document.documentElement.dataset.splashComplete='true';
    window.dispatchEvent(new Event('portfolio:splash-complete'));
    document.querySelector<HTMLElement>('#main')?.focus({preventScroll:true});
    return ()=>{delete document.documentElement.dataset.splashComplete};
  },[open]);
  function follow(e:PointerEvent<HTMLButtonElement>){
    if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const {clientX:x,clientY:y}=e;
    const el=e.currentTarget;
    el.style.setProperty('--look-x',((x/innerWidth-.5)*20)+'px');
    el.style.setProperty('--look-y',((y/innerHeight-.5)*14)+'px');
    const dx=x-last.current.x,dy=y-last.current.y;
    if(Math.hypot(dx,dy)<68)return;
    const step=last.current.step+1;
    const paws=el.querySelectorAll<SVGElement>('.paw-trace svg');
    const stamp=paws[step%paws.length];
    const angle=Math.atan2(dy,dx)+Math.PI/2;
    stamp.style.transform='translate('+x+'px,'+y+'px) rotate('+angle+'rad) translateX('+(step%2?8:-8)+'px)';
    stamp.getAnimations().forEach(a=>a.cancel());
    stamp.animate([
      {opacity:.28},
      {opacity:.2,offset:.25},
      {opacity:0},
    ],{duration:850,easing:'ease-out'});
    last.current={x,y,step};
  }
  return <>
    <div className="splash-underlay" inert={!open}>{children}</div>
    <audio ref={chime} src="/sounds/splash.mp3" preload="auto"/>
    {!open&&<button ref={entry} type="button" className="splash-entry" onClick={enter}
      onPointerMove={follow} aria-label="Enter Husnain’s portfolio">
      <span className="splash-art" aria-hidden="true">
        <span className="paw-trace">{Array.from({length:6},(_,i)=><PawPrint key={i}/>)}</span>
      </span>
      <span className="splash-group">
        <CatLoader label={ready?'Portfolio ready':'Portfolio loading'} ready={ready}/>
        <span className="splash-hint" style={{visibility:ready?'visible':'hidden'}}>
          <span>Click</span><span>Tap</span> anywhere to continue
        </span>
      </span>
    </button>}
    {!ready&&!open&&<a className="splash-retry" href="">Taking too long? Reload the portfolio</a>}
  </>;
}
