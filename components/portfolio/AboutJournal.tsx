'use client';
/* eslint-disable @next/next/no-img-element -- Local pixel artwork. */
import {useEffect,useRef,useState} from 'react';
import {asset,type Evidence} from './data';
import './about-journal.css';

type JournalAchievement={rank:string;suffix:string;title:string;meta:string;story:string;kind:string;image:string;original?:string};
const achievements:JournalAchievement[]=[
  {rank:'02',suffix:'nd',title:'Build for Campus Hackathon 2026',meta:'Fsociety · PAF-IAST × Timetablr · 26 November 2026',story:'The certificate records second place for our Fsociety team at the PAF-IAST × Timetablr event.',kind:'Award certificate',image:'certificates/build-for-campus-2026.webp',original:'certificates/2nd - Husnain Fiaz (Fsociety).pdf'},
  {rank:'04',suffix:'th',title:'Digital Pakistan Cybersecurity Hackathon',meta:'Ignite · September 2026',story:'An event day photo from Ignite accompanies this fourth place result in the Digital Pakistan cybersecurity competition.',kind:'Event photo',image:'achievements/ignite.png',original:'achievements/ignite.png'},
  {rank:'07',suffix:'th',title:'Pointer Overflow CTF 2026',meta:'Solo · 27 September – 6 December 2026',story:'A solo CTF entry, shown with the participant and solver certificate for the competition period.',kind:'Participant + solver certificate',image:'ctfs/pointer-overflow-2026-certificate.webp',original:'ctfs/POCTF-2026.pdf'},
  {rank:'13',suffix:'th',title:'Hack4Bug CTF',meta:'Meoww Team · 2026',story:'A 13th-place Hack4Bug CTF finish, kept with the event’s player badge.',kind:'Player badge',image:'ctfs/ctfs--Hack4Bug-ctf--badge-page-1.webp',original:'ctfs/ctfs--Hack4Bug-ctf--badge-page-1.webp'}
];

function AchievementCard({item,inspect}:{item:JournalAchievement;inspect:(record:Evidence)=>void}){
  const evidence:Evidence={title:item.title,meta:`${item.kind} · ${item.meta}`,image:item.image,original:item.original};
  return <article className="journal-award-row">
    <div className="journal-award-copy">
      <div className="journal-award-label"><span className="journal-award-rank">{item.rank}<sup>{item.suffix}</sup> place</span><small className="journal-award-kind">{item.kind}</small></div>
      <h3>{item.title}</h3>
      <p className="journal-award-meta">{item.meta}</p>
      <p className="journal-award-story">{item.story}</p>
    </div>
    <button type="button" className="journal-award-image" data-opening-sound onClick={()=>inspect(evidence)} aria-label={`Open ${item.kind}: ${item.title}`}>
      <img src={asset(item.image)} alt=""/>
    </button>
  </article>;
}

const toolkit=[
  ['Linux','linux','My everyday lab environment'],
  ['Burp Suite','burp-suite','Inspecting web requests'],
  ['GitHub','github','Keeping track of my projects'],
  ['Nmap','nmap','Mapping devices in my lab'],
  ['Wireshark','wireshark','Reading network traffic'],
];

