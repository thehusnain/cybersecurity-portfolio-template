'use client';
import {useRef} from 'react';

export type DeskApp='cipher'|'web'|'settings';
export const appTitles:Record<DeskApp,string>={cipher:'Cipher Lab',web:'Portfolio Search',settings:'Settings'};
export function DeskTitle({children}:{children:React.ReactNode}){
  const drag=useRef<{x:number;y:number;left:number;top:number}|null>(null);
  return <span className="desk-drag" onPointerDown={e=>{
    if(!e.isPrimary||e.button!==0)return;
    const win=e.currentTarget.closest<HTMLElement>('[role=dialog]');if(!win||win.dataset.max==="true"||getComputedStyle(win).getPropertyValue("--phone"))return;
    const r=win.getBoundingClientRect();drag.current={x:e.clientX,y:e.clientY,left:r.left+r.width/2,top:r.top+r.height/2};e.currentTarget.setPointerCapture(e.pointerId);
  }} onPointerMove={e=>{
    const p=drag.current,win=e.currentTarget.closest<HTMLElement>('[role=dialog]');if(!p||!win)return;
    const r=win.getBoundingClientRect();win.style.left=Math.max(r.width/2,Math.min(innerWidth-r.width/2,p.left+e.clientX-p.x))+'px';
    win.style.top=Math.max(r.height/2,Math.min(innerHeight-r.height/2,p.top+e.clientY-p.y))+'px';
  }} onLostPointerCapture={()=>{drag.current=null}}>{children}</span>;
}

