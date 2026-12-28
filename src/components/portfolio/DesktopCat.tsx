'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {
  ArrowRight,
  Flower2,
  BellOff,
  Bird,
  Footprints,
  Heart,
  Milk,
  Moon,
  Mountain,
  MousePointer2,
  PawPrint,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {mountEnhancedCat,type CatCommand} from './cat/cat-engine';
import {CatTree} from './cat/CatTree';
import {CatBowl} from './cat/CatBowl';
import {CatNapStool} from './cat/CatNapStool';
import {saveDeskPreference,useDeskPreference} from './desk-preferences';
import './desktop-cat.css';

const actions=[
  ['Pet',Heart],
  ['Ball',Sparkles],
  ['Walk',Footprints],
  ['Climb',Mountain],
  ['Petal',Flower2],
  ['Follow',MousePointer2],
  ['Nap',Moon],
] as const;

type Props<Id extends string>={
  entered:boolean;
  current:string|null;
  apps:ReadonlyArray<readonly [Id,string]>;
  launch:(id:Id)=>void;
};

export function DesktopCat<Id extends string>(props:Props<Id>){
  // Start preparing canvases on the client while the splash is visible.
  const preference=useDeskPreference('hf-cat','on','loading');
  const enabled=preference==='on';
  const [remind,setRemind]=useState(false);
  useEffect(()=>{
    if(!remind)return;
    const timer=setTimeout(()=>setRemind(false),6000);
    return ()=>clearTimeout(timer);
  },[remind]);
  if(preference==='loading')return null;
  // Keep the prepared canvases and chase in place. The controller stops
  // its frame loop, event listeners and sounds while the scene is hidden.
  return <>
    <CatTree enabled={enabled}/>
    <Companion {...props} enabled={enabled} onHide={()=>{
      setRemind(true);
      saveDeskPreference('hf-cat','off');
    }}/>
    {!enabled&&remind&&!props.current&&<div role="status" className="kitten-reminder">
      <PawPrint size={18} aria-hidden="true"/>
      <span>Mochi is hidden. Bring the cat back in <strong>Settings</strong>.</span>
    </div>}
  </>;
}