export function AboutJournal({inspect}:{inspect:(record:Evidence)=>void}){
  const [open,setOpen]=useState(false);
  const [leaf,setLeaf]=useState(1);
  const [turnDirection,setTurnDirection]=useState<'forward'|'back'>('forward');
  const [turning,setTurning]=useState(false);
  const [tool,setTool]=useState<string|null>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const clip=useRef<HTMLDivElement>(null);
  const turnTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>{if(open)heading.current?.focus({preventScroll:true})},[open]);
  useEffect(()=>()=>{if(turnTimer.current!==null)clearTimeout(turnTimer.current)},[]);
  function turn(){
    if(turning)return;
    const compact=window.matchMedia('(max-width:700px)').matches;
    const next=compact?(leaf===3?1:leaf+1):(leaf===1?2:1);
    const direction=compact||leaf===1?'forward':'back';
    setTurnDirection(direction);
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){setLeaf(next);clip.current?.scrollTo({top:0});return}
    setTurning(true);
    turnTimer.current=setTimeout(()=>{
      setLeaf(next);
      setTurning(false);
      turnTimer.current=null;
      clip.current?.scrollTo({top:0});
    },720);
  }
  if(!open)return <button type="button" data-opening-sound className="journal-cover" onClick={()=>setOpen(true)} aria-label="Open Husnain Fiaz’s journal">
    <span className="journal-lettering"><span>Husnain Fiaz’s</span><strong>Field Journal</strong></span>
    <span className="journal-open-hint">Open journal <b aria-hidden="true">↗</b></span>
  </button>;

  return <div className="journal-binder" data-leaf={leaf} data-turn={turnDirection} data-turning={turning}>
    <div className="journal-clip" ref={clip}><div className="journal-spread">
      <div className="journal-rings" aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i}/>)}</div>
      <section className="journal-page journal-left">
        <header className="journal-running"><span>About me</span><small>Field notes · 2026</small></header>
        <h2 tabIndex={-1} ref={heading}>Husnain <em>Fiaz</em></h2>
        <div className="journal-collage journal-scrap-zone">
          <div className="journal-pencil" aria-hidden="true">
            <span>Class notes</span>
            <svg viewBox="0 0 70 36"><path d="M3 5c34-12 40 23 19 20-15-2-2-25 20-15 14 6 9 15 21 19m-9 0 10 1-3-9"/></svg>
            <span>Linux lab</span>
          </div>
          <div className="journal-scrap portrait-slip"><figure className="journal-portrait">
            <img src="/assets/desktop/husnain-pixel-portrait.png" alt="Pixel portrait of Husnain in his Fsociety hoodie"/>
            <figcaption className="journal-country">
              <svg className="journal-flag" viewBox="0 0 30 30" aria-hidden="true">
                <circle cx="15" cy="15" r="14" fill="#075134"/>
                <path d="M16 6a9 9 0 1 0 8 13A8 8 0 0 1 16 6Z" fill="#fff9e9"/>
                <path d="m21 6 .8 2.4h2.5l-2 1.5.7 2.4-2-1.5-2 1.5.8-2.4-2-1.5h2.5Z" fill="#fff9e9"/>
              </svg>
              <span className="journal-country-label">Home country</span>
              <strong>Pakistan</strong>
            </figcaption>
          </figure></div>
          <div className="journal-scrap study-slip"><section className="journal-degree">
            <h3>My BSCS</h3>
            <p>I’m studying for a Bachelor of Science in Computer Science. I like taking something I’ve learned in class and trying it out in my Linux lab.</p>
          </section></div>
        </div>
        <section className="journal-interest">
          <img src="/assets/pixel/flag.png" width="38" height="38" alt=""/>
          <div><h3>Why cybersecurity?</h3>
          <p>I like piecing together clues. In a capture-the-flag challenge with <a href="https://fsocietypk.tech" target="_blank" rel="noreferrer">Fsociety pk</a>, that can mean following a browser request or making sense of a packet capture.</p></div>
        </section>
      </section>
      <section className="journal-page journal-right">
        <header className="journal-running"><span>Lab notes</span></header>
        <h2>How I study <em>web security</em></h2>
        <div className="journal-postcard-zone"><div className="journal-scrap postcard-slip">
          <figure className="journal-postcard">
            <img src="/assets/desktop/journal-web-lab.webp" width="600" height="400" alt="Pixel illustration of a lamplit web lab desk with a browser open on the monitor"/>
            <figcaption>From my web lab</figcaption>
          </figure>
        </div></div>
        <div className="journal-observation">
          <h3>One click, one round trip</h3>
          <p>When I sign in, what does the browser send? In my lab, I pause the request in Burp Suite and follow the cookie back to the server. That’s how I study sessions.</p>
        </div>
        <aside className="journal-kit" aria-label="My toolkit">
          <h3>My toolkit</h3>
          <ul className="journal-tools">{toolkit.map(([name,icon,usage])=><li key={icon}><button type="button" aria-expanded={tool===icon} aria-controls="journal-tool-note" onClick={()=>setTool(tool===icon?null:icon)} title={usage}>
            <img src={'/assets/desktop/toolkit/'+icon+'.png'} width="28" height="28" alt=""/>
            <span>{name}</span></button>
          </li>)}</ul>
          <p id="journal-tool-note" hidden={!tool} aria-live="polite">{toolkit.find(item=>item[1]===tool)?.[2]}</p>
        </aside>
      </section>
      <section className="journal-page journal-achievements" aria-labelledby="journal-achievements-title">
        <header className="journal-running"><span>Milestones</span><small>Collected in 2026</small></header>
        <h2 id="journal-achievements-title">Achievements &amp; <em>awards</em></h2>
        <p className="journal-achievement-intro">Four team and solo results, each saved with its photo or certificate.</p>
        <div className="journal-achievement-columns">
          <div className="journal-achievement-pile">{achievements.slice(0,2).map(item=><AchievementCard key={item.title} item={item} inspect={inspect}/>)}</div>
          <div className="journal-achievement-pile">{achievements.slice(2).map(item=><AchievementCard key={item.title} item={item} inspect={inspect}/>)}</div>
        </div>
      </section>
      <button type="button" className="journal-turn" data-opening-sound onClick={turn} disabled={turning}>
        <span className="journal-turn-wide">{leaf===1?'Turn to achievements':'Return to about & lab notes'}</span>
        <svg className="journal-turn-arrow journal-turn-arrow-wide" data-back={leaf===1?'false':'true'} viewBox="0 0 42 20" aria-hidden="true"><path d="M2 15C11 4 25 4 36 12m-8-8 9 8-10 3"/></svg>
        <span className="journal-turn-narrow">{leaf===1?'Next: lab notes':leaf===2?'Next: achievements':'Return to about me'}</span>
        <svg className="journal-turn-arrow journal-turn-arrow-narrow" data-back={leaf===3?'true':'false'} viewBox="0 0 42 20" aria-hidden="true"><path d="M2 15C11 4 25 4 36 12m-8-8 9 8-10 3"/></svg>
      </button>
    </div></div>
  </div>;
}
