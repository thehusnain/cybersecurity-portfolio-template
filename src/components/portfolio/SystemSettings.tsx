'use client';
import {InkIcon} from './Drawings';
import {useState} from 'react';
import {Check,Info,Palette,PawPrint,Volume2} from 'lucide-react';
import {certificates,ctfs,deferredPlacementCertificateTitles} from './data';
import {WallpaperArt} from './WallpaperArt';
import {desktopWallpapers,type DesktopWallpaper} from './desktop-wallpapers';
import {musicTracks} from './MusicTracks';
import {browserCountPreference} from './visit-count';
import {saveDeskPreference,useDeskPreference} from './desk-preferences';
import {usePortfolioContent} from './PortfolioContent';
export function SystemSettings({wallpaper,onWallpaper}:{wallpaper:DesktopWallpaper;onWallpaper:(value:DesktopWallpaper)=>void}){
  const {projects}=usePortfolioContent();
  const browserCount=useDeskPreference(browserCountPreference,'off')==='on';
  const [section,setSection]=useState<'Personalize'|'About OS'>('Personalize');
  const catEnabled=useDeskPreference('hf-cat','on')==='on';
  const sounds=useDeskPreference('hf-cat-sounds','on')==='on';
  return <div className="sys-settings">
    <nav aria-label="Settings sections">{(['Personalize','About OS'] as const).map(name=><button data-opening-sound key={name} aria-pressed={section===name} onClick={()=>setSection(name)}>{name==='Personalize'?<Palette size={18}/>:<Info size={18}/>}{name}</button>)}</nav>
    {section==='Personalize'?<section className="sys-personalize" aria-label="Personalize">
      <div className="sys-controls">
        <button id="cat-companion" role="switch" aria-checked={catEnabled} onClick={()=>saveDeskPreference('hf-cat',catEnabled?'off':'on')}>
          <PawPrint aria-hidden="true"/> Show Tommy <i/>
        </button>
        <button role="switch" aria-checked={sounds} disabled={!catEnabled} onClick={()=>saveDeskPreference('hf-cat-sounds',sounds?'off':'on')}>
          <Volume2 aria-hidden="true"/> Cat &amp; bird sounds <i/>
        </button>
      </div>
      <h2>Wallpaper</h2>
      <div className="paper-choices wallpaper-choices" role="group" aria-label="Desktop wallpapers">
        {desktopWallpapers.map(item=><button type="button" key={item.id} aria-pressed={wallpaper.id===item.id} onClick={()=>onWallpaper(item)}>
          <WallpaperArt wallpaper={item} preview/>
          <span className="wallpaper-label">{item.label}</span>
          {wallpaper.id===item.id&&<b aria-hidden="true"><Check size={15} strokeWidth={3}/></b>}
        </button>)}
      </div>
    </section>:<section className="sys-about" aria-label="About OS">
      <header><InkIcon name="terminal"/><div><h2>Husnain OS</h2><p>Field Notes Edition · v1.0</p><small>Operator: Husnain</small></div></header>
      <dl>{[
        ['Evidence locker','Original documents filed in the album',certificates.filter(c=>!deferredPlacementCertificateTitles.has(c.title)).length+' certificates'],
        ['Capture log','Competitions recorded in the field book',ctfs.length+' CTF entries'],
        ['Workbench','Tools and builds in the project drawer',projects.length+' projects'],
        ['Crew','Capture-the-flag team','Fsociety pk'],
      ].map(([label,hint,value])=><div key={label}><dt>{label}<small>{hint}</small></dt><dd>{value}</dd></div>)}</dl>
      <div className="sys-switch">
        <label htmlFor="browser-count">Optional browser statistics</label>
        <button id="browser-count" role="switch" aria-checked={browserCount} aria-describedby="browser-count-info"
          onClick={()=>saveDeskPreference(browserCountPreference,browserCount?'off':'on')}><i aria-hidden="true"/>{browserCount?'On':'Off'}</button>
      </div>
      <p id="browser-count-info">On future visits, allow FingerprintJS to use browser features to count this browser once per day. The site keeps a daily code for seven days. You can turn this off anytime.</p>
      <p>Music by Kevin MacLeod · {musicTracks.map((track,i)=><span key={track.file}>{i>0?', ':''}<a href={'https://incompetech.com/music/royalty-free/index.html?isrc='+track.isrc} target="_blank" rel="noreferrer"><u>{track.title}</u></a></span>)} · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer"><u>CC BY 4.0</u></a>. Audio compressed for playback.</p>
      <p>Pip uses an animated crop of <a href="https://commons.wikimedia.org/wiki/File:European_Robin_2023-10-10.jpg" target="_blank" rel="noreferrer"><u>European Robin</u></a> by Alexis Lours · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer"><u>CC BY 4.0</u></a>. Bark by <a href="https://polyhaven.com/a/bark_brown_02" target="_blank" rel="noreferrer"><u>Rob Tuytel</u></a> · CC0.</p>
      <p>Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer"><u>Open-Meteo</u></a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer"><u>CC BY 4.0</u></a></p>
    </section>}
  </div>
}
