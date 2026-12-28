'use client';
import {createContext,useContext,useEffect,useState,type ReactNode} from 'react';
import {projects as defaultProjects} from './data';

type Entry={id:string;kind:'project'|'achievement';title:string;label:string;summary:string;description:string;link:string;stack:string;rank:string};
function isEntry(value:unknown):value is Entry{
  if(!value||typeof value!=='object')return false;
  const row=value as Record<string,unknown>;
  return (row.kind==='project'||row.kind==='achievement')&&['id','title','label','summary','description','link','stack','rank'].every(key=>typeof row[key]==='string')&&(!row.link||/^https?:\/\//i.test(String(row.link)));
}
const initial={stars:null as number|null,projects:defaultProjects.map((p,i)=>({...p,id:'fallback-'+i})),logging:false};
const Content=createContext(initial);
export const usePortfolioContent=()=>useContext(Content);
function fromEntries(entries:Entry[],logging:boolean,stars:unknown){
  const projects=entries.length?entries.filter(e=>e.kind==='project').map(e=>({id:e.id,title:e.title,type:e.label,short:e.summary,description:e.description,github:e.link,stack:e.stack.split(',').map(s=>s.trim()).filter(Boolean)})):initial.projects;
  return {projects,logging,stars:typeof stars==='number'&&Number.isSafeInteger(stars)&&stars>=0?stars:null};
}
export function PortfolioContent({children}:{children:ReactNode}){
  const [content,setContent]=useState(initial);
  useEffect(()=>{
    const abort=new AbortController();
    fetch('/api/portfolio',{signal:abort.signal,cache:'no-store'}).then(async r=>{
      if(!r.ok)return;
      const data=await r.json() as {entries?:unknown;logging?:boolean;stars?:number}|null;
      if(!abort.signal.aborted&&data&&Array.isArray(data.entries)&&data.entries.every(isEntry))setContent(fromEntries(data.entries,data.logging===true,data.stars));
    }).catch(()=>{/* The bundled archive stays available offline. */});
    return ()=>abort.abort();
  },[]);
  return <Content.Provider value={content}>{children}</Content.Provider>;
}
