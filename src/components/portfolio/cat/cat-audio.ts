import {readDeskPreference,preferenceChange} from '../desk-preferences';
import type {CatBehaviorState} from './cat-types';
import type {RobinMotion} from './tree-robins';

const clips=['mochi','purr','robin','wings','contacts','lick','flutter','bounce','sad-meow-song'] as const;
type Clip=typeof clips[number];
const vary=()=>.94+Math.random()*.12;

// Decode the short recordings behind the splash. A single gain controls
// the whole scene, independently of the music player and interface sounds.
export function createCatAudio(){
  const samples=new Map<Clip,AudioBuffer>();
  const active=new Set<AudioScheduledSourceNode>();
  let ac:AudioContext;
  try{ac=new AudioContext();}
  catch{return silentAudio;}
  const bus=ac.createGain();
  bus.connect(ac.destination);
  let muted=true,level=0;
  let purring:AudioBufferSourceNode|undefined;
  const loading=new AbortController();
  for(const name of clips){
    const file=name==='lick'?'lick.mp3?v=241aaac3':name+'.mp3';
    fetch('/sounds/mochi/'+file,{signal:loading.signal})
      .then(r=>r.arrayBuffer()).then(bytes=>ac.decodeAudioData(bytes))
      .then(sample=>samples.set(name,sample)).catch(()=>{/* Optional audio. */});
  }

  function silence(){
    for(const source of active)source.stop();
    active.clear();
    purring=undefined;
  }
  function sync(){
    const raw=Number(readDeskPreference('hf-volume','0.7'));
    level=document.hidden||readDeskPreference('hf-cat-sounds','on')!=='on'
      ?0:Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):.7;
    bus.gain.setTargetAtTime(level,ac.currentTime,.012);
    if(!level)silence();
  }
  function enable(signal:AbortSignal){
    sync();
    const unlock=()=>{if(ac.state==='suspended')void ac.resume().catch(()=>{});};
    unlock();
    window.addEventListener('pointerdown',unlock,{signal,capture:true});
    window.addEventListener('keydown',unlock,{signal,capture:true});
    window.addEventListener(preferenceChange,sync,{signal});
    window.addEventListener('storage',sync,{signal});
    document.addEventListener('visibilitychange',sync,{signal});
  }
  function setMuted(value:boolean){
    muted=value;
    if(muted)silence();
  }
  function audible(){return !muted&&level>0&&ac.state==='running';}
  function track(source:AudioScheduledSourceNode){
    active.add(source);
    source.onended=()=>active.delete(source);
  }
  function sample(name:Clip,gain:number,rate=1,delay=0,slot=0){
    const buffer=samples.get(name);
    if(!buffer||(muted&&name!=='mochi')||!level||ac.state!=='running')return;
    const source=ac.createBufferSource(),volume=ac.createGain();
    source.buffer=buffer;
    source.playbackRate.value=rate;
    source.loop=name==='purr';
    volume.gain.value=gain;
    source.connect(volume).connect(bus);
    track(source);
    if(name==='contacts')source.start(ac.currentTime+delay,slot*.25,.22);
    else source.start(ac.currentTime+delay);
    return source;
  }
  function canSing(){
    return audible()&&samples.has('sad-meow-song');
  }
  function sing(){
    // The same clock drives the rise to the microphone, voice and jaw.
    const start=ac.currentTime+.84;
    const source=sample('sad-meow-song',.88,1,.84);
    if(!source?.buffer)return;
    const buffer=source.buffer,pcm=buffer.getChannelData(0);
    let mouth=0;
    return {
      frame(dt:number){
        const time=ac.currentTime-start;
        if(!audible()||!active.has(source))return;
        // A 40 ms window keeps short syllables while smoothing individual cycles.
        const from=Math.floor(Math.max(0,time)*buffer.sampleRate);
        const to=Math.min(pcm.length,from+Math.floor(.04*buffer.sampleRate));
        let energy=0;
        if(time>=0)for(let i=from;i<to;i+=4)energy+=pcm[i]*pcm[i];
        const rms=Math.sqrt(4*energy/Math.max(1,to-from));
        const target=Math.min(1,Math.max(0,(rms-.045)*5.6));
        mouth+=(target-mouth)*(1-Math.exp(-dt*(target>mouth?32:16)));
        return {time,mouth,remaining:buffer.duration-time};
      },
      stop(){if(active.has(source))source.stop();},
    };
  }
  function setPurr(on:boolean){
    if(!on||!audible()){
      purring?.stop();
      purring=undefined;
    }else if(!purring)purring=sample('purr',.62);
  }

  // Shape the same soft noise into a brush of fur or a single
  // wing stroke. Attack and release prevent clicks during fast movement.
  const noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.5),ac.sampleRate);
  const data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  function envelope(peak:number,duration:number,start:number,attack=.16){
    const volume=ac.createGain();
    volume.gain.setValueAtTime(0,start);
    volume.gain.linearRampToValueAtTime(peak,start+duration*attack);
    volume.gain.exponentialRampToValueAtTime(.00001,start+duration);
    volume.connect(bus);
    return volume;
  }
  function brush(hz:number,peak:number,duration:number,delay=0,wing=false){
    if(!audible())return;
    const source=ac.createBufferSource(),filter=ac.createBiquadFilter();
    const time=ac.currentTime+delay;
    source.buffer=wing?samples.get('wings')??noise:noise;
    source.playbackRate.value=vary();
    filter.type='bandpass';
    filter.frequency.setValueAtTime(hz*vary(),time);
    filter.frequency.exponentialRampToValueAtTime(hz*.48,time+duration);
    filter.Q.value=.9;
    source.connect(filter).connect(envelope(peak,duration,time,wing?.32:.15));
    track(source);
    source.start(time);
    source.stop(time+duration);
  }
  function tone(start:number,end:number,peak:number,duration:number,delay=0,attack=.08){
    if(!audible())return;
    const osc=ac.createOscillator(),time=ac.currentTime+delay;
    osc.frequency.setValueAtTime(start,time);
    osc.frequency.exponentialRampToValueAtTime(end,time+duration);
    osc.connect(envelope(peak,duration,time,attack));
    track(osc);
    osc.start(time);
    osc.stop(time+duration);
  }
  // The first four quarter-second slots are soft ground, the last two dry bark.
  let ground=0,bark=0;
  function paw(tree:boolean,gain:number,rate=1,delay=0){
    const slot=tree?4+bark++%2:ground++%4;
    sample('contacts',gain*vary(),rate*vary(),delay,slot);
  }
  function thud(force:number,tree:boolean){
    paw(tree,.34*force,.84);
    paw(tree,.21*force,.91,.075);
  }
  function jingle(){
    // Let the bark scrape start first, then give the metal a fast attack and
    // enough decay to ring through the next paw movement.
    const pitch=vary();
    tone(1880*pitch,1874*pitch,.11,.56,.045,.008);
    tone(3190*pitch,3186*pitch,.046,.33,.047,.01);
    tone(1940*pitch,1935*pitch,.074,.44,.129,.008);
  }
  function chirp(){tone(490,1060,.07,.15);}
  function lap(){brush(2100,.15,.09);tone(720*vary(),350,.032,.08,.032);}
  function swipe(toy?:string){
    if(toy==='petal')sample('flutter',.27,vary()*.85);
    else if(toy==='ball')sample('bounce',.19,vary()*1.08);
    else brush(2450,.18,.21);
  }
  function meow(){sample('mochi',.46,vary());}
  function grip(shortcut:boolean){
    const pitch=vary();
    if(shortcut){
      // Soft keycap flex followed by a padded double tap.
      brush(760*pitch,.14,.095);
      tone(280*pitch,126,.072,.09,.008,.07);
      brush(1120*pitch,.09,.06,.053);
    }else{
      // Short scratches at claw contact, then the weight settles.
      brush(2360*pitch,.13,.085);
      brush(1260*pitch,.19,.136,.023);
      brush(420*pitch,.27,.12,.049);
    }
  }
  function action(next:CatBehaviorState,tree:boolean,bellOff:boolean,shortcut:boolean){
    if(!audible())return;
    switch(next){
      case 'sit':case 'lie_down':
        paw(tree,.085,.83);break;
      case 'stretch':case 'get_up':brush(1360,.1,.42);break;
      case 'scratch':for(let i=0;i<6;i++)brush(1650,.15,.14,.18+i*.16);break;
      case 'yawn':sample('mochi',.18,.76,.15);break;
      case 'held':sample('mochi',.38,1.13);break;
      case 'fall':brush(980,.2,.35);break;
      case 'land_high':thud(.92,tree);sample('mochi',.33,.92,.28);break;
      case 'land_low':thud(.52,tree);break;
      case 'jump':case 'pounce':brush(1370,.21,.29);break;
      case 'climb':
        if(!shortcut){
          grip(false);
          if(!bellOff)jingle();
        }
        break;
      case 'crouch':brush(720,.09,.22);break;
      case 'unreachable':chirp();break;
    }
  }
  let lastStride=0,licking=false,grips=0,lastStep=-1;
  function move(state:CatBehaviorState,stride:number,lick:number,bellOff:boolean,shortcut?:number){
    // Follow paw contacts in cat-gait-enhanced, even across the cycle boundary.
    const prev=lastStride;
    lastStride=stride;
    if(state!=='climb'){grips=0;lastStep=-1;}
    if(!audible())return;
    if(shortcut!==undefined&&shortcut!==lastStep){
      lastStep=shortcut;
      grip(true);
      if(!bellOff&&shortcut%4===0)jingle();
    }
    if(stride!==prev){
      const passed=(phase:number)=>prev<stride?prev<phase&&phase<=stride:phase>prev||phase<=stride;
      const contact=passed(0)||passed(state==='run'?.54:.5);
      if(state==='climb'&&shortcut===undefined&&contact){
        grip(false);
        grips++;
        if(!bellOff&&grips%2===0)jingle();
      }
      if(state==='walk'){
        if(contact)paw(false,.078,1.06);
        if(passed(.29)||passed(.79))paw(false,.039,1.1);
      }
      if(state==='trot'&&contact)paw(false,.11,1.09);
      if(state==='run'){
        if(contact)paw(false,.135,1.14);
        if(passed(.42)||passed(.88))paw(false,.06,1.2);
      }
    }
    if(!licking&&lick>.72&&state==='groom')sample('lick',.135,vary()*1.14);
    licking=lick>.72;
  }
  let nextCall=3.2;
  function birds(frame:RobinMotion,dt:number){
    if(!audible())return;
    if(frame.perched){
      nextCall-=dt;
      if(nextCall<=0){
        sample('robin',.23,vary());
        if(!frame.solo)sample('robin',.15,1.15*vary(),.91);
        nextCall=14+Math.random()*12;
      }
    }
    if(frame.wingbeat){
      brush(1190,.88*frame.wingbeat,.185,0,true);
      brush(510,.14*frame.wingbeat,.145,.014);
    }
    if(frame.bite){brush(1130,.23,.13);brush(2190,.14,.09,.053);}
    if(frame.cleanMuzzle)sample('lick',.32,.94);
    if(frame.touchdown){brush(1260,.17,.18);nextCall=.45;}
    switch(frame.transition){
      case 'fleeing':sample('robin',.34,1.19,.07);break;
      case 'caught':sample('robin',.33,1.32);brush(1580,.2,.25);break;
      case 'released':sample('robin',.26,.92,.13);break;
      case 'finished':chirp();break;
    }
  }
  function dispose(){
    loading.abort();
    silence();
    void ac.close().catch(()=>{});
  }
  return {enable,setMuted,canSing,sing,action,move,birds,meow,chirp,swipe,lap,setPurr,dispose};
}

const noop=()=>{};
const silentAudio={canSing:()=>false,sing:()=>undefined,enable:noop,setMuted:noop,action:noop,move:noop,birds:noop,meow:noop,
  chirp:noop,swipe:noop,lap:noop,setPurr:noop,dispose:noop};
