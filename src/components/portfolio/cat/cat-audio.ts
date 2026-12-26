import {readDeskPreference} from '../desk-preferences';

/**
 * Lightweight optional Web Audio cat cues (purr, meow, swipe puff, landing thud).
 * Obeys the portfolio's shared `hf-volume` preference (silent when 0).
 */
export function createCatAudio(){
  let ctx:AudioContext|null=null;
  let purrNodes:{osc:OscillatorNode;lfo:OscillatorNode;gain:GainNode;lfoGain:GainNode}|null=null;
  let disposed=false;

  function readVolume(){
    if(disposed)return 0;
    const raw=Number(readDeskPreference('hf-volume','0.7'));
    return Number.isFinite(raw)?Math.max(0,Math.min(1,raw)):0.7;
  }

  function ensureContext(){
    if(disposed||typeof window==='undefined')return null;
    if(!ctx){
      const AudioCtor=window.AudioContext||(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
      if(!AudioCtor)return null;
      try{ctx=new AudioCtor();}catch{return null;}
    }
    if(ctx.state==='suspended'){
      ctx.resume().catch(()=>{});
    }
    return ctx;
  }

  function meow(pitch=1){
    const vol=readVolume();
    if(vol<=0.01)return;
    const ac=ensureContext();
    if(!ac)return;
    const now=ac.currentTime;
    const osc=ac.createOscillator();
    const osc2=ac.createOscillator();
    const filter=ac.createBiquadFilter();
    const gain=ac.createGain();
    osc.type='triangle';
    osc2.type='sine';
    const base=520*pitch;
    osc.frequency.setValueAtTime(base*0.78,now);
    osc.frequency.exponentialRampToValueAtTime(base*1.28,now+0.09);
    osc.frequency.exponentialRampToValueAtTime(base*1.02,now+0.26);
    osc.frequency.exponentialRampToValueAtTime(base*0.72,now+0.42);
    osc2.frequency.setValueAtTime(base*1.56,now);
    osc2.frequency.exponentialRampToValueAtTime(base*2.1,now+0.12);
    osc2.frequency.exponentialRampToValueAtTime(base*1.1,now+0.42);

    filter.type='bandpass';
    filter.frequency.setValueAtTime(1150,now);
    filter.Q.setValueAtTime(2.6,now);

    const peak=vol*0.09;
    gain.gain.setValueAtTime(0.0001,now);
    gain.gain.linearRampToValueAtTime(peak,now+0.045);
    gain.gain.exponentialRampToValueAtTime(peak*0.65,now+0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+0.44);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now+0.46);
    osc2.stop(now+0.46);
  }

  function chirp(){
    const vol=readVolume();
    if(vol<=0.01)return;
    const ac=ensureContext();
    if(!ac)return;
    const now=ac.currentTime;
    const osc=ac.createOscillator();
    const gain=ac.createGain();
    osc.type='sine';
    osc.frequency.setValueAtTime(480,now);
    osc.frequency.exponentialRampToValueAtTime(840,now+0.11);
    const peak=vol*0.065;
    gain.gain.setValueAtTime(0.0001,now);
    gain.gain.linearRampToValueAtTime(peak,now+0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+0.13);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now+0.14);
  }

  function thud(intensity=0.5){
    const vol=readVolume();
    if(vol<=0.01)return;
    const ac=ensureContext();
    if(!ac)return;
    const now=ac.currentTime;
    const osc=ac.createOscillator();
    const gain=ac.createGain();
    osc.type='sine';
    osc.frequency.setValueAtTime(125,now);
    osc.frequency.exponentialRampToValueAtTime(44,now+0.14);
    const peak=vol*0.08*Math.max(0.25,Math.min(1,intensity));
    gain.gain.setValueAtTime(0.0001,now);
    gain.gain.linearRampToValueAtTime(peak,now+0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+0.15);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now+0.16);
  }

  function swipe(){
    const vol=readVolume();
    if(vol<=0.01)return;
    const ac=ensureContext();
    if(!ac)return;
    const now=ac.currentTime;
    const len=Math.floor(ac.sampleRate*0.14);
    const buffer=ac.createBuffer(1,len,ac.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<len;i++)data[i]=(Math.random()*2-1)*(1-i/len);
    const src=ac.createBufferSource();
    src.buffer=buffer;
    const filter=ac.createBiquadFilter();
    filter.type='bandpass';
    filter.frequency.setValueAtTime(2200,now);
    filter.frequency.exponentialRampToValueAtTime(900,now+0.13);
    filter.Q.setValueAtTime(1.4,now);
    const gain=ac.createGain();
    gain.gain.setValueAtTime(vol*0.06,now);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+0.14);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
  }

  function setPurr(active:boolean){
    const vol=readVolume();
    if(!active||vol<=0.01){
      if(purrNodes){
        const {osc,lfo,gain}=purrNodes;
        purrNodes=null;
        try{
          const now=ctx?.currentTime??0;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setTargetAtTime(0.0001,now,0.08);
          setTimeout(()=>{try{osc.stop();lfo.stop();}catch{}},260);
        }catch{}
      }
      return;
    }
    const ac=ensureContext();
    if(!ac)return;
    if(!purrNodes){
      const osc=ac.createOscillator();
      const lfo=ac.createOscillator();
      const filter=ac.createBiquadFilter();
      const lfoGain=ac.createGain();
      const gain=ac.createGain();
      osc.type='sawtooth';
      osc.frequency.value=26;
      filter.type='lowpass';
      filter.frequency.value=120;
      lfo.type='sine';
      lfo.frequency.value=0.65;
      lfoGain.gain.value=vol*0.018;
      gain.gain.value=vol*0.022;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      lfo.start();
      purrNodes={osc,lfo,gain,lfoGain};
    }else{
      purrNodes.gain.gain.setTargetAtTime(vol*0.022,ac.currentTime,0.12);
      purrNodes.lfoGain.gain.setTargetAtTime(vol*0.018,ac.currentTime,0.12);
    }
  }

  function lap(){
    const vol=readVolume();
    if(vol<=0.01)return;
    const ac=ensureContext();
    if(!ac)return;
    const now=ac.currentTime;
    const len=Math.floor(ac.sampleRate*0.065);
    const buffer=ac.createBuffer(1,len,ac.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<len;i++){
      const env=Math.sin((i/len)*Math.PI);
      data[i]=(Math.random()*2-1)*env;
    }
    const src=ac.createBufferSource();
    src.buffer=buffer;
    const filter=ac.createBiquadFilter();
    filter.type='bandpass';
    filter.frequency.setValueAtTime(1450+Math.random()*240,now);
    filter.Q.setValueAtTime(2.4,now);
    const gain=ac.createGain();
    gain.gain.setValueAtTime(vol*0.042,now);
    gain.gain.exponentialRampToValueAtTime(0.0001,now+0.065);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
  }

  function dispose(){
    disposed=true;
    setPurr(false);
    if(ctx){
      ctx.close().catch(()=>{});
      ctx=null;
    }
  }

  return {meow,chirp,thud,swipe,lap,setPurr,dispose};
}
