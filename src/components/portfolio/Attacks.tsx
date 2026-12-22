'use client';
import {useEffect,useState} from 'react';
import type {IconType} from 'react-icons';
import {ArrowRight,TriangleAlert,Clapperboard,ExternalLink,Pause,Play,RotateCcw,ShieldCheck} from 'lucide-react';
import {FcCancel,FcOk,FcHighPriority} from 'react-icons/fc';
import {catFolder} from './CatReaction';
import {stories,type Actor,type Story} from './attack-stories';

const titles=['Normal activity','Expected response','Simulated payload','Why the attack works','Impact','Defense','Protected outcome'];
const fps=24, shotLength=6*fps, end=titles.length*shotLength;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const stamp=(frame:number)=>'0:'+String(Math.floor(frame/fps)).padStart(2,'0');
const guide='https://cheatsheetseries.owasp.org/cheatsheets/';

export function Attacks(){
  const [selected,select]=useState(0);
  const [take,replay]=useState(0);
  function play(i:number){select(i);replay(n=>n+1)}
  return <div className="lesson attack-scenarios">
    <nav aria-label="Attack stories" className="story-menu">
      <strong><Clapperboard size={18}/> Attack scenarios</strong>
      {stories.map(({name,icon:Icon},i)=>
        <button key={name} aria-pressed={selected===i} onClick={()=>play(i)}>
          <Icon size={22}/>{name}
        </button>)}
    </nav>
    <StoryPlayer key={take} story={stories[selected]} replay={()=>play(selected)}/>
  </div>;
}

// A single playhead drives the camera, captions and 12 fps transparent video
// frames. Scrubbing or pausing also stops the memes, including mid-request.
type Clip='shock'|'smug'|'watch'|'courier'|'typing'|'panic'|'volley'|'victory';
function ClipFrame({clip,t}:{clip:Clip;t:number}){
  const frame=Math.min(59,Math.floor(t*60));
  return <span className={'film-clip clip-'+clip} style={{
    backgroundImage:'url('+catFolder+clip+'-frames.webp)',
    backgroundPosition:(frame%10)*100/9+'% '+Math.floor(frame/10)*20+'%'
  }}/>;
}

function Equipment({actor:[Icon,name],t,signal:Signal}:{actor:Actor;t:number;signal:IconType}){
  return <div className="film-device">
    {Icon==='rack'?<div className="film-rack">{[0,1,2].map(i=>
      <div key={i}><i style={{background:Math.floor(t*16+i)%3?'#82f4b6':'#ffb254'}}/></div>)}
    </div>:Icon==='pc'||Icon==='phone'?
      <div className={'film-prop film-'+Icon}><div><Signal/></div></div>:
      Icon==='database'?<div className="film-prop film-database"><i/><i/><i/></div>:
      <Icon className="film-prop"/>}
    <b>{name}</b>
  </div>;
}

type ShotProps={story:Story;t:number;shot:number};
function requestText(story:Story,shot:number){
  switch(shot){
    case 1:return story.normal.command;
    case 3:return story.attack.payload;
    case 5:return story.fix.command;
  }
}

function Transit({story,t,shot}:ShotProps){
  const fixed=shot===5;
  const journey=shot===1?story.normal:story.attack;
  const swarm=shot!==1&&story.name==='DDoS';
  const stop=fixed?story.fix.stopAt:undefined;
  const command=requestText(story,shot);
  // Hold at the server so the viewer can follow the change of hands.
  const progress=.5*(clamp((t-.04)/.29)+clamp((t-.45)/.29));
  const destination=stop===1 ? .5 : 1;
  const arrived=progress>=destination;
  const label=fixed?story.fix.result:journey.result;
  const state=fixed?'Defense':shot===1?'Normal activity':swarm?'Traffic pattern':'Simulated payload';
  return <div className="film-transit" data-swarm={swarm}>
    <div className="film-request">
      <strong>{fixed?<ShieldCheck/>:shot===1?<story.icon/>:<TriangleAlert/>}{state}</strong>
      <code>{command}</code>
    </div>
    {journey.path.map((actor,i)=>
      <div key={i} className="film-stop" data-active={Math.round(Math.min(progress,destination)*2)===i}>
        <Equipment actor={actor} t={t} signal={i===2&&arrived&&!stop?(shot===3?FcHighPriority:FcOk):story.icon}/>
        {fixed&&i===(stop??1)&&<ShieldCheck className="film-shield"/>}
        {i<2&&<ArrowRight className="film-arrow" strokeWidth={2.5}/>}
      </div>)}
    <div className="film-route">
      {Array.from({length:swarm?7:1},(_,i)=>{
        const p=swarm?(t*1.7+i/7)%1:progress;
        const x=Math.min(p,destination);
        // Use the upright frames on both sides of the roll, even when seeking.
        const hop=Math.sin((x%0.5)*Math.PI*2);
        const clipTime=(i%2===0?0:.68)+t*.16;
        return <span className="film-delivery" key={i} style={{
          left:x*100+'%',
          transform:'translate(-50%,'+(-100-13*hop)+'%) rotate('+(8*hop)+'deg)',
          opacity:arrived&&(swarm||stop===1)||swarm&&p>=destination?0:1
        }}><ClipFrame clip="courier" t={clipTime}/></span>;
      })}
    </div>
    {arrived&&<b className="film-reply">{shot===3?<FcHighPriority/>:<FcOk/>}{label}</b>}
  </div>;
}

