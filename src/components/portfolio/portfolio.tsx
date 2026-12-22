'use client';
/* eslint-disable @next/next/no-img-element -- Local evidence previews have matching original downloads. */
import {useDeskPreference,saveDeskPreference} from './desk-preferences';
import {saveWallpaper,useDesktopWallpaper,type DesktopWallpaper} from './desktop-wallpapers';
import {Activity,useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {FaFilePdf,FaGithub,FaLinkedin} from 'react-icons/fa';
import {FcLinux} from 'react-icons/fc';
import {InkIcon} from './Drawings';
import {LinuxLauncher,Terminal} from './Workstation';
import {CatLoader} from './CatLoader';
import {DesktopWindow} from './DesktopWindow';
import {WebWeaver} from './WebWeaver';
import {ArrowUpRight,ChevronLeft,ChevronRight,ZoomIn,ZoomOut} from 'lucide-react';
import {Credentials,Work,Competitions,Internships} from './ArchiveApps';
import {AboutJournal} from './AboutJournal';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {asset,type Evidence} from './data';
import {useDesktopSounds} from './useDesktopSounds';
import {DesktopGuide} from './DesktopGuide';
import {SystemTray} from './SystemTray';
import {RapidClickCat} from './RapidClickCat';
import {ResumeWindow} from './ResumeWindow';
import {MessagingWindow} from './MessagingWindow';

import './system-settings.css';
import './seasonal-fx-layer.css';
import {MusicPlayer,type MusicControls} from './MusicPlayer';
import {appTitles,type DeskApp} from './DeskApps';
import {WebSpider} from './WebSpider';
import {ThemeBackground} from './ThemeBackground';
import type {Season} from './seasonal-types';
import {applySeasonTheme} from './themes';
import './desk-instruments.css';

import './field-book.css';
import './desktop.css';
import './windows.css';
import './terminal.css';
import './learning-apps.css';

const Attacks=dynamic(()=>import('./Attacks').then(module=>module.Attacks),{loading:()=> <CatLoader label="Opening Attacks"/>});
const ModelLab=dynamic(()=>import('./ModelLab').then(module=>module.ModelLab),{loading:()=> <CatLoader label="Opening AI Studio"/>});
const ThreatMap=dynamic(()=>import('./ThreatMap').then(module=>module.ThreatMap),{
  ssr:false,loading:()=> <CatLoader label="Loading threat map"/>
});
const TraceBrowser=dynamic(()=>import('./TraceBrowser').then(module=>module.TraceBrowser),{ssr:false});
const SystemSettings=dynamic(()=>import('./SystemSettings').then(module=>module.SystemSettings),{ssr:false});
const MessageCipher=dynamic(()=>import('./MessageCipher').then(module=>module.MessageCipher),{ssr:false});
const ThreeSeasonalFXLayer=dynamic(()=>import('./ThreeSeasonalFXLayer').then(module=>module.ThreeSeasonalFXLayer),{ssr:false});
const WinterSnowWorkerLayer=dynamic(()=>import('./WinterSnowWorkerLayer').then(module=>module.WinterSnowWorkerLayer),{ssr:false});

const folders=[['about','About Me'],['certifications','Certificates'],['ctfs','CTF Logbook'],['projects','Projects'],['internships','Internships'],['contact','Messages']] as const;
const shortcuts=[
  ['about','About Me'],['contact','Messages'],['projects','Projects'],['web','Search'],
  ['certifications','Certificates'],['ctfs','CTFs'],['internships','Internships'],
  ['cipher','Cipher Lab'],['map','Threat Map'],['attacks','Attacks'],['model','AI Studio'],
] as const;
const utilities=[['settings','Settings'],['arcade','Web Weaver']] as const;
const apps=[...shortcuts,...utilities,['terminal','Terminal'],['resume','Résumé']] as const;
type App=typeof apps[number][0];

function Desktop({launch,minimized,children}:{launch:(id:App)=>void;minimized:App[];children:React.ReactNode}){
  return <main id="main" className="book-desktop" tabIndex={-1}>
    <nav className="desktop-shortcuts" aria-label="Applications">
      {shortcuts.map(([id,title],i)=><button key={id} data-opening-sound data-launch={id} data-minimized={minimized.includes(id)}
          style={{animationDelay:i*.09+'s'}} onClick={()=>launch(id)}>
        <span className="shortcut-art"><InkIcon name={id}/></span>
        <span className="rooftop">{title}</span>
      </button>)}
    </nav>
    <div className="desk-copy">
      <p className="desk-byline">Hi, I’m</p>
      <h1>Husnain Fiaz</h1>
      <p className="bio-copy">A BSCS undergraduate interested in cybersecurity, especially web security and red teaming.</p>
      <div className="desk-links">
        <button type="button" data-launch="resume" data-minimized={minimized.includes('resume')} onClick={()=>launch('resume')}><FaFilePdf color="var(--link-icon,#b83823)"/> Résumé</button>
        <a href="https://github.com/thehusnain" target="_blank" rel="noreferrer"><FaGithub color="var(--link-icon,#161b22)"/> GitHub</a>
        <a href="https://www.linkedin.com/in/thehusnainfiaz/" target="_blank" rel="noreferrer"><FaLinkedin color="var(--link-icon,#0a66c2)"/> LinkedIn</a>
      </div>
    </div>
    <button className="computer" data-opening-sound data-launch="terminal" data-minimized={minimized.includes('terminal')}
      aria-label="Open terminal" onClick={()=>launch('terminal')}>
      <LinuxLauncher/><span>Terminal</span>
    </button>
    {children}
  </main>;
}
export function Portfolio(){
  const [evidence,setEvidence]=useState<Evidence|null>(null),[zoom,setZoom]=useState(false);
  const [collection,setCollection]=useState<Evidence[]>([]);
  const index=evidence?collection.indexOf(evidence):-1;
  function step(delta:number){
    const next=collection[index+delta];
    if(next){setZoom(false);setEvidence(next)}
  }
  // A season lasts for this visit. The chosen wallpaper survives a reload.
  const [season,setSeason]=useState<Season|null>(null);
  const [entered,setEntered]=useState(false);
  const wallpaper=useDesktopWallpaper();
  const withMusic=useDeskPreference('hf-season-music','on')==='on';
  const music=useRef<MusicControls>(null);
  const darkWallpaper=season!==null||wallpaper.id==='orbit';
  useEffect(()=>{
    if(entered)return;
    function ready(){setEntered(true)}
    window.addEventListener('portfolio:splash-complete',ready);
    if(document.documentElement.dataset.splashComplete)ready();
    return ()=>window.removeEventListener('portfolio:splash-complete',ready);
  },[entered]);
  const [current,setCurrent]=useState<App|null>(null);
  const [minimized,setMinimized]=useState<App[]>([]);
  const savedVolume=Number(useDeskPreference('hf-volume','0.7'));
  const volume=Number.isFinite(savedVolume)?Math.max(0,Math.min(1,savedVolume)):.7;
  const {startGreeting,playPounce,playMessageSent,onClickCapture,onInputCapture,onKeyDownCapture}=useDesktopSounds(volume);
  useEffect(()=>{applySeasonTheme(season)},[season]);
  function chooseSeason(value:Season|null){
    setSeason(value);
    music.current?.selectSeason(withMusic?value:null);
  }
  function chooseWallpaper(value:DesktopWallpaper){
    saveWallpaper(value);
    if(season)chooseSeason(null);
  }
  function adjustVolume(level:number){saveDeskPreference('hf-volume',String(level))}
  const opener=useRef<HTMLElement|null>(null);
  function inspect(record:Evidence,items:Evidence[]=[]){
    setCollection(items);
    opener.current=document.activeElement as HTMLElement;
    setZoom(false);setEvidence(record);
  }
  useEffect(()=>{
    document.documentElement.classList.toggle('ctf-detail-open',Boolean(current));
    return ()=>document.documentElement.classList.remove('ctf-detail-open');
  },[current]);
  useEffect(()=>{
    if(!entered)return;
    const read=()=>{
      const app=folders.find(([id])=>'#'+id===location.hash)?.[0]??null;
      setEvidence(null);setCurrent(app);setMinimized(list=>list.filter(id=>id!==app));
    };
    read();window.addEventListener('popstate',read);window.addEventListener('hashchange',read);
    return()=>{window.removeEventListener('popstate',read);window.removeEventListener('hashchange',read)};
  },[entered]);
  function launch(id:App){
    setMinimized(list=>list.filter(item=>item!==id));
    setCurrent(id);
    if(folders.some(([key])=>key===id)&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
  }
  function finish(id:App,minimize:boolean){
    if(minimize)setMinimized(list=>[...list,id]);
    setCurrent(null);history.replaceState(null,'',location.pathname+location.search);
  }
  return <div className="pixel-site book-site" data-dark-wallpaper={darkWallpaper||undefined} onClickCapture={onClickCapture} onInputCapture={onInputCapture} onKeyDownCapture={onKeyDownCapture}>
    <link rel="preload" as="image" href="/assets/spider/jumping-spider.webp"/>
    <a className="skip-link" href="#main">Skip to portfolio</a>
    <ThemeBackground season={season} defaultWallpaper={wallpaper}/>
    {entered&&season&&(season==='winter'?<WinterSnowWorkerLayer season={season}/>:<ThreeSeasonalFXLayer season={season}/>)}
    {entered&&<WebSpider onPounce={playPounce}/>}
    {entered&&<RapidClickCat/>}
    <DesktopGuide visit={launch}/>
    <Desktop launch={launch} minimized={minimized}>
      <footer className="desk-toolbar" aria-label="Desktop controls">
        <nav aria-label="Utilities" className="utilities">
          {utilities.map(([id,title])=><button key={id} data-launch={id} aria-label={title} title={title}
              data-opening-sound data-minimized={minimized.includes(id)} onClick={()=>launch(id)}><InkIcon name={id}/></button>)}
          <MusicPlayer ref={music} volume={volume}/>
        </nav>
        <SystemTray volume={volume} onVolume={adjustVolume} season={season} onSeason={chooseSeason}
          withMusic={withMusic} onMusic={active=>{saveDeskPreference('hf-season-music',active?'on':'off');music.current?.selectSeason(active?season:null)}}/>
      </footer>
    </Desktop>
    {apps.map(([id,title])=>{
      if(current!==id&&!minimized.includes(id))return null;
      const label=folders.find(([key])=>key===id)?.[1]??appTitles[id as DeskApp]??title;
      const style={
        attacks:'archive-window lesson-window',model:'archive-window lesson-window',
        resume:'resume-window',map:'archive-window map-window',terminal:'archive-window terminal-window',
        about:'journal-dialog',projects:'archive-window',certifications:'archive-window',ctfs:'archive-window',
        internships:'archive-window',arcade:'archive-window weaver-window',contact:'im-window',
        web:'book-window utility-window trace-window',
        settings:'book-window utility-window settings-window',cipher:'book-window utility-window cipher-window',
      }[id];
      return <Activity mode={current===id?'visible':'hidden'} key={id}>
        <DesktopWindow app={id} title={<>{id==='terminal'?<FcLinux/>:id==='resume'?<FaFilePdf/>:<InkIcon name={id}/>}{label}</>} className={style} finish={minimize=>finish(id,minimize)}>
          {id==='attacks'&&<Attacks/>}
          {id==='model'&&<ModelLab/>}
          {id==='resume'&&<ResumeWindow/>}
          {id==='map'&&<ThreatMap/>}
          {id==='terminal'&&<Terminal visit={launch}/>}
          {id==='cipher'&&<MessageCipher/>}
          {id==='web'&&<TraceBrowser volume={volume} visit={launch}/>}
          {id==='settings'&&<SystemSettings season={season} wallpaper={wallpaper} onWallpaper={chooseWallpaper}/>}
          {id==='arcade'&&<WebWeaver/>}
          {id==='contact'&&<MessagingWindow startGreeting={startGreeting} playMessageSent={playMessageSent}/>}
          {id==='about'&&<AboutJournal inspect={inspect} volume={volume}/>}
          {['certifications','projects','ctfs','internships'].includes(id)&&<div className="archive-body">
            {id==='certifications'&&<Credentials inspect={inspect}/>}
            {id==='ctfs'&&<Competitions inspect={inspect}/>}
            {id==='projects'&&<Work/>}
            {id==='internships'&&<Internships inspect={inspect}/>}
          </div>}
        </DesktopWindow>
      </Activity>;
    })}
    <Dialog open={!!evidence} onOpenChange={open=>{if(!open)setEvidence(null)}}>
      <DialogContent className="document-viewer" onCloseAutoFocus={e=>{e.preventDefault();opener.current?.focus({preventScroll:true})}}
        onKeyDown={e=>{
          if(zoom)return;
          if(e.key==='ArrowLeft')step(-1);
          if(e.key==='ArrowRight')step(1);
        }}>
        <header aria-live="polite">
          <DialogTitle>{evidence?.title}</DialogTitle>
          <DialogDescription>{evidence?.meta}</DialogDescription>
        </header>
        {evidence&&<>
          {evidence.image&&<>
            <div className="document-controls">
              {collection.length>1&&<div>
                <button aria-label="Previous certificate" aria-disabled={!index} onClick={()=>step(-1)}><ChevronLeft/></button>
                <span>{index+1} / {collection.length}</span>
                <button aria-label="Next certificate" aria-disabled={index===collection.length-1} onClick={()=>step(1)}><ChevronRight/></button>
              </div>}
              <button aria-pressed={zoom} aria-label={zoom?'Fit document':'Zoom in'} onClick={()=>setZoom(!zoom)}>{zoom?<ZoomOut/>:<ZoomIn/>}<span>{zoom?'Fit document':'Zoom in'}</span></button>
              <a href={asset(evidence.original??evidence.image)} target="_blank" rel="noreferrer">Open original <ArrowUpRight/></a>
            </div>
            <div key={evidence.image} className="document-image" data-zoom={zoom} tabIndex={zoom?0:undefined}>
              <img src={asset(evidence.image)} alt={evidence.title}/>
            </div>
          </>}
          {evidence.description&&<p>{evidence.description}</p>}
        </>}
      </DialogContent>
    </Dialog>
  </div>;
}
