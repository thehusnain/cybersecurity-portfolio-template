import {Flower2,Leaf,Palette,Snowflake,Sun} from 'lucide-react';
import type {Season} from './seasonal-types';

const icons={spring:Flower2,summer:Sun,autumn:Leaf,winter:Snowflake};

export function SeasonIcon({season,size=20}:{season:Season|null;size?:number}){
  const Icon=season?icons[season]:Palette;
  return <Icon size={size} strokeWidth={1.9} aria-hidden="true"/>;
}
