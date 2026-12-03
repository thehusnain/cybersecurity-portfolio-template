'use client';

import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, ArrowDownToLine, ArrowUpRight, House, Search} from 'lucide-react';
import {Howl} from 'howler';
import {DesktopGlyph} from './DesktopGlyph';
import {certificates, ctfs, deferredPlacementCertificateTitles, internships} from './data';
import './trace-browser.css';
import {usePortfolioContent} from './PortfolioContent';

const records = [
  {id:'about', title:'About Me', terms:'who is Husnain Fiaz about me student cybersecurity', description:'Meet Husnain, a BSCS student exploring cybersecurity, web security and CTFs.'},
  {id:'certifications', title:'Certificate album', terms:'certificates certification training badges', description:'Browse cybersecurity training, CTF certificates and internship credentials.'},
  {id:'projects', title:'Projects', terms:'projects software tools applications development', description:'Explore security tools, research projects and software built by Husnain.'},
  {id:'internships', title:'Internships', terms:'experience work training internship', description:'Read about hands-on cybersecurity and ethical hacking internship experience.'},
  {id:'ctfs', title:'CTFs', terms:'ctf capture the flag competition writeups challenges', description:'See CTF teams, challenge results, certificates and competition notes.'},
] as const;
type Destination = typeof records[number]['id'];

const normalize = (value:string) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

function SearchMark(){
  return <h2 className="trace-mark" aria-label="Search">{[...'SEARCH'].map((letter,index)=><span key={index} aria-hidden="true" data-falls>{letter}</span>)}</h2>;
}

export function TraceBrowser({visit,volume}:{visit:(id:Destination)=>void;volume:number}){
  const root=useRef<HTMLDivElement>(null);
  const [trail,setTrail]=useState<(string|null)[]>([null]);
  const [index,setIndex]=useState(0);
  const term=trail[index];
  const [query,setQuery]=useState('');
  const [siteBase,setSiteBase]=useState('');
  const [falling,setFalling]=useState(false);
  const [physicsError,setPhysicsError]=useState(false);
  const audio=useRef<Howl|null>(null);
  useEffect(()=>{setSiteBase(new URL('/',window.location.origin).href)},[]);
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
  const words=normalize(term??'').match(/[a-z0-9]+/g)??[];
  const {projects}=usePortfolioContent();
  const searchRecords=records.map(record=>({...record,terms:record.terms+' '+(
    record.id==='projects'?projects.map(project=>`${project.title} ${project.short} ${project.description}`).join(' '):
    record.id==='certifications'?certificates.filter(certificate=>!deferredPlacementCertificateTitles.has(certificate.title)).map(certificate=>certificate.title).join(' '):
    record.id==='ctfs'?ctfs.map(ctf=>`${ctf.title} ${ctf.team} ${ctf.result} ${ctf.description??''}`).join(' '):
    record.id==='internships'?internships.map(internship=>`${internship.title} ${internship.role} ${internship.description} ${internship.skills.join(' ')}`).join(' '):''
  )}));
  const hits=words.length?searchRecords.filter(record=>words.every(word=>normalize(record.title+' '+record.terms).includes(word))):[];
  const address=term===null?(siteBase||'http://localhost/'):(siteBase?`${siteBase}?q=${encodeURIComponent(term)}`:`http://localhost/?q=${encodeURIComponent(term)}`);
  const resultUrl=(id:Destination)=>siteBase?new URL('#'+id,siteBase).href:'/#'+id;
  const suggestions=['projects','CTF','certificates','internships','cybersecurity'];
  return <div className="trace-browser" ref={root}>
    <nav className="trace-tools" aria-label="Browser navigation">
      <button data-falls type="button" aria-label="Back" disabled={!index} onClick={()=>move(index-1)}><ArrowLeft/></button>
      <button data-falls type="button" aria-label="Forward" disabled={index===trail.length-1} onClick={()=>move(index+1)}><ArrowRight/></button>
      <button data-falls type="button" aria-label="Search home" onClick={()=>navigate(null)}><House/></button>
      <div className="trace-address" data-falls>
        <DesktopGlyph name="search" className="trace-onion"/>
        <span>{address}</span>
        <span className="trace-origin">INDEX</span>
      </div>
    </nav>
    <main className="trace-page" data-searching={term!==null}>
      <section className="trace-hero" aria-label="Portfolio search">
        <div className="trace-hero-icon" data-falls><DesktopGlyph name="search"/></div>
        <p className="trace-eyebrow" data-falls>HUSNAIN’S PORTFOLIO INDEX</p>
        <SearchMark/>
        <p className="trace-subtitle" data-falls>Find projects, CTFs, certificates, and field notes.</p>
      </section>
      <form className="trace-form" onSubmit={event=>{event.preventDefault();navigate(query.trim()||null)}}>
        <label className="trace-query" data-falls><Search aria-hidden="true"/><input type="search" aria-label="Search Husnain’s portfolio" placeholder="Search the portfolio" value={query} onChange={event=>setQuery(event.target.value)}/></label>
        <div className="trace-actions">
          <button data-falls type="button" aria-pressed={falling} onClick={toggleGravity}><ArrowDownToLine/>{falling?'Reset gravity':'Activate gravity'}</button>
          <button data-falls type="submit"><Search/>Search</button>
        </div>
      </form>
      {physicsError&&<p role="status" className="trace-error" data-falls>Gravity could not load. Try again.</p>}
      {term===null&&<nav className="trace-suggestions" aria-label="Popular searches"><span data-falls>Try a search</span>{suggestions.map(item=><button key={item} data-falls type="button" onClick={()=>navigate(item)}>{item}</button>)}</nav>}
      {term!==null&&<section className="trace-results" aria-label="Search results">
        <p className="trace-results-heading" data-falls><span>{hits.length} {hits.length===1?'result':'results'}</span><span>for <strong>“{term}”</strong></span></p>
        {hits.length?hits.map(record=>{
          const url=resultUrl(record.id);
          return <a className="trace-result" key={record.id} href={url} onClick={event=>{event.preventDefault();visit(record.id)}} data-opening-sound data-falls>
            <span className="trace-result-url">{url}</span>
            <strong>{record.title}<ArrowUpRight aria-hidden="true"/></strong>
            <span className="trace-result-description">{record.description}</span>
          </a>;
        }):<p role="status" className="trace-no-results" data-falls>No matches for “{term}”. Try CTF, projects, or certificates.</p>}
      </section>}
    </main>
  </div>;
}
