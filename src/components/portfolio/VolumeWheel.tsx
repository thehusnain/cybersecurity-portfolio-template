import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import {Howl} from 'howler';
import {Volume1,Volume2,VolumeX} from 'lucide-react';
import {readDeskPreference} from './desk-preferences';
import './volume-wheel.css';

const slices=[
  [70,'#ffc954','Party paws!'], [10,'#83ddf6','Mouse whispers.'],
  [50,'#ff9399','Indoor meow.'], [90,'#89e2bb','Wake the dog!'],
  [20,'#c8a3ff','Soft paws.'], [60,'#ffab63','Cat karaoke!'],
  [0,'#98cbff','Stealth mode.'], [80,'#ff93c7','The zoomies!'],
  [30,'#82e4cc','Gentle purr.'], [100,'#ffd95f','MAXIMUM MEOW!'],
  [40,'#b9a7ff','Motor purring.'], [5,'#ff957e','Kitten snores.'],
] as const;
const step=360/slices.length;
const speed=720; // degrees per second
const wrap=(angle:number)=>((angle%360)+360)%360;

type Phase='idle'|'holding'|'slowing'|'landed';
type Spin={angle:number;frame:number;slowing:boolean};
type Props={volume:number;onVolume:(volume:number)=>void;onMute:()=>void};

function WheelFace({customLevel}:{customLevel?:number}){
  return <>
    <circle cx="100" cy="98" r="92" fill="#ffcf62" stroke="#ffe9a8" strokeWidth="2"/>
    <g transform="translate(100 98)" stroke="#283049" strokeWidth="1.4">
      {slices.map(([value,color],i)=><g key={value} transform={'rotate('+i*step+')'}>
        <path d="M0 0 -21.74 -81.14 A84 84 0 0 1 21.74 -81.14Z" fill={color}/>
        <circle cy="-88" r="2.8" fill="#fffce0" stroke="#c5832f" strokeWidth="1"/>
        <text y="-55" fill="#18263c" stroke="none" textAnchor="middle"
          textLength={value===100?24:undefined} lengthAdjust="spacingAndGlyphs">
          {i===slices.length-1?customLevel??value:value}%
        </text>
      </g>)}
    </g>
  </>;
}

