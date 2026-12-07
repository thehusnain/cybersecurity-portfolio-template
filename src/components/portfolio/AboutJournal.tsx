'use client';
/* eslint-disable @next/next/no-img-element -- Local pixel and scrapbook artwork. */
import {useEffect,useRef,useState} from 'react';
import {
  Award,
  Bug,
  Camera,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Flag,
  Globe,
  KeyRound,
  Lock,
  Pause,
  Play,
  Radar,
  ScanSearch,
  Shield,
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
import {MusicTrackMark,musicTracks} from './MusicTracks';
import './about-journal.css';

type JournalAchievement={
  id:string;
  rank:string;
  suffix:string;
  title:string;
  meta:string;
  story:string;
  kind:string;
  image:string;
  original?:string;
  icon:'trophy'|'camera'|'shield'|'bug';
};

const achievements:JournalAchievement[]=[
  {
    id:'campus',
    rank:'02',
    suffix:'nd',
    title:'Build for Campus Hackathon 2026',
    meta:'Fsociety · PAF-IAST × Timetablr · 26 Nov 2026',
    story:'Second place for Fsociety at PAF-IAST × Timetablr.',
    kind:'Award certificate',
    image:'certificates/build-for-campus-2026.webp',
    original:'certificates/2nd - Husnain Fiaz (Fsociety).pdf',
    icon:'trophy',
  },
  {
    id:'ignite',
    rank:'04',
    suffix:'th',
    title:'Digital Pakistan Cybersecurity Hackathon',
    meta:'Ignite · September 2026',
    story:'Fourth place at Ignite’s cybersecurity hackathon; event photo saved.',
    kind:'Event photo',
    image:'achievements/ignite.png',
    original:'achievements/ignite.png',
    icon:'camera',
  },
  {
    id:'poctf',
    rank:'07',
    suffix:'th',
    title:'Pointer Overflow CTF 2026',
    meta:'Solo · 69 solves · Sep – Dec 2026',
    story:'Solo participant and solver, recorded on the event certificate.',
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
    story:'Meoww Team finished 13th; the player badge is the event proof.',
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

function PageHoles(){
  return <div className="journal-holes" aria-hidden="true">
    {Array.from({length:6},(_,i)=><span key={i}/>)}
  </div>;
}

function Spread1Left({
  headingRef,
  trackIndex,
  playing,
  onTogglePlay,
  onStepTrack,
}:{
  headingRef?:React.RefObject<HTMLHeadingElement|null>;
  trackIndex:number;
  playing:boolean;
  onTogglePlay:()=>void;
  onStepTrack:(delta:number)=>void;
}){
  const current=musicTracks[trackIndex];
  return <section className="journal-page journal-left" aria-label="About me">
    <PageHoles/>
    <div className="journal-scrap-top">
      <span className="journal-dark-tag rooftop">About Me</span>
      <div className="journal-date-doodle">
        <span className="journal-date-text">Cyber alias · pwn!</span>
        <svg viewBox="0 0 48 22" aria-hidden="true"><path d="M3 10c14-8 25-6 37 5m-7-7 8 7-9 2"/></svg>
        <span className="journal-handle-stamp">@sheriff</span>
      </div>
      <div className="journal-mini-player" aria-label="Journal music player">
        <MusicTrackMark track={current} className="journal-mini-art" spinning={playing}/>
        <div className="journal-mini-meta">
          <strong title={current.title}>{current.title}</strong>
          <div className="journal-mini-controls">
            <button type="button" data-opening-sound onClick={()=>onStepTrack(-1)} aria-label="Previous track"><SkipBack/></button>
            <button type="button" data-opening-sound onClick={onTogglePlay} aria-label={playing?'Pause music':'Play music'}>
              {playing?<Pause/>:<Play/>}
            </button>
            <button type="button" data-opening-sound onClick={()=>onStepTrack(1)} aria-label="Next track"><SkipForward/></button>
          </div>
        </div>
      </div>
    </div>

    <div className="journal-left-collage">
      <div className="journal-scrap journal-polaroid-wrap">
        <figure className="journal-portrait-card rooftop">
          <span className="journal-pin-badge" aria-hidden="true"><ShieldCheck/></span>
          <div className="journal-plaid-frame">
            <img src="/assets/desktop/husnain-pixel-portrait.png" alt="Pixel portrait of Husnain in his Fsociety hoodie"/>
          </div>
          <svg className="journal-flag" viewBox="0 0 30 30" aria-hidden="true">
            <circle cx="15" cy="15" r="14" fill="#075134"/>
            <path d="M16 6a9 9 0 1 0 8 13A8 8 0 0 1 16 6Z" fill="#fff9e9"/>
            <path d="m21 6 .8 2.4h2.5l-2 1.5.7 2.4-2-1.5-2 1.5.8-2.4-2-1.5h2.5Z" fill="#fff9e9"/>
          </svg>
        </figure>
        <div className="journal-country-arrow">
          <svg viewBox="0 0 140 30" aria-hidden="true"><path d="M128 1c-1 13-17 21-48 25m8-1-8 1 2-8"/></svg>
          <span>My home country: <strong>Pakistan</strong></span>
        </div>
      </div>

      <article className="journal-scrap journal-bio-torn rooftop">
        <span className="journal-tape tape-top-right" aria-hidden="true"/>
        <h2 tabIndex={-1} ref={headingRef}>Hi, I’m <em>Husnain</em>.</h2>
        <p>
          I’m a Computer Science student focused on cybersecurity and web security. I practise in my Linux lab and compete in CTFs with{' '}
          <a href="https://fsocietypk.tech" target="_blank" rel="noreferrer">Fsociety pk</a>.
        </p>
        <p className="journal-bio-sub">
          I trace web requests, inspect packet captures, and document what I learn.
        </p>
        <span className="journal-tape tape-bottom-left" aria-hidden="true"/>
      </article>
    </div>

    {/* Subtle scrapbook background doodles & embossed cyber stamp */}
    <svg className="journal-sketch sketch-s1l-spark" viewBox="0 0 58 30" aria-hidden="true">
      <path d="M6 16c9-8 18-8 27 0"/>
      <path d="M40 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z"/>
      <circle cx="14" cy="8" r="1.5" className="sketch-fill"/>
    </svg>

    <div className="journal-left-bottom">
      <div className="journal-scrap journal-mini-polaroid edu-card rooftop">
        <span className="journal-crest-badge edu" aria-hidden="true"><Terminal/></span>
        <div className="journal-mini-polaroid-img">
          <img src="/assets/desktop/journal-linux-lab.webp" alt="Lamplit Linux cybersecurity lab workstation with a terminal and penguin sticker"/>
          <span className="journal-mini-badge">Linux Lab</span>
        </div>
        <strong>BSCS Student</strong>
        <small>Govt. ANKS Degree College<br/>KTS</small>
      </div>

      <div className="journal-bridge-cluster">
        <div className="journal-cyber-stamp" aria-hidden="true">
          <ShieldCheck/>
          <span>0x26</span>
        </div>
        <svg className="journal-dashed-bridge" viewBox="0 0 90 42" aria-hidden="true">
          <path d="M4 28C24 6 42 36 62 18c8-7 15-8 22-4"/>
          <path d="m77 10 8 4-6 6" className="solid-tip"/>
        </svg>
      </div>

      <a className="journal-scrap journal-mini-polaroid ctf-card rooftop" href="https://fsocietypk.tech" target="_blank" rel="noreferrer">
        <span className="journal-crest-badge ctf" aria-hidden="true"><Flag/></span>
        <div className="journal-mini-polaroid-img alt">
          <img src="/assets/desktop/journal-ctf-crew.webp" alt="Capture the Flag squad desk with laptops, packet graphs, and a red CTF flag"/>
          <span className="journal-mini-badge">CTF Crew</span>
        </div>
        <strong>Fsociety pk</strong>
        <small>Cybersecurity &amp; CTF team</small>
      </a>

      <span className="journal-margin-doodle left-doodle" aria-hidden="true"><KeyRound/></span>
    </div>
  </section>;
}

function Spread1Right({
  activeTool,
  onSelectTool,
}:{
  activeTool:string;
  onSelectTool:(id:string)=>void;
}){
  const selectedTool=toolkit.find(t=>t.id===activeTool)??toolkit[1];
  return <section className="journal-page journal-right journal-spread1-right" aria-label="Lab notes and toolkit">
    <PageHoles/>
    <div className="journal-grid-corner" aria-hidden="true"/>
    <div className="journal-dot-corner" aria-hidden="true"/>
    <span className="journal-margin-doodle right-top-doodle" aria-hidden="true"><Radar/></span>
    <svg className="journal-sketch sketch-s1r-circuit" viewBox="0 0 60 36" aria-hidden="true">
      <path d="M6 26h16l7-10h18"/>
      <circle cx="6" cy="26" r="2.2"/>
      <circle cx="50" cy="16" r="2.2"/>
      <path d="M18 12l2 4 4 1-4 2-2 4-1-4-4-2 4-1 1-4Z"/>
    </svg>

    <div className="journal-right-hero">
      <div className="journal-scrap journal-lab-photo rooftop">
        <span className="journal-paperclip" aria-hidden="true"/>
        <img src="/assets/desktop/journal-web-lab.webp" alt="Lamplit web lab desk with a browser and terminal open"/>
        <figcaption>From my web lab</figcaption>
      </div>

      <div className="journal-lab-callout">
        <span className="journal-kraft-badge">Web Lab · Burp &amp; Linux</span>
        <svg viewBox="0 0 64 42" aria-hidden="true"><path d="M58 6C38 4 22 14 10 31m-1-10-1 11 11-2"/></svg>
      </div>

      <div className="journal-scrap journal-luggage-tag rooftop">
        <span>How I study<br/>web security</span>
      </div>
    </div>

    <div className="journal-scrap journal-torn-note rooftop">
      <p>
        <strong>One click, one round trip:</strong> when I sign in, I pause the request in Burp Suite and trace the session cookie back to the server.
      </p>
    </div>

    <div className="journal-right-mosaic">
      <div className="journal-scrap journal-vintage-frame rooftop">
        <div className="journal-frame-inner">
          <div className="journal-route-strip" aria-label="Request flow: Browser to Burp Suite to Server">
            <span><Globe aria-hidden="true"/> Browser</span>
            <svg viewBox="0 0 26 14" aria-hidden="true"><path d="M2 9c7-5 13-5 20 0m-4-4 5 4-5 3"/></svg>
            <span><ScanSearch aria-hidden="true"/> Burp</span>
            <svg viewBox="0 0 26 14" aria-hidden="true"><path d="M2 9c7-5 13-5 20 0m-4-4 5 4-5 3"/></svg>
            <span><Lock aria-hidden="true"/> Server</span>
          </div>
          <ul className="journal-exp-list">
            <li>
              <ShieldCheck aria-hidden="true"/>
              <div><strong>Secured X Wave LLP</strong><span>Summer Intern · Jul–Aug 2026</span></div>
            </li>
            <li>
              <Bug aria-hidden="true"/>
              <div><strong>Secure Dev Labs</strong><span>Ethical Hacking Intern</span></div>
            </li>
            <li>
              <Terminal aria-hidden="true"/>
              <div><strong>WebRekon &amp; VulnSpectra</strong><span>Recon &amp; security tooling</span></div>
            </li>
          </ul>
        </div>
        <span className="journal-ribbon-label">Hands-on Security</span>
      </div>

      <div className="journal-right-side-stack">
        <div className="journal-toolkit-cluster">
          <div className="journal-toolkit-head">
            <span>My Daily Toolkit</span>
            <svg viewBox="0 0 36 22" aria-hidden="true"><path d="M3 5c13-3 22 2 28 11m-7-1 8 2-1-8"/></svg>
          </div>
          <div className="journal-icon-cloud" role="list" aria-label="My daily toolkit">
            {toolkit.map(tool=>(
              <button
                key={tool.id}
                type="button"
                role="listitem"
                data-opening-sound
                className="journal-tool-chip"
                data-active={selectedTool.id===tool.id?'true':'false'}
                style={{'--tool-color':tool.color} as React.CSSProperties}
                onClick={()=>onSelectTool(tool.id)}
                onMouseEnter={()=>onSelectTool(tool.id)}
                aria-label={`${tool.name}: ${tool.note}`}
                title={`${tool.name} — ${tool.note}`}
              >
                <ToolkitGlyph id={tool.id}/>
              </button>
            ))}
          </div>
          <p className="journal-tool-readout" aria-live="polite">
            <strong>{selectedTool.name}:</strong> {selectedTool.note}
          </p>
        </div>

        <div className="journal-scrap journal-mascot-polaroid rooftop">
          <span className="journal-tape tape-mini" aria-hidden="true"/>
          <img src="/assets/pixel/core.png" alt="Cybersecurity core pixel emblem"/>
          <span>CTF Mode · 2026</span>
        </div>
      </div>
    </div>
  </section>;
}

function Spread2Left({inspect}:{inspect:(record:Evidence)=>void}){
  const first=achievements[0];
  const second=achievements[1];
  const inspectItem=(item:JournalAchievement)=>inspect({
    title:item.title,
    meta:`${item.kind} · ${item.meta}`,
    image:item.image,
    original:item.original,
  });

  return <section className="journal-page journal-left journal-spread2-left" aria-labelledby="journal-achievements-title">
    <PageHoles/>

    <div className="journal-scrap-top">
      <span className="journal-dark-tag">Milestones</span>
      <div className="journal-date-doodle">
        <span className="journal-date-text">Collected · 2026</span>
        <svg viewBox="0 0 48 22" aria-hidden="true"><path d="M3 12c14-9 26-7 37 4m-7-7 8 7-9 2"/></svg>
        <span className="journal-handle-stamp">Verified</span>
      </div>
    </div>

    <div className="journal-s2-heading-row">
      <div className="journal-s2-heading">
        <h2 id="journal-achievements-title">Achievements &amp; <em>awards</em></h2>
        <span className="journal-s2-sub">Proofs pinned from competitions &amp; hackathons</span>
      </div>
      <svg className="journal-sketch sketch-s2l-shield" viewBox="0 0 76 54" aria-hidden="true">
        <path d="M22 8c6 2 11 1 15-2 4 3 9 4 15 2 0 15-4 26-15 33C26 34 22 23 22 8Z"/>
        <circle cx="37" cy="21" r="3.4"/>
        <path d="M37 24.5v6.5"/>
        <path d="M8 14c2-2 4-2 6 0M62 12l3 3m0-3-3 3"/>
        <path d="M10 35c5-4 10-4 14 0" strokeDasharray="3 3"/>
      </svg>
    </div>

    <div className="journal-s2-cluster-a">
      <button
        type="button"
        className="journal-scrap journal-proof-polaroid tilt-left rooftop"
        data-opening-sound
        onClick={()=>inspectItem(first)}
        aria-label={`Open ${first.kind}: ${first.title}`}
      >
        <span className="journal-tape tape-top-center" aria-hidden="true"/>
        <img src={asset(first.image)} alt=""/>
        <span className="journal-proof-caption"><ScanSearch aria-hidden="true"/> {first.kind}</span>
      </button>

      <article className="journal-scrap journal-note-scrap note-blush rooftop">
        <div className="journal-rank-pill">
          <AwardIcon icon={first.icon}/>
          <span>{first.rank}<sup>{first.suffix}</sup> place</span>
        </div>
        <h3>{first.title}</h3>
        <p className="journal-note-meta">{first.meta}</p>
        <p>{first.story}</p>
      </article>
    </div>

    <div className="journal-s2-mid-band" aria-hidden="true">
      <svg className="journal-sketch sketch-s2l-terminal" viewBox="0 0 84 56">
        <rect x="6" y="8" width="58" height="38" rx="4"/>
        <path d="M6 17h58"/>
        <circle cx="12" cy="12.5" r="1.3" className="sketch-fill"/>
        <circle cx="17" cy="12.5" r="1.3" className="sketch-fill"/>
        <circle cx="22" cy="12.5" r="1.3" className="sketch-fill"/>
        <path d="m14 25 5 4-5 4"/>
        <path d="M23 33h14M14 39h28"/>
        <circle cx="68" cy="36" r="8"/>
        <path d="m74 42 6 6"/>
      </svg>

      <svg className="journal-s2-connector" viewBox="0 0 180 34">
        <path d="M18 4c32 24 88 26 138 6"/>
        <path d="m147 5 11 4-6 10" className="solid-tip"/>
      </svg>

      <svg className="journal-sketch sketch-s2l-lock" viewBox="0 0 78 54">
        <path d="M21 23v-6c0-5.5 4-9.5 9-9.5s9 4 9 9.5v6"/>
        <rect x="15" y="23" width="30" height="22" rx="4"/>
        <circle cx="30" cy="32" r="2.6"/>
        <path d="M30 34.8v4.5"/>
        <path d="M51 16a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11Zm5.5 5.5H72m-5 0v5m-5-5v3.5"/>
        <path d="M7 18l3 2m-3 4 3-1"/>
      </svg>
    </div>

    <div className="journal-s2-cluster-b">
      <article className="journal-scrap journal-note-scrap note-grid rooftop">
        <span className="journal-tape tape-corner" aria-hidden="true"/>
        <div className="journal-rank-pill sage">
          <AwardIcon icon={second.icon}/>
          <span>{second.rank}<sup>{second.suffix}</sup> place</span>
        </div>
        <h3>{second.title}</h3>
        <p className="journal-note-meta">{second.meta}</p>
        <p>{second.story}</p>
      </article>

      <button
        type="button"
        className="journal-scrap journal-proof-polaroid tilt-right rooftop"
        data-opening-sound
        onClick={()=>inspectItem(second)}
        aria-label={`Open ${second.kind}: ${second.title}`}
      >
        <span className="journal-paperclip" aria-hidden="true"/>
        <img src={asset(second.image)} alt=""/>
        <span className="journal-proof-caption"><Camera aria-hidden="true"/> {second.kind}</span>
      </button>
    </div>

    <div className="journal-s2-bottom-doodles" aria-hidden="true">
      <svg className="journal-sketch sketch-s2l-bug" viewBox="0 0 54 38">
        <ellipse cx="27" cy="21" rx="8" ry="10"/>
        <path d="M22 12c0-3 2.2-5 5-5s5 2 5 5"/>
        <path d="M19 17h-7m7 5h-8m8 5h-6M35 17h7m-7 5h8m-8 5h6"/>
        <path d="M23 7l-4-4M31 7l4-4M27 12v19"/>
      </svg>
      <svg className="journal-sketch sketch-s2l-packets" viewBox="0 0 112 36">
        <rect x="6" y="10" width="20" height="15" rx="2"/>
        <path d="M4 27h24"/>
        <circle cx="56" cy="18" r="8"/>
        <path d="M52 18h8m-4-4v8"/>
        <rect x="86" y="7" width="18" height="22" rx="2"/>
        <path d="M90 13h10M90 18h10M90 23h6"/>
        <path d="M28 16c6-6 12-6 18 0" strokeDasharray="3 3"/>
        <path d="m43 13 4 3-4 3"/>
        <path d="M66 20c6 6 12 6 18 0" strokeDasharray="3 3"/>
        <path d="m81 17 4 3-4 3"/>
      </svg>
      <svg className="journal-sketch sketch-s2l-cipher" viewBox="0 0 64 38">
        <circle cx="22" cy="19" r="13"/>
        <circle cx="22" cy="19" r="6"/>
        <path d="M22 6v5M22 27v5M9 19h5M30 19h5M13 10l3.5 3.5M27.5 24.5L31 28"/>
        <path d="M42 14h15M42 20h11M42 26h14" strokeDasharray="3 2"/>
      </svg>
    </div>
  </section>;
}

function Spread2Right({inspect}:{inspect:(record:Evidence)=>void}){
  const third=achievements[2];
  const fourth=achievements[3];
  const inspectItem=(item:JournalAchievement)=>inspect({
    title:item.title,
    meta:`${item.kind} · ${item.meta}`,
    image:item.image,
    original:item.original,
  });

  return <section className="journal-page journal-right journal-spread2-right" aria-label="CTF records and badges">
    <PageHoles/>
    <div className="journal-grid-corner" aria-hidden="true"/>

    <div className="journal-s2-top-bar">
      <div className="journal-route-strip wide" aria-label="Solve, compete, record it">
        <span><Crosshair aria-hidden="true"/> Solve</span>
        <svg viewBox="0 0 32 14" aria-hidden="true"><path d="M2 9c8-5 17-5 26 0m-4-4 5 4-5 3"/></svg>
        <span><ShieldCheck aria-hidden="true"/> Compete</span>
        <svg viewBox="0 0 32 14" aria-hidden="true"><path d="M2 9c8-5 17-5 26 0m-4-4 5 4-5 3"/></svg>
        <span><Award aria-hidden="true"/> Record it</span>
      </div>

      <div className="journal-scrap journal-stamp-sticker" aria-hidden="true">
        <Flag/>
        <span>69 Solves</span>
      </div>
    </div>

    <div className="journal-s2-heading-row">
      <div className="journal-s2-heading">
        <h2>CTF &amp; team <em>records</em></h2>
        <span className="journal-s2-sub">Solo &amp; squad runs saved with event badges</span>
      </div>
      <svg className="journal-sketch sketch-s2r-flag" viewBox="0 0 76 54" aria-hidden="true">
        <path d="M18 46V10"/>
        <path d="M18 12c11-4 20 5 32 0v18c-12 5-21-4-32 0"/>
        <path d="M26 20h10M26 25h14"/>
        <path d="M55 18c-2 0-3 1-3 3v3c0 1.5-1.5 2-2.5 2 1 0 2.5.5 2.5 2v3c0 2 1 3 3 3"/>
        <path d="M64 18c2 0 3 1 3 3v3c0 1.5 1.5 2 2.5 2-1 0-2.5.5-2.5 2v3c0 2-1 3-3 3"/>
        <path d="M12 46h12"/>
      </svg>
    </div>

    <div className="journal-s2-cluster-c">
      <article className="journal-scrap journal-vintage-card rooftop">
        <div className="journal-rank-pill maroon">
          <AwardIcon icon={third.icon}/>
          <span>{third.rank}<sup>{third.suffix}</sup> place</span>
        </div>
        <h3>{third.title}</h3>
        <p className="journal-note-meta">{third.meta}</p>
        <p>{third.story}</p>
      </article>

      <button
        type="button"
        className="journal-scrap journal-proof-polaroid tilt-right-strong rooftop"
        data-opening-sound
        onClick={()=>inspectItem(third)}
        aria-label={`Open ${third.kind}: ${third.title}`}
      >
        <span className="journal-tape tape-top-center" aria-hidden="true"/>
        <img src={asset(third.image)} alt=""/>
        <span className="journal-proof-caption"><Shield aria-hidden="true"/> {third.kind}</span>
      </button>
    </div>

    <div className="journal-s2-mid-band right" aria-hidden="true">
      <svg className="journal-sketch sketch-s2r-packets" viewBox="0 0 112 36">
        <rect x="6" y="10" width="20" height="15" rx="2"/>
        <path d="M4 27h24"/>
        <circle cx="56" cy="18" r="8"/>
        <path d="M52 18h8m-4-4v8"/>
        <rect x="86" y="7" width="18" height="22" rx="2"/>
        <path d="M90 13h10M90 18h10M90 23h6"/>
        <path d="M28 16c6-6 12-6 18 0" strokeDasharray="3 3"/>
        <path d="m43 13 4 3-4 3"/>
        <path d="M66 20c6 6 12 6 18 0" strokeDasharray="3 3"/>
        <path d="m81 17 4 3-4 3"/>
      </svg>
      <svg className="journal-sketch sketch-s2r-key" viewBox="0 0 74 34">
        <circle cx="16" cy="17" r="7"/>
        <circle cx="16" cy="17" r="2.5" className="sketch-fill"/>
        <path d="M23 17h26m-7 0v6m-6-6v4.5"/>
        <path d="M56 10l3 3m0-3-3 3M63 21l2 2m0-2-2 2"/>
      </svg>
    </div>

    <div className="journal-s2-cluster-d">
      <button
        type="button"
        className="journal-scrap journal-proof-polaroid badge-card tilt-left-strong rooftop"
        data-opening-sound
        onClick={()=>inspectItem(fourth)}
        aria-label={`Open ${fourth.kind}: ${fourth.title}`}
      >
        <span className="journal-tape tape-mini" aria-hidden="true"/>
        <img src={asset(fourth.image)} alt=""/>
        <span className="journal-proof-caption"><Bug aria-hidden="true"/> {fourth.kind}</span>
      </button>

      <article className="journal-scrap journal-note-scrap note-kraft rooftop">
        <div className="journal-rank-pill">
          <AwardIcon icon={fourth.icon}/>
          <span>{fourth.rank}<sup>{fourth.suffix}</sup> place</span>
        </div>
        <h3>{fourth.title}</h3>
        <p className="journal-note-meta">{fourth.meta}</p>
        <p>{fourth.story}</p>
      </article>
    </div>

    <div className="journal-s2-bottom-bar">
      <svg className="journal-sketch sketch-s2r-radar" viewBox="0 0 68 54" aria-hidden="true">
        <circle cx="32" cy="27" r="20"/>
        <circle cx="32" cy="27" r="12" strokeDasharray="3 3"/>
        <circle cx="32" cy="27" r="4"/>
        <path d="M32 7v40M12 27h40"/>
        <path d="m32 27 14-12"/>
        <circle cx="42" cy="18" r="2.2" className="sketch-fill"/>
        <path d="M55 12l4-3m0 6 4 0"/>
      </svg>

      <div className="journal-s2-footer-hint">
        <ScanSearch aria-hidden="true"/>
        <span>Click any pinned polaroid to inspect the full proof</span>
      </div>

      <svg className="journal-sketch sketch-s2r-cookie" viewBox="0 0 74 52" aria-hidden="true">
        <path d="M12 14h34a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4Z"/>
        <path d="m10 17 19 13 19-13"/>
        <path d="M54 11c4 0 7 3 7 7s-3 7-7 7-7-3-7-7"/>
        <circle cx="57" cy="16" r="1.2" className="sketch-fill"/>
        <circle cx="62" cy="20" r="1.2" className="sketch-fill"/>
        <path d="M14 45h22" strokeDasharray="3 3"/>
      </svg>
    </div>
  </section>;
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

  const heading=useRef<HTMLHeadingElement>(null);
  const audioRef=useRef<HTMLAudioElement>(null);
  const turnTimer=useRef<ReturnType<typeof setTimeout>|null>(null);

  useEffect(()=>{
    const media=window.matchMedia('(max-width: 700px)');
    const sync=()=>{
      setCompact(media.matches);
      if(!media.matches)setLeaf(prev=>prev>2?2:prev);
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
      void el.play().catch(()=>{setPlaying(false)});
    }
  }

  function stepTrack(delta:number){
    const next=(trackIndex+delta+musicTracks.length)%musicTracks.length;
    setTrackIndex(next);
    const el=audioRef.current;
    if(!el)return;
    el.src='/musics/'+musicTracks[next].file+'.mp3';
    if(playing)void el.play().catch(()=>{setPlaying(false)});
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
      <span className="journal-lettering"><span>Husnain Fiaz’s</span><strong>Field Journal</strong></span>
      <span className="journal-open-hint">Open journal <b aria-hidden="true">↗</b></span>
    </button>;
  }

  const renderSpreadPage=(slot:'s1l'|'s1r'|'s2l'|'s2r')=>{
    switch(slot){
      case 's1l': return <Spread1Left headingRef={heading} trackIndex={trackIndex} playing={playing} onTogglePlay={togglePlay} onStepTrack={stepTrack}/>;
      case 's1r': return <Spread1Right activeTool={activeTool} onSelectTool={setActiveTool}/>;
      case 's2l': return <Spread2Left inspect={inspect}/>;
      case 's2r': return <Spread2Right inspect={inspect}/>;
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

  return <div className="journal-binder" data-leaf={activeLeaf} data-turn={turnDirection} data-turning={turning} data-compact={compact?'true':'false'}>
    <audio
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

    <div className="journal-clip">
      <div className="journal-spread">
        {!compact&&<div className="journal-rings" aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i}/>)}</div>}

        {!compact?<>
          <div className="journal-slot journal-slot-left">
            {renderSpreadPage(turning||activeLeaf===1?'s1l':'s2l')}
          </div>
          <div className="journal-slot journal-slot-right">
            {renderSpreadPage(turning||activeLeaf===2?'s2r':'s1r')}
          </div>

          {turning&&<div
            className={'journal-flip-leaf '+(turnDirection==='forward'?'is-forward':'is-back')}
            aria-hidden="true"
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
            aria-hidden="true"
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
  </div>;
}
