'use client';

import {useEffect,useRef,useState} from 'react';
import {Sun, CloudSun, Cloud, CloudRain, CloudSnow, CloudLightning, CloudFog, Volume2, VolumeX, Wifi, WifiOff} from 'lucide-react';
import './system-tray.css';

type Current={temperature_2m:number;weather_code:number;relative_humidity_2m:number;precipitation:number;wind_speed_10m:number};
type Panel='Weather'|'Volume'|'Wi-Fi';
type NetInfo=EventTarget & {type?:string};
const fields=['temperature_2m','weather_code','relative_humidity_2m','precipitation','wind_speed_10m'] as const;
function condition(code:number){
  if(code===0)return ['Clear',Sun] as const;
  if(code<=2)return ['Partly cloudy',CloudSun] as const;
  if(code===3)return ['Cloudy',Cloud] as const;
  if(code<=48)return ['Fog',CloudFog] as const;
  if((code>=71&&code<=77)||code===85||code===86)return ['Snow',CloudSnow] as const;
  if(code>=95)return ['Thunderstorm',CloudLightning] as const;
  return [code<=57?'Drizzle':'Rain',CloudRain] as const;
}
export function SystemTray({volume,onVolume}:{volume:number;onVolume:(v:number)=>void}){
  const [panel,setPanel]=useState<Panel|null>(null),[now,setNow]=useState<Date|null>(null);
  const [connection,setConnection]=useState('Checking connection…'),[offline,setOffline]=useState(false);
  const [weather,setWeather]=useState<Current|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const root=useRef<HTMLDivElement>(null),lastVolume=useRef(.7);
  useEffect(()=>{
    let timer:ReturnType<typeof setTimeout>;
    const tick=()=>{const date=new Date();setNow(date);timer=setTimeout(tick,60000-(date.getTime()%60000)+20)};
    tick();
    const info=(navigator as Navigator & {connection?:NetInfo}).connection;
    const sync=()=>{setOffline(!navigator.onLine);setConnection(!navigator.onLine?'You are offline.':info?.type==='wifi'?'You are connected to Wi-Fi!':info?.type==='ethernet'?'Connected via Ethernet.':info?.type==='cellular'?'Connected via mobile data.':'Your browser is online.')};
    sync();window.addEventListener('online',sync);window.addEventListener('offline',sync);info?.addEventListener('change',sync);
    return()=>{clearTimeout(timer);window.removeEventListener('online',sync);window.removeEventListener('offline',sync);info?.removeEventListener('change',sync)};
  },[]);
  useEffect(()=>{
    if(!panel)return;
    const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setPanel(null)};
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){root.current?.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus();setPanel(null)}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)};
  },[panel]);
  async function locate(){
    if(!navigator.geolocation){setError('Location is unavailable in this browser.');return}
    setBusy(true);setError('');
    try{
      const pos=await new Promise<GeolocationPosition>((ok,fail)=>navigator.geolocation.getCurrentPosition(ok,fail,{enableHighAccuracy:false,maximumAge:600000,timeout:10000}));
      const params=new URLSearchParams({latitude:pos.coords.latitude.toFixed(1),longitude:pos.coords.longitude.toFixed(1),current:fields.join(','),wind_speed_unit:'kmh'});
      const response=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{signal:AbortSignal.timeout(10000),referrerPolicy:'no-referrer'});
      if(!response.ok)throw Error();
      const data=await response.json() as {current?:Current};
      const current=data.current;
      if(!current||!fields.every(field=>Number.isFinite(current[field])))throw Error();
      setWeather(current);
    }catch(e){setError((e as {code?:number})?.code===1?'Location permission was declined.':'Weather is unavailable right now.')}
    finally{setBusy(false)}
  }
  const [sky,WeatherIcon]=condition(weather?.weather_code??0);
  const Speaker=volume===0?VolumeX:Volume2;
  const buttons=[['Weather',Sun],['Volume',Speaker],['Wi-Fi',offline?WifiOff:Wifi]] as const;
  return <div className="system-tray" ref={root} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setPanel(null)}}>
    {buttons.map(([label,Icon])=><div className="tray-anchor" key={label}>
      <button data-opening-sound={panel!==label?true:undefined} type="button" className="tray-icon" aria-label={label} title={label} aria-expanded={panel===label} onClick={()=>setPanel(panel===label?null:label)}><Icon aria-hidden size={30} strokeWidth={1.7}/></button>
      {panel===label&&<section className={'tray-pop tray-'+(label==='Wi-Fi'?'network':label.toLowerCase())} aria-label={label+' settings'}>
        {label==='Wi-Fi'&&<><img src="/assets/desktop/network-dino.png" width="49" height="46" alt=""/><p role="status">{connection}</p></>}
        {label==='Volume'&&<><button type="button" aria-label={volume?'Mute sound':'Unmute sound'} onClick={()=>{if(volume){lastVolume.current=volume;onVolume(0)}else onVolume(lastVolume.current)}}><Speaker size={23}/></button><input type="range" min="0" max="100" value={Math.round(volume*100)} aria-label="Portfolio volume" aria-valuetext={Math.round(volume*100)+' percent'} onChange={e=>onVolume(Number(e.target.value)/100)}/></>}
        {label==='Weather'&&<>{weather?<><header><WeatherIcon size={34}/><div><strong>{Math.round(weather.temperature_2m)}°C</strong><small>{sky}</small></div><button disabled={busy} onClick={locate}>{busy?'Updating…':'Refresh'}</button></header><dl>{[['Humidity',weather.relative_humidity_2m+'%'],['Precip',weather.precipitation+' mm'],['Wind',Math.round(weather.wind_speed_10m)+' km/h']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>:<><strong>Local weather</strong><p>Use your approximate location for current conditions.</p><button onClick={locate} disabled={busy}>{busy?'Checking…':'Use my location'}</button></>}
          {error&&<p role="status">{error}</p>}<a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo ↗</a></>}
      </section>}
    </div>)}
    <time className="tray-clock" dateTime={now?.toISOString()}>{now&&<>{now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}<span>{now.toLocaleDateString('en-US',{month:'2-digit',day:'2-digit',year:'numeric'})}</span></>}</time>
  </div>
}