function Companion<Id extends string>({entered,current,apps,launch,enabled,onHide}:Props<Id>&{enabled:boolean;onHide:()=>void}){
  const root=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const shadow=useRef<HTMLDivElement>(null);
  const button=useRef<HTMLButtonElement>(null);
  const bubble=useRef<HTMLSpanElement>(null);
  const menu=useRef<HTMLDivElement>(null);
  const cat=useRef<ReturnType<typeof mountEnhancedCat>|null>(null);

  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [following,setFollowing]=useState(false);

  const search=query.toLowerCase().trim().replace(/^(please )?(open|show me|show|go to|find|take me to) (the )?/,'');
  const matches=apps.filter(([id,label])=>search
    ? label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(search)||id.includes(search)
    : ['projects','contact','resume'].includes(id));
  const action=following&&search==='stop following'
    ? 'Follow'
    : actions.find(([name])=>name.toLowerCase()===(search==='run'?'walk':search==='play'?'ball':search))?.[0];

  const labelFor=(name:CatCommand)=>name==='Follow'&&following?'Stop':name;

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

  useEffect(()=>{
    if(!open)return;
    const panel=menu.current!;
    function place(){
      const r=button.current!.getBoundingClientRect();
      const w=panel.offsetWidth,h=panel.offsetHeight;
      const left=Math.max(9,Math.min(innerWidth-w-9,r.left+r.width/2-w/2));
      const top=r.top>h+20?r.top-h-11:Math.min(r.bottom+10,innerHeight-h-9);
      panel.style.left=left+'px';
      panel.style.top=Math.max(9,top)+'px';
    }
    const observer=new ResizeObserver(place);
    observer.observe(panel);
    place();
    const outside=(e:Event)=>{
      if(e.target instanceof Node&&!panel.contains(e.target)&&!button.current?.contains(e.target)){
        setOpen(false);
        cat.current?.resume();
      }
    };
    const escape=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){
        setOpen(false);
        cat.current?.resume();
        button.current?.focus();
      }
    };
    const stop=new AbortController(),options={signal:stop.signal};
    document.addEventListener('pointerdown',outside,options);
    document.addEventListener('focusin',outside,options);
    document.addEventListener('keydown',escape,options);
    window.addEventListener('resize',place,options);
    return ()=>{observer.disconnect();stop.abort()};
  },[open]);

  useEffect(()=>{
    function chase(){
      setFollowing(false);
      setOpen(false);
    }
    window.addEventListener('portfolio:chase-pip',chase);
    return ()=>window.removeEventListener('portfolio:chase-pip',chase);
  },[]);

  function close(){
    setOpen(false);
    cat.current?.resume();
    button.current?.focus({preventScroll:true});
  }
  function perform(name:CatCommand){
    close();
    cat.current?.act(name);
    setFollowing(Boolean(cat.current?.following()));
  }
  function pourMilk(){
    close();
    setFollowing(false);
    window.dispatchEvent(new Event('portfolio:cat-milk'));
  }
  function visit(id:Id){
    close();
    launch(id);
  }

  return <div className="kitten-layer" inert={!enabled||!entered||Boolean(current)} aria-hidden={!enabled||undefined} style={{visibility:enabled?undefined:'hidden'}}>
    {/* Wooden nap stool that slides up only when Nap is clicked */}
    <CatNapStool/>

    {/* Ceramic cat meal & milk bowl on the desktop floor */}
    <CatBowl/>

    {/* Dynamic soft contact shadow aligned to the nearest surface beneath the paws */}
    <div className="cat-contact-shadow" ref={shadow} aria-hidden="true"/>

    <div className="desk-kitten" ref={root} data-window-open={current?'true':undefined}>
      <button
        ref={button}
        type="button"
        aria-label="Mochi, desktop cat"
        title="Mochi · Rub back-and-forth to pet, drag by scruff, or click for controls"
        aria-expanded={open}
        aria-controls={open?'mochi-actions':undefined}
        onClick={event=>{
          if(open){close();return}
          if(cat.current?.toggleMenu(event.detail===0)){
            setFollowing(cat.current.following());
            setQuery('');
            setOpen(true);
          }
        }}>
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
      <button type="button" className="kitten-bell" hidden aria-label="Remove bell and try again" title="Remove Mochi’s bell for one quiet chase">
        <BellOff size={14} aria-hidden="true"/> Remove bell <span>and try again</span>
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

    {open&&<div role="group" aria-label="Mochi’s controls" className="kitten-panel" ref={menu} id="mochi-actions">
      <header>
        <PawPrint size={19}/> Mochi
        <button
          type="button"
          className="kitten-follow-pill"
          aria-pressed={following}
          onClick={()=>perform('Follow')}>
          <MousePointer2 size={14}/>{following?'Following':'Follow'}
        </button>
        <button aria-label="Close cat controls" onClick={close}><X size={17}/></button>
      </header>
      <div className="kitten-tricks">
        {actions.map(([name,Icon])=><button key={name} aria-pressed={name==='Follow'?following:undefined} onClick={()=>perform(name)}>
          <Icon size={17}/>{labelFor(name)}
        </button>)}
        <button type="button" onClick={pourMilk} disabled={Boolean(current)}>
          <Milk size={17}/>Milk
        </button>
      </div>
      <form onSubmit={e=>{
        e.preventDefault();
        if(action)perform(action);
        else if(matches.length&&search)visit(matches[0][0]);
      }}>
        <input
          type="text"
          aria-label="Ask Mochi to open an app or do a trick"
          placeholder="Try “open terminal”"
          value={query}
          maxLength={52}
          autoComplete="off"
          onChange={e=>setQuery(e.target.value)}/>
        <button aria-label="Run command" disabled={!search||(!matches.length&&!action)}><ArrowRight size={17}/></button>
      </form>
      <div className="kitten-links">
        {action
          ? <button onClick={()=>perform(action)}>{labelFor(action)}</button>
          : matches.length
            ? matches.slice(0,3).map(([id,label])=><button key={id} onClick={()=>visit(id)}>{label}</button>)
            : <span>Try an app name or a trick above.</span>}
      </div>
      <footer>
        Type <code>meow</code> in Terminal!
        <button onClick={()=>{close();onHide()}}>Hide cat</button>
      </footer>
    </div>}
  </div>;
}
