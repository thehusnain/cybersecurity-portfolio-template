'use client';

import {useEffect,useRef,useState} from 'react';
import {DesktopGlyph} from './DesktopGlyph';
import {Sun, CloudSun, Cloud, CloudRain, CloudSnow, CloudLightning, CloudFog, Volume2, VolumeX, Wifi, WifiOff} from 'lucide-react';
import {ClockFace,TrayCalendar} from './TrayCalendar';
import './system-tray.css';

type Current={temperature_2m:number;weather_code:number;relative_humidity_2m:number;precipitation:number;wind_speed_10m:number};
type Panel='Weather'|'Volume'|'Wi-Fi'|'Calendar';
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
  const root=useRef<HTMLDivElement>(null),lastVolume=useRef(.7),requestedLocation=useRef(false);
  useEffect(()=>{
    let timer:ReturnType<typeof setTimeout>;
    const tick=()=>{const date=new Date();setNow(date);timer=setTimeout(tick,1000-(date.getTime()%1000)+5)};
    tick();
    const info=(navigator as Navigator & {connection?:NetInfo}).connection;
    const sync=()=>{setOffline(!navigator.onLine);setConnection(!navigator.onLine?'Offline':info?.type==='wifi'?'Online via Wi-Fi':info?.type==='ethernet'?'Online via Ethernet':info?.type==='cellular'?'Online via mobile data':'Browser online')};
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
    }catch(e){setError((e as {code?:number})?.code===1?'Allow location in your browser’s site settings to see local weather.':'Weather is unavailable right now.')}
    finally{setBusy(false)}
  }
  const [sky,WeatherIcon]=condition(weather?.weather_code??0);
  const Speaker=volume===0?VolumeX:Volume2;
  const buttons=[['Weather','weather'],['Volume','volume'],['Wi-Fi','wifi']] as const;
  return <div className="system-tray" ref={root} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setPanel(null)}}>
    {buttons.map(([label,icon])=><div className="tray-anchor" key={label}>
      <button data-opening-sound={panel!==label?true:undefined} type="button" className="tray-icon" aria-label={label} aria-expanded={panel===label} onClick={()=>{
        const opening=panel!==label;
        setPanel(opening?label:null);
        if(opening&&label==='Weather'&&!weather&&!busy&&!requestedLocation.current){
          requestedLocation.current=true;
          void locate();
        }
      }}>
        <span className="tray-art" data-icon={icon} data-inactive={(label==='Volume'&&volume===0)||(label==='Wi-Fi'&&offline)}>
          <DesktopGlyph name={icon}/>
        </span>
        <span className="tray-label">{label}{label==='Weather'&&weather&&<small> {Math.round(weather.temperature_2m)}°</small>}</span>
      </button>
      {panel===label&&<section className={'tray-pop tray-'+(label==='Wi-Fi'?'network':label.toLowerCase())} aria-label={label+' settings'}>
        {label==='Wi-Fi'&&<><div className="network-mark" data-offline={offline}>{offline?<WifiOff size={23}/>:<Wifi size={23}/>}</div><div className="network-copy"><small>NETWORK STATUS</small><h2>Connection</h2><p role="status"><i data-offline={offline}/>{connection}</p><span>{offline?'Check your internet connection.':'Your browser is connected to the web.'}</span></div></>}
        {label==='Volume'&&<><header className="tray-title-row"><span className="tray-title-icon"><Speaker size={18}/></span><div><small>SOUND SETTINGS</small><h2>Volume</h2></div><output>{Math.round(volume*100)}%</output></header><div className="volume-controls"><button type="button" aria-label={volume?'Mute sound':'Unmute sound'} onClick={()=>{if(volume){lastVolume.current=volume;onVolume(0)}else onVolume(lastVolume.current)}}><Speaker size={19}/></button><input type="range" min="0" max="100" value={Math.round(volume*100)} aria-label="Portfolio volume" aria-valuetext={Math.round(volume*100)+' percent'} onChange={e=>onVolume(Number(e.target.value)/100)}/></div><p className="tray-hint">Drag the slider to set desktop sound.</p></>}
        {label==='Weather'&&<>{weather?<><header className="weather-heading"><span className="weather-mark"><WeatherIcon size={26}/></span><div><small>LOCAL FORECAST</small><strong>{Math.round(weather.temperature_2m)}°C</strong><span>{sky}</span></div><button disabled={busy} onClick={locate}>{busy?'Updating…':'Refresh'}</button></header><dl>{[['Humidity',weather.relative_humidity_2m+'%'],['Precip',weather.precipitation+' mm'],['Wind',Math.round(weather.wind_speed_10m)+' km/h']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>:<div className="weather-empty"><span className="weather-mark"><CloudSun size={25}/></span><div><small>LOCAL FORECAST</small><strong>Weather nearby</strong><p role="status">{busy?'Finding your local forecast…':error||'Allow location to see current conditions.'}</p>{!busy&&error&&<button onClick={locate}>Try again</button>}</div></div>}
          {weather&&error&&<p role="status" className="tray-hint">{error}</p>}</>}
      </section>}
    </div>)}
    <div className="tray-anchor clock-anchor">
      <button type="button" className="tray-clock" aria-label="Calendar" data-opening-sound aria-expanded={panel==='Calendar'} onClick={()=>setPanel(panel==='Calendar'?null:'Calendar')}>
        {now&&<><ClockFace date={now}/><span className="tray-date">{now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</span></>}
      </button>
      {panel==='Calendar'&&now&&<TrayCalendar today={now}/>}
    </div>
  </div>
}
