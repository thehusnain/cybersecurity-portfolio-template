'use client';

import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import {Activity,CloudRain,CloudSun,Droplets,MapPin,RefreshCw,Volume1,Volume2,VolumeX,Wifi,WifiOff,Wind,X} from 'lucide-react';
import {formatTime,TrayCalendar} from './TrayCalendar';
import {Router,Sky,SpeakerBox} from './TrayArt';
import {saveDeskPreference,useDeskPreference} from './desk-preferences';
import {useAnchoredPopover} from './popover-position';
import './system-tray.css';

type Panel='Weather'|'Volume'|'Wi-Fi'|'Calendar';
type NetInfo=EventTarget & {type?:string};
const fields=['temperature_2m','weather_code','relative_humidity_2m','precipitation','wind_speed_10m'] as const;
type Current=Record<typeof fields[number],number>;

function condition(code:number){
  if(code===0)return 'Clear';
  if(code<=2)return 'Partly cloudy';
  if(code===3)return 'Cloudy';
  if(code<=48)return 'Fog';
  if((code>=71&&code<=77)||code===85||code===86)return 'Snow';
  if(code>=95)return 'Thunderstorm';
  return code<=57?'Drizzle':'Rain';
}

function Connection({type}:{type:string}){
  const [result,setResult]=useState('');
  const [testing,setTesting]=useState(false);
  const request=useRef<AbortController|null>(null);
  useEffect(()=>()=>request.current?.abort(),[]);
  async function check(){
    if(testing)return;
    const controller=new AbortController();
    request.current=controller;
    setTesting(true);
    const start=performance.now();
    try{
      // Measure one round trip to this site, not the device's Wi-Fi strength.
      const response=await fetch('/portfolio-icon.png',{
        method:'HEAD',cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(6000)]),
      });
      if(!response.ok)throw Error();
      setResult('Site · '+Math.round(performance.now()-start)+' ms');
    }catch{
      if(!controller.signal.aborted)setResult('Site unreachable');
    }finally{
      if(!controller.signal.aborted)setTesting(false);
    }
  }
  const offline=type==='Offline';
  return <>
    <header className="tray-feature">
      <Router offline={offline} checking={testing}/>
      <div role="status">
        <h2>{offline?'Offline':'Online'}</h2>
        <p>{testing?'Checking…':result||(offline?'Disconnected':type)}</p>
      </div>
    </header>
    <button type="button" className="tray-action" onClick={check} aria-disabled={testing}>
      {testing?<RefreshCw className="tray-spin" size={16}/>:<Activity size={18}/>}
      {testing?'Testing…':result?'Test again':'Test connection'}
    </button>
  </>;
}

