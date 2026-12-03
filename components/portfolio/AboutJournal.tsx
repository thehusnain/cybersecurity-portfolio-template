'use client';
/* eslint-disable @next/next/no-img-element -- Local pixel artwork. */
import {useEffect,useRef,useState} from 'react';
import {JournalScrap} from './JournalScrap';
import './about-journal.css';

const toolkit=[
  ['Linux','linux','My everyday lab environment'],
  ['Burp Suite','burp-suite','Inspecting web requests'],
  ['GitHub','github','Keeping track of my projects'],
  ['Nmap','nmap','Mapping devices in my lab'],
  ['Wireshark','wireshark','Reading network traffic'],
];

export function AboutJournal(){
  const [open,setOpen]=useState(false);
  const [leaf,setLeaf]=useState(1);
  const [tool,setTool]=useState<string|null>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const clip=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(open)heading.current?.focus({preventScroll:true})},[open]);
  function turn(){
    setLeaf(current=>current===1?2:1);
    clip.current?.scrollTo({top:0});
  }
  if(!open)return <button type="button" data-opening-sound className="journal-cover" onClick={()=>setOpen(true)} aria-label="Open Husnain Fiaz’s journal">
    <span className="journal-lettering"><span>Husnain Fiaz’s</span><strong>Field Journal</strong></span>
    <span className="journal-open-hint">Open journal <b aria-hidden="true">↗</b></span>
  </button>;

  return <div className="journal-binder" data-leaf={leaf}>
    <div className="journal-clip" ref={clip}><div className="journal-spread">
      <div className="journal-rings" aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i}/>)}</div>
      <section className="journal-page journal-left">
        <header className="journal-running"><span>About me</span><small>Drag a photo or note ↝</small></header>
        <h2 tabIndex={-1} ref={heading}>Husnain <em>Fiaz</em></h2>
        <div className="journal-collage">
          <div className="journal-pencil" aria-hidden="true">
            <span>Class notes</span>
            <svg viewBox="0 0 70 36"><path d="M3 5c34-12 40 23 19 20-15-2-2-25 20-15 14 6 9 15 21 19m-9 0 10 1-3-9"/></svg>
            <span>Linux lab</span>
          </div>
          <JournalScrap label="portrait" className="portrait-slip"><figure className="journal-portrait">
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
          </figure></JournalScrap>
          <JournalScrap label="study note" className="study-slip"><section className="journal-degree">
            <h3>My BSCS</h3>
            <p>I’m studying for a Bachelor of Science in Computer Science. I like taking something I’ve learned in class and trying it out in my Linux lab.</p>
          </section></JournalScrap>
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
        <JournalScrap label="web lab postcard" className="postcard-slip">
          <figure className="journal-postcard">
            <img src="/assets/desktop/journal-web-lab.webp" width="600" height="400" alt="Pixel illustration of a lamplit web lab desk with a browser open on the monitor"/>
            <figcaption>From my web lab</figcaption>
          </figure>
        </JournalScrap>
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
    </div></div>
    <button type="button" className="journal-turn" data-opening-sound onClick={turn}>{leaf===1?'Web security →':'← About me'}</button>
  </div>;
}
