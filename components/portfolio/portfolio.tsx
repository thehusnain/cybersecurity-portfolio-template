'use client';
/* eslint-disable @next/next/no-img-element -- Local evidence previews have matching original downloads. */
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,ChevronRight} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {asset,certificates,ctfs,internships,projects,type Evidence} from './data';
import {useDesktopSounds} from './useDesktopSounds';
import {SystemTray} from './SystemTray';
import {MessagingWindow} from './MessagingWindow';
import {SystemSettings} from './SystemSettings';
import './system-settings.css';
import {WonderWeb,DiscPlayer,DeskTitle,appTitles,type DeskApp} from './DeskApps';
import {PixelNotepad} from './PixelNotepad';
import {FieldBookCover} from './FieldBookCover';
import {WebSpider} from './WebSpider';
import {AboutJournal} from './AboutJournal';
import './pixel-archive.css';
import './field-book.css';

export type SceneProgress={open:number;spread:number;ribbon:number;cards:{value:number}[]};
type Inspect=(record:Evidence)=>void;
const folders=[['about','About me'],['honors','Honors'],['certifications','Certificates'],['ctfs','CTF log'],['projects','Projects'],['internships','Internships'],['contact','Ping me']] as const;
type Folder=typeof folders[number][0];
const honors=[
  {rank:'02',suffix:'nd',label:'Web & mobile development',record:certificates[0]},
  {rank:'04',suffix:'th',label:'Ignite hands-on workshop',record:certificates[1]},
  {rank:'07',suffix:'th',label:'Solo standing · 19 Nov 2026',record:{...ctfs.find(c=>c.title==='Pointer Overflow CTF')!,image:'ctfs/po-ctf-scoreboard.png',original:'ctfs/po-ctf-scoreboard.png'}},
];
function ChapterIcon({id}:{id:Folder}){
  return <img className="chapter-icon" src={'/assets/pixel/chapter-'+(id==='about'?'certifications':id)+'.png'} alt="" width="36" height="34"/>;
}
function Desktop({choose,launch}:{choose:(id:Folder)=>void;launch:(id:DeskApp)=>void}){
  return <main id="main" className="book-desktop">
    <nav className="desktop-shortcuts" aria-label="Desktop shortcuts">{[
      {title:'About Me',icon:'desktop/about',open:()=>choose('about')},
      {title:'Messaging',icon:'desktop/messages',open:()=>choose('contact')},
      {title:'Projects',icon:'pixel/chapter-projects',open:()=>choose('projects')},
      {title:'WonderWeb',icon:'desktop/web',open:()=>launch('web')},
      {title:'Résumé',icon:'desktop/resume',open:()=>launch('resume')}
    ].map(app=><button data-opening-sound key={app.title} onClick={app.open}><img className="chapter-icon" src={'/assets/'+app.icon+'.png'} alt=""/><span>{app.title}</span></button>)}</nav>
    <section className="desktop-intro" id="home"><div className="desk-copy">
      <p className="desk-byline">Hi, I’m</p><h1>Husnain<span>.</span></h1>
      <p className="desk-role">Cybersecurity student &amp; CTF player</p>

      <button data-opening-sound className="desk-open" onClick={()=>choose('about')}>Open my field book <span aria-hidden="true">→</span></button>
    </div><FieldBookCover open={()=>choose('about')}/></section>
  </main>;
}
function Honors({inspect}:{inspect:Inspect}){
  return <section className="chapter honor-section" id="honors"><div className="reading">
    <h2>Honors<span>.</span></h2>
    <div className="honor-list">{honors.map(({rank,suffix,label,record})=><button data-opening-sound key={rank} onClick={()=>inspect(record)}><span className="placement">{rank}<sup>{suffix}</sup></span><span><small>{label}</small><strong>{record.title}</strong></span><ArrowUpRight/></button>)}</div>
  </div></section>;
}
const filters=['All','Awards','Training','CTF certificates','Internships'] as const;
function Credentials({inspect}:{inspect:Inspect}){
  const [filter,setFilter]=useState<string>('All'),[offset,setOffset]=useState(0);
  const records=certificates.filter(c=>filter==='All'||c.category===filter);
  const count=2;
  return <section className="chapter credentials" id="certifications"><div className="reading">
    <h2>Certificate album<span>.</span></h2>
    <div className="filter-list" aria-label="Certificate categories">{filters.map(item=><button key={item} aria-pressed={item===filter} onClick={()=>{setFilter(item);setOffset(0)}}>{item==='CTF certificates'?'CTFs':item}</button>)}</div>
    <div key={filter+offset} className="album-spread">{records.slice(offset,offset+count).map(record=><button data-opening-sound className="document" key={record.title} onClick={()=>inspect(record)}><span className="paper"><img src={asset(record.image)} alt="" loading="lazy"/></span><small>{record.category}</small><strong>{record.title}</strong></button>)}{records.slice(offset,offset+count).length===1&&<div className="album-end" aria-hidden="true">✦</div>}</div>
    <div className="shelf-controls"><span aria-live="polite">{offset+1}–{Math.min(records.length,offset+count)} of {records.length}</span><div><button aria-label="Previous certificates" disabled={!offset} onClick={()=>setOffset(offset-count)}>←</button><button aria-label="Next certificates" disabled={offset+count>=records.length} onClick={()=>setOffset(offset+count)}>→</button></div></div>
  </div></section>;
}
function Competitions({inspect}:{inspect:Inspect}){
  const [all,setAll]=useState(false);
  const featured=['Pointer Overflow CTF','PINK+ CTF','L3m0n CTF 2026','Hack4Bug CTF'];
  const records=[...featured.map(title=>ctfs.find(c=>c.title===title)!),...ctfs.filter(c=>!featured.includes(c.title))];
  return <section className="chapter competition" id="ctfs"><div className="reading">
    <h2>CTF logbook<span>.</span></h2>
    <div className="score-heading"><span>Competition / entry</span><span>Performance</span></div>
    {records.slice(0,all?undefined:4).map(record=><details className="score" key={record.title}><summary data-opening-sound><span><strong>{record.title}</strong><small>{record.team}</small></span><span>{record.result}</span><ChevronRight size={17}/></summary><div className="score-body"><p>{record.description??record.meta}</p><button data-opening-sound onClick={()=>inspect(record)}>Open evidence ↗</button>{record.gallery?.map((image,i)=><button data-opening-sound key={image} onClick={()=>inspect({...record,image,original:image})}>View exhibit {i+1} ↗</button>)}</div></details>)}
    <button className="rule-link" aria-expanded={all} onClick={()=>setAll(!all)}>{all?'Show featured competitions':'View all '+ctfs.length+' competitions'} <span>{all?'−':'+'}</span></button>
  </div></section>;
}
function Work(){
  const [selected,setSelected]=useState('VenueRelay');
  const project=projects.find(p=>p.title===selected)!;
  return <section className="chapter work"><h2>Project drawer<span>.</span></h2><div className="project-drawer">
    <nav aria-label="Project cartridges">{projects.map(p=><button data-opening-sound key={p.title} aria-pressed={p===project} onClick={()=>setSelected(p.title)}><ChapterIcon id="projects"/>{p.title}</button>)}</nav>
    <article key={selected}><small>{project.type}</small><h3>{project.title}</h3><p>{project.short}</p><p>{project.description}</p><small>{project.stack.join(' / ')}</small><a href={project.github} target="_blank" rel="noreferrer">Source on GitHub ↗</a></article></div></section>;
}
export function Portfolio(){
  const [evidence,setEvidence]=useState<Evidence|null>(null),[zoom,setZoom]=useState(false);
  const [utility,setUtility]=useState<DeskApp|null>(null);
  const [audio,setAudio]=useState<HTMLAudioElement|null>(null),[volume,setVolume]=useState(.7);
  const {startGreeting,playPounce,...sounds}=useDesktopSounds(volume);
  useEffect(()=>{
    document.documentElement.dataset.deskPaper=localStorage.getItem('sheriff-desk-paper')||'cream';
    const player=new Audio();player.preload='none';player.src='/assets/desktop/desk-chimes.mp3';player.loop=true;player.controls=true;
    player.setAttribute('aria-label','Play Desk chimes');
    const saved=localStorage.getItem('sheriff-desk-volume');
    player.volume=saved!==null&&Number.isFinite(Number(saved))?Math.max(0,Math.min(1,Number(saved))):.7;
    const sync=()=>{const level=player.muted?0:player.volume;setVolume(level);localStorage.setItem('sheriff-desk-volume',String(level))};
    sync();player.addEventListener('volumechange',sync);setAudio(player);
    return()=>{player.removeEventListener('volumechange',sync);player.pause()};
  },[]);
  function adjustVolume(level:number){if(audio){audio.muted=level===0;audio.volume=level;setVolume(level)}}
  const [folder,setFolder]=useState<Folder|null>(null);
  const opener=useRef<HTMLElement|null>(null),deskOpener=useRef<HTMLElement|null>(null);
  const inspect:Inspect=record=>{opener.current=document.activeElement as HTMLElement;setZoom(false);setEvidence(record)};
  const active=Boolean(evidence);
  useEffect(()=>{document.documentElement.classList.toggle('ctf-detail-open',Boolean(folder));return()=>document.documentElement.classList.remove('ctf-detail-open')},[folder]);
  useEffect(()=>{
    const read=()=>{setEvidence(null);setFolder(folders.find(([id])=>'#'+id===location.hash)?.[0]??null)};
    read();window.addEventListener('popstate',read);window.addEventListener('hashchange',read);
    return()=>{window.removeEventListener('popstate',read);window.removeEventListener('hashchange',read)};
  },[]);
  function choose(id:Folder){
    if(!folder)deskOpener.current=document.activeElement as HTMLElement;
    setFolder(id);if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
  }
  function close(){setFolder(null);history.replaceState(null,'',location.pathname+location.search)}
  return <div className="pixel-site book-site" {...sounds}><a className="skip-link" href="#main">Skip to portfolio</a><WebSpider onPounce={playPounce}/>
    <header className="desktop-bar"><span>A little world by Husnain ✧</span></header>
    <Desktop choose={choose} launch={setUtility}/>
    <footer className="desk-footer"><div>{([['settings','⚙'],['paint','✎'],['music','♫']] as const).map(([app,glyph])=><button data-opening-sound className="task-icon" key={app} title={appTitles[app]} aria-label={appTitles[app]} onClick={()=>setUtility(app)}>{app==='settings'?<img src="/assets/desktop/settings-gear.png" alt="" width="32" height="32"/>:glyph}</button>)}</div><SystemTray volume={volume} onVolume={adjustVolume}/></footer>
    <Dialog open={!!utility} onOpenChange={open=>{if(!open)setUtility(null)}}><DialogContent className={'book-window utility-window'+(utility==='settings'?' settings-window':'')}><DialogTitle className="book-title"><DeskTitle>{utility==='settings'?'System Settings':utility&&appTitles[utility]}</DeskTitle></DialogTitle><DialogDescription className="sr-only">Desktop application</DialogDescription>
    {utility==='paint'&&<PixelNotepad/>}{utility==='web'&&<WonderWeb visit={id=>{setUtility(null);choose(id)}}/>}{utility==='settings'&&<SystemSettings/>}{utility==='music'&&<DiscPlayer audio={audio}/>}
    {utility==='resume'&&<div className="resume-app"><a href="/assets/desktop/Husnain-Fiaz.pdf" download>Download résumé ↓</a><object data="/assets/desktop/Husnain-Fiaz.pdf" type="application/pdf" aria-label="Husnain’s résumé"><a href="/assets/desktop/Husnain-Fiaz.pdf">Open résumé PDF</a></object></div>}
    </DialogContent></Dialog>
    <MessagingWindow startGreeting={startGreeting} open={folder==='contact'} onClose={close} restoreFocus={()=>deskOpener.current?.focus({preventScroll:true})}/>
    <Dialog open={folder!==null&&folder!=='contact'} onOpenChange={open=>{if(!open)close()}}><DialogContent className={folder==='about'?'journal-dialog':'book-window'} onCloseAutoFocus={e=>{e.preventDefault();deskOpener.current?.focus({preventScroll:true})}}>
      <DialogTitle className={folder==='about'?'sr-only':'book-title'}><DeskTitle>{folder==='about'?'Husnain Fiaz’s field book':folders.find(([id])=>id===folder)?.[1]}</DeskTitle></DialogTitle><DialogDescription className="sr-only">Browse the chapters of Husnain’s cybersecurity portfolio.</DialogDescription>

      {folder==='about'?<AboutJournal choose={choose} inspect={inspect}/>:<div className={'archive-page book-pages sheet-'+folder} key={folder}>
    {folder==='honors'&&<Honors inspect={inspect}/>}
    {folder==='certifications'&&<Credentials inspect={inspect}/>}
    {folder==='ctfs'&&<Competitions inspect={inspect}/>}
    {folder==='projects'&&<Work/>}
    {folder==='internships'&&<section className="chapter experience" id="internships"><h2>Internship passport<span>.</span></h2>{internships.map(job=><article key={job.title}><ChapterIcon id="internships"/><small>{job.date}</small><h3>{job.title}</h3><strong>{job.role}</strong><p>{job.description}</p><div className="experience-links"><button data-opening-sound onClick={()=>inspect({title:job.title,meta:job.role,image:job.image})}>Certificate ↗</button><a href={job.github} target="_blank" rel="noreferrer">Work log ↗</a></div></article>)}</section>}

    </div>}
    <Dialog open={active} onOpenChange={open=>{if(!open)setEvidence(null)}}><DialogContent className="pixel-viewer" onCloseAutoFocus={e=>{e.preventDefault();opener.current?.focus({preventScroll:true})}}>
      <DialogTitle>{evidence?.title}</DialogTitle><DialogDescription>{evidence?.meta}</DialogDescription>
      {evidence&&<><div className="viewer-actions"><button aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?'Fit document':'Zoom in'}</button><a href={asset(evidence.original??evidence.image)} target="_blank" rel="noreferrer">Open original ↗</a></div><div className={zoom?'proof-image zoomed':'proof-image'} tabIndex={zoom?0:undefined}><img src={asset(evidence.image)} alt={evidence.title}/></div>{evidence.description&&<p>{evidence.description}</p>}</>}
    </DialogContent></Dialog>
    </DialogContent></Dialog>
  </div>;
}
