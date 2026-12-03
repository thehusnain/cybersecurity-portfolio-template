'use client';
/* eslint-disable @next/next/no-img-element -- Local evidence previews have matching original downloads. */
import {useEffect,useRef,useState} from 'react';
import {DesktopGlyph} from './DesktopGlyph';
import {ChevronRight} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {asset,certificates,ctfs,deferredPlacementCertificateTitles,internships,type Evidence} from './data';
import {useDesktopSounds} from './useDesktopSounds';
import {SystemTray} from './SystemTray';
import {MessagingWindow} from './MessagingWindow';
import {usePortfolioContent} from './PortfolioContent';
import {TraceBrowser} from './TraceBrowser';
import {SystemSettings} from './SystemSettings';
import './system-settings.css';
import {MusicPlayer} from './MusicPlayer';
import {DeskTitle,appTitles,type DeskApp} from './DeskApps';
import {PixelNotepad} from './PixelNotepad';
import {WebSpider} from './WebSpider';
import {AboutJournal} from './AboutJournal';
import './pixel-archive.css';
import './field-book.css';

export type SceneProgress={open:number;spread:number;ribbon:number;cards:{value:number}[]};
type Inspect=(record:Evidence)=>void;
const folders=[['about','About me'],['certifications','Certificates'],['ctfs','CTF Logbook'],['projects','Projects'],['internships','Internships'],['contact','Messages']] as const;
type Folder=typeof folders[number][0];
function ChapterIcon({id}:{id:"projects"|"internships"}){
  return <DesktopGlyph className="chapter-icon" name={id}/>;
}
const bioIntro='I’m a BSCS student interested in cybersecurity. I explore web security and play CTFs with ';
const teamName='Fsociety pk';
const biography=bioIntro+teamName+'.';

