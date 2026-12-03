'use client';
import {useState} from 'react';
import {setSpiderEnabled,useSpiderEnabled} from './WebSpider';
import {certificates,ctfs,projects} from './data';

const papers=[
  ['cream','Lilac Drift'],['amber','Amber Signals'],['lilac','Rose Cipher'],
  ['sage','Mint Circuit'],['cloud','Cloud Frequency'],
] as const;
type Paper=typeof papers[number][0];
function currentPaper():Paper{
  return papers.find(([id])=>id===document.documentElement.dataset.deskPaper)?.[0]??'cream';
}

export function SystemSettings(){
  const [section,setSection]=useState<'Personalize'|'Spider'|'About OS'>('Personalize');
  const spiderEnabled=useSpiderEnabled();
  const [selected,setSelected]=useState<Paper>(currentPaper);
  const [feedback,setFeedback]=useState('');
  function save(){
    document.documentElement.dataset.deskPaper=selected;
    try{localStorage.setItem('sheriff-desk-paper',selected);setFeedback('Wallpaper saved.')}
    catch{setFeedback('Applied for this visit.')}
  }
  return <div className="sys-settings">
    <nav aria-label="Settings sections">{(['Personalize','Spider','About OS'] as const).map(name=><button data-opening-sound key={name} aria-pressed={section===name} onClick={()=>setSection(name)}>{name}</button>)}</nav>
    {section==='Personalize'?<section className="sys-personalize" aria-label="Personalize">
      <h2>Desktop appearance</h2><p>Choose a wallpaper for your desktop.</p>
      <div className="paper-choices" role="group" aria-label="Wallpapers">
        {papers.map(([id,name])=><button key={id} aria-pressed={selected===id} onClick={()=>{setSelected(id);setFeedback('')}}><span className="paper-sample" style={{backgroundImage:'url(/assets/desktop/wallpapers/'+id+'.png)'}}/><span>{name}</span>{selected===id&&<b aria-hidden="true">✓</b>}</button>)}
      </div><footer><output aria-live="polite">{feedback}</output><button onClick={save}>Save</button></footer>
    </section>:section==='Spider'?<section className="sys-spider" aria-label="Spider settings">
      <h2>Spider companion</h2>
      <div className="sys-spider-control"><label htmlFor="spider-companion">Show the spider</label>
        <button id="spider-companion" role="switch" aria-label="Show the spider" aria-checked={spiderEnabled} onClick={()=>setSpiderEnabled(!spiderEnabled)}><i aria-hidden="true"/>{spiderEnabled?'On':'Off'}</button>
      </div>
      <p>Lead the fly between neighboring brass eyelets to spin silk along the desktop edges. Click an empty spot to hear the spider pounce, or double-tap on a touchscreen.</p>
      <button className="sys-clear-web" disabled={!spiderEnabled} onClick={()=>window.dispatchEvent(new Event('portfolio:clear-web'))}>Clear the web</button>
    </section>:<section className="sys-about" aria-label="About OS">
      <header><span className="os-shield" aria-hidden="true"/><div><h2>Husnain OS</h2><p>Field Notes Edition · v1.0</p><small>Operator: Husnain</small></div></header>
      <dl>{[
        ['Evidence locker','Original documents filed in the album',certificates.length+' certificates'],
        ['Capture log','Competitions recorded in the field book',ctfs.length+' CTF entries'],
        ['Workbench','Tools and builds in the project drawer',projects.length+' projects'],
        ['Crew','Capture-the-flag team','Fsociety PK'],
      ].map(([label,hint,value])=><div key={label}><dt>{label}<small>{hint}</small></dt><dd>{value}</dd></div>)}</dl>
    </section>}
  </div>
}