export function VolumeWheel({volume,onVolume,onMute}:Props){
  const level=Math.round(volume*100);
  const selected=slices.findIndex(([v])=>v===level);
  // The last slice doubles as the current precise setting between presets.
  const index=selected<0?slices.length-1:selected;
  const angle=wrap(-index*step);
  const [phase,setPhase]=useState<Phase>('idle');
  const rotor=useRef<SVGGElement>(null);
  const spin=useRef<Spin|null>(null);
  const timer=useRef<number|undefined>(undefined);
  const sounds=useRef<{tick:Howl;meow:Howl}|null>(null);
  const Speaker=volume===0?VolumeX:volume<.5?Volume1:Volume2;

  const cancel=useCallback(()=>{
    if(spin.current)cancelAnimationFrame(spin.current.frame);
    spin.current=null;
    clearTimeout(timer.current);
    if(rotor.current)rotor.current.style.transform='rotate('+angle+'deg)';
    setPhase('idle');
  },[angle]);
  useEffect(()=>{
    // A held Space key can lose its keyup when the visitor switches tabs.
    window.addEventListener('blur',cancel);
    return ()=>window.removeEventListener('blur',cancel);
  },[cancel]);

  useEffect(()=>{
    // Use just the first strike in the desktop's two-part click recording.
    const tick=new Howl({src:['/sounds/click.wav'],sprite:{peg:[108,35]},rate:1.32});
    const meow=new Howl({src:['/sounds/mochi/mochi.mp3']});
    sounds.current={tick,meow};
    return ()=>{
      if(spin.current)cancelAnimationFrame(spin.current.frame);
      clearTimeout(timer.current);
      tick.unload();
      meow.unload();
      sounds.current=null;
    };
  },[]);
  useEffect(()=>{
    sounds.current?.tick.volume(volume*.32);
    sounds.current?.meow.volume(volume*.36);
  },[volume]);

  function draw(run:Spin,next:number){
    if(!rotor.current)return;
    if(volume&&Math.round(next/step)!==Math.round(run.angle/step)){
      sounds.current?.tick.play('peg');
    }
    run.angle=next;
    rotor.current.style.transform='rotate('+next+'deg)';
  }
  function start(){
    if(spin.current)return;
    clearTimeout(timer.current);
    const run:Spin={angle,frame:0,slowing:false};
    spin.current=run;
    setPhase('holding');
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const startTime=performance.now();
    function turn(now:number){
      draw(run,angle+Math.max(0,now-startTime)*speed/1000);
      run.frame=requestAnimationFrame(turn);
    }
    run.frame=requestAnimationFrame(turn);
  }
  function release(){
    const run=spin.current;
    if(!run||run.slowing)return;
    run.slowing=true;
    cancelAnimationFrame(run.frame);
    const target=(index+1+Math.floor(Math.random()*(slices.length-1)))%slices.length;
    const next=slices[target][0]/100;
    const from=run.angle;
    // Start braking at the held speed and finish exactly on a slice center.
    const distance=540+wrap(-target*step-from-540);
    const duration=2000*distance/speed;
    const startTime=performance.now();
    function land(){
      spin.current=null;
      onVolume(next);
      setPhase('landed');
      if(next&&volume&&sounds.current&&readDeskPreference('hf-cat-sounds','on')==='on'){
        const {meow}=sounds.current;
        meow.rate(.78+next*.65);
        meow.volume(next*.36);
        meow.play();
      }
      timer.current=window.setTimeout(()=>setPhase('idle'),2100);
    }
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){land();return}
    setPhase('slowing');
    const slow=(now:number)=>{
      const t=Math.max(0,Math.min(1,(now-startTime)/duration));
      draw(run,from+distance*t*(2-t));
      if(t<1)run.frame=requestAnimationFrame(slow);
      else land();
    };
    run.frame=requestAnimationFrame(slow);
  }

  return <div className="volume-wheel" data-phase={phase}>
    <h2>Wheel of Volume</h2>
    <button type="button" className="wheel-play" autoFocus aria-label="Spin for a random volume"
      onPointerDown={e=>{
        if(e.button!==0||!e.isPrimary)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerUp={e=>{if(e.isPrimary)release()}}
      onPointerCancel={cancel}
      onKeyDown={e=>{
        if(e.key!==' ')return;
        e.preventDefault();
        if(!e.repeat)start();
      }}
      onKeyUp={e=>{if(e.key===' '){e.preventDefault();release()}}}
      onBlur={()=>{if(spin.current&&!spin.current.slowing)cancel()}}
      onClick={e=>{if(e.detail===0){start();release()}}}>
      <svg className="wheel-face" viewBox="0 -8 200 208" aria-hidden="true">
        <circle cx="100" cy="100" r="94" fill="#d07831" stroke="#182e42" strokeWidth="3"/>
        <g className="wheel-rotor" ref={rotor} style={{transform:'rotate('+angle+'deg)'}}>
          <WheelFace customLevel={selected<0?level:undefined}/>
        </g>
        <circle cx="100" cy="100" r="23" fill="#172343"/>
        <circle cx="100" cy="98" r="21" fill="#fff9df" stroke="#27314a" strokeWidth="2.5"/>
        <g fill="#233653">
          <ellipse cx="89" cy="96" rx="3" ry="4"/>
          <ellipse cx="96" cy="90" rx="3.2" ry="4.3"/>
          <ellipse cx="104" cy="90" rx="3.2" ry="4.3"/>
          <ellipse cx="111" cy="96" rx="3" ry="4"/>
          <path d="M90 105Q100 87 110 105C113 115 104 109 100 109S87 115 90 105"/>
        </g>
        <g className="wheel-pin" stroke="#18233b" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M89 2Q100-6 111 2L100 25Z" fill="#ff685c"/>
          <circle cx="100" cy="6" r="3.5" fill="#fff4be" strokeWidth="1.6"/>
        </g>
      </svg>
      <span className="wheel-prompt" aria-live="polite">
        {phase==='holding'?'Release to land!':phase==='slowing'?'Spinning…':phase==='landed'?slices[index][2]:
          <>Hold <kbd>Space</kbd> to spin</>}
      </span>
    </button>
    <div className="volume-controls">
      <button type="button" aria-label={volume?'Mute sound':'Unmute sound'} title={volume?'Mute':'Unmute'}
        onClick={()=>{cancel();onMute()}}><Speaker size={20}/></button>
      <input type="range" id="tray-volume" min="0" max="100" value={level}
        aria-label="Portfolio volume" aria-valuetext={level+' percent'} style={{'--level':level+'%'} as CSSProperties}
        onPointerDown={cancel} onChange={e=>{cancel();onVolume(Number(e.target.value)/100)}}/>
      <output htmlFor="tray-volume">{level}%</output>
    </div>
  </div>;
}