function DesktopBio(){
  const [length,setLength]=useState(0);
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer:number|undefined;
    function finish(){
      window.clearInterval(timer);
      setLength(biography.length);
    }
    function onMotionChange(){if(motion.matches)finish()}
    if(motion.matches)finish();
    else{
      let next=0;
      timer=window.setInterval(()=>{
        next++;
        setLength(next);
        if(next===biography.length)window.clearInterval(timer);
      },35);
    }
    motion.addEventListener('change',onMotionChange);
    return ()=>{window.clearInterval(timer);motion.removeEventListener('change',onMotionChange)};
  },[]);
  const typing=length<biography.length;
  return <p className="desk-role desktop-bio" data-typing={typing}>
    <span className="bio-copy">{bioIntro}<a className="bio-team" href="https://fsocietypk.tech">{teamName}</a>.</span>
    {typing&&<span aria-hidden="true" className="bio-typing">{bioIntro.slice(0,length)}<span className="bio-team">{teamName.slice(0,Math.max(0,length-bioIntro.length))}</span></span>}
  </p>;
}
function Desktop({choose,launch}:{choose:(id:Folder)=>void;launch:(id:DeskApp)=>void}){
  return <main id="main" className="book-desktop">
    <nav className="desktop-shortcuts" aria-label="Desktop shortcuts">{([
      {title:'About Me',icon:'about',open:()=>choose('about')},
      {title:'Messages',icon:'messages',open:()=>choose('contact')},
      {title:'Projects',icon:'projects',open:()=>choose('projects')},
      {title:'CTFs',icon:'ctf',open:()=>choose('ctfs')},
      {title:'Internships',icon:'internship',open:()=>choose('internships')},
      {title:'Certificates',icon:'certificate',open:()=>choose('certifications')},
      {title:'Search',icon:'search',open:()=>launch('web')},
      {title:'Resume',icon:'resume',open:()=>launch('resume')}
    ] as const).map(app=><button data-opening-sound data-icon={app.icon} key={app.title} onClick={app.open}><DesktopGlyph className="shortcut-icon" name={app.icon}/><span>{app.title}</span></button>)}</nav>
    <section className="desktop-intro" id="home"><div className="desk-copy">
      <p className="desk-byline">Hi, I’m</p><h1>Husnain<span>.</span></h1>
      <DesktopBio/>
    </div></section>
    <img className="desktop-portrait" src="/assets/desktop/husnain-pixel-portrait.png" width="240" height="346" alt="Pixel portrait of Husnain in his black and red Fsociety hoodie" draggable={false}/>
  </main>;
}
const filters=['All','Training','CTF certificates','Internships'] as const;
function Credentials({inspect}:{inspect:Inspect}){
  const [filter,setFilter]=useState<string>('All'),[offset,setOffset]=useState(0);
  const records=certificates.filter(c=>!deferredPlacementCertificateTitles.has(c.title)&&(filter==='All'||c.category===filter));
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
    <div className="score-heading"><span>Competition / entry</span><span>Performance</span></div>
    {records.slice(0,all?undefined:4).map(record=><div className="score-entry" data-has-certificate={Boolean(record.certificate)} key={record.title}><details className="score"><summary data-opening-sound><span><strong>{record.title}</strong><small>{record.team}</small></span><span>{record.result}</span><ChevronRight size={17}/></summary><div className="score-body"><p>{record.description??record.meta}</p><button data-opening-sound onClick={()=>inspect(record)}>Open event evidence ↗</button>{record.gallery?.filter(image=>image!==record.certificate?.image).map((image,i)=><button data-opening-sound key={image} onClick={()=>inspect({...record,image,original:image})}>View exhibit {i+1} ↗</button>)}</div></details>{record.certificate&&<button className="score-certificate-link" data-opening-sound aria-label={`View ${record.certificate.title}`} onClick={()=>inspect(record.certificate!)}><DesktopGlyph name="certificate"/><span><small>Certificate</small><strong>{record.certificate.title}</strong></span></button>}</div>)}
    <button className="rule-link" aria-expanded={all} onClick={()=>setAll(!all)}>{all?'Show featured competitions':'View all '+ctfs.length+' competitions'} <span>{all?'−':'+'}</span></button>
  </div></section>;
}
function Work(){
  const {projects}=usePortfolioContent();
  const [selected,setSelected]=useState('p1');
  const project=projects.find(p=>p.id===selected)??projects[0];
  return <section className="chapter work"><h2>Project drawer<span>.</span></h2><div className="project-drawer">
    <nav aria-label="Project cartridges">{projects.map(p=><button data-opening-sound key={p.id} aria-pressed={p===project} onClick={()=>setSelected(p.id)}><ChapterIcon id="projects"/>{p.title}</button>)}</nav>
    <article key={selected}><small>{project.type}</small><h3>{project.title}</h3><p>{project.short}</p><p>{project.description}</p><small>{project.stack.join(' / ')}</small>{project.github&&<a href={project.github} target="_blank" rel="noreferrer">Project link ↗</a>}</article></div></section>;
}
export function Portfolio(){
  const [evidence,setEvidence]=useState<Evidence|null>(null),[zoom,setZoom]=useState(false);
  const [utility,setUtility]=useState<DeskApp|null>(null);
  const [volume,setVolume]=useState(.7);
  const {startGreeting,playPounce,...sounds}=useDesktopSounds(volume);
  useEffect(()=>{
    const saved=localStorage.getItem('sheriff-desk-volume');
    if(saved!==null&&Number.isFinite(Number(saved)))setVolume(Math.max(0,Math.min(1,Number(saved))));
  },[]);
  function adjustVolume(level:number){setVolume(level);localStorage.setItem('sheriff-desk-volume',String(level))}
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
    <header className="desk-toolbar" aria-label="System tray"><SystemTray volume={volume} onVolume={adjustVolume}/></header>
    <Desktop choose={choose} launch={setUtility}/>
    <nav className="desktop-dock" aria-label="Desktop utilities">
      {(['settings','paint'] as const).map(app=><button data-opening-sound className="dock-icon" key={app} aria-label={appTitles[app]} title={appTitles[app]} onClick={()=>setUtility(app)}><DesktopGlyph name={app}/><span>{appTitles[app]}</span></button>)}
      <MusicPlayer volume={volume}/>
    </nav>
    <Dialog open={!!utility} onOpenChange={open=>{if(!open)setUtility(null)}}><DialogContent className={'book-window utility-window'+(utility==='settings'?' settings-window':utility==='web'?' trace-window':'')}><DialogTitle className="book-title"><span data-falls={utility==='web'?true:undefined}><DeskTitle>{utility==='settings'?'System Settings':utility&&appTitles[utility]}</DeskTitle></span></DialogTitle><DialogDescription className="sr-only">Desktop application</DialogDescription>
    {utility==='paint'&&<PixelNotepad/>}{utility==='web'&&<TraceBrowser volume={volume} visit={id=>{setUtility(null);choose(id)}}/>}{utility==='settings'&&<SystemSettings/>}
    {utility==='resume'&&<div className="resume-app"><a href="/assets/desktop/Husnain-Fiaz.pdf" download>Download Resume ↓</a><object data="/assets/desktop/Husnain-Fiaz.pdf" type="application/pdf" aria-label="Husnain’s Resume"><a href="/assets/desktop/Husnain-Fiaz.pdf">Open Resume PDF</a></object></div>}
    </DialogContent></Dialog>
    <MessagingWindow startGreeting={startGreeting} open={folder==='contact'} onClose={close} restoreFocus={()=>deskOpener.current?.focus({preventScroll:true})}/>
    <Dialog open={folder!==null&&folder!=='contact'} onOpenChange={open=>{if(!open)close()}}><DialogContent className={folder==='about'?'journal-dialog':'book-window'} onCloseAutoFocus={e=>{e.preventDefault();deskOpener.current?.focus({preventScroll:true})}}>
      <DialogTitle className={folder==='about'?'sr-only':'book-title'}><DeskTitle>{folder==='about'?'Husnain Fiaz’s field book':folders.find(([id])=>id===folder)?.[1]}</DeskTitle></DialogTitle><DialogDescription className="sr-only">Browse the chapters of Husnain’s cybersecurity portfolio.</DialogDescription>

      {folder==='about'?<AboutJournal inspect={inspect}/>:<div className={'archive-page book-pages sheet-'+folder} key={folder}>
    {folder==='certifications'&&<Credentials inspect={inspect}/>}
    {folder==='ctfs'&&<Competitions inspect={inspect}/>}
    {folder==='projects'&&<Work/>}
    {folder==='internships'&&<section className="chapter experience" id="internships"><h2>Internship passport<span>.</span></h2>{internships.map(job=><article key={job.title}><ChapterIcon id="internships"/><small className="experience-date">{job.date}</small><h3>{job.title}</h3><strong>{job.role}</strong><p>{job.description}</p><ul className="experience-skills" aria-label={`${job.title} skills`}>{job.skills.map(skill=><li key={skill}>{skill}</li>)}</ul><div className="experience-links"><button data-opening-sound onClick={()=>inspect({title:job.title,meta:job.role,image:job.image})}>Certificate ↗</button><a href={job.github} target="_blank" rel="noreferrer">Work log ↗</a></div></article>)}</section>}

    </div>}
    <Dialog open={active} onOpenChange={open=>{if(!open)setEvidence(null)}}><DialogContent className="pixel-viewer" onCloseAutoFocus={e=>{e.preventDefault();opener.current?.focus({preventScroll:true})}}>
      <DialogTitle>{evidence?.title}</DialogTitle><DialogDescription>{evidence?.meta}</DialogDescription>
      {evidence&&<>{evidence.image&&<><div className="viewer-actions"><button aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?'Fit document':'Zoom in'}</button><a href={asset(evidence.original??evidence.image)} target="_blank" rel="noreferrer">Open original ↗</a></div><div className={zoom?'proof-image zoomed':'proof-image'} tabIndex={zoom?0:undefined}><img src={asset(evidence.image)} alt={evidence.title}/></div></>}{evidence.description&&<p>{evidence.description}</p>}</>}
    </DialogContent></Dialog>
    </DialogContent></Dialog>
  </div>;
}
