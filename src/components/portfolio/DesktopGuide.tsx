'use client';

import {useEffect,useRef,useState} from 'react';
import './desktop-guide.css';

const welcomeMessage='Welcome to my cybersecurity portfolio.';
const welcomeDelay=2800;
const welcomeDuration=6200;
const firstGuideDelay=2800;
const welcomeDetail='Explore my security projects, CTF results, and field notes.';
const hints=[
  ['[data-icon="about"]','About Me','Browse my field book.'],
  ['[data-icon="projects"]','Projects','See what I’ve built.'],
  ['.season-button','Themes','Change the desk’s season.'],
  ['.music-launch','Music','Choose a track or pause.'],
  ['[data-app="cipher"]','Cipher Lab','Try a codebreaking puzzle.'],
  ['button[aria-label="Volume"]','Volume','Adjust sound or mute it.'],
  ['button[aria-label="Weather"]','Weather','Check nearby conditions.'],
  ['[data-icon="ctf"]','CTF Logbook','Browse my CTF results.'],
  ['[data-icon="internship"]','Internships','Explore my placements.'],
  ['[data-icon="certificate"]','Certificates','Browse my certificates.'],
  ['[data-icon="messages"]','Messages','Leave me a message.'],
  ['[data-icon="search"]','Search','Search the portfolio.'],
  ['[data-icon="tryhackme"]','TryHackMe','View my security profile.'],
  ['[data-app="settings"]','Settings','Personalize the desk.'],
  ['button[aria-label="Wi-Fi"]','Wi-Fi','Check your connection.'],
  ['.tray-clock','Calendar','Open the desk calendar.'],
] as const;

