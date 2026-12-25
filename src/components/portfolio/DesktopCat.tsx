'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,Heart,Footprints,MousePointer2,Moon,Mountain,PawPrint,Armchair,X} from 'lucide-react';
import {mountCat,type CatAction} from './cat-motion';
import {saveDeskPreference,useDeskPreference} from './desk-preferences';
import './desktop-cat.css';

const actions=[
  ['Pet',Heart],['Walk',Footprints],['Climb',Mountain],
  ['Perch',Armchair],['Follow',MousePointer2],['Nap',Moon]
] as const;

type Props<Id extends string>={
  current:string|null; apps:ReadonlyArray<readonly [Id,string]>; launch:(id:Id)=>void;
};

export function DesktopCat<Id extends string>(props:Props<Id>){
  const enabled=useDeskPreference('hf-cat','on')==='on';
  const [remind,setRemind]=useState(false);
  useEffect(()=>{
    if(!remind)return;
    const timer=setTimeout(()=>setRemind(false),6000);
    return ()=>clearTimeout(timer);
  },[remind]);
  if(enabled)return <Companion {...props} onHide={()=>{
    setRemind(true);
    saveDeskPreference('hf-cat','off');
  }}/>;
  return remind&&!props.current?<div role="status" className="kitten-reminder">
    <PawPrint size={18} aria-hidden="true"/>
    <span>Mochi is hidden. Bring the cat back in <strong>Settings → Companions</strong>.</span>
  </div>:null;
}

function Companion<Id extends string>({current,apps,launch,onHide}:Props<Id>&{onHide:()=>void}){
  const root=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  const button=useRef<HTMLButtonElement>(null),bubble=useRef<HTMLSpanElement>(null);
  const menu=useRef<HTMLDivElement>(null);
  const cat=useRef<ReturnType<typeof mountCat>|null>(null);
  const [open,setOpen]=useState(false),[query,setQuery]=useState('');
  const [following,setFollowing]=useState(false);
  const search=query.toLowerCase().trim().replace(/^(please )?(open|show me|show|go to|find|take me to) (the )?/,'');
  const matches=apps.filter(([id,label])=>search?
    label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(search)||id.includes(search)
    :['projects','contact','resume'].includes(id));
  const action=following&&search==='stop following'?'Follow':actions.find(([name])=>name.toLowerCase()===(search==='run'?'walk':search))?.[0];

  const labelFor=(name:CatAction)=>name==='Follow'&&following?'Stop following':name;

  useEffect(()=>{
    const controller=mountCat(root.current!,button.current!,canvas.current!,bubble.current!);
    cat.current=controller;
    return ()=>{controller.destroy();cat.current=null};
  },[]);
  useEffect(()=>{cat.current?.window(current)},[current]);
  useEffect(()=>{
    if(!open)return;
    const panel=menu.current!;
    function place(){
      const r=button.current!.getBoundingClientRect();
      const w=panel.offsetWidth,h=panel.offsetHeight;
      const left=Math.max(9,Math.min(innerWidth-w-9,r.left+r.width/2-w/2));
      const top=r.top>h+20?r.top-h-11:Math.min(r.bottom+10,innerHeight-h-9);
      panel.style.left=left+'px';panel.style.top=Math.max(9,top)+'px';
    }
    const observer=new ResizeObserver(place);observer.observe(panel);place();
    const outside=(e:Event)=>{
      if(e.target instanceof Node&&!panel.contains(e.target)&&!button.current?.contains(e.target)){
        setOpen(false);cat.current?.resume();
      }
    };
    const escape=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){setOpen(false);cat.current?.resume();button.current?.focus()}
    };
    const stop=new AbortController(),options={signal:stop.signal};
    document.addEventListener('pointerdown',outside,options);
    document.addEventListener('focusin',outside,options);
    document.addEventListener('keydown',escape,options);
    window.addEventListener('resize',place,options);
    return ()=>{observer.disconnect();stop.abort()};
  },[open]);
  function close(){
    setOpen(false);cat.current?.resume();button.current?.focus({preventScroll:true});
  }
  function perform(name:CatAction){close();cat.current?.act(name)}
  function visit(id:Id){close();launch(id)}

  return createPortal(<>
    <div className="desk-kitten" ref={root} data-no-spider="" aria-hidden={current?true:undefined}>
      <button ref={button} type="button" aria-label="Mochi, desktop cat" title="Mochi · Click for help or drag to play"
        disabled={!!current} aria-expanded={open} aria-controls={open?'mochi-actions':undefined}
        onClick={event=>{
          if(open){close();return}
          if(cat.current?.toggleMenu(event.detail===0)){setFollowing(cat.current.following());setQuery('');setOpen(true)}
        }}>
        <canvas ref={canvas} aria-hidden="true"/>
      </button>
      <span className="kitten-speech" role="status" ref={bubble} hidden/>
    </div>
    {open&&!current&&<div role="group" aria-label="Mochi’s controls" className="kitten-panel" ref={menu} id="mochi-actions" data-no-spider="">
      <header><PawPrint size={19}/> Mochi
        <button aria-label="Close cat controls" onClick={close}><X size={17}/></button>
      </header>
      <div className="kitten-tricks">
        {actions.map(([name,Icon])=><button key={name} onClick={()=>perform(name)}><Icon size={17}/>{labelFor(name)}</button>)}
      </div>
      <form onSubmit={e=>{e.preventDefault();if(action)perform(action);else if(matches.length&&search)visit(matches[0][0])}}>
        <input type="text" aria-label="Ask Mochi to open an app or do a trick" placeholder="Try “open terminal”" value={query}
          maxLength={52} autoComplete="off" onChange={e=>setQuery(e.target.value)}/>
        <button aria-label="Run command" disabled={!search||(!matches.length&&!action)}><ArrowRight size={17}/></button>
      </form>
      <div className="kitten-links">
        {action?<button onClick={()=>perform(action)}>{labelFor(action)}</button>:matches.length?
          matches.slice(0,3).map(([id,label])=><button key={id} onClick={()=>visit(id)}>{label}</button>):
          <span>Try an app name or a trick above.</span>}
      </div>
      <footer>Try the Terminal or “Husnain Fiaz”.<button onClick={onHide}>Hide cat</button></footer>
    </div>}
  </>,document.body);
}
