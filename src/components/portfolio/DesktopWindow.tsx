'use client';
import {useCallback,useRef,useState,type ReactNode} from 'react';
import {Maximize2,Minus,Minimize2,X} from 'lucide-react';
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog';
import {DeskTitle} from './DeskApps';

function dockItem(app:string){
  const icon=document.querySelector<HTMLElement>('[data-launch="'+app+'"]');
  return icon?.getClientRects().length?icon:document.querySelector<HTMLElement>('.apps-trigger');
}
function dockFrame(win:HTMLElement,app:string){
  const dock=dockItem(app)?.getBoundingClientRect();
  const x=(dock?dock.x+dock.width/2:innerWidth/2)-win.offsetLeft;
  const y=(dock?dock.y+dock.height/2:innerHeight)-win.offsetTop;
  return {transform:'translate('+x+'px,'+y+'px) scale(.08,.04)',opacity:0};
}
const resting={transform:'none',opacity:1};
const moving=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;

export function DesktopWindow({app,title,className,children,finish}:{
  app:string;title:ReactNode;className:string;children:ReactNode;finish:(minimize:boolean)=>void;
}){
  const windowRef=useRef<HTMLDivElement>(null);
  const closing=useRef<Animation|null>(null);
  const [max,setMax]=useState(false);
  const leaving=useRef(false);
  const journal=app==='about';
  // The dialog portal mounts after the window component. Animate on attachment
  // so the first launch and a restored window use the same Dock origin.
  const attach=useCallback((win:HTMLDivElement|null)=>{
    windowRef.current=win;
    if(!win)return;
    leaving.current=false;
    const opening=moving()?win.animate([dockFrame(win,app),resting],{
      duration:400,easing:'cubic-bezier(.19,.84,.32,1.04)'
    }):null;
    function recenter(){
      win?.style.removeProperty('left');
      win?.style.removeProperty('top');
    }
    recenter();
    window.addEventListener('resize',recenter);
    return ()=>{
      opening?.cancel();
      const closingAnimation=closing.current;
      closing.current=null;
      if(closingAnimation?.playState==='finished'){
        requestAnimationFrame(()=>closingAnimation.cancel());
      }else{
        closingAnimation?.cancel();
      }
      window.removeEventListener('resize',recenter);
      windowRef.current=null;
    };
  },[app]);
  function dismiss(minimize=false){
    if(leaving.current)return;
    leaving.current=true;
    const win=windowRef.current;
    function complete(){
      finish(minimize);
      requestAnimationFrame(()=>dockItem(app)?.focus({preventScroll:true}));
    }
    if(!win||!moving()){complete();return}
    const {transform,opacity}=getComputedStyle(win);
    const fold=journal&&win.querySelector('.journal-binder');
    if(journal)win.dataset.closing='true';
    const anim=journal
      ?win.animate([{transform,opacity},{transform:'translateY(105vh) rotate(4deg)',opacity:0}],{
          duration:520,delay:fold?820:0,easing:'cubic-bezier(.52,.02,.82,.55)',fill:'forwards'
        })
      :win.animate([{transform,opacity},dockFrame(win,app)],{duration:285,easing:'cubic-bezier(.5,0,.8,.48)',fill:'forwards'});
    // Keep the invisible final frame until React removes or hides the window.
    closing.current=anim;
    anim.onfinish=complete;
  }
  return <Dialog open onOpenChange={open=>{if(!open)dismiss()}}>
    <DialogContent ref={attach} showCloseButton={journal} className={'os-window '+className} data-archive={app} data-max={max}
      onOpenAutoFocus={event=>{
        if(app!=='terminal'||!matchMedia('(pointer: fine)').matches)return;
        const target=windowRef.current?.querySelector<HTMLElement>('#toy-command, .linux-welcome');
        if(target){event.preventDefault();target.focus({preventScroll:true})}
      }}
      onCloseAutoFocus={event=>event.preventDefault()}>
      {!journal&&<div className="traffic" role="group" aria-label="Window controls">
        <button aria-label="Close" onClick={()=>dismiss()}><X/></button>
        <button aria-label="Minimize" onClick={()=>dismiss(true)}><Minus/></button>
        <button aria-label={max?'Restore size':'Maximize'} onClick={()=>setMax(!max)}>{max?<Minimize2/>:<Maximize2/>}</button>
      </div>}
      <DialogTitle className={journal?'sr-only':'os-title'} onDoubleClick={event=>{if(!getComputedStyle(event.currentTarget).getPropertyValue('--phone'))setMax(!max)}}>
        <DeskTitle>{title}</DeskTitle>
      </DialogTitle>
      <DialogDescription className="sr-only">Husnain’s portfolio application</DialogDescription>
      {children}
    </DialogContent>
  </Dialog>;
}
