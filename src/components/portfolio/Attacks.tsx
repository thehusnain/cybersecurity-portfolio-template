'use client';
import {useEffect,useState} from 'react';
import {ArrowLeft,ArrowRight,Clapperboard,ExternalLink,Pause,Play,RotateCcw,ShieldCheck} from 'lucide-react';
import {catFolder} from './CatReaction';
import {sqlCondition,stories,type Actor,type Beat,type Story} from './attack-stories';

const titles={normal:'Normal activity',attack:'The attack',defense:'The defense'};
const fps=24;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const stamp=(frame:number)=>Math.floor(frame/(60*fps))+':'+String(Math.floor(frame/fps)%60).padStart(2,'0');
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

type Shot=Beat & {
  phase:keyof typeof titles;start:number;end:number;phaseStart:number;
  path:Story['path'];last:boolean;
};

// Derive the entire diagram from one frame so seeking never replays an earlier action.
function timeline(story:Story){
  let end=0;
  const shots:Shot[]=[];
  for(const phase of ['normal','attack','defense'] as const){
    const phaseStart=end;
    let path:Story['path']=[...story.path];
    if(phase!=='normal')path[story.intruderAt??0]=story.intruder;
    story[phase].forEach((beat,index)=>{
      const start=end;
      end+=beat.seconds*fps;
      if(beat.resetPath)path=story.path;
      shots.push({...beat,start,end,phase,phaseStart,path,last:index===story[phase].length-1});
    });
  }
  return {shots,end};
}

function Equipment({actor:[Icon,name],frame,login,status,comment}:{
  actor:Actor;frame:number;login?:string;status:string;comment?:'alert'|'text';
}){
  return <>
    <div className="device-art">
      {Icon==='rack'?<div className="film-rack">
        <strong>{status}</strong>
        {[0,1].map(i=><div key={i}><i style={{background:Math.floor(frame/9+i)%3?'#82f4b6':'#ffb254'}}/></div>)}
      </div>:Icon==='pc'||Icon==='phone'?
        <div className={'film-prop film-'+Icon}><div>
          {login?<LoginScreen state={login} frame={frame}/>:comment==='alert'?<strong className="screen-alert">1</strong>:
            comment==='text'?<code className="screen-text">{'<script>'}</code>:<span className="screen-idle"/>}
        </div></div>:
        Icon==='database'?<div className="film-prop film-database"><i/><i/><i/></div>:
        <Icon className="film-prop"/>}
    </div>
    <b>{name}</b>
  </>;
}

const position=(stop:number)=>15+35*stop;

// The source clip alternates between an upright pose and bursts of spinning.
// Play only a complete spin (frames 35–77 or 103–152) on each link.
function requestPose({from,to,seconds}:Beat,elapsed:number){
  const hops=Math.abs(to-from);
  const direction=Math.sign(to-from);
  const [first,count]=seconds===4?[103,50]:[35,43];
  const departure=6, stopFrames=14;
  for(let hop=0;hop<hops;hop++){
    const origin=from+direction*hop;
    const tick=elapsed-departure-hop*(count+stopFrames);
    if(tick<0)return {at:origin,sprite:0};
    if(tick<count)return {at:origin+direction*(tick+1)/(count+1),sprite:first+tick};
  }
  return {at:to,sprite:0};
}

function Delivery({shot,elapsed,pose}:{shot:Shot;elapsed:number;pose:ReturnType<typeof requestPose>}){
  const {from,to,flood,response,text}=shot;
  const x=position(pose.at)+'%';
  const Arrow=from<to?ArrowRight:ArrowLeft;
  return <>
    {flood&&[1,2,3,4].map(i=>{
      const copy=requestPose(shot,elapsed-i*7);
      if(!copy.sprite)return null;
      return <div className="film-travel" key={i} style={{transform:'translateX('+position(copy.at)+'%)'}}>
        <div className="film-copy"><ClipFrame clip="request-spin" frame={copy.sprite}/></div>
      </div>;
    })}
    <div className="film-travel" style={{transform:'translateX('+x+')'}}>
      <div className="film-delivery"><ClipFrame clip="request-spin" frame={pose.sprite}/></div>
    </div>
    <div className="film-travel" style={{transform:'translateX(clamp(var(--limit), '+x+', 100% - var(--limit)))'}}>
      <div className="film-packet" data-response={!!response}>
        <strong><i/>{response?'Reply':flood?'Requests':'Request'} <Arrow size={16}/></strong>
        <code>{text}</code>
      </div>
    </div>
  </>;
}

