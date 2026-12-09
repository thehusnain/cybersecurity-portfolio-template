'use client';

import {useCallback,useEffect,useImperativeHandle,useRef,type Ref,useState,type CSSProperties} from 'react';
import type {Season} from './seasonal-types';
import {DesktopGlyph} from './DesktopGlyph';
import {Play,Pause,SkipBack,SkipForward,ListMusic,ArrowLeft,X} from 'lucide-react';
import {playMusic} from './music-playback';
import {musicTracks} from './MusicTracks';
import {useAnchoredPopover} from './popover-position';
import './music-player.css';

const seasonFiles:Record<Season,string>={spring:'spring',summer:'summer',autumn:'autmn',winter:'gameofthrones'};
const clock=(time:number)=>Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0');

export type MusicControls={selectSeason:(season:Season|null)=>void};

export function MusicPlayer({volume,ref}:{volume:number;ref:Ref<MusicControls>}){
  const seasonalAudio=useRef<HTMLAudioElement>(null);
  const audio=useRef<HTMLAudioElement>(null);
  const [index,setIndex]=useState(0),[playing,setPlaying]=useState(false),[open,setOpen]=useState(false);
  const [elapsed,setElapsed]=useState(0),[duration,setDuration]=useState(0),[error,setError]=useState('');
  const [showTracks,setShowTracks]=useState(false);
  const track=musicTracks[index];
  const total=duration||track.seconds;
  const theme={'--track-accent':track.accent,'--track-glow':track.glow,'--track-surface':track.surface} as CSSProperties;
  useEffect(()=>{
    if(audio.current)audio.current.volume=volume;
    if(seasonalAudio.current)seasonalAudio.current.volume=volume;
  },[volume]);

  function play(target=index){
    const player=audio.current;
    if(!player)return;
    const next=(target+musicTracks.length)%musicTracks.length;
    const src='/musics/'+musicTracks[next].file+'.mp3';
    if(player.getAttribute('src')!==src){
      setIndex(next);setElapsed(0);setDuration(0);player.src=src;
    }
    setError('');
    // Keep play() in the click handler so browsers can use the visitor's gesture.
    void playMusic(player).catch((reason:unknown)=>{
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
    if(open&&audio.current&&!audio.current.getAttribute('src')){
      audio.current.src='/musics/'+track.file+'.mp3';
      audio.current.load();
    }
  },[open,track.file]);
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
      const player=seasonalAudio.current;
      if(!player)return;
      if(!season){
        player.pause();
        player.removeAttribute('src');
        player.load();
        return;
      }
      const src='/musics/'+seasonFiles[season]+'.mp3';
      if(player.getAttribute('src')!==src)player.src=src;
      void playMusic(player).catch(()=>{/* The theme remains selectable with audio blocked. */});
    }
  }));
  return <>
    <audio ref={seasonalAudio} data-portfolio-music="theme" preload="none" loop/>
    <audio ref={audio} data-portfolio-music="record" preload="metadata" onPlaying={()=>{setPlaying(true);setError('')}} onPause={()=>setPlaying(false)}
      onEnded={()=>play(index+1)} onError={()=>{setPlaying(false);setError('This track could not load. Try another track.')}}
      onTimeUpdate={e=>setElapsed(e.currentTarget.currentTime)}
      onDurationChange={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}/>
    <div ref={root} className="dock-player" onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
      <button ref={triggerRef} type="button" className="music-launch" aria-label={`Music player: ${track.title}`} aria-expanded={open} title="Music" data-opening-sound aria-controls={open?'dock-record-player':undefined} onClick={()=>{setShowTracks(false);setOpen(!open)}}>
        <DesktopGlyph name="music" className="music-disc"/>
        <span className="music-caption">Music</span>
      </button>
      {open&&<section ref={panelRef} id="dock-record-player" className="music-popover desk-instrument instrument-music" style={theme} aria-label="Music player">
        <div className="music-panel-tools">
          <button type="button" aria-label={showTracks?'Back to player':'Choose track'} aria-expanded={showTracks} onClick={()=>setShowTracks(!showTracks)}>{showTracks?<ArrowLeft/>:<ListMusic/>}</button>
          <button type="button" aria-label="Close player" onClick={()=>{triggerRef.current?.focus();setOpen(false)}}><X/></button>
        </div>
        {showTracks?<div className="music-library">
          <h2>Tracks</h2>
          <ol className="music-tracks" aria-label="Tracks">{musicTracks.map((item,i)=><li key={item.file}>
            <button type="button" data-opening-sound aria-current={index===i?'true':undefined}
              onClick={()=>{play(i);setShowTracks(false);panelRef.current?.querySelector<HTMLButtonElement>('.music-panel-tools button')?.focus()}}>
              <span className="music-track-number">{String(i+1).padStart(2,'0')}</span>
              <span className="music-track-name">{item.title}</span><time>{clock(item.seconds)}</time>
            </button>
          </li>)}</ol>
        </div>:<>
          <div className="music-deck" data-playing={playing}>
            <div className="music-turntable" aria-hidden="true">
              <div className="music-vinyl"><i/></div><div className="music-tonearm"/><div className="music-lamp"/>
            </div>
            <div className="music-info">
              <small className="music-status" aria-live="polite">{playing?'Playing':'Paused'}</small>
              <h2 title={track.title}>{track.title}</h2>
              {track.artist&&<p title={track.artist}>{track.artist}</p>}
              <div className="music-controls">
                <button type="button" data-opening-sound aria-label="Previous track" onClick={()=>play(index-1)}><SkipBack/></button>
                <button type="button" data-opening-sound className="music-play" aria-label={playing?'Pause music':'Play music'} onClick={()=>playing?audio.current?.pause():play(index)}>{playing?<Pause/>:<Play/>}</button>
                <button type="button" data-opening-sound aria-label="Next track" onClick={()=>play(index+1)}><SkipForward/></button>
              </div>
            </div>
          </div>
          <div className="music-timeline"><time>{clock(elapsed)}</time>
            <input className="music-seek" type="range" aria-label="Playback position" aria-valuetext={clock(elapsed)}
              min="0" max={total} step=".1" value={Math.min(elapsed,total)} disabled={!duration}
              style={{'--played':(100*elapsed/total)+'%'} as CSSProperties}
              onChange={e=>{if(audio.current){const t=Number(e.target.value);audio.current.currentTime=t;setElapsed(t)}}}/>
            <time>{clock(total)}</time>
          </div>
        </>}
        {error&&<p role="status" className="music-error">{error}</p>}
      </section>}
    </div>
  </>;
}
