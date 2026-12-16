'use client';

import {useEffect,useRef} from 'react';
import type {Season} from './seasonal-types';
import {themeEffectOptions} from './themes';
import './seasonal-fx-layer.css';

const mobileQuery='(max-width: 700px)';
const seasonalFxScript='https://cdn.jsdelivr.net/npm/seasonalfx@0.2.2/dist/index.umd.min.js';

type Intensity='minimal'|'subtle'|'moderate'|'bold';
type Variant='light'|'holiday'|'blizzard'|'sakura'|'softPetals'|'pollen'|'heatHaze'|'sunDust'|'fireflies'|'maple'|'dryLeaves'|'windy';
type SeasonalFXInstance={
  start:()=>void;
  pause:()=>void;
  resume:()=>void;
  destroy:()=>void;
  setSeason:(season:Season,options?:{variant?:Variant;intensity?:Intensity})=>void;
};
type SeasonalFXGlobal={createSeasonalFX:(config:{
  target:HTMLElement;
  autoSeason:false;
  season:Season;
  intensity:Intensity;
  maxFPS:number;
  disableOnMobile:boolean;
  respectReducedMotion:boolean;
})=>SeasonalFXInstance};

declare global {
  interface Window {SeasonalFX?:SeasonalFXGlobal}
}

let seasonalFXLoader:Promise<SeasonalFXGlobal>|null=null;

function loadSeasonalFX():Promise<SeasonalFXGlobal>{
  if(window.SeasonalFX)return Promise.resolve(window.SeasonalFX);
  if(!seasonalFXLoader){
    seasonalFXLoader=new Promise<SeasonalFXGlobal>((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=seasonalFxScript;
      script.async=true;
      script.dataset.seasonalFx='true';
      script.onload=()=>window.SeasonalFX?resolve(window.SeasonalFX):reject(new Error('SeasonalFX loaded without its browser API'));
      script.onerror=()=>reject(new Error('SeasonalFX CDN could not be reached'));
      document.head.appendChild(script);
    });
  }
  return seasonalFXLoader;
}

export function SeasonalFXLayer({season,className=''}:{season:Season;className?:string}){
  const targetRef=useRef<HTMLDivElement>(null);
  const fxRef=useRef<SeasonalFXInstance|null>(null);
  const seasonRef=useRef(season);


  useEffect(()=>{
    const target=targetRef.current;
    if(!target)return;
    const mobile=window.matchMedia(mobileQuery);
    let disposed=false;
    let fx:SeasonalFXInstance|null=null;
    const syncMobile=()=>fx?.setSeason(seasonRef.current,themeEffectOptions(seasonRef.current,mobile.matches));
    const syncVisibility=()=>{if(document.hidden)fx?.pause();else fx?.resume()};
    mobile.addEventListener('change',syncMobile);
    document.addEventListener('visibilitychange',syncVisibility);
    void loadSeasonalFX().then(library=>{
      if(disposed)return;
      const initialSeason=seasonRef.current;
      const initialOptions=themeEffectOptions(initialSeason,mobile.matches);
      fx=library.createSeasonalFX({
        target,
        autoSeason:false,
        season:initialSeason,
        intensity:initialOptions.intensity,
        maxFPS:30,
        disableOnMobile:false,
        respectReducedMotion:true,
      });
      fxRef.current=fx;
      fx.start();
      fx.setSeason(initialSeason,initialOptions);
      if(document.hidden)fx.pause();
    }).catch(()=>{
      // Effects are decorative; a blocked CDN should never prevent the portfolio from loading.
    });

    return()=>{
      disposed=true;
      mobile.removeEventListener('change',syncMobile);
      document.removeEventListener('visibilitychange',syncVisibility);
      fx?.destroy();
      if(fxRef.current===fx)fxRef.current=null;
    };
  },[]);

  useEffect(()=>{
    seasonRef.current=season;
    const fx=fxRef.current;
    if(!fx)return;
    fx.setSeason(season,themeEffectOptions(season,window.matchMedia(mobileQuery).matches));
  },[season]);

  return <div ref={targetRef} className={['seasonal-fx-layer',className].filter(Boolean).join(' ')} aria-hidden="true"/>;
}
