'use client';

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {DesktopGlyph} from './DesktopGlyph';
import {Play,Pause,SkipBack,SkipForward} from 'lucide-react';
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover';
import './music-player.css';

const tracks=[
  {title:'Packet Drift',file:'packet-drift',style:'Pulse synth',accent:'#55dce0',glow:'#174852',surface:'#102936'},
  {title:'Night Relay',file:'night-relay',style:'Ambient',accent:'#c19aff',glow:'#4b3269',surface:'#251b3a'},
  {title:'Desk Chimes',file:'desk-chimes',style:'Chimes',accent:'#f1bd68',glow:'#67471f',surface:'#342719'}
];
const clock=(time:number)=>Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0');

export function MusicPlayer({volume}:{volume:number}){
  const audio=useRef<HTMLAudioElement>(null);
  const [index,setIndex]=useState(0),[playing,setPlaying]=useState(false),[open,setOpen]=useState(false);
  const [elapsed,setElapsed]=useState(0),[duration,setDuration]=useState(0),[error,setError]=useState('');
  const track=tracks[index];
  const theme={'--track-accent':track.accent,'--track-glow':track.glow,'--track-surface':track.surface} as CSSProperties;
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
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><button type="button" className="music-launch" aria-label={`Music player: ${track.title}`} aria-expanded={open} title="Music" data-opening-sound onClick={()=>play()}>
        <DesktopGlyph name="music" className="music-disc"/>
        <span className="music-caption">Music</span>
      </button></PopoverTrigger>
      <PopoverContent className="music-popover" align="start" side="top" sideOffset={10} collisionPadding={12} style={theme} aria-label="Music player">
        <div className="music-current" data-playing={playing}>
          <div className="music-disc-art"><DesktopGlyph name="music"/></div>
          <div><small>Now spinning</small><h2>{track.title}</h2><p>{track.style}</p></div>
        </div>
        <div className="music-readout"><span aria-live="polite">{playing?'Playing':'Paused'}</span><span>{clock(elapsed)} / {clock(duration)}</span></div>
        <input className="music-seek" type="range" aria-label="Playback position" aria-valuetext={clock(elapsed)} min="0" max={duration||1} step=".1" value={Math.min(elapsed,duration)} disabled={!duration} onChange={e=>{if(audio.current){const t=Number(e.target.value);audio.current.currentTime=t;setElapsed(t)}}}/>
        <div className="music-controls">
          <button type="button" data-opening-sound aria-label="Previous track" onClick={()=>play(index-1)}><SkipBack/></button>
          <button type="button" data-opening-sound className="music-play" aria-label={playing?'Pause music':'Play music'} onClick={()=>playing?audio.current?.pause():play()}>{playing?<Pause/>:<Play/>}</button>
          <button type="button" data-opening-sound aria-label="Next track" onClick={()=>play(index+1)}><SkipForward/></button>
        </div>
        <ol className="music-tracks" aria-label="Tracks">{tracks.map((item,i)=><li key={item.file}><button type="button" data-opening-sound aria-current={index===i?'true':undefined} onClick={()=>play(i)}><span>{item.title}</span><small>{item.style}</small></button></li>)}</ol>
        {error&&<p role="status" className="music-error">{error}</p>}
      </PopoverContent>
    </Popover>
  </>;
}
