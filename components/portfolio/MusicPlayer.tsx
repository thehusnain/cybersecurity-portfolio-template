'use client';

import {useEffect,useRef,useState} from 'react';
import {DesktopGlyph} from './DesktopGlyph';
import {Play,Pause,SkipBack,SkipForward} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogTrigger} from '@/components/ui/dialog';
import {DeskTitle} from './DeskApps';
import './music-player.css';

const tracks=[
  {title:'Packet Drift',file:'packet-drift',style:'Pulse synth'},
  {title:'Night Relay',file:'night-relay',style:'Ambient'},
  {title:'Desk Chimes',file:'desk-chimes',style:'Chimes'}
];
const clock=(time:number)=>Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0');

export function MusicPlayer({volume}:{volume:number}){
  const audio=useRef<HTMLAudioElement>(null);
  const [index,setIndex]=useState(0),[playing,setPlaying]=useState(false);
  const [elapsed,setElapsed]=useState(0),[duration,setDuration]=useState(0),[error,setError]=useState('');
  const track=tracks[index];
  useEffect(()=>{if(audio.current)audio.current.volume=volume},[volume]);

  function play(target=index){
    const player=audio.current;
    if(!player)return;
    const next=(target+tracks.length)%tracks.length;
    const src='/assets/desktop/'+tracks[next].file+'.mp3';
    if(player.getAttribute('src')!==src){
      setIndex(next);setElapsed(0);setDuration(0);player.src=src;
    }
    setError('');
    // Keep play() in the click handler so browsers can use the visitor's gesture.
    void player.play().catch((reason:unknown)=>{
      if(reason instanceof DOMException&&reason.name==='AbortError')return;
      if(player.getAttribute('src')===src)setError('Playback paused. Press play to retry.');
    });
  }
  return <>
    <audio ref={audio} preload="none" onPlaying={()=>{setPlaying(true);setError('')}} onPause={()=>setPlaying(false)}
      onEnded={()=>play(index+1)} onError={()=>{setPlaying(false);setError('This track could not load. Try another track.')}}
      onTimeUpdate={e=>setElapsed(e.currentTarget.currentTime)}
      onDurationChange={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}/>
    <Dialog>
      <DialogTrigger asChild><button type="button" className="music-launch" aria-label="Music" title="Music" data-opening-sound onClick={()=>play()}>
        <DesktopGlyph name="music" className="music-disc"/>
        <span className="music-caption">Music</span>
      </button></DialogTrigger>
      <DialogContent className="music-window" aria-describedby={undefined}>
        <DialogTitle className="music-title"><DeskTitle>Signal Deck</DeskTitle></DialogTitle>
        <div className="music-deck" data-playing={playing}>
          <div className="tape-shell" aria-hidden="true">
            <div className="tape-label"><span>{track.title}</span><i/></div>
            <div className="tape-glass"><i className="tape-reel"/><i className="tape-spool"/><i className="tape-reel"/></div>
            <div className="tape-foot"><i/><i/></div>
          </div>
          <div className="music-readout"><span aria-live="polite">{playing?'Playing':'Paused'} · {track.style}</span><span>{clock(elapsed)} / {clock(duration)}</span></div>
          <input className="music-seek" type="range" aria-label="Playback position" aria-valuetext={clock(elapsed)} min="0" max={duration||1} step=".1" value={Math.min(elapsed,duration)} disabled={!duration} onChange={e=>{if(audio.current){const t=Number(e.target.value);audio.current.currentTime=t;setElapsed(t)}}}/>
          <div className="music-controls">
            <button type="button" aria-label="Previous track" onClick={()=>play(index-1)}><SkipBack/></button>
            <button type="button" className="music-play" aria-label={playing?'Pause music':'Play music'} onClick={()=>playing?audio.current?.pause():play()}>{playing?<Pause/>:<Play/>}</button>
            <button type="button" aria-label="Next track" onClick={()=>play(index+1)}><SkipForward/></button>
          </div>
          <ol className="music-tracks" aria-label="Tracks">{tracks.map((item,i)=><li key={item.file}><button type="button" aria-current={index===i?'true':undefined} onClick={()=>play(i)}><span>{item.title}</span><small>{item.style}</small></button></li>)}</ol>
          {error&&<p role="status" className="music-error">{error}</p>}
        </div>
      </DialogContent>
    </Dialog>
  </>;
}
