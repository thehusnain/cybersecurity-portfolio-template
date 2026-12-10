import {Flower2,Leaf,Snowflake,Sun} from 'lucide-react';
import Image from 'next/image';
import type {Season} from './seasonal-types';

const icons={spring:Flower2,summer:Sun,autumn:Leaf,winter:Snowflake};

export function SeasonIcon({season,size=20}:{season:Season|null;size?:number}){
  if(!season)return <Image src="/assets/desktop/icons/paint.webp" alt="" width={size} height={size} unoptimized/>;
  const Icon=icons[season];
  return <Icon size={size} strokeWidth={1.9} aria-hidden="true"/>;
}
