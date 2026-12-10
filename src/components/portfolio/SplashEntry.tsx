'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {useDesktopWallpaper,wallpaperUrl} from './desktop-wallpapers';
import './splash-entry.css';

const maxEntryWait=12000;
const fadeDuration=250;

function waitForImage(image:HTMLImageElement){
  if(typeof image.decode==='function')return image.decode();
  if(image.complete)return Promise.resolve();
  return new Promise<void>(resolve=>{
    const done=()=>{
      image.removeEventListener('load',done);
      image.removeEventListener('error',done);
      resolve();
    };
    image.addEventListener('load',done);
    image.addEventListener('error',done);
  });
}

export function SplashEntry({children}:{children:ReactNode}){
  const [requested,setRequested]=useState(false);
  const [desktop,setDesktop]=useState(false);
  const [timedOut,setTimedOut]=useState(false);
  const [readyWallpaper,setReadyWallpaper]=useState('');
  const entered=useRef(false);
  const entry=useRef<HTMLButtonElement>(null);
  const underlay=useRef<HTMLDivElement>(null);
  const wallpaper=wallpaperUrl(useDesktopWallpaper());
  const ready=readyWallpaper===wallpaper;
  const leaving=requested&&(ready||timedOut);

  useEffect(()=>{
    if(desktop)return;
    let active=true;
    const background=new Image();
    background.src=wallpaper;
    const pictures=Array.from(underlay.current?.querySelectorAll<HTMLImageElement>(
      '.desktop-shortcuts img,.desk-toolbar img,.desktop-dock img,.desktop-portrait'
    )??[]);
    // Reuse the browser's image requests. Optional apps and recordings load separately.
    void Promise.allSettled([document.fonts.ready,...[background,...pictures].map(waitForImage)]).then(()=>{
      if(active)setReadyWallpaper(wallpaper);
    });
    return ()=>{active=false};
  },[wallpaper,desktop]);

  useEffect(()=>{
    if(!requested||leaving)return;
    const timer=window.setTimeout(()=>setTimedOut(true),maxEntryWait);
    return()=>clearTimeout(timer);
  },[requested,leaving]);

  useEffect(()=>{
    if(!leaving||desktop)return;
    const timer=window.setTimeout(()=>setDesktop(true),matchMedia('(prefers-reduced-motion: reduce)').matches?0:fadeDuration);
    return()=>clearTimeout(timer);
  },[leaving,desktop]);

  useEffect(()=>{
    if(!desktop)return;
    document.documentElement.dataset.splashComplete='true';
    window.dispatchEvent(new Event('portfolio:splash-complete'));
    if(!location.hash||location.hash==='#home'){
      (document.querySelector<HTMLElement>('.intro-skip')??document.querySelector<HTMLElement>('.desktop-shortcuts button'))?.focus({preventScroll:true});
    }
    return ()=>{delete document.documentElement.dataset.splashComplete};
  },[desktop]);

  useEffect(()=>{
    if(requested)return;
    function onKey(event:KeyboardEvent){
      if(event.target instanceof HTMLInputElement||event.defaultPrevented||event.metaKey||event.ctrlKey||event.altKey)return;
      if(event.key==='Enter'||event.key===' '){event.preventDefault();entry.current?.click()}
    }
    window.addEventListener('keydown',onKey);
    return()=>window.removeEventListener('keydown',onKey);
  },[requested]);

  function enter(){
    if(entered.current)return;
    entered.current=true;
    setRequested(true);
    void fetch('/api/visit',{method:'POST',keepalive:true}).then(response=>{
      if(!response.ok)console.error('Anonymous visit count request failed with status',response.status);
    }).catch(error=>console.error('Anonymous visit count request failed',error));
    let volume=.7;
    try{const saved=localStorage.getItem('sheriff-desk-volume');if(saved!==null&&Number.isFinite(Number(saved)))volume=Math.max(0,Math.min(1,Number(saved)))}catch{}
    try{if(volume>0){const click=new Audio('/sounds/click.wav');click.volume=volume*.82;void click.play().catch(()=>{})}}catch{}
  }

  return <><div ref={underlay} className="splash-underlay" aria-hidden={!desktop} inert={!desktop}>{children}</div>
    {!desktop&&<button ref={entry} type="button" className="splash-entry" data-leaving={leaving} onClick={enter} aria-label="Enter Husnain’s portfolio" aria-describedby="splash-status">
      <span className="splash-group"><span className="splash-orbit" aria-hidden="true"><span className="splash-shield"/></span>
        <span className="splash-title">Husnain’s Portfolio</span>
        <span id="splash-status" className="splash-hint" role="status">{requested?'Opening your desktop…':ready?'Click anywhere to enter':'Loading desktop · Click to enter when ready'}</span>
      </span>
    </button>}
  </>;
}
