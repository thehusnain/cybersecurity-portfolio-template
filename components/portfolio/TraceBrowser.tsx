'use client';

import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, ArrowDownToLine, House, Radar, Search} from 'lucide-react';
import {Howl} from 'howler';
import {certificates, ctfs} from './data';
import './trace-browser.css';
import {usePortfolioContent} from './PortfolioContent';

const records = [
  {id:'about', title:'About Me', terms:'who is Husnain Fiaz about me student cybersecurity'},
  {id:'honors', title:'Honors', terms:'awards placements hackathons'},
  {id:'certifications', title:'Certificate album', terms:certificates.map(c=>c.title).join(' ')},
  {id:'projects', title:'Projects', terms:'projects'},
  {id:'internships', title:'Internships', terms:'experience work training'},
  {id:'ctfs', title:'CTF log', terms:ctfs.map(c=>c.title).join(' ')},
] as const;
type Destination = typeof records[number]['id'];

function TraceMark(){
  return <h2 className="trace-mark" aria-label="Trace">{[...'TRACE'].map(letter=>
    <span key={letter} aria-hidden="true" data-falls>
      <svg viewBox="0 0 28 38"><text x="14" y="30" textAnchor="middle" fill="currentColor" style={{fontFamily:'var(--font-site)',fontSize:34}}>{letter}</text></svg>
    </span>)}</h2>;
}

export function TraceBrowser({visit,volume}:{visit:(id:Destination)=>void;volume:number}){
  const root=useRef<HTMLDivElement>(null);
  const [trail,setTrail]=useState<(string|null)[]>([null]);
  const [index,setIndex]=useState(0);
  const term=trail[index];
  const [query,setQuery]=useState('');
  const [falling,setFalling]=useState(false);
  const [physicsError,setPhysicsError]=useState(false);
  const audio=useRef<Howl|null>(null);
  useEffect(()=>{
    const sound=new Howl({src:['/sounds/relay-drop.wav'],preload:true});
    audio.current=sound;
    return ()=>{sound.unload();audio.current=null};
  },[]);
  useEffect(()=>{audio.current?.volume(volume*.6)},[volume]);
  useEffect(()=>{
    if(!falling||!root.current)return;
    const win=root.current.closest<HTMLElement>('[role="dialog"]')!;
    let cancelled=false,stop=()=>{};
    import('./browser-gravity').then(({dropControls})=>{
      if(!cancelled)stop=dropControls(win,()=>setFalling(false));
    }).catch(()=>{if(!cancelled){setPhysicsError(true);setFalling(false)}});
    return ()=>{cancelled=true;stop();audio.current?.stop()};
  },[falling]);
  function navigate(next:string|null){
    setFalling(false);setQuery(next??'');
    if(next===term)return;
    setTrail([...trail.slice(0,index+1),next]);setIndex(index+1);
  }
  function move(to:number){setFalling(false);setIndex(to);setQuery(trail[to]??'')}
  function toggleGravity(){
    if(!falling&&volume>0)audio.current?.play();
    setPhysicsError(false);setFalling(!falling);
  }
  const words=(term??'').toLowerCase().match(/[a-z0-9]+/g)??[];
  const {projects,honors}=usePortfolioContent();
  const searchRecords=records.map(r=>({...r,terms:r.terms+' '+(r.id==='projects'?projects.map(p=>p.title).join(' '):r.id==='honors'?honors.map(h=>h.record.title).join(' '):'')}));
  const hits=searchRecords.filter(r=>words.every(w=>(r.title+' '+r.terms).toLowerCase().includes(w)));
  return <div className="trace-browser" ref={root}>
    <nav className="trace-tools" aria-label="Browser navigation">
      <button data-falls aria-label="Back" disabled={!index} onClick={()=>move(index-1)}><ArrowLeft/></button>
      <button data-falls aria-label="Forward" disabled={index===trail.length-1} onClick={()=>move(index+1)}><ArrowRight/></button>
      <button data-falls aria-label="Search home" onClick={()=>navigate(null)}><House/></button>
      <div className="trace-address" data-falls><Radar aria-hidden="true"/><span>trace://portfolio{term!==null?'/search':''}</span></div>
    </nav>
    <main className="trace-page">
      <TraceMark/>
      <form className="trace-form" onSubmit={e=>{e.preventDefault();navigate(query.trim())}}>
        <label className="trace-query" data-falls><Search aria-hidden="true"/><input type="search" aria-label="Search Husnain’s portfolio" placeholder="Search Husnain’s portfolio" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <div className="trace-actions"><button data-falls type="button" aria-pressed={falling} onClick={toggleGravity}><ArrowDownToLine/>{falling?'Reset gravity':'Activate gravity'}</button>
          <button data-falls type="submit">Search <ArrowRight/></button></div>
      </form>
      {physicsError&&<p role="status">Gravity could not load. Try again.</p>}
      {term!==null&&<section className="trace-results" aria-label="Search results" data-falls>
        {hits.length?hits.map(r=><button key={r.id} data-opening-sound onClick={()=>visit(r.id)}>{r.title}<ArrowRight/></button>):<p role="status">No matches for “{term}”. Try CTF or projects.</p>}
      </section>}
    </main>
  </div>;
}
