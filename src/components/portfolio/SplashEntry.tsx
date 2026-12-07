'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import './splash-entry.css';

function SplashMark(){
  return <span className="splash-group"><span className="splash-orbit" aria-hidden="true"><span className="splash-shield"/></span>
    <span className="splash-title">Husnain’s Portfolio</span>
    <span className="splash-hint">Click anywhere to enter</span></span>;
}

export function SplashEntry({children}:{children:ReactNode}){
  const [stage,setStage]=useState<'intro'|'leaving'|'desktop'>('intro');
  const entered=useRef(false);
  const entry=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(stage!=='leaving')return;
    const finish=()=>{
      setStage('desktop');
      document.documentElement.dataset.splashComplete='true';
      window.dispatchEvent(new Event('portfolio:splash-complete'));
      if(!location.hash||location.hash==='#home'){
        (document.querySelector<HTMLElement>('.intro-skip')??document.querySelector<HTMLElement>('.desktop-shortcuts button'))?.focus({preventScroll:true});
      }
    };
    const timer=window.setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?0:700);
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
  return <><div className="splash-underlay" aria-hidden={stage!=='desktop'} inert={stage!=='desktop'}>{children}</div>{stage!=='desktop'&&<button ref={entry} type="button" className="splash-entry" data-leaving={stage==='leaving'} onClick={()=>{
      if(entered.current)return;
      entered.current=true;
      void fetch('/api/visit',{method:'POST',keepalive:true}).then(response=>{
        if(!response.ok)console.error('Anonymous visit count request failed with status',response.status);
      }).catch(error=>console.error('Anonymous visit count request failed',error));
      let volume=.7;
      try{const saved=localStorage.getItem('sheriff-desk-volume');if(saved!==null&&Number.isFinite(Number(saved)))volume=Math.max(0,Math.min(1,Number(saved)))}catch{}
      try{if(volume>0){const click=new Audio('/sounds/click.wav');click.volume=volume*.82;void click.play().catch(()=>{})}}catch{}
      setStage('leaving');
    }} aria-label="Enter Husnain’s portfolio"><SplashMark/></button>}</>;
}
