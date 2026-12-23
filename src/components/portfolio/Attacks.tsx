'use client';
import {useEffect,useState} from 'react';
import type {IconType} from 'react-icons';
import {Mail,TriangleAlert,Clapperboard,ExternalLink,Pause,Play,RotateCcw,ShieldCheck} from 'lucide-react';
import {FcOk,FcHighPriority} from 'react-icons/fc';
import {catFolder} from './CatReaction';
import {sqlCondition,stories,type Actor,type Story} from './attack-stories';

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

// Transparent video frames use the player's clock so pause and seek work mid-spin.
// The two longer clips retain their source timing across the six-second scenes.
type Clip='attacker'|'watch'|'request-spin'|'panic'|'victory';
function ClipFrame({clip,frame}:{clip:Clip;frame:number}){
  const [columns,rows,count]=clip==='attacker'?[16,15,235]:clip==='request-spin'?[20,15,299]:[10,6,60];
  const index=clip==='request-spin'||clip==='attacker'?frame%count:Math.floor(frame*12/fps)%count;
  return <span className={'film-clip clip-'+clip} style={{
    backgroundImage:'url('+catFolder+clip+'-frames.webp)',
    backgroundSize:columns*100+'% '+rows*100+'%',
    backgroundPosition:(index%columns)*100/(columns-1)+'% '+Math.floor(index/columns)*100/(rows-1)+'%'
  }}/>;
}

function LoginScreen({state,frame}:{state:string;frame:number}){
  const normal=state==='normal'||state==='verified';
  const username=normal?'alex':sqlCondition;
  const password=normal?'••••':'????';
  const submitted=state==='granted'||state==='verified';
  return <div className="film-login" data-login={state}>
    <span>{username.slice(0,Math.ceil(username.length*clamp(frame/20)))||'Username'}</span>
    <span>{password.slice(0,Math.floor(4*clamp((frame-20)/12)))||'Password'}</span>
    <strong>{state==='denied'?'Denied':submitted?'Signed in':'Sign in'}</strong>
  </div>;
}

type EquipmentProps={
  actor:Actor;frame:number;clip:Clip|null;signal?:IconType;login?:string;status:string;
};
function Equipment({actor:[Icon,name],frame,clip,signal:Signal,login,status}:EquipmentProps){
  const screen=Icon==='pc'||Icon==='phone';
  const hardware=Icon==='rack'||Icon==='database';
  const beside=!!login||clip==='attacker'||(clip==='panic'&&name==='Attacker');
  return <div className="film-device">
    <div className="device-art" data-beside={beside}>
      {Icon==='rack'?<div className="film-rack">
        <strong>{status}</strong>
        {[0,1].map(i=><div key={i}><i style={{background:Math.floor(frame/9+i)%3?'#82f4b6':'#ffb254'}}/></div>)}
      </div>:screen?
        <div className={'film-prop film-'+Icon}><div>{login?<LoginScreen state={login} frame={frame}/>:
          clip&&!beside?<ClipFrame clip={clip} frame={frame}/>:<span className="screen-idle"/>}</div></div>:
        Icon==='database'?<div className="film-prop film-database"><i/><i/><i/></div>:
        <Icon className="film-prop"/>}
      {(!screen||beside)&&!hardware&&clip&&<div className="device-cat"><ClipFrame clip={clip} frame={frame}/></div>}
      {Signal&&<Signal className="device-signal"/>}
    </div>
    <b>{name}</b>
  </div>;
}

function requestText(story:Story,shot:number){
  return [story.normal.action,story.normal.command,story.attack.payload,story.attack.payload,
    story.harm.headline,story.fix.command,story.fix.command][shot];
}

