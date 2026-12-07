import type {CSSProperties} from 'react';
import {Crown,Flower2,Leaf,Sun} from 'lucide-react';

export const musicTracks=[
  {title:'Autumn',file:'autmn',style:'Seasonal music',mark:'autumn',accent:'#edaa55',glow:'#704222',surface:'#302016'},
  {title:'Game of Thrones',file:'gameofthrones',style:'Fantasy theme',mark:'throne',accent:'#dec27c',glow:'#604525',surface:'#271c20'},
  {title:'Spring',file:'spring',style:'Seasonal music',mark:'spring',accent:'#e591b6',glow:'#6c3652',surface:'#2a1d2d'},
  {title:'Summer',file:'summer',style:'Seasonal music',mark:'summer',accent:'#f3c35e',glow:'#72501f',surface:'#302719'},
] as const;

export type MusicTrack=typeof musicTracks[number];

const trackIcons={autumn:Leaf,throne:Crown,spring:Flower2,summer:Sun};

export function MusicTrackMark({track,className='',spinning=false}:{track:MusicTrack;className?:string;spinning?:boolean}){
  const Icon=trackIcons[track.mark];
  const style={'--track-accent':track.accent,'--track-glow':track.glow,'--track-surface':track.surface} as CSSProperties;
  return <span className={['music-track-mark',className].filter(Boolean).join(' ')} data-spinning={spinning?'true':undefined} style={style} aria-hidden="true"><Icon size="64%" strokeWidth={1.8}/></span>;
}
