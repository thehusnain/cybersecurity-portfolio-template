'use client';

import {useEffect,useRef} from 'react';
import type {Season} from './seasonal-types';

type Ledge={x:number;y:number;width:number;height:number;surface:Float32Array;drift:Float32Array};
const ledgeSelector='.shortcut-icon,.desktop-shortcuts .rooftop,.desktop-dock .desktop-glyph,.desktop-dock .dock-icon>span:last-child,.desktop-dock .music-caption,.desk-toolbar .tray-art .desktop-glyph,.desk-toolbar .tray-label,.desk-toolbar .tray-date,.desktop-portrait';

function alignFactor(token:string|undefined,negative:string,positive:string){
  if(!token||token==='center')return .5;
  if(token===negative)return 0;
  if(token===positive)return 1;
  const pct=parseFloat(token);
  return Number.isFinite(pct)?pct/100:.5;
}

// Sample the first painted pixel in each narrow strip so snow follows the
// silhouette of lettering, transparent icons, and the portrait hair/shoulders.
function surfaceProfile(el:Element,width:number,height:number){
  const mask=document.createElement('canvas');
  mask.width=Math.ceil(width);mask.height=Math.ceil(height);
  const pen=mask.getContext('2d',{willReadFrequently:true});
  if(!pen)return null;
  if(el instanceof HTMLImageElement){
    if(!el.complete||!el.naturalWidth)return null;
    const scale=Math.min(width/el.naturalWidth,height/el.naturalHeight);
    const w=el.naturalWidth*scale,h=el.naturalHeight*scale;
    const pos=getComputedStyle(el).objectPosition.trim().split(/\s+/);
    const ox=alignFactor(pos[0],'left','right');
    const oy=alignFactor(pos[1],'top','bottom');
    pen.drawImage(el,(width-w)*ox,(height-h)*oy,w,h);
  }else{
    const style=getComputedStyle(el);
    pen.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    pen.textBaseline='alphabetic';
    pen.textAlign='center';
    const text=el.textContent??'';
    const metrics=pen.measureText(text);
    const baseline=(height+metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2;
    pen.fillText(text,width/2,baseline,width);
  }
  const pixels=pen.getImageData(0,0,mask.width,mask.height).data;
  return Float32Array.from({length:mask.width},(_,bin)=>{
    const x=bin;
    for(let y=0;y<mask.height;y++)if(pixels[(y*mask.width+x)*4+3]>75)return y;
    return Infinity;
  });
}

export function WinterSnowWorkerLayer({season,className=''}:{season:Season;className?:string}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current;
    const ctx=canvas?.getContext('2d');
    if(!canvas||!ctx||season!=='winter')return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let width=0,height=0,frame=0,last=0,elapsed=0;
    const ledges=new Map<Element,Ledge>();
    function measure(){
      const bounds=canvas!.getBoundingClientRect();
      width=bounds.width;height=bounds.height;
      const ratio=Math.min(devicePixelRatio,2);
      if(canvas!.width!==Math.round(width*ratio))canvas!.width=Math.round(width*ratio);
      if(canvas!.height!==Math.round(height*ratio))canvas!.height=Math.round(height*ratio);
      ctx!.setTransform(ratio,0,0,ratio,0,0);
      const targets=document.querySelectorAll(ledgeSelector);
      const visible=new Set<Element>();
      for(const el of targets){
        const box=el.getBoundingClientRect();
        if(!box.width||box.bottom<bounds.top||box.top>bounds.bottom)continue;
        visible.add(el);
        const old=ledges.get(el);
        let ledge=old;
        if(!ledge||Math.abs(ledge.width-box.width)>.5||Math.abs(ledge.height-box.height)>.5){
          const surface=surfaceProfile(el,box.width,box.height);
          if(!surface)continue;
          ledge={x:0,y:0,width:box.width,height:box.height,surface,drift:new Float32Array(surface.length)};
          ledges.set(el,ledge);
        }
        ledge.x=box.left-bounds.left;
        ledge.y=box.top-bounds.top;
      }
      for(const el of ledges.keys())if(!visible.has(el))ledges.delete(el);
    }
    measure();
    const settledTimer=window.setTimeout(measure,750);
    const flakes=Array.from({length:Math.min(260,Math.max(90,Math.round(width*height/3400)))},()=>{
      const depth=Math.random();
      return {x:Math.random()*width,y:Math.random()*height,r:.75+depth*1.75,speed:26+depth*48,phase:Math.random()*6.28};
    });
    function recycle(flake:typeof flakes[number]){
      const list=Array.from(ledges.values());
      if(list.length&&Math.random()<.42){
        const pick=list[Math.floor(Math.random()*list.length)];
        flake.x=pick.x-10+Math.random()*(pick.width+20);
      }else{
        flake.x=Math.random()*width;
      }
      flake.y=-4-Math.random()*16;
    }
    function draw(time:number){
      const dt=last?Math.min(.05,(time-last)/1000):0;
      last=time;elapsed+=dt;
      ctx!.clearRect(0,0,width,height);
      const wind=6+10*Math.sin(elapsed*.32);
      for(const flake of flakes){
        const prev=flake.y;
        flake.x+=(wind+12*Math.sin(elapsed*1.2+flake.phase))*dt;
        flake.y+=flake.speed*dt;
        if(flake.x>width+3)flake.x=-3;
        if(flake.x<-3)flake.x=width+3;
        for(const ledge of ledges.values()){
          const offset=flake.x-ledge.x;
          if(offset<0||offset>=ledge.width)continue;
          const bin=Math.floor(offset);
          const surfaceY=ledge.surface[bin];
          if(!Number.isFinite(surfaceY))continue;
          const surface=ledge.y+surfaceY-ledge.drift[bin];
          if(prev<=surface+2&&flake.y>=surface){
            // Wind packs a flake across gentle ridges; steep vertical edges shed snow.
            const radius=3+Math.ceil(flake.r*1.9);
            const cap=ledge.width>140?5.6:4.6;
            for(let j=Math.max(0,bin-radius);j<=Math.min(ledge.drift.length-1,bin+radius);j++){
              if(!Number.isFinite(ledge.surface[j])||Math.abs(ledge.surface[j]-surfaceY)>4.5)continue;
              const weight=Math.cos((j-bin)/radius*Math.PI/2);
              ledge.drift[j]=Math.min(cap,ledge.drift[j]+(.78+flake.r*.65)*weight);
            }
            recycle(flake);break;
          }
        }
        if(flake.y>height+4)recycle(flake);
        ctx!.fillStyle=`rgba(245,250,255,${.4+flake.r*.26})`;
        ctx!.beginPath();ctx!.arc(flake.x,flake.y,flake.r,0,2*Math.PI);ctx!.fill();
      }
      for(const ledge of ledges.values()){
        for(let i=0;i<ledge.drift.length;i++){
          // Slow thaw keeps settled ridges soft and lets sheltered pockets build visibly.
          const depth=Math.max(0,ledge.drift[i]-dt*.004);
          ledge.drift[i]=depth;
          if(depth<.1)continue;
          const x=ledge.x+i,y=ledge.y+ledge.surface[i]+1;
          ctx!.fillStyle=`rgba(164,202,226,${Math.min(.88,depth*.55)})`;
          ctx!.fillRect(x,y-depth,1,depth+1.2);
          ctx!.fillStyle=`rgba(252,254,255,${Math.min(.98,depth*.85)})`;
          ctx!.fillRect(x,y-depth,1,Math.min(depth,2.2));
        }
      }
      frame=requestAnimationFrame(draw);
    }
    function sync(){
      cancelAnimationFrame(frame);last=0;
      ctx!.clearRect(0,0,width,height);
      if(!motion.matches&&!document.hidden)frame=requestAnimationFrame(draw);
    }
    const observer=new ResizeObserver(measure);
    observer.observe(canvas);
    const main=document.querySelector('.book-desktop');
    const observerText=new MutationObserver(measure);
    if(main)observerText.observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    document.addEventListener('load',measure,true);
    document.addEventListener('animationend',measure,true);
    window.addEventListener('scroll',measure,{passive:true});
    motion.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    sync();
    return ()=>{
      window.clearTimeout(settledTimer);
      cancelAnimationFrame(frame);observer.disconnect();observerText.disconnect();
      document.removeEventListener('load',measure,true);
      document.removeEventListener('animationend',measure,true);
      window.removeEventListener('scroll',measure);motion.removeEventListener('change',sync);
      document.removeEventListener('visibilitychange',sync);
    };
  },[season]);
  return <div className={`winter-snow-layer ${className}`} aria-hidden="true"><canvas ref={ref}/></div>;
}
