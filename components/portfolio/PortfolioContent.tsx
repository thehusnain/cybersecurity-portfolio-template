'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {projects as defaultProjects,certificates,ctfs,type Evidence} from './data';
const defaultHonors=[
  {rank:'02',suffix:'nd',label:'Web & mobile development',record:certificates[0]},
  {rank:'04',suffix:'th',label:'Ignite hands-on workshop',record:certificates[1]},
  {rank:'07',suffix:'th',label:'Solo standing · 19 Nov 2026',record:{...ctfs.find(c=>c.title==='Pointer Overflow CTF')!,image:'ctfs/po-ctf-scoreboard.png',original:'ctfs/po-ctf-scoreboard.png'}},
];

type Entry={id:string;kind:'project'|'achievement';title:string;label:string;summary:string;description:string;link:string;stack:string;rank:string};
function isEntry(value:unknown):value is Entry{
  if(!value||typeof value!=='object')return false;
  const row=value as Record<string,unknown>;
  return (row.kind==='project'||row.kind==='achievement')&&['id','title','label','summary','description','link','stack','rank'].every(key=>typeof row[key]==='string')&&(!row.link||/^https?:\/\//i.test(String(row.link)));
}
type Honor={rank:string;suffix:string;label:string;record:Evidence};
const initial={projects:defaultProjects.map((p,i)=>({...p,id:'p'+i})),honors:defaultHonors as Honor[],logging:false};
const Content=createContext(initial);
export const usePortfolioContent=()=>useContext(Content);
function fromEntries(entries:Entry[],logging:boolean){
  const projects=entries.filter(e=>e.kind==='project').map(e=>({id:e.id,title:e.title,type:e.label,short:e.summary,description:e.description,github:e.link,stack:e.stack.split(',').map(s=>s.trim()).filter(Boolean)}));
  const honors=entries.filter(e=>e.kind==='achievement').map(e=>{
    const original=/^a[0-2]$/.test(e.id)?defaultHonors[Number(e.id.slice(1))].record:undefined;
    const rank=/^(\d+)(st|nd|rd|th)$/i.exec(e.rank);
    return {rank:rank?.[1]??e.rank,suffix:rank?.[2]??'',label:e.label,record:{image:'',...original,title:e.title,description:e.description,meta:e.summary}};
  });
  return {projects,honors,logging};
}
export function PortfolioContent({children}:{children:ReactNode}){
  const [content,setContent]=useState(initial);
  useEffect(()=>{
    const abort=new AbortController();
    fetch('/api/portfolio',{signal:abort.signal,cache:'no-store'}).then(async r=>{
      if(!r.ok)return;
      const data=await r.json() as {entries?:unknown;logging?:boolean}|null;
      if(!abort.signal.aborted&&data&&Array.isArray(data.entries)&&data.entries.length&&data.entries.every(isEntry))setContent(fromEntries(data.entries,data.logging===true));
    }).catch(()=>{/* The bundled archive stays available offline. */});
    return ()=>abort.abort();
  },[]);
  return <Content.Provider value={content}>{children}</Content.Provider>;
}
