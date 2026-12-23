'use client';

import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, ArrowDownToLine, ArrowUpRight, Camera, House, Mic, Search, Sparkles} from 'lucide-react';
import {Howl} from 'howler';
import {FaGithub,FaLinkedinIn} from 'react-icons/fa';
import {CatReaction} from './CatReaction';
import {InkIcon} from './Drawings';
import {certificates, ctfs, deferredPlacementCertificateTitles, internships} from './data';
import './trace-browser.css';
import {usePortfolioContent} from './PortfolioContent';

const records = [
  {id:'about', title:'About Husnain Fiaz', terms:'who is Husnain Fiaz about me aboutme abouthusnain whoishusnain husnainfiaz profile student cybersecurity', description:'Husnain Fiaz is a BSCS undergraduate interested in web security and red teaming.'},
  {id:'certifications', title:'Certificates', terms:'certificates certification training badges recognition', description:'Browse recognition, training, CTF certificates and internship credentials.'},
  {id:'projects', title:'Projects', terms:'projects software tools applications development', description:'Explore security tools, research projects and software built by Husnain.'},
  {id:'internships', title:'Internships', terms:'experience work training internship', description:'Read about hands-on cybersecurity and ethical hacking internship experience.'},
  {id:'ctfs', title:'CTFs', terms:'ctf capture the flag competition writeups challenges', description:'See CTF teams, challenge results, certificates and competition notes.'},
] as const;
type Destination = typeof records[number]['id'];

const socialLinks=[
  {id:'linkedin',name:'LinkedIn',detail:'Connect with Husnain professionally.',href:'https://www.linkedin.com/in/thehusnainfiaz/',Icon:FaLinkedinIn},
  {id:'github',name:'GitHub',detail:'Explore code and project work.',href:'https://github.com/thehusnain',Icon:FaGithub},
] as const;

const overviewQuery='Who is Husnain Fiaz?';
const bio='Husnain Fiaz is a computer science undergraduate who focuses on web security and red teaming. He builds security tools, competes in capture-the-flag events with Fsociety PK, and writes about what he learns.';
const wordsInBio=bio.split(' ');

function AboutOverview({query,onQueryChange,onSearch}:{query:string;onQueryChange:(value:string)=>void;onSearch:()=>void}){
  return <section className="trace-overview" aria-label="About Husnain Fiaz" data-falls>
    <div className="trace-overview-content">
      <form className="trace-about-search" role="search" onSubmit={event=>{event.preventDefault();onSearch()}}>
        <input aria-label="Search Husnain’s portfolio" type="search" value={query} onChange={event=>onQueryChange(event.target.value)}/>
        <Mic aria-hidden="true"/><Camera aria-hidden="true"/>
        <button data-opening-sound type="submit" aria-label="Search"><Search aria-hidden="true"/></button>
      </form>
      <p className="trace-ai-label"><Sparkles aria-hidden="true"/> AI Overview</p>
      <header className="trace-profile-heading"><h2>Husnain Fiaz</h2><p>BSCS undergraduate <i/> Cybersecurity <i/> CTF player</p></header>
      <div className="trace-answer">
        <div className="trace-shimmer" aria-hidden="true"><i/><i/><i/></div>
        <p className="trace-profile-bio">
          <span className="sr-only">{bio}</span>
          <span aria-hidden="true">{wordsInBio.map((word,i)=>
            <span className="trace-word" key={i} style={{animationDelay:(700+i*40)+'ms'}}>{word} </span>
          )}</span>
        </p>
      </div>
      <div className="trace-overview-rule"/>
      <h3>Find Husnain around the web</h3>
      <div className="trace-social-grid">{socialLinks.map(({id,name,detail,href,Icon})=>{
        const content=<><span className="trace-social-icon"><Icon aria-hidden="true"/></span><span className="trace-social-copy"><strong>{name}</strong><small>{detail}</small></span></>;
        return <a className="trace-social-card" data-social={id} data-opening-sound key={id} href={href} target={href.startsWith('mailto:')?undefined:'_blank'} rel={href.startsWith('mailto:')?undefined:'noopener noreferrer'}>{content}</a>;
      })}</div>
    </div>
  </section>;
}

const normalize = (value:string) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

function SearchMark(){
  return <h2 className="trace-mark" aria-label="Search">{[...'SEARCH'].map((letter,index)=><span key={index} aria-hidden="true" data-falls>{letter}</span>)}</h2>;
}

