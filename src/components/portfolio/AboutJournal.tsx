'use client';
/* eslint-disable @next/next/no-img-element -- Local pixel and scrapbook artwork. */
import {createContext,useContext,useEffect,useId,useRef,useState} from 'react';
import {
  Bug,
  Camera,
  Star,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Radar,
  ScanSearch,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Terminal,
  Trophy,
} from 'lucide-react';
import {
  SiBurpsuite,
  SiGithub,
  SiGnubash,
  SiKalilinux,
  SiLinux,
  SiPython,
  SiWireshark,
} from 'react-icons/si';
import {asset,type Evidence} from './data';
import {ownerAvatar} from './CatReaction';
import {playMusic} from './music-playback';
import {MusicTrackMark,musicTracks} from './MusicTracks';
import {playPeelSound,unlockPeelSound} from './tape-peel-audio';
import './about-journal.css';

type JournalAchievement={
  id:string;
  rank:string;
  suffix:string;
  title:string;
  meta:string;
  kind:string;
  image:string;
  original?:string;
  icon:'trophy'|'camera'|'shield'|'bug';
};

const achievements:JournalAchievement[]=[
  {
    id:'campus',
    rank:'2',
    suffix:'nd',
    title:'Build for Campus Hackathon 2026',
    meta:'Fsociety · PAF-IAST × Timetablr · 26 Nov 2026',
    kind:'Award certificate',
    image:'certificates/build-for-campus-2026.webp',
    original:'certificates/2nd - Husnain Fiaz (Fsociety).pdf',
    icon:'trophy',
  },
  {
    id:'ignite',
    rank:'4',
    suffix:'th',
    title:'Digital Pakistan Cybersecurity Hackathon',
    meta:'Ignite · September 2026',
    kind:'Event photo',
    image:'achievements/ignite.webp',
    original:'achievements/ignite.png',
    icon:'camera',
  },
  {
    id:'poctf',
    rank:'7',
    suffix:'th',
    title:'Pointer Overflow CTF 2026',
    meta:'Solo · 69 solves · Sep – Dec 2026',
    kind:'Solver certificate',
    image:'ctfs/pointer-overflow-2026-certificate.webp',
    original:'ctfs/POCTF-2026.pdf',
    icon:'shield',
  },
  {
    id:'hack4bug',
    rank:'13',
    suffix:'th',
    title:'Hack4Bug CTF',
    meta:'Meoww Team · 2026',
    kind:'Player badge',
    image:'ctfs/ctfs--Hack4Bug-ctf--badge-page-1.webp',
    original:'ctfs/ctfs--Hack4Bug-ctf--badge-page-1.webp',
    icon:'bug',
  },
];

const toolkit=[
  {id:'linux',name:'Linux',note:'Daily OS & bash labs',color:'#24292f',kind:'si' as const},
  {id:'burp',name:'Burp Suite',note:'Intercept & replay HTTP',color:'#ff6633',kind:'si' as const},
  {id:'wireshark',name:'Wireshark',note:'Packet capture forensics',color:'#1679a7',kind:'si' as const},
  {id:'nmap',name:'Nmap',note:'Host & port discovery',color:'#1e5b7a',kind:'img' as const},
  {id:'github',name:'GitHub',note:'Repos & writeups',color:'#181717',kind:'si' as const},
  {id:'kali',name:'Kali Linux',note:'Offensive security suite',color:'#367bf0',kind:'si' as const},
  {id:'python',name:'Python',note:'Exploit & recon scripts',color:'#3776ab',kind:'si' as const},
  {id:'bash',name:'Bash',note:'CLI automation',color:'#3c6e2f',kind:'si' as const},
];

function ToolkitGlyph({id}:{id:string}){
  switch(id){
    case 'linux': return <SiLinux aria-hidden="true"/>;
    case 'burp': return <SiBurpsuite aria-hidden="true"/>;
    case 'wireshark': return <SiWireshark aria-hidden="true"/>;
    case 'nmap': return <Radar aria-hidden="true"/>;
    case 'github': return <SiGithub aria-hidden="true"/>;
    case 'kali': return <SiKalilinux aria-hidden="true"/>;
    case 'python': return <SiPython aria-hidden="true"/>;
    default: return <SiGnubash aria-hidden="true"/>;
  }
}

function AwardIcon({icon}:{icon:JournalAchievement['icon']}){
  switch(icon){
    case 'trophy': return <Trophy aria-hidden="true"/>;
    case 'camera': return <Camera aria-hidden="true"/>;
    case 'shield': return <ShieldCheck aria-hidden="true"/>;
    case 'bug': return <Bug aria-hidden="true"/>;
  }
}

