'use client';

import {useEffect,useRef,useState} from 'react';
import {Heart} from 'lucide-react';
import {usePortfolioContent} from './PortfolioContent';
import {readDeskPreference,saveDeskPreference,useDeskPreference} from './desk-preferences';
import './portfolio-like.css';

const format=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});

export function PortfolioLike({blocked}:{blocked:boolean}){
  const {stars}=usePortfolioContent();
  // Keep the original keys so returning visitors retain their like.
  const liked=useDeskPreference('hf-starred','')==='yes';
  const [total,setTotal]=useState<number|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const sending=useRef(false);
  const count=total??stars;
  const label=liked?'You liked this portfolio':'Like this portfolio';

  useEffect(()=>{
    if(!message)return;
    const timer=setTimeout(()=>setMessage(''),3600);
    return ()=>clearTimeout(timer);
  },[message]);

  async function like(){
    if(liked||sending.current||blocked)return;
    sending.current=true;
    setBusy(true);
    setMessage('');
    try{
      const id=readDeskPreference('hf-star-id','')||crypto.randomUUID();
      saveDeskPreference('hf-star-id',id);
      const response=await fetch('/api/stars',{method:'POST',headers:{'x-portfolio-star':id}});
      if(!response.ok)throw Error();
      const value=(await response.json() as {stars?:unknown}|null)?.stars;
      if(typeof value!=='number'||!Number.isSafeInteger(value)||value<1)throw Error();
      setTotal(value);
      saveDeskPreference('hf-starred','yes');
    }catch{
      setMessage('Couldn’t save your like. Tap the heart to retry.');
    }finally{
      sending.current=false;
      setBusy(false);
    }
  }

  return <div className="portfolio-like">
    <button type="button" className="like-button" title={label}
      aria-label={label+(count===null?'':', '+count+(count===1?' like':' likes'))}
      aria-disabled={blocked||liked||busy} aria-busy={busy}
      data-invite={!blocked&&!liked&&!busy||undefined}
      data-liked={liked||undefined} onClick={like}>
      <Heart className="like-heart" size={22} aria-hidden="true"/>
      {count!==null&&<span>{format.format(count)}</span>}
      {total!==null&&<span className="like-burst" aria-hidden="true">
        {Array.from({length:7},(_,i)=><i key={i} style={{rotate:(i*45+45)+'deg'}}><Heart size={10}/></i>)}
      </span>}
    </button>
    <span role="status" className={message&&!blocked?'like-error':'sr-only'}>
      {message||(total!==null?'Thanks for the like!':busy?'Saving like…':'')}
    </span>
  </div>;
}
