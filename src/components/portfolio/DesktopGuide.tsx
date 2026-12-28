'use client';
import {useEffect,useRef,useState} from 'react';
import {X} from 'lucide-react';
import {InkIcon} from './Drawings';
import './desktop-guide.css';

const tips=[
  ['about','About Me','Open the journal, peel the tape, and turn the pages.'],
  ['web','Search','Try “Activate gravity” to drop the search page.'],
  ['attacks','Attacks','Compare normal requests, attack payloads and defenses.'],
  ['model','Prompt Vault','Chat with Pip to unlock the vault. Open the guidebook to learn about prompt injection.'],
  ['map','Threat Map','Explore reported cyberattacks by country.'],
  ['terminal','Terminal','Try help to see the commands, or type meow to call Mochi.'],
  ['settings','Settings','Choose a wallpaper or turn Mochi and the sound effects on or off.'],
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
  return <div className="guide" ref={root} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
    <button className="guide-toggle" ref={trigger} aria-label="Desk guide" title="Desk guide" onClick={()=>setOpen(!open)} aria-expanded={open}><InkIcon name="guide"/></button>
    {open&&<aside aria-label="Desk guide">
      <header>Things to try<button aria-label="Close guide" onClick={()=>{setOpen(false);trigger.current?.focus()}}><X/></button></header>
      {tips.map(([id,title,tip])=><button key={id} onClick={()=>{setOpen(false);visit(id)}}><InkIcon name={id}/><span><strong>{title}</strong>{tip}</span></button>)}
      <p>Click Mochi to open an app or try a trick. Choose Ball to play chase or Petal to watch Mochi catch a falling blossom under the tree.</p>
      <p>Click the robins to start a chase. The first time, the robins hear Mochi’s bell. When the pair returns, choose “Remove bell” for a quiet second try.</p>
      <p>Press Escape to close a window.</p>
      <p>Pixel Cat Loaf cursor by <a href="https://sweezy-cursors.com/" target="_blank" rel="noopener noreferrer"><u>Sweezy Cursors</u></a></p>
    </aside>}
  </div>;
}
