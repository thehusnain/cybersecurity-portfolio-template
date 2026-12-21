'use client';
import {useEffect,useState} from 'react';
import {CatReaction} from './CatReaction';

export function RapidClickCat(){
  const [edge,setEdge]=useState<'top'|'bottom'|null>(null);
  useEffect(()=>{
    let taps:number[]=[];
    let timer=0;
    let lastSend:{x:number;y:number;time:number}|undefined;
    function count(event:PointerEvent){
      if(timer||event.button!==0||!(event.target instanceof Element))return;
      if(event.target.closest('input,textarea,[contenteditable=true]'))return;
      taps=taps.filter(time=>event.timeStamp-time<800);
      taps.push(event.timeStamp);
      const send=event.target.closest('.im-compose-box button');
      const repeatSend=lastSend&&event.timeStamp-lastSend.time<650&&
        Math.hypot(lastSend.x-event.clientX,lastSend.y-event.clientY)<24;
      lastSend=send?{x:event.clientX,y:event.clientY,time:event.timeStamp}:undefined;
      if(taps.length<4&&!repeatSend)return;
      taps=[];
      setEdge(event.clientY>window.innerHeight/2?'top':'bottom');
      timer=window.setTimeout(()=>{setEdge(null);timer=0},2800);
    }
    document.addEventListener('pointerdown',count,true);
    return ()=>{document.removeEventListener('pointerdown',count,true);clearTimeout(timer)};
  },[]);
  return edge&&<aside className="rapid-click-cat" data-edge={edge} role="status">
    <CatReaction cat="fight"/><span>Easy there! That mouse has a family.</span>
  </aside>;
}