export function SystemTray({volume,onVolume}:{volume:number;onVolume:(v:number)=>void}){
  const [panel,setPanel]=useState<Panel|null>(null),[now,setNow]=useState<Date|null>(null);
  const [connection,setConnection]=useState('Network');
  const [weather,setWeather]=useState<Current|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const fullDay=useDeskPreference('hf-clock','12')==='24';
  const fahrenheit=useDeskPreference('hf-temperature','C')==='F';
  const root=useRef<HTMLDivElement>(null),lastVolume=useRef(.7);
  const lastTrigger=useRef<HTMLButtonElement|null>(null);
  const panelRef=useRef<HTMLElement|null>(null);
  const activeTrigger=useCallback(()=>lastTrigger.current,[]);
  useAnchoredPopover(panel==='Calendar'&&fullDay?'Calendar24':panel,activeTrigger,panelRef);

  useEffect(()=>{
    let timer:ReturnType<typeof setTimeout>;
    const tick=()=>{
      const date=new Date();
      setNow(date);
      timer=setTimeout(tick,1000-(date.getTime()%1000)+5);
    };
    tick();
    const info=(navigator as Navigator & {connection?:NetInfo}).connection;
    const sync=()=>setConnection(!navigator.onLine?'Offline':info?.type==='wifi'?'Wi-Fi':
      info?.type==='ethernet'?'Ethernet':info?.type==='cellular'?'Mobile data':'Network status');
    sync();
    window.addEventListener('online',sync);
    window.addEventListener('offline',sync);
    info?.addEventListener('change',sync);
    return()=>{
      clearTimeout(timer);
      window.removeEventListener('online',sync);
      window.removeEventListener('offline',sync);
      info?.removeEventListener('change',sync);
    };
  },[]);
  function closePanel(){
    lastTrigger.current?.focus();
    setPanel(null);
  }
  useEffect(()=>{
    if(!panel)return;
    const outside=(e:PointerEvent)=>{if(!root.current?.contains(e.target as Node))setPanel(null)};
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')closePanel()};
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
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
  useEffect(()=>{if(volume>0)lastVolume.current=volume},[volume]);
  const level=Math.round(volume*100);
  const Speaker=volume===0?VolumeX:volume<.5?Volume1:Volume2;
  const temperature=weather?Math.round(fahrenheit?weather.temperature_2m*1.8+32:weather.temperature_2m):null;
  const buttons=[
    ['Wi-Fi',connection==='Offline'?<WifiOff key="off"/>:<Wifi key="wifi"/>],
    ['Weather',<CloudSun key="sky"/>],['Volume',<Speaker key="sound"/>],
    ['Calendar',<time key="clock">{now&&formatTime(now,fullDay)}</time>],
  ] as const;
  const contents=panel?<section ref={panelRef} id="tray-reader" className="tray-reader" data-panel={panel} aria-label={panel}>
    <div className="tray-sheet">
      <button type="button" className="reader-close" aria-label="Close panel" onClick={closePanel}><X size={16}/></button>
      {panel==='Calendar'&&now&&<TrayCalendar today={now} fullDay={fullDay}
        toggleFormat={()=>saveDeskPreference('hf-clock',fullDay?'12':'24')}/>}
      {panel==='Wi-Fi'&&<Connection key={connection} type={connection}/>}
      {panel==='Volume'&&<>
        <header className="tray-feature">
          <SpeakerBox level={volume}/>
          <div><h2><output htmlFor="tray-volume">{volume?level+'%':'Muted'}</output></h2><p>Portfolio sound</p></div>
        </header>
        <div className="volume-controls">
          <button type="button" aria-label={volume?'Mute sound':'Unmute sound'} title={volume?'Mute':'Unmute'}
            onClick={()=>onVolume(volume?0:lastVolume.current)}><Speaker size={21}/></button>
          <input type="range" id="tray-volume" min="0" max="100" value={level}
            aria-label="Portfolio volume" aria-valuetext={level+' percent'}
            style={{'--level':level+'%'} as CSSProperties} onChange={e=>onVolume(Number(e.target.value)/100)}/>
        </div>
      </>}
      {panel==='Weather'&&<>
        <header className="tray-feature">
          <Sky code={weather?.weather_code}/>
          <div role="status">
            {weather?<div className="tray-degrees">
              <strong>{temperature}°</strong>
              <button type="button" aria-label="Temperature in Fahrenheit" aria-pressed={fahrenheit}
                title={'Switch to '+(fahrenheit?'Celsius':'Fahrenheit')}
                onClick={()=>saveDeskPreference('hf-temperature',fahrenheit?'C':'F')}>
                <span>C</span><span>F</span>
              </button>
            </div>:<h2>Local weather</h2>}
            <p>{busy?'Checking…':weather?condition(weather.weather_code):'Current conditions'}</p>
          </div>
        </header>
        {error&&<p role="alert" className="tray-error">{error}</p>}
        {weather?<div className="tray-conditions">
          <dl>
            <div><dt><Droplets size={15}/>Humidity</dt><dd>{weather.relative_humidity_2m}%</dd></div>
            <div><dt><CloudRain size={15}/>Precip.</dt><dd>{weather.precipitation} mm</dd></div>
            <div><dt><Wind size={15}/>Wind</dt><dd>{Math.round(weather.wind_speed_10m)} km/h</dd></div>
          </dl>
          <button type="button" aria-label="Refresh weather" title="Refresh weather" disabled={busy} onClick={locate}>
            <RefreshCw size={17} className={busy?'tray-spin':undefined}/>
          </button>
        </div>:<button type="button" className="tray-action" disabled={busy} onClick={locate}>
          {busy?<RefreshCw size={16} className="tray-spin"/>:<MapPin size={17}/>}
          {busy?'Getting weather…':error?'Try again':'Use my location'}
        </button>}
      </>}
    </div>
  </section>:null;
  return <div className="system-tray" ref={root} onBlur={e=>{if(panel&&e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setPanel(null)}}>
    {buttons.map(([label,icon])=><div className={label==='Calendar'?'tray-anchor clock-anchor':'tray-anchor'} key={label}>
      <button data-opening-sound={panel!==label?true:undefined} type="button" className={label==='Calendar'?'tray-clock':'tray-icon'}
        aria-label={label} aria-controls={panel===label?'tray-reader':undefined} aria-expanded={panel===label}
        onClick={event=>{lastTrigger.current=event.currentTarget;setPanel(panel===label?null:label)}}>
        {icon}
        {label!=='Calendar'&&<span className="tray-tooltip">{label}{label==='Weather'&&temperature!==null&&<> {temperature}°</>}</span>}
      </button>
      {panel===label&&contents}
    </div>)}
  </div>;
}