function CloseUp({story,t,shot}:ShotProps){
  const normal=shot===0,hacking=shot===2,impact=shot===4;
  const actor=normal?story.normal.path[0]:hacking?story.attack.path[0]:impact?story.harm.actor:story.normal.path[2];
  const line=normal?story.normal.action:impact?story.harm.headline:story.fix.result;
  const Icon=impact?story.harm.icon:shot===6?FcOk:story.icon;
  const clip:Clip=normal?'watch':hacking?(story.name==='DDoS'?'volley':story.name==='Phishing'?'smug':'typing'):
    impact?(story.name==='DDoS'||story.name==='CSRF'?'panic':'shock'):'victory';
  const rise=1-Math.pow(1-clamp(t*4),3);
  return <div className="film-close" style={{transform:'scale('+(.96+.055*t)+')'}}>
    {hacking?<div className="film-compare">
      <div><b>Normal input</b><code>{story.normal.input}</code></div>
      <div><b>{story.name==='DDoS'?'Traffic flood':'Payload'}</b><code>{story.attack.payload}</code></div>
    </div>:<div className="film-dialog" style={{transform:'translateY('+((1-rise)*-20)+'px)'}}>
      {impact?<FcCancel/>:shot===6?<ShieldCheck/>:<story.icon/>}{line}
    </div>}
    <div className="film-cast">
      <ClipFrame clip={clip} t={t}/>
      <Equipment actor={actor} t={t} signal={Icon}/>
      {impact&&<div className="film-callout" style={{transform:'scale('+(.7+.3*rise)+') rotate('+(Math.sin(t*36)*3*(1-t))+'deg)'}}>
        <Icon/><b>{story.attack.result}</b>
      </div>}
    </div>
  </div>;
}

function StoryPlayer({story,replay}:{story:Story;replay:()=>void}){
  const [frame,setFrame]=useState(0);
  const [paused,setPaused]=useState(false);
  const [reduce,setReduce]=useState(false);
  const finished=frame===end;
  useEffect(()=>{
    const query=matchMedia('(prefers-reduced-motion: reduce)');
    const update=()=>setReduce(query.matches);
    update();
    query.addEventListener('change',update);
    return ()=>query.removeEventListener('change',update);
  },[]);
  useEffect(()=>{
    if(paused||finished)return;
    let previous=performance.now(),id:number;
    function tick(now:number){
      const elapsed=Math.floor((now-previous)*fps/1000);
      if(elapsed>0){
        previous+=elapsed*1000/fps;
        setFrame(value=>Math.min(end,value+elapsed));
      }
      id=requestAnimationFrame(tick);
    }
    const reset=()=>{previous=performance.now()};
    document.addEventListener('visibilitychange',reset);
    id=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',reset)};
  },[paused,finished]);
  const shot=Math.min(titles.length-1,Math.floor(frame/shotLength));
  const t=reduce ? .85 : (frame-shot*shotLength)/shotLength;
  const Scene=shot%2===1?Transit:CloseUp;
  const captions=[...story.normal.captions,...story.attack.captions,story.harm.caption,...story.fix.captions];
  const command=requestText(story,shot);
  const cisa=story.source.startsWith('https:');
  return <section className="story-player" data-phase={shot} data-paused={paused||finished}>
    <header className="lesson-heading">
      <h2>{story.title}</h2>
      <a href={cisa?story.source:guide+story.source+'_Cheat_Sheet.html'} target="_blank" rel="noreferrer">{cisa?'CISA':'OWASP'} guide <ExternalLink size={14}/></a>
    </header>
    <div className="film">
      <div className="story-stage" aria-hidden="true">
        <Scene story={story} t={t} shot={shot}/>
      </div>
      <div className="story-caption" aria-live="polite" aria-atomic="true">
        <strong>{titles[shot]}</strong>
        <p>{captions[shot]}</p>
        {shot===2&&<span className="sr-only">Normal input, {story.normal.input}. Simulated payload, {story.attack.payload}.</span>}
        {command&&<span className="sr-only">{command}</span>}
      </div>
      <div className="film-controls">
        {!finished&&<button aria-label={paused?'Play':'Pause'} title={paused?'Play':'Pause'} onClick={()=>setPaused(!paused)}>
          {paused?<Play/>:<Pause/>}
        </button>}
        <button aria-label="Replay" title="Replay" onClick={replay}><RotateCcw/>{finished&&'Replay'}</button>
        <input aria-label="Seek video" type="range" min={0} max={end} value={frame} aria-valuetext={stamp(frame)+' of '+stamp(end)}
          onChange={event=>setFrame(+event.target.value)}/>
        <span>{stamp(frame)} / {stamp(end)}</span>
      </div>
    </div>
  </section>;
}
