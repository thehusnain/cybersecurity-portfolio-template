'use client';
/* eslint-disable @next/next/no-img-element -- Each case carries the competition's actual certificate or scoreboard. */

import {useCallback,useEffect,useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {ArrowLeft,ArrowRight,ArrowUpRight,BookOpen} from 'lucide-react';
import {asset,ctfs,type Ctf} from './data';
import {createCtfShelf} from './ctf-shelf-motion';
import './ctf-ribbon.css';

const colors=['#dfc6a3','#b95743','#8ba9b2','#cbb369','#8faaa2','#a5a1bc'];
const groups=['All','Certificates','Scoreboards','Badges'] as const;
function evidenceLabel(name:string){
  const path=name.toLowerCase();
  if(path.includes('hs-divison'))return 'Division scoreboard';
  if(path.includes('scoreboard'))return 'Scoreboard';
  if(path.includes('certificate'))return 'Certificate';
  if(path.includes('badge'))return 'Badge';
  if(path.includes('performance'))return 'Individual results';
  if(path.includes('team'))return 'Team record';
  return 'Event record';
}
function groupOf(record:Ctf){
  const label=evidenceLabel(record.image);
  return label==='Certificate'?'Certificates':label==='Scoreboard'?'Scoreboards':label==='Badge'?'Badges':'All';
}
type Opened={index:number;cover:DOMRect};

export function CtfRibbon(){
  const root=useRef<HTMLElement>(null);
  const shelf=useRef<ReturnType<typeof createCtfShelf>|null>(null);
  const [caption,setCaption]=useState({index:0,previous:0,direction:1});
  const [opened,setOpened]=useState<Opened|null>(null);
  const [tab,setTab]=useState<string>('All');
  const active=ctfs[caption.index];
  const openRecord=useCallback((index:number,cover:DOMRect)=>{
    setOpened({index,cover});
  },[]);
  const closeRecord=useCallback(()=>{setOpened(null);shelf.current?.focus();},[]);
  useEffect(()=>{
    const instance=createCtfShelf(root.current!,ctfs.length,(index,direction)=>{
      setCaption(old=>({index,previous:old.index,direction}));setTab(groupOf(ctfs[index]));
    },openRecord);
    shelf.current=instance;
    return()=>{instance.dispose();shelf.current=null;};
  },[openRecord]);
  useLayoutEffect(()=>{
    if(caption.index===caption.previous||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const animations=Array.from(root.current!.querySelectorAll<HTMLElement>('.vhs-caption-line span')).map(span=>{
      const leaving=span.classList.contains('vhs-old');
      return span.animate([{transform:leaving?'none':'translateY('+caption.direction*105+'%)'},{transform:leaving?'translateY('+(-caption.direction*105)+'%)':'none'}],{duration:650,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'});
    });
    return()=>animations.forEach(a=>a.cancel());
  },[caption]);
  useLayoutEffect(()=>{
    const tabs=root.current!.querySelector<HTMLElement>('.vhs-tabs')!;
    const selected=tabs.querySelector<HTMLButtonElement>('[aria-pressed=true]')!;
    const align=()=>{tabs.style.setProperty('--indicator-x',selected.offsetLeft+'px');tabs.style.setProperty('--indicator-w',selected.offsetWidth+'px');};
    const observer=new ResizeObserver(align);observer.observe(tabs);align();
    return()=>observer.disconnect();
  },[tab]);
  const captionText=(now:string,before:string)=><div className="vhs-caption-line"><span aria-hidden="true" className="vhs-old">{before}</span><span>{now}</span></div>;
  const previous=ctfs[caption.previous];
  return <section id="ctfs" className="archive-track" style={{'--intervals':ctfs.length-1} as CSSProperties} ref={root} aria-labelledby="vhs-title">
    <div className="vhs archive-stage"><header className="vhs-heading"><h2 id="vhs-title">Capture the flag.</h2><span>{String(caption.index+1).padStart(2,'0')} / {ctfs.length} competitions</span></header>
    <div className="vhs-paper">
      <nav aria-label="CTF evidence types" className="vhs-tabs">{groups.map(group=><button key={group} aria-pressed={tab===group} onClick={()=>{
        setTab(group);shelf.current?.jump(group==='All'?0:ctfs.findIndex(r=>groupOf(r)===group));
      }}>{group}</button>)}</nav>
      <div className="vhs-wall" aria-label="CTF competition shelf" data-archive-wall>
        <div className="vhs-probe" aria-hidden="true"/>
        <div className="vhs-stage">{ctfs.map((r,i)=><button key={i} className="vhs-tape" data-slot={i} tabIndex={-1} aria-label={'Select or open '+r.title} style={{'--jacket':colors[i%ctfs.length%colors.length]} as CSSProperties}>
          <span className="vhs-spine"><span>{r.title}</span><small>{String(i%ctfs.length+1).padStart(2,'0')}</small></span>
          <span className="vhs-cover"><small>{r.team}</small><strong>{r.title}</strong><span className="vhs-cover-image"><img src={asset(r.image)} alt="" draggable={false}/></span><b>{r.result}</b></span>
        </button>)}</div>
        <button className="vhs-open" aria-label={'Open '+active.title}><BookOpen size={17}/></button>

      </div>
      <div className="archive-ruler" aria-hidden="true"/><div className="vhs-bottom">
        <button disabled={caption.index===0} aria-label="Previous CTF" onClick={()=>shelf.current?.move(-1)}><ArrowLeft size={19}/></button>
        <div className="vhs-caption" aria-live="polite" aria-atomic="true">{captionText(active.title,previous.title)}{captionText(active.team+' · '+active.result,previous.team+' · '+previous.result)}{captionText(active.meta,previous.meta)}</div>
        <button disabled={caption.index===ctfs.length-1} aria-label="Next CTF" onClick={()=>shelf.current?.move(1)}><ArrowRight size={19}/></button>
      </div>
    </div>
    </div>
    {opened&&<CtfRecord opened={opened} onClose={closeRecord}/>}
  </section>;
}

const blots=[[150,330,0],[340,600,120],[250,120,220],[90,760,300],[400,250,360],[260,860,420],[230,470,180]];
function CtfRecord({opened,onClose}:{opened:Opened;onClose:()=>void}){
  const record=ctfs[opened.index];
  const media=[record.image,...record.gallery??[]];
  const [page,setPage]=useState(0);
  const fullSize=page===0?record.original??media[page]:media[page];
  const dialog=useRef<HTMLDialogElement>(null);
  const closing=useRef(false);
  const exit=useRef<()=>void>(()=>{});
  useLayoutEffect(()=>{
    const el=dialog.current!;
    const reduce=matchMedia('(prefers-reduced-motion:reduce)');
    const rect=opened.cover;
    const cut='inset('+Math.max(0,rect.top)+'px '+Math.max(0,innerWidth-rect.right)+'px '+Math.max(0,innerHeight-rect.bottom)+'px '+Math.max(0,rect.left)+'px round 3px)';
    const small={clipPath:cut,transform:'rotate(-4.5deg)'},large={clipPath:'inset(0px 0px 0px 0px round 0px)',transform:'rotate(0deg)'};
    const animations:Animation[]=[];
    el.style.transformOrigin=(rect.left+rect.width/2)+'px '+(rect.top+rect.height/2)+'px';
    el.showModal();
    document.documentElement.classList.add('ctf-detail-open');
    window.dispatchEvent(new CustomEvent('portfolio:scroll-lock',{detail:{locked:true}}));
    if(!reduce.matches){
      animations.push(el.animate([small,large],{duration:1050,easing:'cubic-bezier(.76,0,.18,1)',fill:'both'}));
      el.querySelectorAll('.vhs-line > *').forEach((line,i)=>animations.push(line.animate([{transform:'translateY(110%)'},{transform:'none'}],{delay:620+i*75,duration:900,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'})));
      el.querySelectorAll('.vhs-blot').forEach((circle,i)=>animations.push(circle.animate([{r:'0px'},{r:'1100px'}] as Keyframe[],{delay:520+blots[i][2],duration:1250,easing:'cubic-bezier(.33,1,.68,1)',fill:'both'})));
    }
    const preference=()=>{if(reduce.matches)animations.forEach(a=>a.finish());};
    reduce.addEventListener('change',preference);
    exit.current=()=>{
      if(closing.current)return;
      closing.current=true;
      if(reduce.matches){onClose();return;}
      const close=el.animate([large,small],{duration:850,easing:'cubic-bezier(.76,0,.18,1)',fill:'both'});
      animations.push(close);close.onfinish=onClose;
    };
    return()=>{
      animations.forEach(a=>{a.onfinish=null;a.cancel();});
      reduce.removeEventListener('change',preference);el.close();document.documentElement.classList.remove('ctf-detail-open');
      window.dispatchEvent(new CustomEvent('portfolio:scroll-lock',{detail:{locked:false}}));
    };
  },[opened,onClose]);
  return <dialog className="vhs-reader" ref={dialog} data-lenis-prevent aria-labelledby="vhs-record-title" aria-describedby="vhs-record-meta" onCancel={e=>{e.preventDefault();exit.current();}}>
    <button autoFocus className="vhs-close" onClick={()=>exit.current()}>Close</button>
    <div className="vhs-reader-layout"><div className="vhs-copy">
      <div className="vhs-line"><span>{record.team}</span></div>
      <div className="vhs-line"><h2 id="vhs-record-title">{record.title}</h2></div>
      <div className="vhs-line"><p id="vhs-record-meta">{record.result} · {record.meta}</p></div>
      <div className="vhs-line"><p>{record.description}</p></div>
      {media.length>1&&<div className="vhs-evidence-options" role="group" aria-label="Supporting CTF evidence">{media.map((name,i)=><button key={name} aria-pressed={page===i} onClick={()=>setPage(i)}>{evidenceLabel(name)}</button>)}</div>}
      <div className="vhs-line"><a href={asset(fullSize)} target="_blank" rel="noopener noreferrer">Open original {evidenceLabel(media[page]).toLowerCase()} <ArrowUpRight size={15}/></a></div>
    </div>
    <svg className="vhs-document" viewBox="0 0 900 650" role="img" aria-label={record.title+' — '+evidenceLabel(media[page])}>
      <defs><filter id="ctf-ink" x="-25%" y="-30%" width="150%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="3" seed="7" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="120" xChannelSelector="R" yChannelSelector="G"/></filter>
      <mask id="ctf-print-mask" maskUnits="userSpaceOnUse" x="-200" y="-200" width="1300" height="1050"><g filter="url(#ctf-ink)">{blots.map(([x,y])=><circle className="vhs-blot" key={x} cx={x/474*900} cy={y/900*650} r="1100" fill="white"/>)}</g></mask></defs>
      <image href={asset(media[page])} width="900" height="650" preserveAspectRatio="xMidYMid meet" mask="url(#ctf-print-mask)"/>
    </svg></div>
  </dialog>;
}
