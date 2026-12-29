import Image from 'next/image';
import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,Star} from 'lucide-react';
import {CatReaction,catFolder,type Reaction} from './CatReaction';

type Review={name:string;text:string;rating:number;created:number};
type Page={reviews:Review[];count:number;average:number};
const responses=[
  ['watch','How was your visit?'],
  ['panic','Oh no! What went wrong?'],
  ['ok','Ouch. What could be better?'],
  ['watch','I’m all ears. What was missing?'],
  ['dance','Four paws up!'],
  ['victory','Five stars? I’m purring!'],
] as const;

export function ReviewCat({cat}:{cat:Reaction|'ok'}){
  return cat==='ok'?<Image width={76} height={76} unoptimized src={catFolder+'ok.webp'} alt="A teary cat giving a thumbs-up"/>:<CatReaction cat={cat}/>;
}

export function Rating({value,onChange,disabled}:{value:number;disabled:boolean;onChange:(rating:number)=>void}){
  const [preview,setPreview]=useState(0);
  const selected=preview||value;
  const [cat,caption]=responses[selected];
  return <div className="review-rating">
    <div key={cat} className="review-meme"><ReviewCat cat={cat}/></div>
    <div>
      <strong aria-live="polite">{caption}</strong>
      <fieldset disabled={disabled} aria-label="Your rating" onPointerLeave={()=>setPreview(0)}>
        {[1,2,3,4,5].map(n=><label key={n} data-filled={n<=selected}
          onPointerEnter={event=>{if(!disabled&&event.pointerType==='mouse')setPreview(n)}}>
          <input type="radio" name="rating" value={n} checked={value===n} aria-label={n+(n===1?' star':' stars')}
            onChange={()=>{setPreview(0);onChange(n)}}/>
          <Star size={30} strokeWidth={1.65} aria-hidden="true"/>
        </label>)}
      </fieldset>
    </div>
  </div>;
}

export function PublicReviews(){
  const [page,setPage]=useState(0);
  const [data,setData]=useState<Page|null>(null);
  const [failed,setFailed]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      const result=await fetch('/api/reviews?page='+page,{signal:controller.signal,cache:'no-store'});
      if(!result.ok)throw Error();
      const value:Page=await result.json();
      if(!Array.isArray(value.reviews)||!Number.isFinite(value.average))throw Error();
      if(!controller.signal.aborted)setData(value);
    }
    void load().catch(()=>{if(!controller.signal.aborted)setFailed(true)});
    return ()=>controller.abort();
  },[page,retry]);
  function changePage(index:number){
    setData(null);
    setPage(index);
  }
  if(failed)return <div className="star-copy" role="status"><ReviewCat cat="panic"/>
    <div>Tommy lost the page. <button className="review-retry" onClick={()=>{setFailed(false);setRetry(n=>n+1)}}>Retry</button></div>
  </div>;
  if(!data||!data.count)return <div className="star-copy" role="status"><ReviewCat cat="watch"/>
    <p>{!data?'Fetching reviews…':'No reviews yet. Tommy saved you the first spot.'}</p>
  </div>;
  return <>
    <div className="review-summary"><Star size={18} fill="#ffcb59"/><strong>{data.average.toFixed(1)} / 5</strong>
      <span>{data.count} {data.count===1?'review':'reviews'}</span></div>
    <ul className="review-list" aria-label="Public reviews">
      {data.reviews.map(({rating,name,text,created},index)=><li key={created+'-'+index}>
        <div><strong dir="auto">{name}</strong>
          <span aria-label={rating+' out of 5 stars'} role="img">
            {[1,2,3,4,5].map(n=><Star key={n} size={15} fill={n<=rating?'#ffcb59':'transparent'} aria-hidden="true"/>)}
          </span>
        </div>
        <p dir="auto">{text}</p>
      </li>)}
    </ul>
    {data.count>6&&<div className="review-pages">
      <button disabled={!page} onClick={()=>changePage(page-1)}><ChevronLeft size={16}/> Newer</button>
      <button disabled={(page+1)*6>=data.count} onClick={()=>changePage(page+1)}>Older <ChevronRight size={16}/></button>
    </div>}
  </>;
}
