'use client';
import {useEffect,useState} from 'react';
import {ExternalLink,RotateCw} from 'lucide-react';
import {CatLoader} from './CatLoader';
// Equirectangular paths projected from Natural Earth 1:110m Admin 0 countries.
// https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/
import paths from './country-paths.json';
// Counts adapted from FM CyberSecurity's summary.json (CC BY 4.0), also credited below.
import snapshot from './incident-snapshot.json';
import './threat-map.css';

type Country=typeof snapshot.countries[number];
type Entry={code:string;name:{en:string};last12Months:number};
const format=new Intl.NumberFormat('en-US');
const feed='https://fmcybersecurity.com/data/attacks/summary.json';
const colors=['#d4e2e9','#8bccbf','#369b94','#196a8e','#143d64'];
function tone(n:number){
  return colors[n>=500?4:n>=100?3:n>=10?2:n>0?1:0];
}
function readSummary(body:{updated:string;world:{last12Months:number};countries:Entry[]}){
  const total=body.world.last12Months;
  if(!/^\d{4}-\d\d-\d\d$/.test(body.updated)||!Number.isSafeInteger(total)||!body.countries.length)throw new Error();
  const countries=body.countries.map(({code,name,last12Months})=>{
    if(!/^[A-Z]{2}$/.test(code)||typeof name.en!=='string'||!Number.isSafeInteger(last12Months))throw new Error();
    return {code,name:name.en,count:last12Months};
  });
  return {updated:body.updated,total,countries};
}

export function ThreatMap(){
  const [data,setData]=useState(snapshot);
  const [attempt,setAttempt]=useState(0);
  const [state,setState]=useState<'loading'|'ready'|'saved'>('loading');
  const [selection,select]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    const timer=window.setTimeout(()=>controller.abort(),8500);
    let active=true;
    fetch(feed,{signal:controller.signal,referrerPolicy:'no-referrer',cache:attempt?'reload':'default'})
      .then(async response=>{
        if(!response.ok)throw new Error();
        const fresh=readSummary(await response.json());
        if(!active)return;
        setData(previous=>fresh.updated>=previous.updated?fresh:previous);
        setState('ready');
      }).catch(()=>{if(active)setState('saved')}).finally(()=>clearTimeout(timer));
    return ()=>{active=false;controller.abort();clearTimeout(timer)};
  },[attempt]);
  const countries=new Map<string,Country>(data.countries.map(item=>[item.code,item]));
  const current=countries.get(selection)??data.countries[0];
  const loading=state==='loading';
  return <section className="threat-map">
    <header>
      <div><h3>Reported cyberattacks</h3><p>{format.format(data.total)} worldwide over the last 12 months</p></div>
      <button disabled={loading} onClick={()=>{setState('loading');setAttempt(n=>n+1)}}><RotateCw size={16}/> Refresh</button>
    </header>
    <div className="threat-atlas">
      <svg viewBox="-5 -8 1090 448" role="img" aria-label="Reports by affected country. Select a country in the list below for its count.">
        {Object.entries(paths).map(([code,d])=>{
          const item=countries.get(code);
          return <path key={code} d={d} fill={tone(item?.count??0)} data-selected={code===current.code}
            onClick={item?()=>select(code):undefined}>
            {item&&<title>{item.name} · {format.format(item.count)}</title>}
          </path>;
        })}
      </svg>
      <ul aria-label="Reported attacks per country">{['No data','1–9','10–99','100–499','500+'].map((label,i)=>
        <li key={label}><i style={{background:colors[i]}}/>{label}</li>)}</ul>
    </div>
    <div className="atlas-readout">
      <select aria-label="Country or region" value={current.code} onChange={event=>select(event.target.value)}>
        {data.countries.map(row=><option key={row.code} value={row.code}>{row.name}</option>)}
      </select>
      <strong aria-live="polite">{format.format(current.count)} {current.count===1?'report':'reports'}</strong>
    </div>
    <div className="atlas-status">
      {loading?<CatLoader label="Checking for updates" compact/>:
        <span role="status">{state==='saved'?'Update unavailable. Showing saved data from ':'Updated '}{data.updated}</span>}
      <a href="https://cybermap.kaspersky.com/en/" target="_blank" rel="noreferrer">Open live globe <ExternalLink size={16}/></a>
    </div>
    <small>Daily reports from <a href="https://fmcybersecurity.com/en/insights/attacks/" target="_blank" rel="noreferrer">FM CyberSecurity</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Country coverage varies.</small>
  </section>;
}
