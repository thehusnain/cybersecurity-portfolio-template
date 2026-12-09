import type {CSSProperties} from 'react';
import {Disc3,Music2,Radio} from 'lucide-react';

export const musicTracks=[
  {title:'Night in Venice',artist:'Kevin MacLeod',seconds:137,file:'night-in-venice',isrc:'USUAN1900056',mark:'record',accent:'#e5b977',glow:'#84542e',surface:'#302016'},
  {title:'Bossa Antigua',artist:'Kevin MacLeod',seconds:283,file:'bossa-antigua',isrc:'USUAN1700069',mark:'notes',accent:'#a6d3b0',glow:'#3c6a59',surface:'#21372f'},
  {title:'Local Forecast - Elevator',artist:'Kevin MacLeod',seconds:126,file:'local-forecast-elevator',isrc:'USUAN1300012',mark:'radio',accent:'#a3cbd5',glow:'#4f677e',surface:'#233039'},
] as const;

export type MusicTrack=typeof musicTracks[number];

const trackIcons={record:Disc3,notes:Music2,radio:Radio};

export function MusicTrackMark({track,className='',spinning=false}:{track:MusicTrack;className?:string;spinning?:boolean}){
  const Icon=trackIcons[track.mark];
  const style={'--track-accent':track.accent,'--track-glow':track.glow,'--track-surface':track.surface} as CSSProperties;
  return <span className={['music-track-mark',className].filter(Boolean).join(' ')} data-spinning={spinning?'true':undefined} style={style} aria-hidden="true"><Icon size="64%" strokeWidth={1.8}/></span>;
}
