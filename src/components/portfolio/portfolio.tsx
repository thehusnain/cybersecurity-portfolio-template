'use client';
import {useDeskPreference,saveDeskPreference} from './desk-preferences';
import {saveWallpaper,useDesktopWallpaper} from './desktop-wallpapers';
import {Activity,useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {loadApp} from './preload-media';
import {FaFilePdf,FaGithub,FaLinkedin} from 'react-icons/fa';
import {FcLinux} from 'react-icons/fc';
import {InkIcon} from './Drawings';
import {Terminal} from './Workstation';
import {CatLoader} from './CatLoader';
import {DesktopCat} from './DesktopCat';
import {DesktopWindow} from './DesktopWindow';
import {Camera,Grip,ArrowUpRight,ChevronLeft,ChevronRight,MousePointerClick,ZoomIn,ZoomOut} from 'lucide-react';
import {Credentials,EvidencePreview,Work,Competitions,Internships} from './ArchiveApps';
import {Dialog,DialogTrigger,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {asset,type Evidence} from './data';
import {useDesktopSounds} from './useDesktopSounds';
import {DesktopGuide} from './DesktopGuide';
import {PortfolioLike} from './PortfolioLike';
import {SystemTray} from './SystemTray';
import {ResumeWindow} from './ResumeWindow';
import {MessagingWindow} from './MessagingWindow';

import './system-settings.css';
import {MusicPlayer} from './MusicPlayer';
import {appTitles,type DeskApp} from './DeskApps';
import {ThemeBackground} from './ThemeBackground';
import './desk-instruments.css';

import './field-book.css';
import './desktop.css';
import './windows.css';
import './terminal.css';
import './learning-apps.css';
import './phone.css';

const AboutJournal=dynamic(loadApp.about,{loading:()=> <CatLoader label="Opening journal"/>});
const Attacks=dynamic(loadApp.attacks,{loading:()=> <CatLoader label="Opening Attacks"/>});
const PromptChallenge=dynamic(loadApp.model,{loading:()=> <CatLoader label="Opening Prompt Vault"/>});
const ThreatMap=dynamic(loadApp.map,{
  ssr:false,loading:()=> <CatLoader label="Loading threat map"/>
});
const TraceBrowser=dynamic(loadApp.browser,{ssr:false});
const SystemSettings=dynamic(loadApp.settings,{ssr:false});
const MessageCipher=dynamic(loadApp.cipher,{ssr:false});

const folders=[['about','About Me'],['certifications','Certificates'],['ctfs','CTF Logbook'],['projects','Projects'],['internships','Internships'],['contact','Messages']] as const;
const shortcuts=[
  ['about','About Me'],['contact','Messages'],['projects','Projects'],['web','Search'],
  ['certifications','Certificates'],['ctfs','CTFs'],['internships','Internships'],
  ['cipher','Cipher Lab'],['map','Threat Map'],['attacks','Attacks'],['model','Prompt Vault'],['terminal','Terminal'],
] as const;
const utilities=[['settings','Settings']] as const;
const apps=[...shortcuts,...utilities,['resume','Résumé']] as const;
type App=typeof apps[number][0];

type LauncherProps={launch:(id:App)=>void;minimized:App[]};
function Shortcuts({launch,minimized}:LauncherProps){
  return <nav className="desktop-shortcuts" aria-label="Applications">
    {shortcuts.map(([id,title],i)=><button key={id} data-opening-sound data-launch={id} data-minimized={minimized.includes(id)}
        style={{animationDelay:(i%2)*.025+Math.floor(i/2)*.03+'s'}} onClick={()=>launch(id)}>
      <span className="shortcut-art"><InkIcon name={id}/></span>
      <span className="rooftop">{title}</span>
    </button>)}
  </nav>;
}

function Desktop({launch,minimized,children}:LauncherProps&{children:React.ReactNode}){
  return <main id="main" className="book-desktop" tabIndex={-1}>
    <div className="desk-launcher">
      <Shortcuts launch={launch} minimized={minimized}/>
      <div className="desk-copy">
        <p className="desk-byline">Hi, I’m</p>
        <h1><span>Husnain</span> <span>Fiaz</span></h1>
        <p className="bio-copy">A BSCS undergraduate focused on web security and red teaming.</p>
        <div className="desk-links">
          <button type="button" data-launch="resume" data-minimized={minimized.includes('resume')} onClick={()=>launch('resume')}><FaFilePdf color="var(--link-icon,#b83823)"/> Résumé</button>
          <a href="https://github.com/thehusnain" target="_blank" rel="noreferrer"><FaGithub color="var(--link-icon,#161b22)"/> GitHub</a>
          <a href="https://www.linkedin.com/in/thehusnainfiaz/" target="_blank" rel="noreferrer"><FaLinkedin color="var(--link-icon,#0a66c2)"/> LinkedIn</a>
        </div>
      </div>
    </div>
    {children}
  </main>;
}
function RapidClickNotice(){
  const [kind,setKind]=useState<'clicks'|'taps'|null>(null);
  useEffect(()=>{
    let presses:number[]=[];
    let timer:number|undefined;
    function countPress(event:PointerEvent){
      if(!event.isPrimary||event.button!==0||timer!==undefined)return;
      if(!(event.target instanceof Element)||!event.target.closest('.book-desktop')||
        event.target.closest('a,button,input,textarea,select,[contenteditable]'))return;
      presses=presses.filter(t=>event.timeStamp-t<800);
      presses.push(event.timeStamp);
      if(presses.length<4)return;
      presses=[];
      setKind(event.pointerType==='touch'?'taps':'clicks');
      timer=window.setTimeout(()=>{setKind(null);timer=undefined;},3100);
    }
    window.addEventListener('pointerdown',countPress);
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener('pointerdown',countPress);
    };
  },[]);
  return <div role="status" aria-atomic="true" className="rapid-notice">
    {kind&&<div className="rapid-banner">
      <MousePointerClick aria-hidden="true"/>
      <strong>4 {kind} in under a second!</strong>
      <span aria-hidden="true">now</span>
      <p>{kind==='taps'?'Give those speedy fingers a break.':'Your mouse has a family too!'}</p>
    </div>}
  </div>;
}

function ScreenshotNotice(){
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    let timer:number;
    function onShortcut(event:KeyboardEvent){
      // Some keyboards only deliver Print Screen on release. Never intercept the OS shortcut.
      const print=event.key==='PrintScreen'||event.code==='PrintScreen';
      const combo=event.type==='keydown'&&event.metaKey&&event.shiftKey&&
        ['Digit3','Digit4','Digit5','KeyS'].includes(event.code);
      if(event.repeat||(!print&&!combo))return;
      clearTimeout(timer);
      setVisible(true);
      timer=window.setTimeout(()=>setVisible(false),2800);
    }
    window.addEventListener('keydown',onShortcut);
    window.addEventListener('keyup',onShortcut);
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener('keydown',onShortcut);
      window.removeEventListener('keyup',onShortcut);
    };
  },[]);
  return <div role="status" className="screenshot-notice">
    {visible&&<><Camera size={18} aria-hidden="true"/>Screenshot shortcut detected</>}
  </div>;
}

