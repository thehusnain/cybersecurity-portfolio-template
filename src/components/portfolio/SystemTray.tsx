'use client';

import {useCallback,useEffect,useRef,useState} from 'react';
import type {KeyboardEvent as ReactKeyboardEvent} from 'react';
import {CatLoader} from './CatLoader';
import {Palette} from 'lucide-react';
import {Sun, CloudSun, Cloud, CloudRain, CloudSnow, CloudLightning, CloudFog, Volume2, VolumeX, Wifi, WifiOff} from 'lucide-react';
import {ClockFace,TrayCalendar} from './TrayCalendar';
import {SeasonIcon} from './SeasonIcon';
import {seasonValues,type Season} from './seasonal-types';
import {THEMES} from './themes';
import {useAnchoredPopover} from './popover-position';
import './system-tray.css';

type Current={temperature_2m:number;weather_code:number;relative_humidity_2m:number;precipitation:number;wind_speed_10m:number};
type Panel='Weather'|'Volume'|'Wi-Fi'|'Calendar'|'Season';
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
export function SystemTray({volume,onVolume,season,onSeason,withMusic,onMusic}:{withMusic:boolean;onMusic:(active:boolean)=>void;volume:number;onVolume:(v:number)=>void;season:Season|null;onSeason:(value:Season|null)=>void}){
  const [panel,setPanel]=useState<Panel|null>(null),[now,setNow]=useState<Date|null>(null);
  const [connection,setConnection]=useState('Checking connection…'),[offline,setOffline]=useState(false);
  const [weather,setWeather]=useState<Current|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const root=useRef<HTMLDivElement>(null),lastVolume=useRef(.7),requestedLocation=useRef(false);
  const lastTrigger=useRef<HTMLButtonElement|null>(null);
  const panelRef=useRef<HTMLElement|null>(null);
  const triggers=useRef<Partial<Record<Panel,HTMLButtonElement|null>>>({});
  const seasonOptionButtons=useRef<Array<HTMLButtonElement|null>>([]);
  const activeTrigger=useCallback(()=>panel?(triggers.current[panel]??lastTrigger.current):null,[panel]);
  useAnchoredPopover(panel,activeTrigger,panelRef);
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
  function chooseSeason(value:Season|null){
    onSeason(value);setPanel(null);
    root.current?.querySelector<HTMLButtonElement>('.season-button')?.focus();
  }
  function moveSeasonFocus(event:ReactKeyboardEvent<HTMLDivElement>){
    if(!['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(event.key))return;
    event.preventDefault();
    const current=seasonOptionButtons.current.findIndex(button=>button===document.activeElement);
    const selected=season?seasonValues.indexOf(season):-1,start=current<0?selected:current;
    const delta=event.key==='ArrowDown'||event.key==='ArrowRight'?1:-1;
    seasonOptionButtons.current[(start+delta+seasonValues.length)%seasonValues.length]?.focus();
  }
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
  useEffect(()=>{if(volume>0)lastVolume.current=volume},[volume]);
  function toggleMute(){
    if(volume){lastVolume.current=volume;onVolume(0)}else onVolume(lastVolume.current||.7);
  }
  const [sky,WeatherIcon]=condition(weather?.weather_code??0);
  const Speaker=volume===0?VolumeX:Volume2;
  const buttons=[['Weather','weather'],['Volume','volume'],['Wi-Fi','wifi']] as const;
  const contents=panel&&panel!=='Season'?<section ref={panelRef} id="tray-reader" className={'desk-instrument tray-reader instrument-'+(panel==='Wi-Fi'?'wifi':panel.toLowerCase())} aria-label={panel}>
    <h2 className="instrument-title">{panel==='Calendar'?'Time & date':panel}</h2>
    <button type="button" className="reader-close" aria-label="Close panel" onClick={()=>{lastTrigger.current?.focus();setPanel(null)}}>×</button>
        {panel==='Calendar'&&now&&<><div className="clock-display"><ClockFace date={now}/></div><TrayCalendar today={now}/></>}
      <section className="instrument-body">
        {panel==='Wi-Fi'&&<><div className="network-mark" data-offline={offline}>{offline?<WifiOff size={23}/>:<Wifi size={23}/>}</div><div className="network-copy"><small>NETWORK STATUS</small><h2>Connection</h2><p role="status"><i data-offline={offline}/>{connection}</p><span>{offline?'Check your internet connection.':'Your browser is connected to the web.'}</span></div></>}
        {panel==='Volume'&&<><header className="tray-title-row"><span className="tray-title-icon"><Speaker size={18}/></span><div><small>SOUND</small><h2>Master level</h2></div><output>{Math.round(volume*100)}%</output></header><div className="volume-controls"><button type="button" aria-pressed={volume===0} aria-label={volume?'Mute sound':'Unmute sound'} onClick={toggleMute}><Speaker size={17}/><span>{volume?'Mute':'Unmute'}</span></button><input type="range" min="0" max="100" value={Math.round(volume*100)} aria-label="Portfolio volume" aria-valuetext={Math.round(volume*100)+' percent'} onChange={e=>onVolume(Number(e.target.value)/100)}/></div><div className="level-meter" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} data-lit={i<Math.round(volume*24)}/>)}</div></>}
        {panel==='Weather'&&<>{busy?<CatLoader label="Loading forecast" compact/>:weather?<><header className="weather-heading"><span className="weather-mark"><WeatherIcon size={26}/></span><div><small>LOCAL FORECAST</small><strong>{Math.round(weather.temperature_2m)}°C</strong><span>{sky}</span></div><button type="button" disabled={busy} onClick={locate}>Refresh</button></header><dl>{[['Humidity',weather.relative_humidity_2m+'%'],['Precip',weather.precipitation+' mm'],['Wind',Math.round(weather.wind_speed_10m)+' km/h']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>:<div className="weather-empty"><span className="weather-mark"><CloudSun size={25}/></span><div><small>LOCAL FORECAST</small><strong>Weather nearby</strong><p role="status">{error||'Allow location to see current conditions.'}</p>{!busy&&error&&<button type="button" onClick={locate}>Try again</button>}</div></div>}
          {weather&&error&&<p role="status" className="tray-hint">{error}</p>}</>}
      </section>
  </section>:null;
  return <div className="system-tray" ref={root} onBlur={e=>{if(panel&&e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setPanel(null)}}>
    {buttons.map(([label,icon])=><div className="tray-anchor" key={label}>
      <button ref={el=>{triggers.current[label]=el}} data-opening-sound={panel!==label?true:undefined} type="button" className="tray-icon" aria-label={label} aria-controls={panel===label?'tray-reader':undefined} aria-expanded={panel===label} onClick={event=>{
        lastTrigger.current=event.currentTarget;
        const opening=panel!==label;
        setPanel(opening?label:null);
        if(opening&&label==='Weather'&&!weather&&!busy&&!requestedLocation.current){
          requestedLocation.current=true;
          void locate();
        }
      }}>
        {icon==='weather'?<CloudSun/>:icon==='volume'?<Speaker/>:offline?<WifiOff/>:<Wifi/>}
        <span className="tray-tooltip">{label}{label==='Weather'&&weather&&<> {Math.round(weather.temperature_2m)}°</>}</span>
      </button>
      {panel===label&&contents}
    </div>)}
    <div className="tray-anchor season-anchor">
      <button ref={el=>{triggers.current.Season=el}} type="button" className="tray-icon season-button" data-opening-sound={panel!=='Season'?true:undefined} aria-label={`Theme: ${season?THEMES[season].label:'Default'}`} aria-expanded={panel==='Season'} aria-haspopup="true" onClick={event=>{lastTrigger.current=event.currentTarget;setPanel(panel==='Season'?null:'Season')}}>
        {season?<SeasonIcon season={season}/>:<Palette/>}
        <span className="tray-tooltip">Seasons</span>
      </button>
      {panel==='Season'&&<section ref={panelRef} className="tray-pop tray-season" aria-label="Seasonal theme chooser">
        <header className="tray-title-row"><span className="tray-title-icon"><SeasonIcon season={season} size={20}/></span><div><small>DESKTOP THEME</small><h2>Choose a season</h2></div></header>
        <p className="season-intro">{season?THEMES[season].label+' is active.':'Choose scenery and weather.'}</p>
        <div className="season-options" role="group" aria-label="Choose a seasonal theme" onKeyDown={moveSeasonFocus}>
          {seasonValues.map((value,index)=><button ref={element=>{seasonOptionButtons.current[index]=element}} type="button" data-season={value} key={value} aria-pressed={season===value} onClick={()=>chooseSeason(value)}>
            <SeasonIcon season={value} size={18}/><span>{THEMES[value].label}</span>
          </button>)}
        </div>
        <label className="season-music"><input type="checkbox" checked={withMusic} onChange={e=>onMusic(e.target.checked)}/> Seasonal music</label>
        {season&&<button type="button" className="theme-reset" onClick={()=>chooseSeason(null)}>Back to my wallpaper</button>}
      </section>}
    </div>
    <div className="tray-anchor clock-anchor">
      <button ref={el=>{triggers.current.Calendar=el}} type="button" className="tray-clock" aria-label="Calendar" data-opening-sound aria-controls={panel==='Calendar'?'tray-reader':undefined} aria-expanded={panel==='Calendar'} onClick={event=>{lastTrigger.current=event.currentTarget;setPanel(panel==='Calendar'?null:'Calendar')}}>
        {now&&<><span className="bar-date">{now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</span><time>{now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</time></>}
      </button>
      {panel==='Calendar'&&contents}
    </div>

  </div>
}
