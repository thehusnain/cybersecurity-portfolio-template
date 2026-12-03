'use client';
import {useEffect,useRef,useState} from 'react';
import {projects,ctfs,certificates} from './data';

export type DeskApp='paint'|'web'|'resume'|'settings'|'music';
export const appTitles:Record<DeskApp,string>={paint:'Paint',web:'WonderWeb',resume:'Résumé',settings:'Settings',music:'Music'};
export function WonderWeb({visit}:{visit:(page:'honors'|'certifications'|'projects'|'ctfs')=>void}){
  const [query,setQuery]=useState('');
  const pages=[{title:'Honors',text:'Awards and competition placements',id:'honors' as const},{title:'Certificate album',text:certificates.map(c=>c.title).join(' · '),id:'certifications' as const},{title:'Projects',text:projects.map(p=>p.title).join(' · '),id:'projects' as const},{title:'CTF log',text:ctfs.map(c=>c.title).join(' · '),id:'ctfs' as const}];
  const hits=pages.filter(p=>(p.title+' '+p.text).toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="mini-web"><h2>WonderWeb</h2><input type="search" aria-label="Search Husnain’s archive" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search Husnain’s archive"/><div>{hits.map(p=><button data-opening-sound key={p.id} onClick={()=>visit(p.id)}>{p.title} ↗</button>)}</div>{!hits.length&&<p>No pages match “{query}”.</p>}</div>
}
export function DiscPlayer({audio}:{audio:HTMLAudioElement|null}){
  const [playing,setPlaying]=useState(false);
  const mount=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!audio||!mount.current)return;
    mount.current.appendChild(audio);
    const sync=()=>setPlaying(!audio.paused);
    sync();audio.addEventListener('play',sync);audio.addEventListener('pause',sync);
    return()=>{audio.removeEventListener('play',sync);audio.removeEventListener('pause',sync);audio.remove()};
  },[audio]);
  return <div className="disc-player"><div className={'vinyl'+(playing?' spinning':'')} aria-hidden="true"/><div><h2>Desk chimes</h2><p>Original instrumental · 0:24</p><div ref={mount}/></div></div>
}
export function DeskTitle({children}:{children:React.ReactNode}){
  const drag=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  return <span className="desk-drag" onPointerDown={e=>{
    if(e.pointerType!=='mouse'||e.button!==0)return;
    const win=e.currentTarget.closest<HTMLElement>('[role=dialog]');if(!win)return;
    const r=win.getBoundingClientRect();drag.current={x:e.clientX,y:e.clientY,left:r.left+r.width/2,top:r.top+r.height/2};e.currentTarget.setPointerCapture(e.pointerId);
  }} onPointerMove={e=>{
    const p=drag.current,win=e.currentTarget.closest<HTMLElement>('[role=dialog]');if(!p||!win)return;
    const r=win.getBoundingClientRect();win.style.left=Math.max(r.width/2,Math.min(innerWidth-r.width/2,p.left+e.clientX-p.x))+'px';
    win.style.top=Math.max(r.height/2,Math.min(innerHeight-r.height/2,p.top+e.clientY-p.y))+'px';
  }} onLostPointerCapture={()=>{drag.current=null}}>{children}</span>;
}

