'use client';

import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useSpiderEnabled} from './WebSpider';
import './desktop-guide.css';

const idleDelay=12000;
const hints=[
  ['button[data-icon="projects"]','Projects','Husnain keeps his builds here, along with the tools he used and notes on how each project works.'],
  ['button[data-icon="about"]','About Me','This field book holds lab photos, internship notes, and the badges Husnain brought back from competitions.'],
  ['.season-button','Themes','Each season changes the view from the desk and brings its own weather and soundtrack.'],
  ['.music-launch','Music','There’s a little turntable down here. Its collection includes jazz and bossa nova by Kevin MacLeod.'],
  ['button[data-app="cipher"]','Cipher Lab','This is the codebreaking corner. A repeated letter or a familiar pattern can be the first clue.'],
  ['button[aria-label="Volume"]','Volume','Music, message chimes, and even my footsteps share the same volume control.'],
  ['button[aria-label="Weather"]','Weather','The weather report gathers local temperature, wind, and humidity in one place.'],
  ['button[data-icon="ctf"]','CTFs','The logbook keeps each competition result with its event, team, and finishing position.'],
  ['button[data-icon="internship"]','Internships','These notes follow Husnain’s time in security labs, from inspecting web requests to testing tools.'],
  ['button[data-icon="certificate"]','Certificates','Each credential sits beside its original document, so the evidence stays with the achievement.'],
  ['button[data-icon="messages"]','Messages','This is the correspondence corner of the desk, where visitors can leave Husnain a message.'],
  ['button[data-icon="search"]','Search','The desk browser helps you find projects, credentials, and competition records across the portfolio.'],
  ['button[data-icon="tryhackme"]','TryHackMe','Husnain’s TryHackMe profile keeps track of his hands-on security practice.'],
  ['button[data-app="settings"]','Settings','The desk remembers your wallpaper. It comes back when you switch out of a seasonal theme.'],
  ['button[aria-label="Wi-Fi"]','Wi-Fi','The network indicator follows your browser’s connection and shows when the desk goes offline.'],
  ['.tray-clock','Calendar','The clock and calendar follow your local time, even when this desk is showing a different season.'],
] as const;

type Tip=number|'welcome';
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));

function visibleTarget(selector:string){
  const target=document.querySelector<HTMLElement>(selector);
  const box=target?.getBoundingClientRect();
  if(!box||!box.width||!box.height||box.left<0||box.right>innerWidth+1||box.top<0||box.bottom>innerHeight+1)return null;
  return target;
}