function Network({story,shot,frame}:{story:Story;shot:number;frame:number}){
  const t=(frame-shot*shotLength)/shotLength;
  const sequence=frame-(shot<2?0:shot<5?2:5)*shotLength;
  const normal=shot<2,fixed=shot>=5,attack=!normal&&!fixed;
  const journey=normal?story.normal:story.attack;
  const stop=fixed?story.fix.stopAt:undefined;
  const last=stop??2;
  const swarm=!normal&&story.name==='DDoS';
  // Keep the setup in view. One six-second beat per leg, then a hold at the destination.
  const sql=story.name==='SQLi';
  const typing=sql&&(shot===0||shot===2);
  const leg=typing?clamp((t-.25)/.53):clamp((t-.12)/.66);
  const progress=shot<4?(shot%2+leg)/2:shot===5?clamp((t-.05)/.77)*last/2:1;
  const x=Math.min(progress,last/2);
  const arrived=x===last/2;
  const active=Math.round(2*x);
  const label=fixed?'Defense':shot===0?(sql?'Login page':'Normal action'):shot===1?'Request':shot===4?'Impact':swarm?'Traffic flood':sql?'Simulated payload':'Payload';
  const result=fixed?story.fix.result:journey.result;
  const state=fixed?'protected':normal?'normal':'danger';
  const denied=fixed&&arrived;
  const login=denied?'denied':arrived?(normal?'verified':'granted'):normal?'normal':'payload';
  const status=denied?'Blocked':arrived?(attack?'At risk':'OK'):active===1?(swarm?'Busy':'Checking'):'Ready';
  const clips:(Clip|null)[]=[
    normal?'watch':denied?'panic':'attacker',
    null,
    arrived&&last===2?(attack?'panic':'victory'):null
  ];
  return <div className="network" data-state={state} data-login-demo={sql}>
    <div className="film-request">
      <strong>{fixed?<ShieldCheck/>:normal?<story.icon/>:<TriangleAlert/>}{label}</strong>
      <code>{requestText(story,shot)}</code>
    </div>
    <div className="network-actors">
      {journey.path.map((actor,i)=>
        <div key={i} className="film-stop" data-active={active===i} data-blocked={i>last}>
          <Equipment actor={actor} frame={i===0&&!normal?frame-2*shotLength:sequence} clip={clips[i]}
            login={i===0&&sql?login:undefined} status={status}
            signal={arrived&&i===last?(attack?FcHighPriority:FcOk):i===active&&actor[0]!=='rack'&&!sql?story.icon:undefined}/>
          {fixed&&i===(stop??1)&&<ShieldCheck className="film-shield"/>}
        </div>)}
    </div>
    <div className="film-route">
      <span className="route-progress" style={{width:x*100+'%'}}/>
      {[0,1,2].map(i=><i key={i} style={{left:i*50+'%'}} data-lit={i<=2*x}/>)}
      {swarm&&shot!==4&&shot!==6&&[1,2,3,4,5].map(i=>
        <Mail className="flood-letter" key={i} style={{left:((t*2+i/5)%1)*50*last+'%'}}/>)}
      {!arrived&&(!typing||sequence>=32)&&<span className="film-delivery" style={{left:x*100+'%'}}>
        <ClipFrame clip="request-spin" frame={sequence}/>
        <Mail/>
      </span>}
      {arrived&&<div className="film-reply">{attack?<FcHighPriority/>:<FcOk/>}{result}</div>}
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
  const displayFrame=reduce?shot*shotLength+Math.floor(.91*shotLength):frame;
  const captions=[...story.normal.captions,...story.attack.captions,story.harm.caption,...story.fix.captions];
  const command=requestText(story,shot);
  const outcome=shot===1?story.normal.result:shot===3?story.attack.result:shot===6?story.fix.result:'';
  const cisa=story.source.startsWith('https:');
  return <section className="story-player" data-phase={shot} data-paused={paused||finished}>
    <header className="lesson-heading">
      <h2>{story.title}</h2>
      <a href={cisa?story.source:guide+story.source+'_Cheat_Sheet.html'} target="_blank" rel="noreferrer">{cisa?'CISA':'OWASP'} guide <ExternalLink size={14}/></a>
    </header>
    <div className="film">
      <div className="story-stage" aria-hidden="true">
        <Network story={story} frame={displayFrame} shot={shot}/>
      </div>
      <div className="story-caption" aria-live="polite" aria-atomic="true">
        <strong>{titles[shot]}</strong>
        <p>{captions[shot]}</p>
        {shot===2&&<span className="sr-only">Normal input, {story.normal.input}. Simulated payload, </span>}
        <span className="sr-only">{command} {outcome}</span>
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
