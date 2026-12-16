import {useDeskPreference,saveDeskPreference} from './desk-preferences';

export const desktopWallpapers = [
  {id:'paper',label:'Sketch paper'},
  {id: 'rain-study', label: 'Rainy Study'},
  {id: 'luminous-cyber-security-pixel-wall', label: 'Terminal Room', artwork: 'terminal-room'},
  {id: 'latent-print', label: 'Latent Print'},
  {id: 'cipher-wheel', label: 'Cipher Wheel'},
  {id: 'signal-watch', label: 'Signal Watch'},
  {id: 'packet-atlas', label: 'Packet Atlas'},
  {id: 'silicon-trace', label: 'Silicon Trace'},
] as const;

export type DesktopWallpaper = (typeof desktopWallpapers)[number];

export function wallpaperUrl(wallpaper: DesktopWallpaper, preview = false) {
  if(wallpaper.id==='paper')return '/assets/desktop/wallpapers/paper.svg';
  if ('artwork' in wallpaper) {
    const folder = preview ? 'previews/' : 'realistic/';
    return '/assets/desktop/wallpapers/' + folder + wallpaper.artwork + '.webp';
  }
  return '/assets/desktop/wallpapers/' + (preview ? 'previews/' : '') + wallpaper.id + '.webp';
}

const preferenceKey = 'hf-wallpaper';

export function useDesktopWallpaper() {
  const id = useDeskPreference(preferenceKey, desktopWallpapers[0].id);
  return desktopWallpapers.find(item => item.id === id) ?? desktopWallpapers[0];
}

export function saveWallpaper(value: DesktopWallpaper) {
  saveDeskPreference(preferenceKey, value.id);
}