export function DesktopGuide({busy,playIncoming,playTypingKey,onSpeaking}:{busy:boolean;playIncoming:()=>void;playTypingKey:()=>void;onSpeaking:(value:boolean)=>void}){
  const spider=useSpiderEnabled();
  const [tip,setTip]=useState<Tip|null>(null);
  const [welcomeLength,setWelcomeLength]=useState(0);
  const [muted,setMuted]=useState(false);
  const [splashComplete,setSplashComplete]=useState(false);
  const note=useRef<HTMLElement>(null);
  const welcomed=useRef(false);
  const seen=useRef(new Set<number>());
  const greeting=spider?'Welcome to Husnain’s desk!':'Welcome to Husnain’s portfolio.';
  const welcomeDetail=spider?'I’m the little spider who lives here. When you pause, I’ll point out a few things around the desk.':'This desk holds Husnain’s projects, field notes, and competition records.';

  useEffect(()=>{
    const complete=()=>setSplashComplete(true);
    if(document.documentElement.dataset.splashComplete==='true')complete();
    window.addEventListener('portfolio:splash-complete',complete);
    return()=>window.removeEventListener('portfolio:splash-complete',complete);
  },[]);

  useEffect(()=>{
    if(busy||muted||!splashComplete)return;
    let timer=0,typing=0,showing=false;
    const blocked=()=>document.hidden||Boolean(document.querySelector('.system-tray [aria-expanded="true"],.music-launch[aria-expanded="true"]'));
    function hide(){
      clearInterval(typing);
      clearTimeout(timer);
      showing=false;
      setTip(null);
    }
    function schedule(){
      clearTimeout(timer);
      if(!blocked()&&seen.current.size<hints.length)timer=window.setTimeout(show,welcomed.current?idleDelay:2200);
    }
    function retire(){
      if(note.current?.matches(':hover,:focus-within')){timer=window.setTimeout(retire,1500);return}
      hide();schedule();
    }
    function show(){
      if(blocked())return;
      if(!welcomed.current){
        welcomed.current=true;
        setTip('welcome');
        let letters=0;
        const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
        setWelcomeLength(reduced?greeting.length:0);
        if(!reduced)typing=window.setInterval(()=>{
          setWelcomeLength(++letters);
          playTypingKey();
          if(letters>=greeting.length)clearInterval(typing);
        },62);
      }else{
        const index=hints.findIndex(([selector],i)=>!seen.current.has(i)&&visibleTarget(selector));
        if(index<0){schedule();return}
        seen.current.add(index);
        setTip(index);
      }
      showing=true;playIncoming();
      timer=window.setTimeout(retire,8500);
    }
    function activity(event:Event){
      if(event.target instanceof Element&&event.target.closest('.desk-guide'))return;
      if(event.type==='pointermove'&&(showing||!welcomed.current))return;
      if(showing)hide();
      schedule();
    }
    function sync(){hide();schedule()}
    const observer=new MutationObserver(sync);
    for(const root of document.querySelectorAll('.system-tray,.desktop-dock'))observer.observe(root,{subtree:true,attributes:true,attributeFilter:['aria-expanded']});
    const inputs=['pointerdown','pointermove','keydown','wheel','scroll','focusin'];
    for(const name of inputs)document.addEventListener(name,activity,{capture:true,passive:true});
    document.addEventListener('visibilitychange',sync);
    schedule();
    return ()=>{
      clearTimeout(timer);clearInterval(typing);observer.disconnect();
      for(const name of inputs)document.removeEventListener(name,activity,true);
      document.removeEventListener('visibilitychange',sync);
      setTip(null);
    };
  },[busy,muted,splashComplete,greeting,playIncoming,playTypingKey]);

  useLayoutEffect(()=>{
    const card=note.current;
    if(tip===null||!card)return;
    const target=typeof tip==='number'?visibleTarget(hints[tip][0]):null;
    target?.classList.add('guide-target');
    onSpeaking(spider);
    let frame=0,lastX=NaN,lastY=NaN;
    function place(x:number,y:number){
      if(!card)return;
      const w=card.offsetWidth,h=card.offsetHeight;
      const midLeft=clamp(x-w/2,10,innerWidth-w-10);
      const midTop=clamp(y-h/2,10,innerHeight-h-10);
      const gap=clamp(innerWidth*.055,45,82);
      const candidates=[
        {side:'left',left:x+gap,top:midTop},
        {side:'right',left:x-gap-w,top:midTop},
        {side:'top',left:midLeft,top:y+gap},
        {side:'bottom',left:midLeft,top:y-gap-h},
      ];
      const icon=target?.getBoundingClientRect();
      const fits=candidates.filter(p=>p.left>=9&&p.top>=9&&p.left+w<=innerWidth-9&&p.top+h<=innerHeight-9);
      const clear=fits.find(p=>!icon||p.left+w<icon.left-4||p.left>icon.right+4||p.top+h<icon.top-4||p.top>icon.bottom+4);
      const spot=clear??fits[0]??candidates[2];
      const left=clamp(spot.left,10,innerWidth-w-10);
      const top=clamp(spot.top,10,innerHeight-h-10);
      const tail=spot.side==='left'||spot.side==='right'?clamp(y-top,28,h-12):clamp(x-left,18,w-18);
      card.style.left=left+'px';card.style.top=top+'px';
      card.style.setProperty('--guide-tail',tail+'px');card.dataset.side=spot.side;
    }
    const canvas=spider?document.querySelector<HTMLCanvasElement>('.web-spider-canvas'):null;
    function update(){
      if(!card)return;
      const x=Number(canvas?.dataset.x),y=Number(canvas?.dataset.y);
      if(Number.isFinite(x)&&Number.isFinite(y)&&y>=0){
        if(x!==lastX||y!==lastY){place(x,y);lastX=x;lastY=y}
        card.dataset.attached='true';
      }else{
        delete card.dataset.attached;
        card.style.left=Math.max(10,(innerWidth-card.offsetWidth)/2)+'px';
        card.style.top=(innerWidth<950?60:14)+'px';
      }
    }
    function follow(){
      update();
      if(canvas)frame=requestAnimationFrame(follow);
    }
    function resize(){lastX=NaN;update()}
    follow();
    const observer=new ResizeObserver(resize);
    observer.observe(card);
    if(target)observer.observe(target);
    window.addEventListener('resize',resize);
    return ()=>{target?.classList.remove('guide-target');onSpeaking(false);cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',resize)};
  },[tip,spider,onSpeaking,busy,muted]);

  if(tip===null||busy||muted)return null;
  const welcome=tip==='welcome';
  return <aside ref={note} className="desk-guide" data-no-spider data-spider={spider} data-kind={welcome?'welcome':'hint'} aria-label={spider?'Spider guide':'Desktop guide'}>
    <div className="guide-chrome" aria-hidden="true">
      <span className="guide-chrome-dots"><i/><i/><i/></span>
      <span>{spider?'Spider guide':welcome?'Welcome':'Desk tip'}</span>
    </div>
    <div className="guide-note">
      {welcome?<><p className="guide-welcome-text" aria-hidden="true">{greeting.slice(0,welcomeLength)}</p><p className="guide-welcome-detail">{welcomeDetail}</p><span className="sr-only" role="status">{greeting} {welcomeDetail}</span></>:<div role="status"><h2>{hints[tip][1]}</h2><p>{hints[tip][2]}</p></div>}
    </div>
    <button type="button" className="guide-dismiss" onClick={()=>setMuted(true)} title="Hide messages for this visit" aria-label="Hide messages for this visit">×</button>
  </aside>;
}
