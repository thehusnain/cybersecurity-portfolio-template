'use client';

import {useCallback,useEffect,useImperativeHandle,useRef,type Ref,useState,type CSSProperties} from 'react';
import type {Season} from './seasonal-types';
import {DesktopGlyph} from './DesktopGlyph';
import {Play,Pause,SkipBack,SkipForward} from 'lucide-react';
import {MusicTrackMark,musicTracks} from './MusicTracks';
import {useAnchoredPopover} from './popover-position';
import './music-player.css';

const clock=(time:number)=>Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0');

export type MusicControls={selectSeason:(season:Season|null)=>void};

export function MusicPlayer({volume,ref}:{volume:number;ref:Ref<MusicControls>}){
  const audio=useRef<HTMLAudioElement>(null);
  const [index,setIndex]=useState(0),[playing,setPlaying]=useState(false),[open,setOpen]=useState(false);
  const [elapsed,setElapsed]=useState(0),[duration,setDuration]=useState(0),[error,setError]=useState('');
  const track=musicTracks[index];
  const theme={'--track-accent':track.accent,'--track-glow':track.glow,'--track-surface':track.surface} as CSSProperties;
  useEffect(()=>{if(audio.current)audio.current.volume=volume},[volume]);

  function play(target=index,seasonLoop=false){
    const player=audio.current;
    if(!player)return;
    player.loop=seasonLoop;
    const next=(target+musicTracks.length)%musicTracks.length;
    const src='/musics/'+musicTracks[next].file+'.mp3';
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
  const root=useRef<HTMLDivElement>(null);
  const triggerRef=useRef<HTMLButtonElement>(null);
  const panelRef=useRef<HTMLElement>(null);
  const getAnchor=useCallback(()=>triggerRef.current,[]);
  useAnchoredPopover(open,getAnchor,panelRef);
  useEffect(()=>{
    if(!open)return;
    const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false)};
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'){setOpen(false);triggerRef.current?.focus()}};
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',escape);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)};
  },[open]);
  useImperativeHandle(ref,()=>({
    selectSeason(season){
      const player=audio.current;
      if(!player)return;
      player.loop=Boolean(season);
      if(season){
        const mark=season==='winter'?'throne':season;
        play(musicTracks.findIndex(item=>item.mark===mark),true);
      }else{
        player.pause();
        player.currentTime=0;
      }
    }
  }));
  return <>
    <audio ref={audio} preload="none" onPlaying={()=>{setPlaying(true);setError('')}} onPause={()=>setPlaying(false)}
      onEnded={()=>play(index+1)} onError={()=>{setPlaying(false);setError('This track could not load. Try another track.')}}
      onTimeUpdate={e=>setElapsed(e.currentTarget.currentTime)}
      onDurationChange={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}/>
    <div ref={root} className="dock-player" onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
      <button ref={triggerRef} type="button" className="music-launch" aria-label={`Music player: ${track.title}`} aria-expanded={open} title="Music" data-opening-sound aria-controls={open?'dock-record-player':undefined} onClick={()=>setOpen(!open)}>
        <DesktopGlyph name="music" className="music-disc"/>
        <span className="music-caption">Music</span>
      </button>
      {open&&<section ref={panelRef} id="dock-record-player" className="music-popover desk-instrument instrument-music" style={theme} aria-label="Music player">
        <h2 className="instrument-title">Record player</h2>
        <button type="button" className="reader-close" aria-label="Close player" onClick={()=>{triggerRef.current?.focus();setOpen(false)}}>×</button>
        <div className="music-current" data-playing={playing}>
          <div className="music-disc-art"><MusicTrackMark track={track}/></div>
          <div><small>Now spinning</small><h2>{track.title}</h2><p>{track.style}</p></div>
        </div>
        <div className="music-readout"><span aria-live="polite">{playing?'Playing':'Paused'}</span><span>{clock(elapsed)} / {clock(duration)}</span></div>
        <input className="music-seek" type="range" aria-label="Playback position" aria-valuetext={clock(elapsed)} min="0" max={duration||1} step=".1" value={Math.min(elapsed,duration)} disabled={!duration} onChange={e=>{if(audio.current){const t=Number(e.target.value);audio.current.currentTime=t;setElapsed(t)}}}/>
        <div className="music-controls">
          <button type="button" data-opening-sound aria-label="Previous track" onClick={()=>play(index-1)}><SkipBack/></button>
          <button type="button" data-opening-sound className="music-play" aria-label={playing?'Pause music':'Play music'} onClick={()=>playing?audio.current?.pause():play(index,audio.current?.loop)}>{playing?<Pause/>:<Play/>}</button>
          <button type="button" data-opening-sound aria-label="Next track" onClick={()=>play(index+1)}><SkipForward/></button>
        </div>
        <ol className="music-tracks" aria-label="Tracks">{musicTracks.map((item,i)=><li key={item.file}><button type="button" data-opening-sound aria-current={index===i?'true':undefined} onClick={()=>play(i)}><MusicTrackMark track={item}/><span>{item.title}</span><small>{item.style}</small></button></li>)}</ol>
        {error&&<p role="status" className="music-error">{error}</p>}
      </section>}
    </div>
  </>;
}
