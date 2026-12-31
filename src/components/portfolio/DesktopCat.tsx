'use client';
import {useLayoutEffect,useRef} from 'react';
import {BellOff,Bird,Music2,RotateCcw,Square,Utensils} from 'lucide-react';
import {mountEnhancedCat} from './cat/cat-engine';
import {CatTree} from './cat/CatTree';
import {CatBowl} from './cat/CatBowl';
import {useDeskPreference} from './desk-preferences';
import './desktop-cat.css';

type Props={entered:boolean;current:string|null};

export function DesktopCat(props:Props){
  const preference=useDeskPreference('hf-cat','on','loading');
  if(preference==='loading')return null;
  const enabled=preference==='on';
  return <>
    <CatTree enabled={enabled}/>
    <Companion {...props} enabled={enabled}/>
  </>;
}

function Companion({entered,current,enabled}:Props&{enabled:boolean}){
  const root=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const shadow=useRef<HTMLDivElement>(null);
  const button=useRef<HTMLButtonElement>(null);
  const bubble=useRef<HTMLSpanElement>(null);
  const cat=useRef<ReturnType<typeof mountEnhancedCat>|null>(null);

  // Draw once behind the splash. Keep the same canvas when the desk opens.
  useLayoutEffect(()=>{
    if(!root.current||!button.current||!canvas.current||!shadow.current||!bubble.current)return;
    const controller=mountEnhancedCat(root.current,button.current,canvas.current,shadow.current,bubble.current);
    cat.current=controller;
    return ()=>{
      controller.destroy();
      cat.current=null;
    };
  },[]);

  useLayoutEffect(()=>{
    if(entered&&enabled)cat.current?.start();
    else cat.current?.stop();
  },[entered,enabled]);

  useLayoutEffect(()=>{
    cat.current?.setWindowOpen(Boolean(current));
  },[current]);

  return <div className="kitten-layer" inert={!enabled||!entered||Boolean(current)} aria-hidden={!enabled||undefined} style={{visibility:enabled?undefined:'hidden'}}>
    <CatBowl/>
    <button type="button" className="squirrel-home" hidden title="Start a squirrel chase" aria-label="Start a squirrel chase"/>
    <canvas className="desk-squirrel" hidden aria-hidden="true" width={320} height={320}/>
    <span className="squirrel-speech" role="status" hidden>Tommy, even my acorns are crying!</span>
    <button type="button" className="reset-shortcuts" hidden><RotateCcw size={16} aria-hidden="true"/> Reset icons</button>

    {/* Dynamic soft contact shadow aligned to the nearest surface beneath the paws */}
    <div className="cat-contact-shadow" ref={shadow} aria-hidden="true"/>

    <div className="desk-kitten" ref={root} data-window-open={current?'true':undefined}>
      <button
        ref={button}
        type="button"
        aria-label="Pet Tommy"
        title="Pet or drag Tommy"
        onClick={event=>cat.current?.pet(event.detail===0)}>
        <canvas ref={canvas} aria-hidden="true"/>
      </button>
      <span className="kitten-toy" aria-hidden="true" hidden>
        <svg viewBox="0 0 36 36" fill="none" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="18" cy="18" r="16.5" fill="#f88970" stroke="#723746"/>
          <path d="M2 18Q17 15 22 2M3 23Q21 19 27 5M6 29Q25 22 30 8M10 32Q30 24 33 12M4 10Q7 13 11 14M8 6L15 11M14 3L18 7M17 29L22 34M21 26L27 31M25 23L31 28M29 19L34 23" stroke="#a73f4b"/>
          <path d="M4 16Q5 7 16 4M8 19L16 15" stroke="#ffdec0"/>
          <path d="M6 28Q29 34 32 10A16 16 0 0 1 6 28" fill="#652041" opacity=".25"/>
        </svg>
      </span>
      <span className="kitten-speech" role="status" ref={bubble} hidden/>
      <button type="button" className="kitten-bell" hidden aria-label="Remove bell and try again" title="Remove Tommy’s bell for one quiet chase">
        <BellOff size={14} aria-hidden="true"/> Remove bell <span>and try again</span>
      </button>
      <div className="kitten-song" role="group" aria-labelledby="mochi-song" hidden>
        <span id="mochi-song" role="status">Want to hear me sing?</span>
        <div>
          <button type="button" data-sing><Music2 size={16} aria-hidden="true"/> Yes, sing!</button>
          <button type="button" data-skip>Not now</button>
        </div>
      </div>
      <button type="button" className="kitten-stop" hidden>
        <Square size={10} fill="currentColor" aria-hidden="true"/> Stop song
      </button>
      <div className="kitten-choice" role="group" aria-labelledby="mochi-choice" hidden>
        <span id="mochi-choice" role="status">I caught Pip! What now?</span>
        <div>
          <button type="button" onClick={()=>cat.current?.choose('release')}>
            <Bird size={16} aria-hidden="true"/> Let go
          </button>
          <button type="button" onClick={()=>cat.current?.choose('eat')}>
            <Utensils size={15} aria-hidden="true"/> Eat
          </button>
        </div>
      </div>
    </div>
  </div>;
}
