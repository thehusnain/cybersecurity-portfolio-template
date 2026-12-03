'use client';
import {useState} from 'react';
import {setSpiderEnabled,useSpiderEnabled} from './WebSpider';
import {certificates,ctfs} from './data';

import {applyWallpaper,resolveWallpaper,wallpaperKey,wallpapers} from './wallpapers';

import {usePortfolioContent} from './PortfolioContent';
export function SystemSettings(){
  const {projects}=usePortfolioContent();
  const [section,setSection]=useState<'Personalize'|'Spider'|'About OS'>('Personalize');
  const spiderEnabled=useSpiderEnabled();
  const [selected,setSelected]=useState(()=>resolveWallpaper(document.documentElement.dataset.deskPaper));
  const [feedback,setFeedback]=useState('');
  function save(){
    applyWallpaper(selected);
    try{localStorage.setItem(wallpaperKey,selected.id);setFeedback('Wallpaper saved.')}
    catch{setFeedback('Applied for this visit.')}
  }
  return <div className="sys-settings">
    <nav aria-label="Settings sections">{(['Personalize','Spider','About OS'] as const).map(name=><button data-opening-sound key={name} aria-pressed={section===name} onClick={()=>setSection(name)}>{name}</button>)}</nav>
    {section==='Personalize'?<section className="sys-personalize" aria-label="Personalize">
      <h2>Desktop appearance</h2><p>Choose a wallpaper for your desktop.</p>
      <div className="paper-choices" role="group" aria-label="Wallpapers">
        {wallpapers.map(paper=><button key={paper.id} aria-pressed={selected===paper} onClick={()=>{setSelected(paper);setFeedback('')}}><span className="paper-sample" style={{backgroundImage:'url(/assets/desktop/wallpapers/'+paper.id+'.webp)'}}/><span>{paper.name}</span>{selected===paper&&<b aria-hidden="true">✓</b>}</button>)}
      </div><footer><output aria-live="polite">{feedback}</output><button onClick={save}>Save</button></footer>
    </section>:section==='Spider'?<section className="sys-spider" aria-label="Spider settings">
      <h2>Spider companion</h2>
      <div className="sys-spider-control"><label htmlFor="spider-companion">Show the spider</label>
        <button id="spider-companion" role="switch" aria-label="Show the spider" aria-checked={spiderEnabled} onClick={()=>setSpiderEnabled(!spiderEnabled)}><i aria-hidden="true"/>{spiderEnabled?'On':'Off'}</button>
      </div>
      <p>Guide the pointer across the desktop lettering to spin silk. The three newest connections stay pinned as older strands fade. Click an empty spot to hear the spider pounce, or double-tap on a touchscreen.</p>
      <button className="sys-clear-web" disabled={!spiderEnabled} onClick={()=>window.dispatchEvent(new Event('portfolio:clear-web'))}>Clear the web</button>
    </section>:<section className="sys-about" aria-label="About OS">
      <header><span className="os-shield" aria-hidden="true"/><div><h2>Husnain OS</h2><p>Field Notes Edition · v1.0</p><small>Operator: Husnain</small></div></header>
      <dl>{[
        ['Evidence locker','Original documents filed in the album',certificates.length+' certificates'],
        ['Capture log','Competitions recorded in the field book',ctfs.length+' CTF entries'],
        ['Workbench','Tools and builds in the project drawer',projects.length+' projects'],
        ['Crew','Capture-the-flag team','Fsociety pk'],
      ].map(([label,hint,value])=><div key={label}><dt>{label}<small>{hint}</small></dt><dd>{value}</dd></div>)}</dl>
      <p>Firefly Lantern cursor by <a href="https://www.cursors-4u.com/blog/firefly-lantern-cursor-set"><u>Cursors-4U.com</u></a> · <a href="/assets/desktop/firefly-license.txt"><u>CC BY-NC 4.0</u></a>. Adapted for the web.</p>
      <p>Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer"><u>Open-Meteo</u></a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer"><u>CC BY 4.0</u></a></p>
    </section>}
  </div>
}
