import Image from 'next/image';

export type Reaction='stare'|'dance'|'watch'|'fight'|'victory';
export const catFolder='/assets/desktop/cats/';

export const ownerAvatar=catFolder+'messaging-pfp.jpeg';

export function CatReaction({cat}:{cat:Reaction}){
  return <picture className="cat-reaction">
    <source media="(prefers-reduced-motion: reduce)" srcSet={catFolder+cat+'-still.webp'}/>
    <Image src={catFolder+cat+'-loop.webp'} width={88} height={88} alt="" unoptimized loading="eager"/>
  </picture>;
}
