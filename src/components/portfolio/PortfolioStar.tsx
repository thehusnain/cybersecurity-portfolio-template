'use client';

import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import {Star,X} from 'lucide-react';
import {CatReaction,catFolder} from './CatReaction';
import {usePortfolioContent} from './PortfolioContent';
import {readDeskPreference,saveDeskPreference,useDeskPreference} from './desk-preferences';
import './portfolio-star.css';

type ResponseState='ask'|'saving'|'thanks'|'later'|'error';
const format=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});

export function PortfolioStar({blocked}:{blocked:boolean}){
  const {stars}=usePortfolioContent();
  const starred=useDeskPreference('hf-starred','')==='yes';
  const [total,setTotal]=useState<number|null>(null);
  const [open,setOpen]=useState(false);
  const [stage,setStage]=useState<ResponseState>('ask');
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const sending=useRef(false);
  const visible=open&&!blocked;
  const count=total??stars;
  const done=stage==='thanks'||stage==='later';

  const [canInvite,setCanInvite]=useState(true);
  useEffect(()=>{
    const button=trigger.current;
    const invite=()=>{
      setCanInvite(false);
      setOpen(true);
    };
    button?.addEventListener('mochi-invite',invite);
    return ()=>button?.removeEventListener('mochi-invite',invite);
  },[]);

  useEffect(()=>{
    if(!visible)return;
    const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false)};
    const escape=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}
    };
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
    const timer=stage==='saving'?undefined:setTimeout(()=>setOpen(false),done?4200:8000);
    return ()=>{
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('keydown',escape);
      clearTimeout(timer);
    };
  },[visible,done,stage]);

  async function giveStar(){
    if(starred||sending.current)return;
    sending.current=true;
    setStage('saving');
    try{
      const id=readDeskPreference('hf-star-id','')||crypto.randomUUID();
      saveDeskPreference('hf-star-id',id);
      const r=await fetch('/api/stars',{method:'POST',headers:{'x-portfolio-star':id}});
      if(!r.ok)throw Error();
      const value=(await r.json() as {stars?:unknown}|null)?.stars;
      if(typeof value!=='number'||!Number.isSafeInteger(value)||value<1)throw Error();
      setTotal(value);
      saveDeskPreference('hf-starred','yes');
      setStage('thanks');
    }catch{setStage('error')}
    finally{sending.current=false}
  }

  return <div ref={root} className="portfolio-star" onBlur={event=>{
    if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget))setOpen(false);
  }}>
    <button ref={trigger} type="button" className="star-count" aria-expanded={visible}
      aria-controls={visible?'star-note':undefined}
      data-invite={canInvite&&!open&&!blocked&&!starred?true:undefined}
      data-starred={starred||undefined}
      aria-label={(starred?'You starred this portfolio':'Star this portfolio')+(count===null?'':', '+count+' stars')}
      onClick={()=>{
        setCanInvite(false);
        if(!sending.current)setStage(starred?'thanks':'ask');
        setOpen(!visible);
      }}>
      <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}>
        <filter id="like-paper" colorInterpolationFilters="sRGB">
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -2 -2 -2 6 0"/>
        </filter>
      </svg>
      <Image src="/assets/desktop/like.gif" className="star-mark" alt="" width={35} height={35} unoptimized loading="eager"/>
      {count!==null&&<span>{format.format(count)}</span>}
      {visible&&stage==='thanks'&&<span className="star-burst" aria-hidden="true">
        {Array.from({length:9},(_,i)=><i key={i} style={{rotate:(i*40)+'deg'}}><Star/></i>)}
      </span>}
    </button>
    {visible&&<aside id="star-note" className="star-note" aria-label="Portfolio stars" data-stage={stage}>
      <button type="button" aria-label="Close star message" className="star-dismiss" onClick={()=>{setOpen(false);trigger.current?.focus()}}><X size={16}/></button>
      <div role="status" className="star-copy">
        {stage==='thanks'?<>
          <CatReaction cat="victory"/>
          <div><strong>You made my day!</strong><p>One star, four happy paws. Thank you!</p></div>
        </>:stage==='later'?<>
          <Image src={catFolder+'ok.webp'} width={88} height={88} unoptimized alt="OK, says a teary cat giving a thumbs-up"/>
          <div><strong>All good.</strong><p>Back to chasing petals!</p></div>
        </>:stage==='saving'?<p>Adding your star…</p>:stage==='error'?
          <p>I couldn’t save your star. Try again?</p>:
          <p>Enjoying the portfolio?<br/>Give it a star!</p>}
      </div>
      {!done&&stage!=='saving'&&<div className="star-choices">
        <button type="button" onClick={giveStar}><Image src="/assets/desktop/like.gif" className="like-icon" alt="" width={23} height={23} unoptimized/>{stage==='error'?'Try again':'Star'}</button>
        <button type="button" onClick={()=>{
          try{sessionStorage.setItem('hf-star-declined','yes')}catch{}
          setStage('later');
        }}>Not now</button>
      </div>}
    </aside>}
  </div>;
}
