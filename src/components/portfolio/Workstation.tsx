'use client';
import {useState} from 'react';
import {CatReaction} from './CatReaction';

export function Computer(){
  return <svg viewBox="0 0 340 318" fill="none" stroke="#172f44" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <ellipse cx="168" cy="270" rx="149" ry="15" fill="#829ba4" opacity=".2" stroke="none"/>
    <path fill="#608fba" d="M69 203l156-3 39-19 1 43-48 24-149-1Z"/>
    <path fill="#d8eaf5" d="M67 200h155v46H67z"/><path d="M80 214h43m-43 7h43m-43 7h43m67-14h20"/>
    <path d="M239 214l.2 14m7-17v14m7-18v14"/>
    <path fill="#82b1d0" d="M43 63q0-9 11-12l45-13 162 1q18 0 17 16l-2 121q0 12-9 15l-45 20-173-8Z"/>
    <path d="M216 58l53-17m-20 43v35m7-38v35m7-38v35"/>
    <path fill="#bfdaee" d="M39 68q0-12 14-12l164 2q15 0 15 15l-2 124q0 15-17 14l-162-2q-14 0-14-14Z"/>
    <path d="M48 98V72q0-7 9-7h31" stroke="white" strokeWidth="5"/>
    <path fill="#7493ab" d="M59 85q0-12 12-12l123 2q16 0 16 13l-1 70q0 13-14 13l-125-2q-12 0-12-12Z"/>
    <path fill="#e2f6e8" d="M67 92q0-10 13-10l115 2q14 0 14 12l-1 62q0 12-13 12l-118-1q-11 0-11-11Z"/>
    <g stroke="#305c55" strokeWidth="5"><path d="M88 107l15 13-15 13"/><path className="cursor-dash" d="M113 134h24"/></g>
    <path d="M191 94l-19 19m22-9-13 13" stroke="white" strokeWidth="5"/>
    <path d="M54 185h36m-36 7h36m54-4h41" strokeWidth="4"/>
    <circle cx="205" cy="188" r="6" fill="#91d5b0"/>
    <path d="M257 189c42-6 8 28 30 30s29 5 23 26"/>
    <path fill="#f7dbad" d="M24 266l39-33 154 2 10 34-7 10H31q-8 0-7-13Z"/>
    <path fill="#fff3d8" d="M24 267l37-37 155 2 11 37Z"/>
    {[0,1,2].map(i=><path key={i} strokeWidth="5" strokeDasharray="6 9" d={'M'+(64-i*9)+' '+(239+i*10)+'h'+(143+i*10)}/>)}
    <path fill="#99cabe" d="M266 264q5-32 34-28 19 3 19 26 0 12-25 13t-28-11Z"/>
    <path d="M276 247q19-3 41 5m-18-15-5 11"/>
    <path fill="#ffda80" d="M225 145l6 10 13 1-9 9 1 13-12-6-11 5 3-13-8-9 12-1Z"/>
    <g fill="#ffdf87"><path d="M24 115q-1 15-13 17 12 3 12 17 2-13 13-16-11-3-12-18ZM302 63q0 17-13 20 13 2 14 17 1-15 12-18-12-4-13-19Z"/></g>
    <path d="M34 46l-9-11m20 5-1-15m-18 32-12-4m288 108 10-10m-9 22 17-2"/>
  </svg>;
}

const unknown='Unknown command. Did a cat walk across your keyboard?';
const help='Try whoami, projects, ctf, map, play, or clear.';
export function Terminal({visit}:{visit:(id:'projects'|'ctfs'|'map'|'arcade')=>void}){
  const [lines,setLines]=useState<string[]>([]);
  const [command,setCommand]=useState('');
  function run(value:string){
    const cmd=value.trim().toLowerCase();
    setCommand('');
    if(!cmd)return;
    if(cmd==='clear'){setLines([]);return}
    if(cmd==='projects'||cmd==='map')return visit(cmd);
    if(cmd==='ctf')return visit('ctfs');
    if(cmd==='play')return visit('arcade');
    const result=cmd==='whoami'?'Husnain Fiaz · BSCS undergraduate · Web security and red teaming':
      cmd==='help'||cmd==='ls'?help:unknown;
    setLines(old=>[...old.slice(-8),'> '+cmd,result]);
  }
  return <div className="toy-terminal">
    <p>{help}</p>
    <div role="log" aria-label="Command history">{lines.map((line,i)=>
      line===unknown&&i===lines.length-1
        ?<div key={i} className="terminal-mistake"><CatReaction cat="explain"/>{line}</div>
        :<div key={i}>{line}</div>)}</div>
    <form onSubmit={e=>{e.preventDefault();run(command)}}>
      <label htmlFor="toy-command">visitor &gt;</label>
      <input id="toy-command" autoComplete="off" spellCheck={false} value={command} maxLength={60} onChange={e=>setCommand(e.target.value)}/>
      <button>Run</button>
    </form>
    <div className="prompt-keys">{['whoami','projects','ctf','map','play','clear'].map(key=><button key={key} onClick={()=>run(key)}>{key}</button>)}</div>
  </div>;
}
