import {useEffect,useRef} from 'react';
import {usePortfolioContent} from './PortfolioContent';
import {useDeskPreference} from './desk-preferences';

export const browserCountPreference='hf-browser-count';

async function browserDay(){
  const {load}=await import('@fingerprintjs/fingerprintjs');
  const agent=await load({monitoring:false});
  const {visitorId}=await agent.get();
  const value=new TextEncoder().encode(new Date().toISOString().slice(0,10)+'|'+visitorId);
  const digest=await crypto.subtle.digest('SHA-256',value);
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
}

export function useVisitCount(open:boolean){
  const {logging}=usePortfolioContent();
  const optedIn=useDeskPreference(browserCountPreference,'off')==='on';
  const sent=useRef(false);
  useEffect(()=>{
    if(!open||!logging||sent.current)return;
    const controller=new AbortController();
    async function count(){
      const headers=new Headers();
      if(optedIn){
        const id=await Promise.race([
          browserDay().catch(()=>null),
          new Promise<null>(resolve=>setTimeout(()=>resolve(null),5500))
        ]);
        if(id)headers.set('x-browser-day',id);
      }
      if(controller.signal.aborted||sent.current)return;
      sent.current=true;
      await fetch('/api/visit',{method:'POST',headers,keepalive:true}).catch(()=>{});
    }
    void count();
    return ()=>controller.abort();
  },[open,logging,optedIn]);
}
