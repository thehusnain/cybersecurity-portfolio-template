'use client';
import {useRef,useState} from 'react';
const inks=['#423747','#ae79a2','#de8b85','#ce9e52','#749787','#8b91b9'];
export function PixelNotepad(){
  const canvas=useRef<HTMLCanvasElement>(null),previous=useRef<[number,number]|null>(null);
  const history=useRef<ImageData[]>([]);
  const [ink,setInk]=useState(inks[0]),[undo,setUndo]=useState(false);
  const save=()=>{const ctx=canvas.current?.getContext('2d');if(ctx){history.current.push(ctx.getImageData(0,0,120,74));if(history.current.length>20)history.current.shift();setUndo(true)}};
  function draw(e:React.PointerEvent<HTMLCanvasElement>){
    const el=e.currentTarget,ctx=el.getContext('2d');if(!ctx)return;
    const rect=el.getBoundingClientRect(),x=Math.floor((e.clientX-rect.left)*120/rect.width),y=Math.floor((e.clientY-rect.top)*74/rect.height);
    const [ax,ay]=previous.current??[x,y],steps=Math.max(1,Math.abs(ax-x),Math.abs(ay-y));
    ctx.fillStyle=ink;
    for(let t=0;t<=steps;t++)ctx.fillRect(Math.round(ax+(x-ax)*t/steps),Math.round(ay+(y-ay)*t/steps),2,2);
    previous.current=[x,y];
  }
  return <div className="pixel-pad"><canvas width="120" height="74" ref={canvas} aria-label="Freehand pixel sketch area" onPointerDown={e=>{save();previous.current=null;e.currentTarget.setPointerCapture(e.pointerId);draw(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))draw(e)}} onPointerUp={()=>{previous.current=null}}/>
  <div className="pad-tools">{inks.map((c,i)=><button key={c} aria-label={'Use '+['charcoal','lavender','coral','ochre','sage','blue'][i]} aria-pressed={ink===c} style={{background:c}} onClick={()=>setInk(c)}/>)}<button disabled={!undo} onClick={()=>{const last=history.current.pop();if(last)canvas.current?.getContext('2d')?.putImageData(last,0,0);setUndo(history.current.length>0)}}>Undo</button><button onClick={()=>{save();canvas.current?.getContext('2d')?.clearRect(0,0,120,74)}}>Clear</button></div></div>;
}