function MusicSlip({trackIndex,playing,onTogglePlay,onStepTrack}:MusicProps){
  const track=musicTracks[trackIndex];
  return <div className="journal-mini-player" role="group" aria-label="Journal music player">
    <MusicTrackMark track={track} className="journal-mini-art" spinning={playing}/>
    <div className="journal-mini-meta">
      <strong title={track.title}>{track.title}</strong>
      <div className="journal-mini-controls">
        <button type="button" data-opening-sound onClick={()=>onStepTrack(-1)} aria-label="Previous track"><SkipBack/></button>
        <button type="button" data-opening-sound onClick={onTogglePlay} aria-label={playing?'Pause music':'Play music'}>{playing?<Pause/>:<Play/>}</button>
        <button type="button" data-opening-sound onClick={()=>onStepTrack(1)} aria-label="Next track"><SkipForward/></button>
      </div>
    </div>
  </div>;
}

type MusicProps={
  trackIndex:number;
  playing:boolean;
  onTogglePlay:()=>void;
  onStepTrack:(delta:number)=>void;
};

type Strip='left'|'right'|'center';
const JournalVolume=createContext(0);
type Pull={progress:number;tipX:number;tipY:number;fromLeft:boolean};

function PeelStrip({strip,label,peeled,buttonRef,onPeel}:{
  strip:Strip;label:string;peeled:boolean;buttonRef:(el:HTMLButtonElement|null)=>void;onPeel:()=>void;
}){
  const volume=useContext(JournalVolume);
  const curlId=useId();
  const [pull,setPull]=useState<Pull|null>(null);
  const drawing=useRef<SVGSVGElement>(null);
  const settleFrame=useRef(0);
  useEffect(()=>()=>cancelAnimationFrame(settleFrame.current),[]);
  const drag=useRef<{
    id:number;startX:number;startY:number;distance:number;inverse:DOMMatrix;
    fromLeft?:boolean;sounded:number;lastSound:number;
  }|null>(null);

  function advance(progress:number,tipX:number,tipY:number,fromLeft:boolean){
    setPull({progress,tipX,tipY,fromLeft});
    if(progress>=1){
      drag.current=null;
      onPeel();
    }
  }

  function move(e:React.PointerEvent<HTMLButtonElement>){
    const gesture=drag.current;
    if(!gesture||gesture.id!==e.pointerId)return;
    const dx=e.clientX-gesture.startX;
    const dy=e.clientY-gesture.startY;
    // A small dead zone lets someone press the end and hold it still.
    const progress=Math.max(0,Math.min(1,(Math.hypot(dx,dy)-3)/gesture.distance));
    if(progress===0&&!pull)return;
    const point=new DOMPoint(dx,dy,0,0).matrixTransform(gesture.inverse);
    gesture.fromLeft??=point.x>=0;
    if(progress-gesture.sounded>=.025||progress===1){
      playPeelSound(gesture.sounded,progress,e.timeStamp-gesture.lastSound,volume);
      gesture.sounded=progress;
      gesture.lastSound=e.timeStamp;
    }
    advance(progress,(gesture.fromLeft?0:100)+point.x,15+point.y,gesture.fromLeft);
  }

  function settle(){
    drag.current=null;
    if(!pull||pull.progress>=1)return;
    cancelAnimationFrame(settleFrame.current);
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      setPull(null);
      return;
    }
    const start=performance.now();
    const pose=pull;
    const edge=pose.fromLeft?0:100;
    function frame(now:number){
      const remaining=Math.pow(1-Math.min(1,(now-start)/180),2);
      setPull(remaining?{
        progress:pose.progress*remaining,
        tipX:edge+(pose.tipX-edge)*remaining,
        tipY:15+(pose.tipY-15)*remaining,
        fromLeft:pose.fromLeft,
      }:null);
      if(remaining)settleFrame.current=requestAnimationFrame(frame);
    }
    settleFrame.current=requestAnimationFrame(frame);
  }

  const fraction=pull?.progress??0;
  const seam=(pull?.fromLeft?fraction:1-fraction)*100;
  // Two curved edges give the lifted tape a crease and a visible paper back.
  const tipX=pull?.tipX??seam;
  const tipY=pull?.tipY??15;
  const bendX=(seam+tipX)/2;
  const bendY=Math.min(15,tipY)-18*Math.sin(fraction*Math.PI/2);
  // Turn the free edge across the direction of travel, including vertical pulls.
  // One unit of height in this wide viewBox is about half a horizontal unit.
  const angle=Math.atan2((tipY-bendY)*.5,tipX-bendX);
  const winding=tipX>=seam?1:-1;
  const edgeX=Math.sin(angle)*5*winding;
  const edgeY=-Math.cos(angle)*10*winding;
  const flap=`M ${seam} 2 Q ${bendX} ${bendY-10} ${tipX+edgeX} ${tipY+edgeY}
    L ${tipX-edgeX} ${tipY-edgeY} Q ${bendX} ${bendY+10} ${seam} 28 Z`;

  return <button type="button" ref={buttonRef}
    className={'journal-strip strip-'+strip} data-peeled={peeled} data-pulling={fraction>0}
    style={{'--cut-left':(pull?.fromLeft?fraction*100:0)+'%','--cut-right':(pull&&!pull.fromLeft?fraction*100:0)+'%'} as React.CSSProperties}
    aria-label={'Peel '+(strip==='center'?'':strip+' ')+'tape from '+label}
    aria-describedby="journal-peel-instructions"
    aria-disabled={peeled} tabIndex={peeled?-1:0}
    onPointerDown={e=>{
      if(!e.isPrimary||e.button!==0||peeled||drag.current)return;
      const matrix=drawing.current?.getScreenCTM();
      if(!matrix)return;
      if(volume>0)unlockPeelSound();
      cancelAnimationFrame(settleFrame.current);
      setPull(null);
      drag.current={id:e.pointerId,startX:e.clientX,startY:e.clientY,
        distance:Math.max(54,e.currentTarget.offsetWidth*1.4),inverse:matrix.inverse(),
        sounded:0,lastSound:e.timeStamp};
      e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={move}
    onPointerUp={e=>{
      if(drag.current?.id!==e.pointerId)return;
      const {startX,startY,distance}=drag.current;
      if(Math.hypot(e.clientX-startX,e.clientY-startY)>=distance+3)move(e);
      else settle();
    }}
    onPointerCancel={settle} onLostPointerCapture={()=>{if(drag.current)settle()}}
    onBlur={()=>{if(!peeled&&drag.current)settle()}}
    onClick={e=>{
      // Native keyboard and assistive activations have a zero click count.
      if(e.detail!==0||peeled||drag.current)return;
      if(volume>0)unlockPeelSound();
      cancelAnimationFrame(settleFrame.current);
      const next=Math.min(1,fraction+.25);
      playPeelSound(fraction,next,140,volume);
      advance(next,100-next*75,15-next*42,false);
    }}
  >
    <span className="journal-tape-face" aria-hidden="true"/>
    <svg ref={drawing} className="journal-tape-curl" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      {fraction>0&&<><defs><linearGradient id={curlId} gradientUnits="userSpaceOnUse"
        x1={seam} y1="15" x2={tipX} y2={tipY}>
        <stop stopColor="#9e8b63"/><stop offset=".16" stopColor="#ebe1c7"/>
        <stop offset=".45" stopColor="#f2e9d3"/><stop offset=".83" stopColor="#d0bf98"/>
        <stop offset="1" stopColor="#e8ddbd"/>
      </linearGradient></defs><path d={flap} fill={'url(#'+curlId+')'}/><path className="journal-tape-crease" d={'M '+seam+' 3 v24'}/></>}
    </svg>
  </button>;
}

// The moving sheet carries its remaining fastener, so the second strip can be
// peeled while the sheet hangs at an angle.
function TapedPaper({className,label,children,single=false,underlay}:{
  className:string;label:string;children:React.ReactNode;single?:boolean;underlay?:React.ReactNode;
}){
  const strips:Strip[]=single?['center']:['left','right'];
  const [peeled,setPeeled]=useState<Strip[]>([]);
  const fallen=peeled.length===strips.length;
  const [mounting,setMounting]=useState(0);
  const anchor=peeled[0]==='left'?'right':'left';
  const buttons=useRef<Partial<Record<Strip,HTMLButtonElement|null>>>({});

  useEffect(()=>{
    if(!fallen)return;
    const timer=window.setTimeout(()=>{
      setMounting(count=>count+1);
      setPeeled([]);
    },1900);
    return ()=>window.clearTimeout(timer);
  },[fallen]);

  function peel(strip:Strip){
    if(peeled.includes(strip))return;
    setPeeled(current=>current.includes(strip)?current:[...current,strip]);
    const other=strips.find(s=>s!==strip&&!peeled.includes(s));
    if(other&&document.activeElement===buttons.current[strip])buttons.current[other]?.focus({preventScroll:true});
  }

  return <div className={'journal-mount '+className} data-hanging={!single&&peeled.length>0} data-anchor={anchor} data-fallen={fallen}>
    {underlay&&<div className="journal-underprint" aria-hidden="true">{underlay}</div>}
    <div key={mounting} className="journal-drop" data-returned={mounting>0}><div className="journal-hinge">
      <div className="journal-mounted-content" inert={fallen}>{children}</div>
      {strips.map(strip=><PeelStrip key={strip} strip={strip} label={label} peeled={peeled.includes(strip)}
        buttonRef={el=>{buttons.current[strip]=el}} onPeel={()=>peel(strip)}/>)}
    </div></div>
  </div>;
}

function TerminalSketch(){
  return <svg className="journal-drawing terminal-sketch" viewBox="0 0 170 53" aria-hidden="true">
    <path d="m5 7 52-3 6 27-54 3z M10 11l42-3 4 19-43 3z M10 35l53-3 15 9-58 5L5 36z M8 39l12 9 58-5 M17 36l39-2 7 4-39 3z M20 16l4 3-4 3m8 0 8-1"/>
    <path d="m63 24 9 1q7 0 6 8t8 7q8-2 5-10t6-8h11" strokeDasharray="2 3"/>
    <path d="M110 19l19-1 1 9-20 1z M114 22h3m3-1h5 M132 23c5 0 8-3 10-7m-5 1 5-2 1 5"/>
  </svg>;
}

function NetworkSketch(){
  return <svg className="journal-drawing network-sketch" viewBox="0 0 174 56" aria-hidden="true">
    <path d="m4 16 31-1 1 21-32 1z M6 20l26-1 M10 25l4 3-4 3m8-1h6 M16 38v4m-8 1 21-1"/>
    <path d="m43 23 24-2m-5-3 6 3-4 4m5 5-25 2m4-3-5 3 5 3" strokeDasharray="3 2"/>
    <path d="m76 11 23 2 2 26-25-2z M80 18l13 1m-13 5 8 1m-7 6 13 1 M103 25l26-1m-6-3 7 3-6 4"/>
    <path d="m137 11 30 1-1 10h-30z M136 25h31l-1 10-31-1z M137 38l28 1-1 9-28-1z M140 16h4m-4 13h4m-4 14h4m13-26h5m-5 13h5m-6 13h5"/>
  </svg>;
}

function FlagSketch(){
  return <svg className="journal-drawing flag-sketch" viewBox="0 0 144 49" aria-hidden="true">
    <path d="m6 34 19-12 22 7 22-14 25 9 21-12 23 9-23 15-21-8-22 14-24-9-21 11z M25 22l2 22m20-15 1 4m22-18 2 27m22-18v4m21-16v24" opacity=".55"/>
    <path d="m31 32 6-2q15 11 27 0t18-5q9 4 15-3" strokeDasharray="2 3"/>
    <path d="m99 25-1-21m1 1q7-4 13-1t11-1l-2 11q-5 3-11 0t-11 1 M96 26l6-2"/>
  </svg>;
}

function CompassSketch(){
  return <svg className="journal-drawing compass-sketch" viewBox="0 0 110 74" aria-hidden="true">
    <g transform="rotate(12 52 37)">
      <circle cx="52" cy="37" r="24" strokeDasharray="125 5 15 6"/>
      <circle cx="52" cy="37" r="20.5" strokeWidth=".7"/>
      <path d="m52 4 5 27 25 6-25 5-5 27-6-27-25-5 25-6z"/>
      <path d="m52 4 0 33 5-6z M52 37l30 0-25 5z M52 37v32l-6-27z M52 37H21l25-6z" fill="currentColor" opacity=".65" stroke="none"/>
      <path d="m33 18 14 9m23-9-10 13m10 25-12-11m-25 10 11-12" strokeWidth="1"/>
      <circle cx="52" cy="37" r="2.4" fill="#f3eddb"/>
    </g>
    <path d="M4 51q7-9 20-5m61-28 12-4m-9 11 7-1" strokeDasharray="2 3"/>
  </svg>;
}

function WebSketch(){
  return <svg className="journal-drawing web-sketch" viewBox="0 0 105 74" aria-hidden="true">
    <path d="M91 6 29 9m62-3L38 31m53-25L53 46M91 6 76 49m15-43 1 51"/>
    <path d="M76 7q2 3 2 5 3 0 5 3 4-1 6 0l2 2 M59 8q4 4 4 11 7 0 9 7 8-2 12 1 5 1 8 5 M40 9q6 6 6 18 10 0 14 10 9-4 17 3 7-2 14 4"/>
    <path d="M53 46q-3 4-4 11" strokeWidth=".8"/>
    <g transform="rotate(16 48 61)">
      <ellipse cx="48" cy="63" rx="3" ry="4.5" fill="currentColor"/>
      <path d="m46 60-4-3-1-4m5 8-6-1-3-3m9 6-6 1-3 4m13-8 4-4v-3m-4 8 6-2 2-3m-8 7 6 1 3 4"/>
    </g>
  </svg>;
}

const journalPhotos=[
  {src:ownerAvatar,alt:'A cat in a cowboy hat giving a thumbs-up',caption:'Sheriff Husnain'},
  {src:asset('desktop/journal/linuxlab.jpeg'),alt:'A kitten at a tiny computer',caption:'First day on Linux'},
  {src:asset('desktop/journal/ctfnight.jpeg'),alt:'A cat working on a laptop late at night',caption:'One more flag…'},
  {src:asset('desktop/journal/keyboard-cat.jpeg'),alt:'A kitten stretching across the keyboard',caption:'Keyboard takeover'},
  {src:asset('desktop/journal/givememoney.jpeg'),alt:'A tabby with an empty wallet',caption:'Out of treats'},
];

function PhotoStack(){
  const [current,setCurrent]=useState(0);
  return <figure className="journal-portrait">
    <button type="button" className="journal-photo-mat"
      aria-label={journalPhotos[current].alt+'. '+journalPhotos[current].caption+'. Show next cat photo'}
      title="Click for the next photo"
      onClick={()=>setCurrent(i=>(i+1)%journalPhotos.length)}>
      <span className="journal-portrait-window">
        {journalPhotos.map(({src,alt},i)=><img key={src} draggable="false" src={src}
          alt={alt} aria-hidden={current!==i} data-current={current===i}/>)}
      </span>
      <Star className="photo-badge" aria-hidden="true"/>
      <span className="photo-caption">{journalPhotos[current].caption}</span>
      <svg className="photo-clip" viewBox="0 0 34 82" fill="none" aria-hidden="true">
        <path d="M30 25V17C30 0 4 0 4 17V66C4 81 25 81 25 66V25C25 15 12 15 12 25V60" stroke="#344b65" strokeWidth="4.5" strokeLinecap="round"/>
        <path d="M30 25V17C30 0 4 0 4 17V66C4 81 25 81 25 66V25C25 15 12 15 12 25V60" stroke="#cadeec" strokeWidth="1.8" strokeLinecap="round"/>
      </svg>
    </button>
  </figure>;
}

function Spread1Left({headingRef,...music}:MusicProps & {headingRef?:React.RefObject<HTMLHeadingElement|null>}){
  return <section className="journal-page journal-left journal-profile" aria-label="About me">
    <header className="journal-mast">
      <span className="journal-profile-title">About me</span>
      <MusicSlip {...music}/>
    </header>
    <div className="journal-introduction">
      <PhotoStack/>
      <TapedPaper className="journal-bio" label="the bio note" underlay={<TerminalSketch/>}>
        <div className="journal-bio-sheet">
          <h2 tabIndex={-1} ref={headingRef}>Hi, I’m <em>Husnain.</em></h2>
          <p>I study computer science and focus on web security and red teaming.</p>
          <p>I build tools and play CTFs with <a href="https://fsocietypk.tech" target="_blank" rel="noreferrer">Fsociety pk</a>.</p>
        </div>
      </TapedPaper>
    </div>
    <div className="journal-snapshots">
      <figure className="journal-snapshot">
        <TapedPaper className="journal-instant" label="the Linux photo" single underlay={<TerminalSketch/>}>
          <div className="journal-print"><img src="/assets/desktop/journal/linuxlab.jpeg" alt="A kitten using a tiny computer"/><span>Linux lab</span></div>
        </TapedPaper>
        <figcaption><strong>BSCS student</strong>Govt. ANKS Degree College</figcaption>
      </figure>
      <svg className="journal-thread" viewBox="0 0 100 52" aria-hidden="true"><path d="M2 30c12 0 11 20 26 17S43 7 55 10c12 2 1 29-7 19-6-10 20-21 47-12"/></svg>
      <figure className="journal-snapshot">
        <TapedPaper className="journal-instant" label="the CTF photo" single underlay={<FlagSketch/>}>
          <a href="https://fsocietypk.tech" target="_blank" rel="noreferrer" className="journal-print"><img src="/assets/desktop/journal/ctfnight.jpeg" alt="A cat thinking over a laptop beside a cup of coffee"/><span>CTF night</span></a>
        </TapedPaper>
        <figcaption><a href="https://fsocietypk.tech" target="_blank" rel="noreferrer"><strong>Fsociety pk ↗</strong>Cybersecurity &amp; CTF team</a></figcaption>
      </figure>
    </div>
    <footer className="journal-profile-foot">
      <svg viewBox="0 0 260 36" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
        <path strokeDasharray="4 5" strokeWidth="1.8" d="M3 15Q35 39 74 18T134 17C160 54 172 -8 146 6S161 42 193 21Q211 9 229 15"/>
        <path fill="#f9c16c" strokeWidth="2" strokeLinejoin="round" d="m221 10 36-7-19 27-4-11z M234 19l23-16"/>
      </svg>
      <CompassSketch/>
    </footer>
  </section>;
}

function Spread1Right({activeTool,onSelectTool}:{activeTool:string;onSelectTool:(id:string)=>void}){
  const selected=toolkit.find(t=>t.id===activeTool)??toolkit[1];
  return <section className="journal-page journal-right journal-lab" aria-label="Lab notes and toolkit">
    <figure className="journal-lab-figure">
      <TapedPaper className="journal-lab-print" label="the lab photo" underlay={<NetworkSketch/>}>
        <img draggable="false" src="/assets/desktop/journal-web-lab.webp" alt="Pixel art of a lamp-lit computer and a web security workbench"/>
        <span className="journal-ink-label">My web lab</span>
      </TapedPaper>
      <figcaption><span className="journal-pencil-line" aria-hidden="true">↳</span> I use Burp Suite to follow a browser session from login to logout.</figcaption>
    </figure>
    <div className="journal-lab-bottom">
      <section className="journal-experience">
        <h2>Experience</h2>
        <ul>
          <li><ShieldCheck/><div><strong>Secured X Wave LLP</strong><small>Intern · Jul–Aug 2026</small></div></li>
          <li><Bug/><div><strong>Secure Dev Labs</strong><small>Ethical hacking intern</small></div></li>
          <li><Terminal/><div><strong>WebRekon &amp; VulnSpectra</strong><small>Recon &amp; security tooling</small></div></li>
        </ul>
      </section>
      <div className="journal-tools-column">
        <section className="journal-tools">
          <h3>Toolkit</h3>
          <div className="journal-tool-grid" role="group" aria-label="My daily toolkit">
            {toolkit.map(tool=><button key={tool.id} type="button" aria-label={tool.name} aria-pressed={tool.id===selected.id}
              title={tool.name} style={{'--tool-color':tool.color} as React.CSSProperties}
              onFocus={()=>onSelectTool(tool.id)} onMouseEnter={()=>onSelectTool(tool.id)} onClick={()=>onSelectTool(tool.id)}><ToolkitGlyph id={tool.id}/></button>)}
          </div>
          <p className="journal-tool-readout" aria-live="polite"><strong>{selected.name}</strong> · {selected.note}</p>
        </section>
        <div className="journal-stamp" aria-hidden="true">
          <Terminal/> <span>FIELD NOTES</span>
        </div>
      </div>
    </div>
  </section>;
}

function RecordPage({side,inspect}:{side:'left'|'right';inspect:(record:Evidence)=>void}){
  const campus=side==='left';
  const records=campus?achievements.slice(0,2):achievements.slice(2);
  return <section className={'journal-page journal-'+side+' journal-records'} aria-label={campus?'Achievements and awards':'CTF and team records'}>
    <header className="journal-record-heading">
      <span className="journal-ink-label">{campus?'Milestones':'Competition log'}</span>
      <span className="journal-record-year">2026</span>
      <div className="journal-heading-art" aria-hidden="true">{campus?<CompassSketch/>:<WebSketch/>}</div>
      <h2>{campus?<>Hackathon <em>awards</em></>:<>CTF <em>records</em></>}</h2>
    </header>
    {records.map((item,i)=><article className={'journal-record '+(i===0?'featured':'secondary')} key={item.id}>
      <TapedPaper className="journal-proof-mount" label={item.title} single>
      <button type="button" className={'journal-evidence print-'+item.id} data-opening-sound
        onClick={()=>inspect({title:item.title,meta:item.kind+' · '+item.meta,image:item.image,original:item.original})}
        aria-label={'Open '+item.kind+': '+item.title}>
        <img src={asset(item.image)} alt=""/>
        <span>{item.kind} <ScanSearch aria-hidden="true"/></span>
      </button>
      </TapedPaper>
      <div className="journal-record-copy">
        <span className="journal-rank"><AwardIcon icon={item.icon}/>{item.rank}<sup>{item.suffix}</sup> place</span>
        <h3>{item.title}</h3>
        <p>{item.meta}</p>
      </div>
    </article>)}
    <footer className="journal-record-foot">{campus?<FlagSketch/>:<><NetworkSketch/><span><ScanSearch aria-hidden="true"/> Select a print to view the original</span></>}</footer>
  </section>;
}

function CoverLettering(){
  return <>
    <span className="journal-lettering">
      <strong>Field Journal</strong>
      <span>Husnain Fiaz</span>
    </span>
    <span className="journal-open-hint">Open journal <b aria-hidden="true">↗</b></span>
  </>;
}

export function AboutJournal({inspect,volume}:{volume:number;inspect:(record:Evidence)=>void}){
  const [open,setOpen]=useState(false);
  const [leaf,setLeaf]=useState(1);
  const [compact,setCompact]=useState(false);
  const [turning,setTurning]=useState(false);
  const [turnDirection,setTurnDirection]=useState<'forward'|'back'>('forward');
  const [targetLeaf,setTargetLeaf]=useState(1);
  const [trackIndex,setTrackIndex]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [activeTool,setActiveTool]=useState('burp');

  const compactMode=useRef(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const audioRef=useRef<HTMLAudioElement>(null);
  const turnTimer=useRef<ReturnType<typeof setTimeout>|null>(null);

  useEffect(()=>{
    const media=window.matchMedia('(max-width: 700px), (max-height: 475px)');
    const sync=()=>{
      if(media.matches===compactMode.current)return;
      compactMode.current=media.matches;
      if(turnTimer.current!==null)clearTimeout(turnTimer.current);
      setTurning(false);
      setLeaf(current=>media.matches?(current===1?1:3):(current<=2?1:2));
      setCompact(media.matches);
    };
    sync();
    media.addEventListener('change',sync);
    return ()=>media.removeEventListener('change',sync);
  },[]);

  useEffect(()=>{
    if(open)heading.current?.focus({preventScroll:true});
  },[open]);

  useEffect(()=>()=>{
    if(turnTimer.current!==null)clearTimeout(turnTimer.current);
  },[]);

  useEffect(()=>{if(audioRef.current)audioRef.current.volume=volume},[volume,open]);

  function togglePlay(){
    const el=audioRef.current;
    if(!el)return;
    const src='/musics/'+musicTracks[trackIndex].file+'.mp3';
    if(el.getAttribute('src')!==src)el.src=src;
    if(playing){
      el.pause();
    }else{
      void playMusic(el).catch(()=>{setPlaying(false)});
    }
  }

  function stepTrack(delta:number){
    const next=(trackIndex+delta+musicTracks.length)%musicTracks.length;
    setTrackIndex(next);
    const el=audioRef.current;
    if(!el)return;
    el.src='/musics/'+musicTracks[next].file+'.mp3';
    if(playing)void playMusic(el).catch(()=>{setPlaying(false)});
  }

  const activeLeaf=!compact&&leaf>2?2:leaf;

  const finishTurnRef=useRef<()=>void>(()=>{});

  function completeTurn(next:number){
    if(turnTimer.current!==null){
      clearTimeout(turnTimer.current);
      turnTimer.current=null;
    }
    setLeaf(next);
    setTurning(false);
  }

  function goToLeaf(next:number){
    if(turning||next===activeLeaf)return;
    const dir=next>activeLeaf?'forward':'back';
    setTurnDirection(dir);
    setTargetLeaf(next);

    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      setLeaf(next);
      return;
    }

    finishTurnRef.current=()=>completeTurn(next);
    setTurning(true);
    const duration=compact?560:780;
    turnTimer.current=setTimeout(()=>{
      completeTurn(next);
    },duration);
  }

  if(!open){
    return <button type="button" data-opening-sound className="journal-cover" onClick={()=>setOpen(true)} aria-label="Open Husnain Fiaz’s journal">
      <CoverLettering/>
    </button>;
  }

  const renderSpreadPage=(slot:'s1l'|'s1r'|'s2l'|'s2r')=>{
    switch(slot){
      case 's1l': return <Spread1Left headingRef={heading} trackIndex={trackIndex} playing={playing} onTogglePlay={togglePlay} onStepTrack={stepTrack}/>;
      case 's1r': return <Spread1Right activeTool={activeTool} onSelectTool={setActiveTool}/>;
      case 's2l': return <RecordPage side="left" inspect={inspect}/>;
      case 's2r': return <RecordPage side="right" inspect={inspect}/>;
    }
  };

  const desktopTabs=[
    {id:1,label:'About',tone:'sage'},
    {id:2,label:'Awards',tone:'maroon'},
  ];

  const mobileTabs=[
    {id:1,label:'About',tone:'sage'},
    {id:2,label:'Lab',tone:'ochre'},
    {id:3,label:'Awards',tone:'maroon'},
    {id:4,label:'CTFs',tone:'plum'},
  ];

  const compactSlot=(n:number):'s1l'|'s1r'|'s2l'|'s2r'=>n===1?'s1l':n===2?'s1r':n===3?'s2l':'s2r';

  return <JournalVolume.Provider value={volume}><div className="journal-binder" data-leaf={activeLeaf} data-turn={turnDirection} data-turning={turning} data-compact={compact?'true':'false'}>
    <span id="journal-peel-instructions" className="sr-only">Hold and drag to peel. With a keyboard, press Enter or Space four times.</span>
    <audio
      data-portfolio-music="journal"
      ref={audioRef}
      preload="none"
      onPlaying={()=>setPlaying(true)}
      onPause={()=>setPlaying(false)}
      onEnded={()=>stepTrack(1)}
    />

    {!compact&&<nav className="journal-tabs" aria-label="Journal sections">
      {desktopTabs.map(tab=>(
        <button
          key={tab.id}
          type="button"
          data-opening-sound="page-turn"
          className={'journal-tab '+tab.tone}
          aria-current={(turning?targetLeaf:activeLeaf)===tab.id?'page':undefined}
          onClick={()=>goToLeaf(tab.id)}
          disabled={turning}
        >
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>}

    {compact&&<nav className="journal-mobile-tabs" aria-label="Journal pages">
      {mobileTabs.map(tab=>(
        <button
          key={tab.id}
          type="button"
          data-opening-sound="page-turn"
          className={'journal-mobile-tab '+tab.tone}
          aria-current={(turning?targetLeaf:activeLeaf)===tab.id?'page':undefined}
          onClick={()=>goToLeaf(tab.id)}
          disabled={turning}
        >
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>}

    <div className="journal-front" aria-hidden="true"><CoverLettering/></div>
    <div className="journal-clip">
      <div className="journal-spread">

        {!compact?<>
          <div className="journal-binding" aria-hidden="true"/>
          <div className="journal-slot journal-slot-left">
            {renderSpreadPage(turning||activeLeaf===1?'s1l':'s2l')}
          </div>
          <div className="journal-slot journal-slot-right">
            {renderSpreadPage(turning||activeLeaf===2?'s2r':'s1r')}
          </div>

          {turning&&<div
            className={'journal-flip-leaf '+(turnDirection==='forward'?'is-forward':'is-back')}
            aria-hidden="true" inert
            onAnimationEnd={e=>{
              if(e.target===e.currentTarget)finishTurnRef.current();
            }}
          >
            <div className="journal-flip-face journal-flip-front">
              {turnDirection==='forward'?renderSpreadPage('s1r'):renderSpreadPage('s2l')}
            </div>
            <div className="journal-flip-face journal-flip-back">
              {turnDirection==='forward'?renderSpreadPage('s2l'):renderSpreadPage('s1r')}
            </div>
          </div>}

          {!turning&&activeLeaf===1&&(
            <button
              type="button"
              data-opening-sound="page-turn"
              className="journal-corner-flip is-next"
              onClick={()=>goToLeaf(2)}
              aria-label="Flip forward to achievements spread"
              title="Flip forward"
            >
              <ChevronRight aria-hidden="true"/>
            </button>
          )}
          {!turning&&activeLeaf===2&&(
            <button
              type="button"
              data-opening-sound="page-turn"
              className="journal-corner-flip is-prev"
              onClick={()=>goToLeaf(1)}
              aria-label="Flip back to about & lab notes spread"
              title="Flip back"
            >
              <ChevronLeft aria-hidden="true"/>
            </button>
          )}
        </>:<>
          <div className="journal-slot journal-slot-single">
            {turning?renderSpreadPage(compactSlot(targetLeaf)):renderSpreadPage(compactSlot(leaf))}
          </div>
          {turning&&<div
            className={'journal-flip-leaf-mobile '+(turnDirection==='forward'?'is-forward':'is-back')}
            aria-hidden="true" inert
            onAnimationEnd={e=>{
              if(e.target===e.currentTarget)finishTurnRef.current();
            }}
          >
            <div className="journal-flip-face journal-flip-front">
              {renderSpreadPage(compactSlot(leaf))}
            </div>
          </div>}
          {!turning&&<div className="journal-mobile-pager">
            <button
              type="button"
              data-opening-sound="page-turn"
              className="journal-corner-flip is-prev"
              onClick={()=>goToLeaf(leaf===1?4:leaf-1)}
              aria-label="Previous journal page"
            >
              <ChevronLeft aria-hidden="true"/>
            </button>
            <button
              type="button"
              data-opening-sound="page-turn"
              className="journal-corner-flip is-next"
              onClick={()=>goToLeaf(leaf===4?1:leaf+1)}
              aria-label="Next journal page"
            >
              <ChevronRight aria-hidden="true"/>
            </button>
          </div>}
        </>}
      </div>
    </div>
  </div></JournalVolume.Provider>;
}
