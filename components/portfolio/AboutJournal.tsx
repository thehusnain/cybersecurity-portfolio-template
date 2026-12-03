'use client';
/* eslint-disable @next/next/no-img-element -- Local artwork and document thumbnails. */
import {useEffect,useRef,useState} from 'react';
import {PixelMask} from './FieldBookCover';
import {asset,certificates,type Evidence} from './data';
import {Socials} from './links';
import './about-journal.css';

type Chapter='honors'|'certifications'|'ctfs'|'projects'|'internships'|'contact';
const chapters:[Chapter,string][]=[
  ['honors','Honors'],['certifications','Certificates'],['ctfs','CTF log'],
  ['projects','Projects'],['internships','Internships'],['contact','Ping me'],
];

export function AboutJournal({choose,inspect}:{choose:(id:Chapter)=>void;inspect:(item:Evidence)=>void}){
  const [open,setOpen]=useState(false);
  const [leaf,setLeaf]=useState(1);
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
    <div className="journal-clip" ref={clip}>
      <div className="journal-spread">
        <div className="journal-rings" aria-hidden="true">{Array.from({length:6},(_,i)=><i key={i}/>)}</div>
        <section className="journal-page journal-left">
          <header className="journal-running"><span>About me</span><small>Personal notes</small></header>
          <h2 tabIndex={-1} ref={heading}>Husnain <em>Fiaz.</em></h2>
          <div className="journal-collage">
            <figure className="journal-portrait"><div><PixelMask/></div><figcaption>Husnain Fiaz · Fsociety PK</figcaption></figure>
            <div className="journal-letter"><p>Hey, I’m Husnain Fiaz.</p><p>I’m a computer science student exploring web security and digital forensics.</p><p>I play capture the flag with <a href="https://fsocietypk.tech" target="_blank" rel="noreferrer">Fsociety PK</a>.</p></div>
          </div>
          <div className="journal-kit"><img src="/assets/pixel/disk.png" width="44" height="44" alt=""/><div><h3>In my toolkit</h3><p>Python · Linux · Wazuh SIEM</p></div></div>
          <footer className="journal-folio"><span>Field notes</span><b>01</b></footer>
        </section>
        <section className="journal-page journal-right">
          <header className="journal-running"><span>From the archive</span><small>2026</small></header>
          <h3 className="journal-headline">Competition <em>notes.</em></h3>
          <button data-opening-sound className="journal-exhibit" onClick={()=>inspect(certificates[0])}><img src={asset(certificates[0].image)} alt="Build for Campus Hackathon award"/><span>VenueRelay · 2nd place ↗</span></button>
          <div className="journal-results"><button data-opening-sound onClick={()=>choose('honors')}><b>4th</b> Ignite hands-on workshop ↗</button><button data-opening-sound onClick={()=>choose('ctfs')}><b>7th</b> Pointer Overflow CTF · solo ↗</button></div>
          <details className="journal-index"><summary data-opening-sound>Field book contents</summary><nav aria-label="Field book contents">{chapters.map(([id,title])=><button key={id} data-opening-sound onClick={()=>choose(id)}>{title} ↗</button>)}</nav><a href="mailto:husnain.offsec@gmail.com">husnain.offsec@gmail.com</a><Socials/></details>
          <footer className="journal-folio"><span>Fsociety PK</span><b>02</b></footer>
        </section>
      </div>
    </div>
    <button type="button" className="journal-turn" data-opening-sound onClick={turn}>{leaf===1?'Competition notes →':'← About me'}</button>
  </div>;
}
