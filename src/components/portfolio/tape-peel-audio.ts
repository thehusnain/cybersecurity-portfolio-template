import {Howler} from 'howler';

let adhesive:AudioBuffer|undefined;

// A bed of paper friction punctuated by short, irregular adhesive releases.
// Drag distance selects the slice. Drag speed sets its playback rate.
function adhesiveTexture(ctx:AudioContext){
  if(adhesive)return adhesive;
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.85),ctx.sampleRate);
  const samples=buffer.getChannelData(0);
  let burst=0;
  let smooth=0;
  let last=0;
  let nextPop=0;
  const decay=Math.exp(-1/(ctx.sampleRate*.0023));
  for(let i=0;i<samples.length;i++){
    if(i>=nextPop){
      burst=.35+Math.random()*.65;
      nextPop=i+Math.round(ctx.sampleRate*(.002+Math.random()*.012));
    }
    const noise=Math.random()*2-1;
    smooth+=(noise-smooth)*.46;
    samples[i]=smooth*.10+(smooth-last*.8)*burst*1.7;
    last=smooth;
    burst*=decay;
  }
  adhesive=buffer;
  return buffer;
}

export function unlockPeelSound(){
  const ctx=Howler.ctx;
  if(ctx?.state==='suspended')void ctx.resume().catch(()=>{});
}

export function playPeelSound(from:number,to:number,elapsedMs:number,volume:number){
  const ctx=Howler.ctx;
  if(!ctx||ctx.state!=='running'||!Howler.masterGain||volume<=0||to<=from)return;
  const texture=adhesiveTexture(ctx);
  const length=(to-from)*texture.duration;
  const rate=Math.max(.55,Math.min(3.8,length*1000/Math.max(8,elapsedMs)));
  const source=ctx.createBufferSource();
  source.buffer=texture;
  source.playbackRate.value=rate;

  const gain=ctx.createGain();
  const now=ctx.currentTime;
  const end=now+length/rate;
  const ramp=Math.min(.003,(end-now)/3);
  const level=volume*(.45+.20*Math.min(2,rate));
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(level,now+ramp);
  gain.gain.setValueAtTime(level,end-ramp);
  gain.gain.linearRampToValueAtTime(0,end);
  source.connect(gain);
  gain.connect(Howler.masterGain);
  source.onended=()=>{source.disconnect();gain.disconnect()};
  source.start(now,from*texture.duration,length);
}
