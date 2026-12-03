'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {applyWallpaper,resolveWallpaper,wallpaperKey} from './wallpapers';
import './splash-entry.css';

const welcomeNotes=[523.25,659.25,783.99,1046.5];

function playWelcomeSound(volume:number){
  if(!window.AudioContext){
    const fallback=new Audio('/sounds/keyboard-phrase.wav');
    fallback.volume=volume;
    void fallback.play().catch(()=>{});
    return;
  }

  const context=new AudioContext();
  const master=context.createGain();
  master.gain.value=volume*.55;
  master.connect(context.destination);
  let remaining=welcomeNotes.length;
  const firstNote=context.currentTime+.03;

  welcomeNotes.forEach((frequency,index)=>{
    const oscillator=context.createOscillator();
    const envelope=context.createGain();
    const start=firstNote+index*.17;
    const end=start+.52;
    oscillator.type='sine';
    oscillator.frequency.value=frequency;
    envelope.gain.setValueAtTime(.0001,start);
    envelope.gain.exponentialRampToValueAtTime(.42,start+.025);
    envelope.gain.exponentialRampToValueAtTime(.0001,end);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.onended=()=>{
      remaining--;
      if(!remaining){master.disconnect();void context.close()}
    };
    oscillator.start(start);
    oscillator.stop(end);
  });

  if(context.state==='suspended')void context.resume().catch(()=>void context.close());
}

function SplashMark({ready}:{ready:boolean}){
  return <span className="splash-group"><span className="splash-orbit" aria-hidden="true"><span className="splash-shield"/></span>
    <span className="splash-title">Husnain’s Portfolio</span>
    <span className="splash-hint">{ready?'Click anywhere to enter':'Loading…'}</span></span>;
}

export function SplashEntry({children}:{children:ReactNode}){
  const [ready,setReady]=useState(false);
  const [stage,setStage]=useState<'intro'|'leaving'|'desktop'>('intro');
  const entered=useRef(false);
  const entry=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    let live=true;
    let saved=null;
    try{saved=localStorage.getItem(wallpaperKey)}catch{}
    const paper=resolveWallpaper(saved);
    applyWallpaper(paper);
    const picture=new Image();
    picture.src='/assets/desktop/wallpapers/'+paper.id+'.webp';
    const finish=()=>{
      if(!live)return;
      setReady(true);
    };
    picture.decode().then(finish,finish);
    return()=>{live=false};
  },[]);
  useEffect(()=>{
    if(stage!=='leaving')return;
    const finish=()=>{
      setStage('desktop');
      if(!location.hash||location.hash==='#home'){
        document.querySelector<HTMLElement>('.desktop-shortcuts button')?.focus({preventScroll:true});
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
  return <>{stage!=='intro'&&children}{stage!=='desktop'&&<button ref={entry} type="button" className="splash-entry" data-leaving={stage==='leaving'} onClick={event=>{
      if(entered.current)return;
      entered.current=true;
      let volume=.7;
      try{const saved=localStorage.getItem('sheriff-desk-volume');if(saved!==null&&Number.isFinite(Number(saved)))volume=Math.max(0,Math.min(1,Number(saved)))}catch{}
      try{if(volume>0)playWelcomeSound(volume)}catch{}
      setStage('leaving');
    }} aria-label="Enter Husnain’s portfolio"><SplashMark ready={ready}/></button>}</>;
}
