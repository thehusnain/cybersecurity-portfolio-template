/* eslint-disable @next/next/no-img-element -- These wallpapers already ship in compressed sizes. */
import {wallpaperUrl,type DesktopWallpaper} from './desktop-wallpapers';
import {THEMES} from './themes';
import type {Season} from './seasonal-types';
import './theme-background.css';

const webAnchors={
  default:[[7,30],[28,58],[53,44],[77,27],[93,61]],
  spring:[[6,25],[28,58],[49,45],[70,55],[94,29]],
  summer:[[6,42],[28,32],[47,20],[72,56],[93,38]],
  autumn:[[7,35],[29,19],[50,29],[73,45],[94,25]],
  winter:[[7,27],[28,49],[50,23],[72,49],[93,27]]
} as const;

export function ThemeBackground({season,defaultWallpaper}:{season:Season|null;defaultWallpaper:DesktopWallpaper}){
  const scene=season??'default';
  const wallpaper=season?THEMES[season].background:wallpaperUrl(defaultWallpaper);
  const responsive=Boolean(season)||'artwork' in defaultWallpaper;
  const base=wallpaper.slice(0,-'.webp'.length);
  const srcSet=responsive?`${base}-1280.webp 1280w, ${wallpaper} 1920w, ${base}-4k.webp 3840w`:undefined;
  return <div className="season-background" data-season={season??undefined} aria-hidden="true">
    <img className="desktop-wallpaper" src={wallpaper} srcSet={srcSet} sizes={responsive?'100vw':undefined} fetchPriority="high" alt=""/>
    {webAnchors[scene].map(([x,y],index)=><span key={index} className="wallpaper-web-anchor" data-web-anchor style={{left:`${x}%`,top:`${y}%`}}/>)}
  </div>;
}
