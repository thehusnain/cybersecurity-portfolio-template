import {WallpaperArt} from './WallpaperArt';
import type {DesktopWallpaper} from './desktop-wallpapers';
import './theme-background.css';


export function ThemeBackground({wallpaper}:{wallpaper:DesktopWallpaper}){
  return <div className="wallpaper-background" aria-hidden="true">
    <WallpaperArt wallpaper={wallpaper}/>
  </div>;
}