export function Portfolio(){
  const [evidence,setEvidence]=useState<Evidence|null>(null),[zoom,setZoom]=useState(false);
  const [collection,setCollection]=useState<Evidence[]>([]);
  const index=evidence?collection.indexOf(evidence):-1;
  function step(delta:number){
    const next=collection[index+delta];
    if(next){setZoom(false);setEvidence(next)}
  }
  const [entered,setEntered]=useState(false);
  const wallpaper=useDesktopWallpaper();
  const darkWallpaper=wallpaper.id==='orbit';
  useEffect(()=>{
    if(entered)return;
    function ready(){setEntered(true)}
    window.addEventListener('portfolio:splash-complete',ready);
    if(document.documentElement.dataset.splashComplete)ready();
    return ()=>window.removeEventListener('portfolio:splash-complete',ready);
  },[entered]);
  const [drawer,setDrawer]=useState(false);
  useEffect(()=>{
    if(!drawer)return;
    const trigger=document.querySelector('.apps-trigger')!;
    const observer=new ResizeObserver(()=>{
      if(!trigger.getClientRects().length)setDrawer(false);
    });
    observer.observe(trigger);
    return ()=>observer.disconnect();
  },[drawer]);
  const [current,setCurrent]=useState<App|null>(null);
  const [minimized,setMinimized]=useState<App[]>([]);
  const savedVolume=Number(useDeskPreference('hf-volume','0.7'));
  const volume=Number.isFinite(savedVolume)?Math.max(0,Math.min(1,savedVolume)):.7;
  const {startGreeting,playMessageSent,onClickCapture,onInputCapture,onKeyDownCapture}=useDesktopSounds(volume);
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
      setDrawer(false);setEvidence(null);setCurrent(app);setMinimized(list=>list.filter(id=>id!==app));
    };
    read();window.addEventListener('popstate',read);window.addEventListener('hashchange',read);
    return()=>{window.removeEventListener('popstate',read);window.removeEventListener('hashchange',read)};
  },[entered]);
  function launch(id:App){
    setDrawer(false);
    setMinimized(list=>list.filter(item=>item!==id));
    setCurrent(id);
    if(folders.some(([key])=>key===id)&&location.hash!=='#'+id)history.pushState(null,'','#'+id);
  }
  function finish(id:App,minimize:boolean){
    if(minimize)setMinimized(list=>[...list,id]);
    setCurrent(null);history.replaceState(null,'',location.pathname+location.search);
  }
  return <div className="pixel-site book-site" data-dark-wallpaper={darkWallpaper||undefined} onClickCapture={onClickCapture} onInputCapture={onInputCapture} onKeyDownCapture={onKeyDownCapture}>
    <a className="skip-link" href="#main">Skip to portfolio</a>
    <ThemeBackground wallpaper={wallpaper}/>
    <DesktopCat entered={entered} current={drawer?'drawer':current}/>
    {entered&&!current&&!drawer&&<RapidClickNotice/>}
    {entered&&<ScreenshotNotice/>}
    <div className="desk-status" role="group" aria-label="Desktop status">
      <SystemTray volume={volume} onVolume={adjustVolume}/>
      <PortfolioLike blocked={drawer||Boolean(current)}/>
    </div>
    <Desktop launch={launch} minimized={minimized}>
      <footer className="desk-toolbar" aria-label="Desktop controls">
        <nav aria-label="Utilities" className="utilities">
          <Dialog open={drawer} onOpenChange={setDrawer}>
            <DialogTrigger asChild>
              <button type="button" className="apps-trigger" aria-label="All apps">
                <Grip aria-hidden="true" strokeWidth={3}/> Apps
              </button>
            </DialogTrigger>
            <DialogContent className="phone-drawer" onCloseAutoFocus={event=>{if(current)event.preventDefault()}}>
              <DialogTitle>All apps</DialogTitle>
              <DialogDescription className="sr-only">Choose an app to open it.</DialogDescription>
              <Shortcuts launch={launch} minimized={minimized}/>
            </DialogContent>
          </Dialog>
          {utilities.map(([id,title])=><button key={id} data-launch={id} aria-label={title} title={title}
              data-opening-sound data-minimized={minimized.includes(id)} onClick={()=>launch(id)}><InkIcon name={id}/></button>)}
          <DesktopGuide visit={launch}/>
          <MusicPlayer volume={volume}/>
        </nav>
      </footer>
    </Desktop>
    {apps.map(([id,title])=>{
      if(current!==id&&!minimized.includes(id))return null;
      const label=folders.find(([key])=>key===id)?.[1]??appTitles[id as DeskApp]??title;
      const style={
        attacks:'archive-window lesson-window',model:'archive-window lesson-window',
        resume:'resume-window',map:'archive-window map-window',terminal:'archive-window terminal-window',
        about:'journal-dialog',projects:'archive-window',certifications:'archive-window',ctfs:'archive-window',
        internships:'archive-window',contact:'im-window',
        web:'book-window utility-window trace-window',
        settings:'book-window utility-window settings-window',cipher:'book-window utility-window cipher-window',
      }[id];
      return <Activity mode={current===id?'visible':'hidden'} key={id}>
        <DesktopWindow app={id} title={<>{id==='terminal'?<FcLinux/>:id==='resume'?<FaFilePdf/>:<InkIcon name={id}/>}{label}</>} className={style} finish={minimize=>finish(id,minimize)}>
          {id==='attacks'&&<Attacks/>}
          {id==='model'&&<PromptChallenge/>}
          {id==='resume'&&<ResumeWindow/>}
          {id==='map'&&<ThreatMap/>}
          {id==='terminal'&&<Terminal visit={launch}/>}
          {id==='cipher'&&<MessageCipher/>}
          {id==='web'&&<TraceBrowser volume={volume} visit={launch}/>}
          {id==='settings'&&<SystemSettings wallpaper={wallpaper} onWallpaper={saveWallpaper}/>}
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
              <a href={asset(evidence.original??evidence.image)} target="_blank" rel="noreferrer">{evidence.collegeForm?'Open blank original':'Open original'} <ArrowUpRight/></a>
            </div>
            <div key={evidence.image} className="document-image" data-zoom={zoom} tabIndex={zoom?0:undefined}>
              <EvidencePreview record={evidence}/>
            </div>
          </>}
          {evidence.description&&<p>{evidence.description}</p>}
        </>}
      </DialogContent>
    </Dialog>
  </div>;
}
