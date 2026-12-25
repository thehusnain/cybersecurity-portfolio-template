'use client';
import {useEffect,useRef} from 'react';
import {saveDeskPreference,useDeskPreference} from './desk-preferences';
import './web-spider.css';

export function useSpiderEnabled(){return useDeskPreference('hf-spider','off')==='on'}
export function setSpiderEnabled(enabled:boolean){saveDeskPreference('hf-spider',enabled?'on':'off')}

export function WebSpider({onPounce}:{onPounce:()=>void}){
  const enabled=useSpiderEnabled();
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    if(!enabled)return;
    let dispose:(()=>void)|undefined,cancelled=false;
    document.documentElement.classList.add('spider-enabled');
    void import('./web-spider-engine').then(({createWebSpider})=>{
      if(!cancelled&&ref.current)dispose=createWebSpider(ref.current,onPounce);
    });
    return ()=>{cancelled=true;dispose?.();document.documentElement.classList.remove('spider-enabled')};
  },[enabled,onPounce]);
  return enabled?<canvas className="web-spider-canvas" ref={ref} aria-hidden="true"/>:null;
}