export function DesktopGuide({busy,playIncoming,playTypingKey}:{busy:boolean;playIncoming:()=>void;playTypingKey:()=>void}){
  const [tip,setTip]=useState<number|'welcome'|null>(null);
  const [welcomeLength,setWelcomeLength]=useState(0);
  const [muted,setMuted]=useState(false);
  const [splashComplete,setSplashComplete]=useState(false);
  const [leaving,setLeaving]=useState(false);
  const welcomed=useRef(false);
  const interacted=useRef(false);
  const seen=useRef(new Set<number>());
  const cursor=useRef(0);
  useEffect(()=>{
    const complete=()=>setSplashComplete(true);
    if(document.documentElement.dataset.splashComplete==='true')complete();
    window.addEventListener('portfolio:splash-complete',complete);
    return()=>window.removeEventListener('portfolio:splash-complete',complete);
  },[]);
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const exitDuration=motion?0:210;
    if(busy||muted||!splashComplete){
      let finish=0;
      const start=window.setTimeout(()=>{
        setLeaving(true);
        finish=window.setTimeout(()=>{setTip(null);setLeaving(false)},exitDuration);
      },0);
      return ()=>{window.clearTimeout(start);window.clearTimeout(finish)};
    }
    let timer=0,exitTimer=0,typeTimer=0,anchor:HTMLElement|null=null,blocked=false;
    function fadeOut(after?:()=>void){
      window.clearTimeout(exitTimer);
      window.clearInterval(typeTimer);
      typeTimer=0;
      anchor?.classList.remove('guide-target');
      anchor=null;
      setLeaving(true);
      exitTimer=window.setTimeout(()=>{
        exitTimer=0;
        setTip(null);
        setLeaving(false);
        after?.();
      },exitDuration);
    }
    function schedule(delay:number){
      window.clearTimeout(timer);
      if(!blocked&&!interacted.current&&seen.current.size<hints.length)timer=window.setTimeout(show,delay);
    }
    function retire(){
      if(document.querySelector('.desk-guide:is(:hover,:focus-within)')){
        timer=window.setTimeout(retire,1500);
      }else{
        fadeOut(()=>schedule(welcomed.current&&seen.current.size===0?firstGuideDelay:11000));
      }
    }
    function recordIconClick(event:MouseEvent){
      if(!(event.target instanceof Element))return;
      const button=event.target.closest('button');
      const index=hints.findIndex(([selector])=>button?.matches(selector));
      if(index>=0)seen.current.add(index);
      if(!event.target.closest('button[data-icon],button[data-app],button.tray-icon,.music-launch'))return;
      interacted.current=true;
      window.clearTimeout(timer);
      if(document.querySelector('.desk-guide'))fadeOut();
    }
    function show(){
      setLeaving(false);
      if(!welcomed.current){
        welcomed.current=true;
        setWelcomeLength(0);
        setTip('welcome');
        playIncoming();
        let length=0;
        typeTimer=window.setInterval(()=>{
          length++;
          setWelcomeLength(length);
          playTypingKey();
          if(length>=welcomeMessage.length){window.clearInterval(typeTimer);typeTimer=0}
        },72);
        timer=window.setTimeout(retire,welcomeDuration);
        return;
      }
      for(let i=0;i<hints.length;i++){
        const index=(cursor.current+i)%hints.length;
        if(seen.current.has(index))continue;
        const el=document.querySelector<HTMLElement>(hints[index][0]);
        if(!el)continue;
        const box=el.getBoundingClientRect();
        const x=box.left+box.width/2;
        if(!box.width||x<0||x>innerWidth||box.top<0||box.bottom>innerHeight)continue;
        anchor=el;anchor.classList.add('guide-target');
        setTip(index);
        playIncoming();
        cursor.current=(index+1)%hints.length;
        seen.current.add(index);
        timer=window.setTimeout(retire,8500);
        return;
      }
      schedule(12000);
    }
    function sync(){
      const unavailable=document.hidden||Boolean(document.querySelector('.system-tray [aria-expanded="true"],.music-launch[aria-expanded="true"]'));
      if(unavailable===blocked)return;
      blocked=unavailable;window.clearTimeout(timer);
      if(blocked)fadeOut();
      if(!blocked)schedule(welcomed.current?8000:welcomeDelay);
    }
    function reposition(){fadeOut(()=>schedule(8000))}
    const observer=new MutationObserver(sync);
    for(const root of document.querySelectorAll('.system-tray,.desktop-dock'))observer.observe(root,{subtree:true,attributes:true,attributeFilter:['aria-expanded']});
    document.addEventListener('click',recordIconClick,true);
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('resize',reposition);
    window.addEventListener('scroll',reposition,{passive:true});
    sync();schedule(welcomed.current?8000:welcomeDelay);
    return ()=>{
      window.clearTimeout(timer);window.clearTimeout(exitTimer);window.clearInterval(typeTimer);observer.disconnect();anchor?.classList.remove('guide-target');
      document.removeEventListener('click',recordIconClick,true);
      document.removeEventListener('visibilitychange',sync);window.removeEventListener('resize',reposition);window.removeEventListener('scroll',reposition);
    };
  },[busy,muted,splashComplete,playIncoming,playTypingKey]);
  if(tip===null)return null;
  const welcome=tip==='welcome';
  return <aside className="desk-guide" data-kind={welcome?'welcome':'hint'} data-leaving={leaving} key={tip} aria-label={welcome?'Welcome message':'Desktop guide'}>
    <div className="guide-chrome" aria-hidden="true">
      <span className="guide-chrome-dots"><i/><i/><i/></span>
      <span>{welcome?'Welcome':'Desk tip'}</span>
    </div>
    {welcome&&<span className="guide-avatar" aria-hidden="true"/>}
    <div className="guide-note">
      {welcome?<><p className="guide-welcome-text" aria-hidden="true">{welcomeMessage.slice(0,welcomeLength)}</p><p className="guide-welcome-detail">{welcomeDetail}</p><span className="sr-only" role="status">{welcomeMessage} {welcomeDetail}</span></>:<>
        <button className="guide-open" onClick={()=>{const button=document.querySelector<HTMLButtonElement>(hints[tip][0]);button?.focus({preventScroll:true});button?.click()}}>{hints[tip][1]} ↗</button>
        <p role="status">{hints[tip][2]}</p>
      </>}
    </div>
    <button className="guide-dismiss" onClick={()=>setMuted(true)} title="Hide messages for this visit" aria-label="Hide messages for this visit">×</button>
  </aside>;
}
