'use client';
import {useEffect,useRef,useSyncExternalStore,type RefObject} from 'react';
import './web-spider.css';

const changeEvent='portfolio:spider-change';
const preference='hf-spider';
let visitPreference:boolean|undefined;

function subscribe(update:()=>void){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  window.addEventListener(changeEvent,update);
  window.addEventListener('storage',update);
  motion.addEventListener('change',update);
  return ()=>{
    window.removeEventListener(changeEvent,update);
    window.removeEventListener('storage',update);
    motion.removeEventListener('change',update);
  };
}
function getEnabled(){
  try{
    const saved=localStorage.getItem(preference);
    if(saved!==null)return saved==='on';
  }catch{/* The preference can still be changed for this visit. */}
  return visitPreference??!matchMedia('(prefers-reduced-motion: reduce)').matches;
}
export function useSpiderEnabled(){return useSyncExternalStore(subscribe,getEnabled,()=>false)}
export function setSpiderEnabled(enabled:boolean){
  try{localStorage.setItem(preference,enabled?'on':'off');visitPreference=undefined}
  catch{visitPreference=enabled}
  window.dispatchEvent(new Event(changeEvent));
}

export function WebSpider({onPounce,speaking}:{onPounce:()=>void;speaking:RefObject<boolean>}){
  const enabled=useSpiderEnabled();
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    if(!enabled)return;
    let dispose:(()=>void)|undefined,cancelled=false;
    document.documentElement.classList.add('spider-enabled');
    void import('./web-spider-engine').then(({createWebSpider})=>{
      if(!cancelled&&ref.current)dispose=createWebSpider(ref.current,onPounce,()=>speaking.current);
    });
    return ()=>{cancelled=true;dispose?.();document.documentElement.classList.remove('spider-enabled')};
  },[enabled,onPounce,speaking]);
  return enabled?<canvas className="web-spider-canvas" ref={ref} aria-hidden="true"/>:null;
}
