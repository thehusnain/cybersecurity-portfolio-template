'use client';

import {useEffect,useRef} from 'react';
import type {Season} from './seasonal-types';

type Ledge={x:number;y:number;width:number;height:number;surface:Float32Array;drift:Float32Array;cap:number};
const ledgeSelector='.desktop-shortcuts .ink-icon,.desktop-shortcuts .rooftop,.computer>svg,.utilities .ink-icon,.effects-test-sample-copy h2';

// Project the actual inline artwork into viewport coordinates, including the
// rotation of the computer and each hanging shortcut. Ignore decorative silk.
function paintIcon(pen:CanvasRenderingContext2D,icon:SVGSVGElement){
  const box=icon.getBoundingClientRect();
  for(const shape of icon.querySelectorAll<SVGGeometryElement>('path,circle,ellipse,rect')){
    const matrix=shape.getScreenCTM();
    if(!matrix)continue;
    const style=getComputedStyle(shape);
    if(style.fill==='none'||style.opacity==='0')continue;
    pen.setTransform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e-box.left,matrix.f-box.top);
    const path=new Path2D(shape.getAttribute('d')??'');
    if(shape instanceof SVGCircleElement)path.arc(shape.cx.baseVal.value,shape.cy.baseVal.value,shape.r.baseVal.value,0,2*Math.PI);
    if(shape instanceof SVGEllipseElement)path.ellipse(shape.cx.baseVal.value,shape.cy.baseVal.value,shape.rx.baseVal.value,shape.ry.baseVal.value,0,0,2*Math.PI);
    if(shape instanceof SVGRectElement)path.roundRect(shape.x.baseVal.value,shape.y.baseVal.value,shape.width.baseVal.value,shape.height.baseVal.value,shape.rx.baseVal.value);
    pen.fill(path);
    if(style.stroke!=='none'){
      pen.lineWidth=parseFloat(style.strokeWidth);
      pen.stroke(path);
    }
  }
}