function Network({story,shot,frame,reduced}:{story:Story;shot:Shot;frame:number;reduced:boolean}){
  const {phase,phaseStart,from,to,reaction,last}=shot;
  const elapsed=frame-shot.start;
  const moving=from!==to;
  const pose=requestPose(shot,elapsed);
  const active=Math.round(pose.at);
  const protectedPhase=phase==='defense';
  const result=last&&pose.at===to;
  const login=result?(protectedPhase?'denied':phase==='attack'?'granted':'verified'):phase==='normal'?'normal':'payload';
  const overloaded=story.name==='DDoS'&&phase==='attack'&&(from===2||to===2);
  const comment=story.name==='XSS'&&last&&phase!=='normal'?(protectedPhase?'text':'alert'):undefined;
  const enter=reduced?1:1-(1-clamp(elapsed/7))**3;
  return <div className="network" data-state={phase}>
    <div className="film-route"/>
    {shot.path.map((actor,i)=>
      <div key={i} className="film-stop" style={{left:position(i)+'%'}} data-active={active===i}>
        <Equipment actor={actor} frame={frame-phaseStart}
          status={overloaded?'Busy':protectedPhase&&i===story.shield?'Secure':active===i?'Active':'Ready'}
          login={story.name==='SQLi'&&i===0?login:undefined}
          comment={i===2?comment:undefined}/>
        {protectedPhase&&i===story.shield&&<ShieldCheck className="film-shield"
          style={{transform:'scale('+(reduced?1:clamp((frame-phaseStart)/8))+')'}}/>}
        {reaction&&i===from&&<div className="device-cat" data-beside={comment?'left':story.name==='SQLi'?'right':undefined}
          style={{transform:'translateY('+(1-enter)*25+'%)',opacity:enter}}>
          <ClipFrame clip={reaction} frame={elapsed}/>
        </div>}
      </div>)}
    {moving?<Delivery shot={shot} elapsed={elapsed} pose={pose}/>:
      <div className="film-speech" data-at={from} style={{transform:'translateY('+(1-enter)*10+'px)'}}>{shot.text}</div>}
  </div>;
}

function StoryPlayer({story,replay}:{story:Story;replay:()=>void}){
  const [frame,setFrame]=useState(0);
  const [paused,setPaused]=useState(false);
  const [reduce,setReduce]=useState(false);
  const [{shots,end}]=useState(()=>timeline(story));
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
  },[paused,finished,end]);
  const shot=shots.find(item=>frame<item.end)??shots[shots.length-1];
  const moving=shot.from!==shot.to;
  const displayFrame=reduce?(moving?shot.end-1:Math.floor((shot.start+shot.end)/2)):frame;
  const direction=moving?shot.path[shot.from][1]+' to '+shot.path[shot.to][1]:shot.path[shot.from][1];
  const cisa=story.source.startsWith('https:');
  return <section className="story-player" data-phase={shot.phase} data-paused={paused||finished}>
    <header className="lesson-heading">
      <h2>{story.title}</h2>
      <a href={cisa?story.source:guide+story.source+'_Cheat_Sheet.html'} target="_blank" rel="noreferrer">{cisa?'CISA':'OWASP'} guide <ExternalLink size={14}/></a>
    </header>
    <div className="film">
      <div className="story-stage" aria-hidden="true">
        <Network story={story} frame={displayFrame} shot={shot} reduced={reduce}/>
      </div>
      <div className="story-caption" aria-live="polite" aria-atomic="true">
        <strong>{titles[shot.phase]} <span>·</span> {direction}</strong>
        <p>{shot.caption}</p>
        <span className="sr-only">{shot.text}</span>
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
