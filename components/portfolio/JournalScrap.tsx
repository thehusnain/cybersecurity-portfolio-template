'use client';
import {useRef,type ReactNode,type PointerEvent} from 'react';

type Grip={pointer:number;x:number;y:number;left:number;right:number;top:number;bottom:number};
const limit=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));

/** Keep the paper's place in the spread while the reader lifts it. */
export function JournalScrap({label,className,children}:{label:string;className:string;children:ReactNode}){
  const paper=useRef<HTMLDivElement>(null);
  const grip=useRef<Grip|null>(null);
  function place(x:number,y:number){
    const el=paper.current!;
    el.style.setProperty('--slip-x',x+'px');
    el.style.setProperty('--slip-y',y+'px');
    el.style.setProperty('--slip-angle',limit(x*.08,-12,12)+'deg');
  }
  function release(){
    grip.current=null;
    paper.current?.removeAttribute('data-lifted');
    place(0,0);
  }
  function start(e:PointerEvent<HTMLButtonElement>){
    if(!e.isPrimary||e.button!==0)return;
    const el=paper.current!,page=el.closest('.journal-clip')!.getBoundingClientRect();
    const rect=el.getBoundingClientRect();
    grip.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,left:page.left-rect.left,right:page.right-rect.right,top:page.top-rect.top,bottom:page.bottom-rect.bottom};
    e.currentTarget.setPointerCapture(e.pointerId);
    el.dataset.lifted='true';
  }
  return <div ref={paper} className={'journal-scrap '+className}>
    {children}
    <button type="button" className="scrap-handle" aria-label={'Lift '+label} title={'Drag '+label+'; release to return'}
      onPointerDown={start}
      onPointerMove={e=>{const g=grip.current;if(g?.pointer===e.pointerId)place(limit(e.clientX-g.x,g.left,g.right),limit(e.clientY-g.y,g.top,g.bottom))}}
      onLostPointerCapture={release} onPointerCancel={release}
      onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();paper.current!.dataset.lifted='true';place(0,-6)}}}
      onKeyUp={e=>{if(e.key===' '||e.key==='Enter')release()}} onBlur={release}/>
  </div>;
}
