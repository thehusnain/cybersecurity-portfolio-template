'use client';
/* eslint-disable @next/next/no-img-element -- Local evidence previews have matching original downloads. */
import {useDeskPreference,saveDeskPreference} from './desk-preferences';
import {saveWallpaper,useDesktopWallpaper,type DesktopWallpaper} from './desktop-wallpapers';
import {useCallback,useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {DesktopGlyph} from './DesktopGlyph';
import {Accessibility,ArrowUpRight,Award,BadgeCheck,ChevronRight,Code2,Crosshair,ExternalLink,FileText,Fingerprint,Flag,FolderOpen,KeyRound,Network,Radar,ScanSearch,ShieldCheck,Trophy,Workflow} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {asset,certificates,ctfs,deferredPlacementCertificateTitles,internships,type Evidence} from './data';
import {useDesktopSounds} from './useDesktopSounds';
import {DesktopGuide} from './DesktopGuide';
import {SystemTray} from './SystemTray';
import {MessagingWindow} from './MessagingWindow';
import {usePortfolioContent} from './PortfolioContent';
import './system-settings.css';
import './seasonal-fx-layer.css';
import {MusicPlayer,type MusicControls} from './MusicPlayer';
import {DeskTitle,appTitles,type DeskApp} from './DeskApps';
import {WebSpider} from './WebSpider';
import {ThemeBackground} from './ThemeBackground';
import type {Season} from './seasonal-types';
import {applySeasonTheme} from './themes';
import './desk-instruments.css';
import './pixel-archive.css';
import './field-book.css';

const TraceBrowser=dynamic(()=>import('./TraceBrowser').then(module=>module.TraceBrowser),{ssr:false});
const SystemSettings=dynamic(()=>import('./SystemSettings').then(module=>module.SystemSettings),{ssr:false});
const MessageCipher=dynamic(()=>import('./MessageCipher').then(module=>module.MessageCipher),{ssr:false});
const ThreeSeasonalFXLayer=dynamic(()=>import('./ThreeSeasonalFXLayer').then(module=>module.ThreeSeasonalFXLayer),{ssr:false});
const WinterSnowWorkerLayer=dynamic(()=>import('./WinterSnowWorkerLayer').then(module=>module.WinterSnowWorkerLayer),{ssr:false});
const AboutJournal=dynamic(()=>import('./AboutJournal').then(module=>module.AboutJournal),{ssr:false});

export type SceneProgress={open:number;spread:number;ribbon:number;cards:{value:number}[]};
type Inspect=(record:Evidence)=>void;
const folders=[['about','About me'],['certifications','Certificates'],['ctfs','CTF Logbook'],['projects','Projects'],['internships','Internships'],['contact','Messages']] as const;
type Folder=typeof folders[number][0];
function ChapterIcon({id}:{id:"projects"|"internships"}){
  return <DesktopGlyph className="chapter-icon" name={id}/>;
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
      {title:'TryHackMe',icon:'tryhackme',open:()=>launch('tryhackme')}
    ] as const).map(app=><button data-opening-sound data-icon={app.icon} key={app.title} onClick={app.open}><DesktopGlyph className="shortcut-icon" name={app.icon}/><span className="rooftop">{app.title}</span></button>)}</nav>
    <img className="desktop-portrait" src="/assets/desktop/husnain-pixel-portrait.webp" width="240" height="346" alt="Pixel portrait of Husnain in his black and red Fsociety hoodie" draggable={false}/>
  </main>;
}
const filters=['All','Training','CTF certificates','Internships'] as const;
function Credentials({inspect}:{inspect:Inspect}){
  const [filter,setFilter]=useState<string>('All'),[offset,setOffset]=useState(0);
  const records=certificates.filter(c=>!deferredPlacementCertificateTitles.has(c.title)&&(filter==='All'||c.category===filter));
  const count=2;
  return <section className="chapter credentials" id="certifications"><div className="reading">
    <header className="credential-heading"><span className="credential-heading-mark"><Award size={21}/></span><div className="credential-heading-copy"><small>CREDENTIALS</small><h2>Certificate album<span>.</span></h2></div><span className="credential-total"><strong>{records.length}</strong><small>ON FILE</small></span></header>
    <div className="filter-list" aria-label="Certificate categories">{filters.map(item=><button data-opening-sound key={item} aria-pressed={item===filter} onClick={()=>{setFilter(item);setOffset(0)}}>{item==='CTF certificates'?'CTFs':item}</button>)}</div>
    <div key={filter+offset} className="album-spread">{records.slice(offset,offset+count).map((record,index)=><button data-opening-sound data-category={record.category} className="document rooftop" key={record.title} onClick={()=>inspect(record)}><span className="paper"><img src={asset(record.image)} alt="" loading="lazy"/><span className="credential-paper-shimmer" aria-hidden="true"/><span className="credential-seal" aria-hidden="true"><BadgeCheck size={17}/></span></span><span className="credential-meta-line"><span className="credential-category"><Award size={12}/>{record.category==='CTF certificates'?'CTF certificate':record.category}</span><span className="credential-number">{String(offset+index+1).padStart(2,'0')} / {String(records.length).padStart(2,'0')}</span></span><strong>{record.title}</strong><span className="credential-issuer">{record.meta}</span><span className="credential-open">Inspect credential <ArrowUpRight size={14}/></span></button>)}{records.slice(offset,offset+count).length===1&&<div className="album-end" aria-hidden="true">✦</div>}</div>
    <div className="shelf-controls"><span aria-live="polite">{offset+1}–{Math.min(records.length,offset+count)} of {records.length}</span><div><button data-opening-sound aria-label="Previous certificates" disabled={!offset} onClick={()=>setOffset(offset-count)}>←</button><button data-opening-sound aria-label="Next certificates" disabled={offset+count>=records.length} onClick={()=>setOffset(offset+count)}>→</button></div></div>
  </div></section>;
}
const projectArtwork=[
  {id:'api',label:'API connections',match:/whatsinfo|api client/i,Icon:Network},
  {id:'access',label:'Access for everyone',match:/venuerelay|accessibility/i,Icon:Accessibility},
  {id:'cipher',label:'Cipher workbench',match:/crypt|cipher|encoding/i,Icon:KeyRound},
  {id:'notes',label:'Field notes',match:/writeup|documentation/i,Icon:FileText},
  {id:'forensics',label:'Digital forensics',match:/evidence|forensic/i,Icon:Fingerprint},
  {id:'firewall',label:'Network defense',match:/firewall|securewall/i,Icon:ShieldCheck},
  {id:'workflow',label:'Data structures',match:/order processing|data structures/i,Icon:Workflow},
  {id:'telemetry',label:'Network telemetry',match:/tracker|analytics/i,Icon:Radar},
  {id:'recon',label:'Recon toolkit',match:/rekon|reconnaissance/i,Icon:ScanSearch},
  {id:'security',label:'Web security',match:/vuln|web security/i,Icon:Code2},
] as const;
function artworkFor(title:string,type:string){
  const subject=`${title} ${type}`;
  return projectArtwork.find(item=>item.match.test(subject))??projectArtwork[projectArtwork.length-1];
}
function resultArtwork(result:string,hasCertificate:boolean){
  if(/place|rank|division|top\s*\d/i.test(result))return {kind:'placement',Icon:Trophy};
  if(/solve|score/i.test(result))return {kind:'solves',Icon:Crosshair};
  if(hasCertificate||/badge/i.test(result))return {kind:'badge',Icon:BadgeCheck};
  return {kind:'participation',Icon:Flag};
}
function Competitions({inspect}:{inspect:Inspect}){
  const [filter,setFilter]=useState<'All'|'Ranked'|'Participation'>('All');
  const featured=['Pointer Overflow CTF','PINK+ CTF','L3m0n CTF 2026','Hack4Bug CTF'];
  const records=[...ctfs.filter(c=>featured.includes(c.title)),...ctfs.filter(c=>!featured.includes(c.title))];
  const visible=records.filter(record=>{
    const ranked=/(place|rank|solve|badge|division)/i.test(record.result);
    return filter==='All'||(filter==='Ranked'?ranked:!ranked);
  });
  return <section className="chapter competition" id="ctfs"><div className="reading">
    <header className="ctf-heading"><div className="ctf-heading-mark"><Flag size={21}/></div><div><small>COMPETITION ARCHIVE · {ctfs.length} ENTRIES</small><h2>CTF field log<span>.</span></h2><p>Challenges, team runs, placements, and proof from the field.</p></div></header>
    <div className="ctf-toolbar"><div className="ctf-filters" role="group" aria-label="Filter competitions">{(['All','Ranked','Participation'] as const).map(option=><button data-opening-sound key={option} type="button" aria-pressed={filter===option} onClick={()=>setFilter(option)}>{option}</button>)}</div><span className="ctf-count">{visible.length} field notes</span></div>
    <div className="ctf-list">{visible.map(record=>{const marker=resultArtwork(record.result,Boolean(record.certificate));const Marker=marker.Icon;return <details className="ctf-card rooftop" data-ctf-kind={marker.kind} key={record.title}>
      <summary data-opening-sound><span className="ctf-card-mark"><Marker size={20} strokeWidth={2.1}/></span><span className="ctf-card-title"><strong>{record.title}</strong><small>{record.meta}{record.meta.toLowerCase().includes(record.team.toLowerCase())?null:<> <i/> {record.team}</>}</small></span><span className="ctf-result">{record.result}</span><ChevronRight className="ctf-chevron" size={16}/></summary>
      <div className="ctf-details"><p>{record.description??record.meta}</p>
        {record.certificate&&<button className="ctf-certificate-card" data-opening-sound onClick={()=>inspect(record.certificate!)}><span className="ctf-certificate-image"><img src={asset(record.certificate.image)} alt="" loading="lazy"/><span><BadgeCheck size={18}/></span></span><span className="ctf-certificate-copy"><small>CTF CERTIFICATE</small><strong>{record.certificate.title}</strong><span>{record.certificate.meta}</span><em><BadgeCheck size={14}/> View certificate <ArrowUpRight size={13}/></em></span><ArrowUpRight className="ctf-certificate-arrow" size={17}/></button>}
      <div className="ctf-evidence-links">
        {record.image&&record.image!==record.certificate?.image&&<button data-opening-sound onClick={()=>inspect(record)}><FolderOpen size={15}/> Open evidence</button>}
        {record.gallery?.filter(image=>image!==record.certificate?.image).map((image,i)=><button data-opening-sound key={image} onClick={()=>inspect({...record,title:`${record.title} · Exhibit ${i+1}`,image,original:image})}><ExternalLink size={14}/> Exhibit {i+1}</button>)}
      </div></div>
    </details>})}{!visible.length&&<div className="ctf-empty"><Trophy size={21}/><strong>No entries in this field log view</strong><button data-opening-sound onClick={()=>setFilter('All')}>Show all entries</button></div>}</div>
  </div></section>;
}
function Work(){
  const {projects}=usePortfolioContent();
  const [selected,setSelected]=useState(projects[0]?.id??'');
  const project=projects.find(item=>item.id===selected)??projects[0]??null;
  const projectIndex=project?projects.findIndex(item=>item.id===project.id):-1;
  return <section className="chapter work project-vault">
    <header className="project-heading"><span className="project-heading-mark"><FolderOpen size={22}/></span><div><small>PROJECT ARCHIVE · {projects.length} BUILDS</small><h2>Project vault<span>.</span></h2><p>Security tools, experiments, and builds from the workbench.</p></div><span className="project-heading-index">{String(project?projectIndex+1:0).padStart(2,'0')} <i>/</i> {String(projects.length).padStart(2,'0')}</span></header>
    <div className="project-browser"><nav className="project-gallery" aria-label="Choose a project">{projects.map((item,index)=>{const art=artworkFor(item.title,item.type);const Icon=art.Icon;return <button data-opening-sound data-art={art.id} key={item.id} aria-pressed={project?.id===item.id} onClick={()=>setSelected(item.id)}><span className="project-gallery-icon"><Icon size={19} strokeWidth={2}/></span><span className="project-gallery-copy"><small>{item.type}</small><strong>{item.title}</strong></span><span className="project-gallery-index">{String(index+1).padStart(2,'0')}</span></button>})}</nav>
      {project&&(()=>{const art=artworkFor(project.title,project.type);const Icon=art.Icon;return <article className="project-detail rooftop" data-art={art.id} key={project.id}><div className="project-art-panel" aria-hidden="true"><span className="project-art-icon"><Icon size={55} strokeWidth={1.6}/></span><small>BUILD {String(projectIndex+1).padStart(2,'0')}</small></div><div className="project-detail-copy"><header><span className="project-type">{project.type}</span><span className="project-art-label">{art.label}</span></header><h3>{project.title}</h3><p className="project-summary">{project.short}</p><div className="project-section-rule"><span/>PROJECT OVERVIEW<span/></div><p className="project-description">{project.description}</p><div className="project-stack-label">TOOLS &amp; TECHNOLOGIES</div><div className="project-stack">{project.stack.length?project.stack.map(tool=><span key={tool}>{tool}</span>):<span className="project-stack-empty">Tools in project details</span>}</div>{project.github&&<footer><a href={project.github} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Visit project <ArrowUpRight size={14}/></a></footer>}</div></article>})()}
    </div>
  </section>;
}
export function Portfolio(){
  const [evidence,setEvidence]=useState<Evidence|null>(null),[zoom,setZoom]=useState(false);
  const [season,setSeason]=useState<Season|null>(null);
  const wallpaper=useDesktopWallpaper();
  const guideSpeaking=useRef(false);
  const setGuideSpeaking=useCallback((value:boolean)=>{guideSpeaking.current=value},[]);
  const music=useRef<MusicControls>(null);
  const [utility,setUtility]=useState<DeskApp|null>(null);
  const savedVolume=Number(useDeskPreference('sheriff-desk-volume','0.7'));
  const volume=Number.isFinite(savedVolume)?Math.max(0,Math.min(1,savedVolume)):.7;
  const {startGreeting,playPounce,playMessageSent,playIncoming,playTypingKey,...sounds}=useDesktopSounds(volume);
  useEffect(()=>{applySeasonTheme(season)},[season]);
  function chooseSeason(value:Season|null){
    setSeason(value);
    music.current?.selectSeason(value);
  }
  function chooseWallpaper(value:DesktopWallpaper){
    saveWallpaper(value);
    if(season)chooseSeason(null);
  }
  function adjustVolume(level:number){saveDeskPreference('sheriff-desk-volume',String(level))}
  const [folder,setFolder]=useState<Folder|null>(null);
  const opener=useRef<HTMLElement|null>(null),deskOpener=useRef<HTMLElement|null>(null);
  const inspect:Inspect=record=>{opener.current=document.activeElement as HTMLElement;setZoom(false);setEvidence(record)};
  const active=Boolean(evidence);
  useEffect(()=>{document.documentElement.classList.toggle('ctf-detail-open',Boolean(folder));return()=>document.documentElement.classList.remove('ctf-detail-open')},[folder]);
  useEffect(()=>()=>document.documentElement.classList.remove('fly-over-iframe'),[utility]);
  useEffect(()=>{
    const read=()=>{setEvidence(null);setFolder(folders.find(([id])=>'#'+id===location.hash)?.[0]??null)};
    read();window.addEventListener('popstate',read);window.addEventListener('hashchange',read);
    return()=>{window.removeEventListener('popstate',read);window.removeEventListener('hashchange',read)};
  },[]);
  function choose(id:Folder){
    setUtility(null);
    if(!folder)deskOpener.current=document.activeElement as HTMLElement;
    setFolder(id);if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
  }
  function close(){setFolder(null);history.replaceState(null,'',location.pathname+location.search)}
  return <div className="pixel-site book-site" data-dark-wallpaper={!season&&wallpaper.dark||undefined} {...sounds}><a className="skip-link" href="#main">Skip to portfolio</a><ThemeBackground season={season} defaultWallpaper={wallpaper}/>{season && (season==='winter'?<WinterSnowWorkerLayer season={season}/>:<ThreeSeasonalFXLayer season={season}/>)}<WebSpider speaking={guideSpeaking} onPounce={playPounce}/>
    <header className="desk-toolbar" aria-label="System tray"><SystemTray volume={volume} onVolume={adjustVolume} season={season} onSeason={chooseSeason}/></header>
    <Desktop choose={choose} launch={setUtility}/>
    <nav className="desktop-dock" aria-label="Desktop utilities">
      {(['settings','cipher'] as const).map(app=><button data-opening-sound data-app={app} className="dock-icon" key={app} aria-label={appTitles[app]} title={appTitles[app]} onClick={()=>setUtility(app)}><DesktopGlyph name={app}/><span>{appTitles[app]}</span></button>)}
      <MusicPlayer ref={music} volume={volume}/>
    </nav>
    <DesktopGuide onSpeaking={setGuideSpeaking} busy={Boolean(utility||folder||evidence)} playIncoming={playIncoming} playTypingKey={playTypingKey}/>
    <Dialog open={!!utility} onOpenChange={open=>{if(!open)setUtility(null)}}><DialogContent className={'book-window utility-window'+(utility==='settings'?' settings-window':utility==='cipher'?' cipher-window':utility==='web'?' trace-window':utility==='tryhackme'?' tryhackme-window':'')}><DialogTitle className="book-title"><span data-falls={utility==='web'?true:undefined}><DeskTitle>{utility==='settings'?'System Settings':utility&&appTitles[utility]}</DeskTitle></span></DialogTitle><DialogDescription className="sr-only">Desktop application</DialogDescription>
    {utility==='cipher'&&<MessageCipher/>}{utility==='web'&&<TraceBrowser volume={volume} visit={choose}/>}{utility==='settings'&&<SystemSettings wallpaper={wallpaper} onWallpaper={chooseWallpaper}/>}
    {utility==='tryhackme'&&<div className="tryhackme-app"><iframe src="/assets/desktop/tryhackme-thehusnain-profile.html" title="TryHackMe profile snapshot for thehusnain" onPointerEnter={()=>document.documentElement.classList.add('fly-over-iframe')} onPointerLeave={()=>document.documentElement.classList.remove('fly-over-iframe')}/><a href="https://tryhackme.com/p/thehusnain" target="_blank" rel="noreferrer">Open full TryHackMe profile ↗</a></div>}
    </DialogContent></Dialog>
    <MessagingWindow startGreeting={startGreeting} playMessageSent={playMessageSent} open={folder==='contact'} onClose={close} restoreFocus={()=>deskOpener.current?.focus({preventScroll:true})}/>
    <Dialog open={folder!==null&&folder!=='contact'} onOpenChange={open=>{if(!open)close()}}><DialogContent className={folder==='about'?'journal-dialog':'book-window'} onCloseAutoFocus={e=>{e.preventDefault();deskOpener.current?.focus({preventScroll:true})}}>
      <DialogTitle className={folder==='about'?'sr-only':'book-title'}><DeskTitle>{folder==='about'?'Husnain Fiaz’s field book':folders.find(([id])=>id===folder)?.[1]}</DeskTitle></DialogTitle><DialogDescription className="sr-only">Browse the chapters of Husnain’s cybersecurity portfolio.</DialogDescription>

      {folder==='about'?<AboutJournal inspect={inspect} volume={volume}/>:<div className={'archive-page book-pages sheet-'+folder} key={folder}>
    {folder==='certifications'&&<Credentials inspect={inspect}/>}
    {folder==='ctfs'&&<Competitions inspect={inspect}/>}
    {folder==='projects'&&<Work/>}
    {folder==='internships'&&<section className="chapter experience" id="internships"><h2>Internship passport<span>.</span></h2>{internships.map(job=><article className="rooftop" key={job.title}><ChapterIcon id="internships"/><small className="experience-date">{job.date}</small><h3>{job.title}</h3><strong>{job.role}</strong><p>{job.description}</p><ul className="experience-skills" aria-label={`${job.title} skills`}>{job.skills.map(skill=><li key={skill}>{skill}</li>)}</ul><div className="experience-links"><button data-opening-sound onClick={()=>inspect({title:job.title,meta:job.role,image:job.image})}>Certificate ↗</button><a href={job.github} target="_blank" rel="noreferrer">Work log ↗</a></div></article>)}</section>}

    </div>}
    <Dialog open={active} onOpenChange={open=>{if(!open)setEvidence(null)}}><DialogContent className="pixel-viewer" onCloseAutoFocus={e=>{e.preventDefault();opener.current?.focus({preventScroll:true})}}>
      <DialogTitle>{evidence?.title}</DialogTitle><DialogDescription>{evidence?.meta}</DialogDescription>
      {evidence&&<>{evidence.image&&<><div className="viewer-actions"><button aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?'Fit document':'Zoom in'}</button><a href={asset(evidence.original??evidence.image)} target="_blank" rel="noreferrer">Open original ↗</a></div><div className={zoom?'proof-image zoomed':'proof-image'} tabIndex={zoom?0:undefined}><img src={asset(evidence.image)} alt={evidence.title}/></div></>}{evidence.description&&<p>{evidence.description}</p>}</>}
    </DialogContent></Dialog>
    </DialogContent></Dialog>
  </div>;
}
