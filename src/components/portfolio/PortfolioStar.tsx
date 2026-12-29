'use client';

import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import {Globe2,MessagesSquare,PenLine,Send,Star,X} from 'lucide-react';
import {checkReview,PublicReviews,Rating,ReviewCat,type ReviewFeedback} from './PortfolioReviews';
import {usePortfolioContent} from './PortfolioContent';
import {readDeskPreference,saveDeskPreference,useDeskPreference} from './desk-preferences';
import './portfolio-star.css';

type ResponseState='ask'|'write'|'read'|'thanks'|'later';
const format=new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1});

export function PortfolioStar({blocked}:{blocked:boolean}){
  const {stars}=usePortfolioContent();
  const starred=useDeskPreference('hf-starred','')==='yes';
  const [total,setTotal]=useState<number|null>(null);
  const [open,setOpen]=useState(false);
  const [stage,setStage]=useState<ResponseState>('ask');
  const reviewed=useDeskPreference('hf-reviewed','')==='yes';
  const [name,setName]=useState('');
  const [text,setText]=useState('');
  const [rating,setRating]=useState(0);
  const [error,setError]=useState<ReviewFeedback|null>(null);
  const [busy,setBusy]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const form=useRef<HTMLFormElement>(null);
  const sending=useRef(false);
  const visible=open&&!blocked;
  const count=total??stars;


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
    const timer=stage==='ask'||stage==='later'?setTimeout(()=>setOpen(false),stage==='later'?4200:8000):undefined;
    return ()=>{
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('keydown',escape);
      clearTimeout(timer);
    };
  },[visible,stage]);

  async function submit(review:boolean){
    if(sending.current||(!review&&starred))return;
    if(review){
      const problem=checkReview(rating,name,text);
      if(problem){
        setError(problem);
        form.current?.querySelector<HTMLElement>(problem.field==='rating'?'input[name=rating]':'#'+problem.field)?.focus();
        form.current?.scrollIntoView({block:'start'});
        return;
      }
    }
    sending.current=true;
    setBusy(true);
    setError(null);
    try{
      const id=readDeskPreference('hf-star-id','')||crypto.randomUUID();
      saveDeskPreference('hf-star-id',id);
      const headers=new Headers({'x-portfolio-star':id});
      if(review)headers.set('Content-Type','application/json');
      const r=await fetch(review?'/api/reviews':'/api/stars',{
        method:'POST',headers,body:review?JSON.stringify({rating,name:name.trim(),text:text.trim()}):undefined,
      });
      if(r.status===429)return setError({cat:'ok',message:'Too many paw prints! Try again in a minute.'});
      if(!r.ok)throw Error();
      const value=(await r.json() as {stars?:unknown}|null)?.stars;
      if(typeof value!=='number'||!Number.isSafeInteger(value)||value<1)throw Error();
      setTotal(value);
      saveDeskPreference('hf-starred','yes');
      if(review)saveDeskPreference('hf-reviewed','yes');
      setStage('thanks');
    }catch{setError({cat:'fight',message:'Tommy missed the save button. Try again.'})}
    finally{sending.current=false;setBusy(false)}
  }

  return <div ref={root} className="portfolio-star" onBlur={event=>{
    if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget))setOpen(false);
  }}>
    <button ref={trigger} type="button" className="star-count" aria-expanded={visible}
      aria-controls={visible?'star-note':undefined}
      data-invite={canInvite&&!open&&!blocked&&!starred?true:undefined}
      data-starred={starred||undefined}
      aria-label={(starred?'Portfolio reviews, you starred this portfolio':'Star and review this portfolio')+(count===null?'':', '+count+' stars')}
      onClick={()=>{
        setCanInvite(false);
        if(!sending.current){setStage(reviewed?'read':'write');setError(null)}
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
    {visible&&<aside id="star-note" className="star-note" aria-label="Portfolio reviews" data-stage={stage}>
      <button type="button" aria-label="Close star message" className="star-dismiss" onClick={()=>{setOpen(false);trigger.current?.focus()}}><X size={16}/></button>
      {stage==='write'||stage==='read'?<>
        <div className="review-tabs">
          <button type="button" aria-pressed={stage==='write'} onClick={()=>setStage('write')}><PenLine size={16}/>{reviewed?'Edit review':'Write a review'}</button>
          <button type="button" aria-pressed={stage==='read'} onClick={()=>setStage('read')} disabled={busy}><MessagesSquare size={17}/>Public reviews</button>
        </div>
        <div className="review-body" key={stage}>
          {stage==='read'?<PublicReviews/>:<form ref={form} onSubmit={event=>{event.preventDefault();void submit(true)}} onInput={()=>setError(null)}>
            <Rating disabled={busy} value={rating} onChange={setRating}
              feedback={busy?{cat:'watch',message:'Tommy’s saving it…'}:error}/>
            <label htmlFor="reviewer">Display name</label>
            <input id="reviewer" type="text" placeholder="Your nickname" maxLength={40} value={name}
              aria-invalid={error?.field==='reviewer'} aria-describedby={error?.field==='reviewer'?'name-tip review-reply':'name-tip'}
              autoComplete="off" disabled={busy} onChange={e=>setName(e.target.value)}/>
            <p id="name-tip">Try a nickname or use your real name.</p>
            <label htmlFor="review-text">Your review <small>{text.length}/400</small></label>
            <textarea id="review-text" rows={3} maxLength={400} placeholder="What stood out to you?"
              aria-invalid={error?.field==='review-text'} aria-describedby={error?.field==='review-text'?'review-tip review-reply':'review-tip'}
              disabled={busy} value={text} onChange={e=>setText(e.target.value)}/>
            <p id="review-tip"><Globe2 size={14}/>Name, stars and review are public.</p>
            <div className="star-choices">
              <button type="submit" disabled={busy}><Send size={16}/>{reviewed?'Update review':'Post review'}</button>
              {!starred&&<button type="button" disabled={busy} onClick={()=>void submit(false)}><Star size={16}/>Star only</button>}
            </div>
          </form>}
        </div>
      </>:<>
        <div role="status" className="star-copy">
          {stage==='thanks'?<>
            <ReviewCat cat="victory"/>
            <div><strong>You made my day!</strong><p>{reviewed?'Your review is public. Tommy sends a high five!':'One star, four happy paws. Thank you!'}</p></div>
          </>:stage==='later'?<>
            <ReviewCat cat="ok"/>
            <div><strong>All good.</strong><p>Back to chasing petals!</p></div>
          </>:<><ReviewCat cat="watch"/><p>Enjoying the portfolio? Leave a star or a review!</p></>}
        </div>
        {stage==='thanks'&&<div className="star-choices"><button onClick={()=>setStage('read')}>See public reviews</button></div>}
        {stage==='ask'&&<div className="star-choices">
          <button type="button" onClick={()=>setStage('write')}><Star size={16}/>Rate it</button>
          <button type="button" onClick={()=>{
            try{sessionStorage.setItem('hf-star-declined','yes')}catch{}
            setStage('later');
          }}>Not now</button>
        </div>}
      </>}
    </aside>}
  </div>;
}
