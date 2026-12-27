'use client';
import {useEffect,useRef,useState} from 'react';
import {CircleHelp,X} from 'lucide-react';
import {InkIcon} from './Drawings';
import './desktop-guide.css';

const tips=[
  ['about','About Me','Open the journal, peel the tape, and turn the pages.'],
  ['web','Search','Try “Activate gravity” to drop the search page.'],
  ['arcade','Web Weaver','Trace each strand once to finish a web.'],
  ['attacks','Attacks','Compare normal requests, attack payloads and defenses.'],
  ['model','Prompt Vault','Chat with Pip to unlock the vault. Open the guidebook to learn about prompt injection.'],
  ['map','Threat Map','Explore reported cyberattacks by country.'],
  ['settings','Settings','Change wallpaper or show and hide the cat and spider.'],
] as const;
export function DesktopGuide({visit}:{visit:(id:typeof tips[number][0])=>void}){
  const [open,setOpen]=useState(false);
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!open)return;
    function outside(e:PointerEvent){if(!root.current?.contains(e.target as Node))setOpen(false)}
    function escape(e:KeyboardEvent){if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}}
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)};
  },[open]);
  return <div className="guide" ref={root} data-no-spider onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
    <button className="guide-toggle" ref={trigger} onClick={()=>setOpen(!open)} aria-expanded={open}><CircleHelp/> Desk guide</button>
    {open&&<aside aria-label="Desk guide">
      <header>Things to try<button aria-label="Close guide" onClick={()=>{setOpen(false);trigger.current?.focus()}}><X/></button></header>
      {tips.map(([id,title,tip])=><button key={id} onClick={()=>{setOpen(false);visit(id)}}><InkIcon name={id}/><span><strong>{title}</strong>{tip}</span></button>)}
      <p>Click Mochi to open an app or try a trick. Drag the cat onto the Terminal or Husnain’s name. Mochi hops down after a short rest.</p>
      <p>Click the robins to start a chase. When Mochi is on the floor, choose “Remove bell” to help sneak up on the pair.</p>
      <p>Click or double-tap an empty spot to make the spider jump. Press Escape to close a window.</p>
      <p>Pixel Cat Loaf cursor by <a href="https://sweezy-cursors.com/" target="_blank" rel="noopener noreferrer"><u>Sweezy Cursors</u></a></p>
    </aside>}
  </div>;
}
