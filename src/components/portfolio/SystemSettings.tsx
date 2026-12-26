'use client';
import type {Season} from './seasonal-types';
import {InkIcon} from './Drawings';
import {useState} from 'react';
import {setSpiderEnabled,useSpiderEnabled} from './WebSpider';
import {certificates,ctfs,deferredPlacementCertificateTitles} from './data';
import {WallpaperArt} from './WallpaperArt';
import {desktopWallpapers,type DesktopWallpaper} from './desktop-wallpapers';
import {musicTracks} from './MusicTracks';
import {browserCountPreference} from './visit-count';
import {saveDeskPreference,useDeskPreference} from './desk-preferences';
import {usePortfolioContent} from './PortfolioContent';
export function SystemSettings({season,wallpaper,onWallpaper}:{season:Season|null;wallpaper:DesktopWallpaper;onWallpaper:(value:DesktopWallpaper)=>void}){
  const {projects}=usePortfolioContent();
  const browserCount=useDeskPreference(browserCountPreference,'off')==='on';
  const [section,setSection]=useState<'Personalize'|'Companions'|'About OS'>('Personalize');
  const catEnabled=useDeskPreference('hf-cat','on')==='on';
  const spiderEnabled=useSpiderEnabled();
  return <div className="sys-settings">
    <nav aria-label="Settings sections">{(['Personalize','Companions','About OS'] as const).map(name=><button data-opening-sound key={name} aria-pressed={section===name} onClick={()=>setSection(name)}>{name}</button>)}</nav>
    {section==='Personalize'?<section className="sys-personalize" aria-label="Personalize">
      <h2>Desktop wallpaper</h2><p>{season?'A seasonal scene is active. Pick a wallpaper to leave it.':'Pick a moving wallpaper. Your choice saves automatically.'}</p>
      <div className="paper-choices wallpaper-choices" role="group" aria-label="Desktop wallpapers">
        {desktopWallpapers.map(item=><button type="button" key={item.id} aria-pressed={!season&&wallpaper.id===item.id} onClick={()=>onWallpaper(item)}>
          <WallpaperArt wallpaper={item} preview/>
          <span className="wallpaper-label">{item.label}</span>
          {!season&&wallpaper.id===item.id&&<b aria-hidden="true">✓</b>}
        </button>)}
      </div>
    </section>:section==='Companions'?<section className="sys-spider" aria-label="Desktop companions">
      <h2>Mochi the cat</h2>
      <div className="sys-spider-control"><label htmlFor="cat-companion">Show the cat</label>
        <button id="cat-companion" role="switch" aria-checked={catEnabled} onClick={()=>saveDeskPreference('hf-cat',catEnabled?'off':'on')}><i aria-hidden="true"/>{catEnabled?'On':'Off'}</button>
      </div>
      <p>{catEnabled?'Click Mochi for Follow mode, Milk, and tricks. Rub Mochi back-and-forth to make it purr (tap on touch screens), drag by the scruff, or click Add milk on the bowl. Type meow in Terminal to call Mochi over.':'Mochi is hidden. Turn on “Show the cat” here in Settings → Companions to bring Mochi back.'}</p>
      <br/>
      <h2>Spider companion</h2>
      <div className="sys-spider-control"><label htmlFor="spider-companion">Show the spider</label>
        <button id="spider-companion" role="switch" aria-label="Show the spider" aria-checked={spiderEnabled} onClick={()=>setSpiderEnabled(!spiderEnabled)}><i aria-hidden="true"/>{spiderEnabled?'On':'Off'}</button>
      </div>
      <p>Guide the pointer across the desktop lettering to spin silk. The three newest connections stay pinned as older strands fade. Click an empty spot to hear the spider pounce, or double-tap on a touchscreen.</p>
      <button className="sys-clear-web" disabled={!spiderEnabled} onClick={()=>window.dispatchEvent(new Event('portfolio:clear-web'))}>Clear the web</button>
    </section>:<section className="sys-about" aria-label="About OS">
      <header><InkIcon name="arcade"/><div><h2>Husnain OS</h2><p>Field Notes Edition · v1.0</p><small>Operator: Husnain</small></div></header>
      <dl>{[
        ['Evidence locker','Original documents filed in the album',certificates.filter(c=>!deferredPlacementCertificateTitles.has(c.title)).length+' certificates'],
        ['Capture log','Competitions recorded in the field book',ctfs.length+' CTF entries'],
        ['Workbench','Tools and builds in the project drawer',projects.length+' projects'],
        ['Crew','Capture-the-flag team','Fsociety pk'],
      ].map(([label,hint,value])=><div key={label}><dt>{label}<small>{hint}</small></dt><dd>{value}</dd></div>)}</dl>
      <div className="sys-spider-control">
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