export function TraceBrowser({visit,volume}:{visit:(id:Destination)=>void;volume:number}){
  const root=useRef<HTMLDivElement>(null);
  const [trail,setTrail]=useState<(string|null)[]>([null]);
  const [index,setIndex]=useState(0);
  const term=trail[index];
  const [query,setQuery]=useState(overviewQuery);
  const siteBase=new URL('/',window.location.origin).href;
  const [falling,setFalling]=useState(false);
  const [physicsError,setPhysicsError]=useState(false);
  const showOverview=term===overviewQuery;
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
    setFalling(false);setQuery(next??overviewQuery);
    if(next===term)return;
    setTrail([...trail.slice(0,index+1),next]);setIndex(index+1);
  }
  function move(to:number){setFalling(false);setIndex(to);setQuery(trail[to]??overviewQuery)}
  function submitSearch(){
    const normalized=normalize(query).replace(/[^a-z0-9]/g,'');
    if(['whoishusnainfiaz','whoishusnain','abouthusnain','abouthusnainfiaz','husnainfiaz'].includes(normalized)){navigate(overviewQuery);return}
    navigate(query.trim()||null);
  }
  function toggleGravity(){
    if(!falling&&volume>0)audio.current?.play();
    setPhysicsError(false);setFalling(!falling);
  }
  const words=normalize(term??'').match(/[a-z0-9]+/g)??[];
  const {projects}=usePortfolioContent();
  const searchRecords=records.map(record=>({...record,terms:record.terms+' '+(
    record.id==='projects'?projects.map(project=>`${project.title} ${project.short} ${project.description}`).join(' '):
    record.id==='certifications'?certificates.filter(certificate=>!deferredPlacementCertificateTitles.has(certificate.title)).map(certificate=>certificate.title+' '+certificate.meta).join(' '):
    record.id==='ctfs'?ctfs.map(ctf=>`${ctf.title} ${ctf.team} ${ctf.result} ${ctf.description??''}`).join(' '):
    record.id==='internships'?internships.map(internship=>`${internship.title} ${internship.role} ${internship.description} ${internship.skills.join(' ')}`).join(' '):''
  )}));
  const hits=words.length?searchRecords.filter(record=>words.every(word=>normalize(record.title+' '+record.terms).includes(word))):[];
  const address=term===null?(siteBase||'http://localhost/'):(siteBase?`${siteBase}?q=${encodeURIComponent(term)}`:`http://localhost/?q=${encodeURIComponent(term)}`);
  const resultUrl=(id:Destination)=>siteBase?new URL('#'+id,siteBase).href:'/#'+id;
  const suggestions=['projects','CTF','certificates','internships','cybersecurity'];
  return <div className="trace-browser" ref={root}>
    <nav className="trace-tools" aria-label="Browser navigation">
      <button data-opening-sound data-falls type="button" aria-label="Back" disabled={!index} onClick={()=>move(index-1)}><ArrowLeft/></button>
      <button data-opening-sound data-falls type="button" aria-label="Forward" disabled={index===trail.length-1} onClick={()=>move(index+1)}><ArrowRight/></button>
      <button data-opening-sound data-falls type="button" aria-label="Search home" onClick={()=>navigate(null)}><House/></button>
      <div className="trace-address" data-falls>
        <InkIcon name="web" className="trace-onion"/>
        <span>{address}</span>
        <span className="trace-origin">INDEX</span>
      </div>
    </nav>
    <main className="trace-page" data-searching={term!==null} data-overview={showOverview||undefined}>
      <section className="trace-hero" aria-label="Portfolio search">
        <div className="trace-hero-icon" data-falls><InkIcon name="web" className="desktop-glyph"/></div>
        <p className="trace-eyebrow" data-falls>HUSNAIN’S PORTFOLIO INDEX</p>
        <SearchMark/>
        <p className="trace-subtitle" data-falls>Find projects, CTFs, certificates, and field notes.</p>
      </section>
      <form className="trace-form" onSubmit={event=>{event.preventDefault();submitSearch()}}>
        <div className="trace-query" data-falls><Search aria-hidden="true"/><input type="search" aria-label="Search Husnain’s portfolio" placeholder="Search the portfolio" value={query} onChange={event=>setQuery(event.target.value)}/><button data-opening-sound type="submit" aria-label="Search portfolio"><Search aria-hidden="true"/></button></div>
        <div className="trace-actions">
          <button data-opening-sound data-falls type="button" aria-pressed={falling} onClick={toggleGravity}><ArrowDownToLine/>{falling?'Reset gravity':'Activate gravity'}</button>
          <button data-opening-sound data-falls type="submit"><Search/>Search</button>
        </div>
      </form>
      {physicsError&&<p role="status" className="trace-error" data-falls>Gravity could not load. Try again.</p>}
      {term===null&&<nav className="trace-suggestions" aria-label="Popular searches"><span data-falls>Try a search</span>{suggestions.map(item=><button data-opening-sound key={item} data-falls type="button" onClick={()=>navigate(item)}>{item}</button>)}</nav>}
      {term!==null&&!showOverview&&<section className="trace-results" aria-label="Search results">
        <p className="trace-results-heading" data-falls><span>{hits.length} {hits.length===1?'result':'results'}</span><span>for <strong>“{term}”</strong></span></p>
        {hits.length?hits.map(record=>{
          const url=resultUrl(record.id);
          return <a className="trace-result" key={record.id} href={url} onClick={event=>{event.preventDefault();if(record.id==='about')navigate(overviewQuery);else visit(record.id)}} data-opening-sound data-falls>
            <span className="trace-result-url">{url}</span>
            <strong>{record.title}<ArrowUpRight aria-hidden="true"/></strong>
            <span className="trace-result-description">{record.description}</span>
          </a>;
        }):<div key={term} role="status" className="trace-no-results" data-falls>
          <CatReaction cat="stare"/>
          <p><strong>No matches. I even checked under the sofa.</strong>Try “projects”, “CTF” or “certificates”.</p>
        </div>}
      </section>}
      {showOverview&&<AboutOverview query={query} onQueryChange={setQuery} onSearch={submitSearch}/>}
    </main>
  </div>;
}
