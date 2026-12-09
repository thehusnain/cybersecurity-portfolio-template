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
  return <div className="season-background" data-season={season??undefined} style={{backgroundImage:`url("${wallpaper}")`}} aria-hidden="true">
    {webAnchors[scene].map(([x,y],index)=><span key={index} className="wallpaper-web-anchor" data-web-anchor style={{left:`${x}%`,top:`${y}%`}}/>)}
  </div>;
}
