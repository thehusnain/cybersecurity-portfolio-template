import Image from 'next/image';
import {catFolder,CatReaction,type Reaction} from './CatReaction';

type LessonMood=Reaction|'handshake'|'dancing-cat';
export function Meme({mood}:{mood:LessonMood}){
  return mood==='handshake'||mood==='dancing-cat'?
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={catFolder+'handshake.jpeg'}/>
        <Image src={catFolder+(mood==='handshake'?'handshake.jpeg':mood+'.webp')} width={100} height={100} alt="" unoptimized/>
      </picture>:<CatReaction cat={mood}/>;
}