function surfaceProfile(el:Element,width:number,height:number,text=el.textContent??''){
  const mask=document.createElement('canvas');
  mask.width=Math.ceil(width);mask.height=Math.ceil(height);
  const pen=mask.getContext('2d',{willReadFrequently:true});
  if(!pen)return null;
  if(el instanceof SVGSVGElement){
    paintIcon(pen,el);
  }else{
    const style=getComputedStyle(el);
    pen.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    pen.textBaseline='alphabetic';
    pen.textAlign='center';
    if(style.letterSpacing!=='normal')pen.letterSpacing=style.letterSpacing;
    if(style.textTransform==='uppercase')text=text.toUpperCase();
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

// Use the browser's actual line breaks, including text-wrap: pretty. A single
// silhouette of the paragraph would only catch flakes on its first line.
function copyLedges(el:Element,box:DOMRect){
  const node=el.firstChild;
  if(!(node instanceof Text))return [];
  const lines:{start:number;end:number;top:number}[]=[];
  const range=document.createRange();
  for(const word of node.data.matchAll(/\S+/g)){
    const end=word.index+word[0].length;
    range.setStart(node,word.index);
    range.setEnd(node,end);
    const top=range.getBoundingClientRect().top;
    const line=lines.at(-1);
    if(line&&Math.abs(line.top-top)<1)line.end=end;
    else lines.push({start:word.index,end,top});
  }
  const cap=Math.min(7,parseFloat(getComputedStyle(el).fontSize)*.14);
  return lines.flatMap(({start,end})=>{
    range.setStart(node,start);
    range.setEnd(node,end);
    const rect=range.getBoundingClientRect();
    if(!rect.width||!rect.height)return [];
    const surface=surfaceProfile(el,rect.width,rect.height,range.toString());
    if(!surface)return [];
    const drift=new Float32Array(surface.length);
    for(let i=1;i<surface.length-1;i++){
      if(Number.isFinite(surface[i])&&Math.abs(surface[i-1]-surface[i+1])<3){
        drift[i]=cap*(.49+.18*Math.sin(i*.17+start)+.09*Math.cos(i*.42));
      }
    }
    const dx=rect.left-box.left,dy=rect.top-box.top;
    return [{dx,dy,x:0,y:0,width:rect.width,height:rect.height,surface,drift,cap}];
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
    const artwork=new Map<Element,Ledge>();
    const copy=new Map<Element,{width:number;height:number;lines:ReturnType<typeof copyLedges>}>();
    const ledges:Ledge[]=[];
    function measure(){
      const bounds=canvas!.getBoundingClientRect();
      width=bounds.width;height=bounds.height;
      const ratio=Math.min(devicePixelRatio,2);
      if(canvas!.width!==Math.round(width*ratio))canvas!.width=Math.round(width*ratio);
      if(canvas!.height!==Math.round(height*ratio))canvas!.height=Math.round(height*ratio);
      ctx!.setTransform(ratio,0,0,ratio,0,0);
      ledges.length=0;
      const targets=document.querySelectorAll(ledgeSelector);
      const visible=new Set<Element>();
      for(const el of targets){
        const box=el.getBoundingClientRect();
        if(!box.width||box.bottom<bounds.top||box.top>bounds.bottom)continue;
        visible.add(el);
        const old=artwork.get(el);
        let ledge=old;
        if(!ledge||Math.abs(ledge.width-box.width)>.5||Math.abs(ledge.height-box.height)>.5){
          const surface=surfaceProfile(el,box.width,box.height);
          if(!surface)continue;
          // Keep accumulated snow when a shortcut tilts or scales on hover.
          const drift=new Float32Array(surface.length);
          for(let i=0;i<surface.length;i++){
            if(!Number.isFinite(surface[i]))continue;
            if(old)drift[i]=old.drift[Math.floor(i*old.drift.length/surface.length)];
            else if(el instanceof SVGSVGElement&&Math.abs(surface[i-2]-surface[i+2])<4){
              drift[i]=Math.max(0,3.1+1.6*Math.sin(i*.14+box.left)+.65*Math.cos(i*.37));
            }
          }
          ledge={x:0,y:0,width:box.width,height:box.height,surface,drift,cap:box.width>140?8:5.5};
          artwork.set(el,ledge);
        }
        ledge.x=box.left-bounds.left;
        ledge.y=box.top-bounds.top;
        ledges.push(ledge);
      }
      for(const el of artwork.keys())if(!visible.has(el))artwork.delete(el);
      for(const el of document.querySelectorAll('.desk-copy h1,.desk-copy .bio-copy')){
        const box=el.getBoundingClientRect();
        if(!box.width||box.bottom<bounds.top||box.top>bounds.bottom)continue;
        let entry=copy.get(el);
        if(!entry||entry.width!==box.width||entry.height!==box.height){
          entry={width:box.width,height:box.height,lines:copyLedges(el,box)};
          copy.set(el,entry);
        }
        for(const line of entry.lines){
          line.x=box.left-bounds.left+line.dx;
          line.y=box.top-bounds.top+line.dy;
          ledges.push(line);
        }
      }
    }
    measure();
    const settledTimer=window.setTimeout(measure,750);
    const flakes=Array.from({length:Math.min(260,Math.max(90,Math.round(width*height/3400)))},()=>{
      const depth=Math.random();
      return {x:Math.random()*width,y:Math.random()*height,r:.75+depth*1.75,speed:26+depth*48,phase:Math.random()*6.28};
    });
    function recycle(flake:typeof flakes[number]){
      if(ledges.length&&Math.random()<.42){
        const pick=ledges[Math.floor(Math.random()*ledges.length)];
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
        for(const ledge of ledges){
          const offset=flake.x-ledge.x;
          if(offset<0||offset>=ledge.width)continue;
          const bin=Math.floor(offset);
          const surfaceY=ledge.surface[bin];
          if(!Number.isFinite(surfaceY))continue;
          const surface=ledge.y+surfaceY-ledge.drift[bin];
          if(prev<=surface+2&&flake.y>=surface){
            // Wind packs a flake across gentle ridges; steep vertical edges shed snow.
            const radius=3+Math.ceil(flake.r*1.9);
            for(let j=Math.max(0,bin-radius);j<=Math.min(ledge.drift.length-1,bin+radius);j++){
              if(!Number.isFinite(ledge.surface[j])||Math.abs(ledge.surface[j]-surfaceY)>4.5)continue;
              const weight=Math.cos((j-bin)/radius*Math.PI/2);
              ledge.drift[j]=Math.min(ledge.cap,ledge.drift[j]+(.78+flake.r*.65)*weight);
            }
            recycle(flake);break;
          }
        }
        if(flake.y>height+4)recycle(flake);
        ctx!.fillStyle=`rgba(245,250,255,${.4+flake.r*.26})`;
        ctx!.beginPath();ctx!.arc(flake.x,flake.y,flake.r,0,2*Math.PI);ctx!.fill();
      }
      for(const ledge of ledges){
        for(let i=0;i<ledge.drift.length;i++){
          // Slow thaw keeps settled ridges soft and lets sheltered pockets build visibly.
          const depth=Math.max(0,ledge.drift[i]-dt*.095);
          ledge.drift[i]=depth;
          if(depth<.1)continue;
          const x=ledge.x+i,y=ledge.y+ledge.surface[i]+1;
          ctx!.fillStyle=`rgba(123,172,204,${Math.min(.88,depth*.55)})`;
          ctx!.fillRect(x,y-depth,1,depth+1.2);
          ctx!.fillStyle=`rgba(252,254,255,${Math.min(.98,depth*.85)})`;
          ctx!.fillRect(x,y-depth,1.2,Math.max(1,depth-.9));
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
    function refreshFonts(){copy.clear();measure()}
    document.fonts.addEventListener('loadingdone',refreshFonts);
    const main=document.querySelector('.book-desktop');
    const observerText=new MutationObserver(measure);
    if(main)observerText.observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    function onTransition(event:TransitionEvent){
      if(event.target instanceof Element&&event.target.matches('.computer,.ink-icon'))measure();
    }
    document.addEventListener('transitionend',onTransition);
    document.addEventListener('load',measure,true);
    document.addEventListener('animationend',measure,true);
    window.addEventListener('scroll',measure,{passive:true});
    motion.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    sync();
    return ()=>{
      window.clearTimeout(settledTimer);
      document.fonts.removeEventListener('loadingdone',refreshFonts);
      cancelAnimationFrame(frame);observer.disconnect();observerText.disconnect();
      document.removeEventListener('transitionend',onTransition);
      document.removeEventListener('load',measure,true);
      document.removeEventListener('animationend',measure,true);
      window.removeEventListener('scroll',measure);motion.removeEventListener('change',sync);
      document.removeEventListener('visibilitychange',sync);
    };
  },[season]);
  return <div className={`winter-snow-layer ${className}`} aria-hidden="true"><canvas ref={ref}/></div>;
}
