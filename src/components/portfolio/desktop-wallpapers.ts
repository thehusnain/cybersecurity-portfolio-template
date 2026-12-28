import {useDeskPreference,saveDeskPreference} from './desk-preferences';

export const desktopWallpapers = [
  {id:'paw-trails',label:'Keychain',color:'#e6e7f8'},
  {id:'paper',label:'Quiet Keys',color:'#fbf6ec'},
  {id:'bubbles',label:'Circuit Garden',color:'#d9efe6'},
  {id:'flight',label:'Signal Sky',color:'#d8ebfa'},
  {id:'honey',label:'Coffee Break',color:'#fbe3d6'},
  {id:'orbit',label:'Moonwatch',color:'#233652'},
] as const;

export type DesktopWallpaper = (typeof desktopWallpapers)[number];

const preferenceKey = 'hf-wallpaper';

export function useDesktopWallpaper() {
  const id = useDeskPreference(preferenceKey, desktopWallpapers[0].id);
  return desktopWallpapers.find(item => item.id === id) ?? desktopWallpapers[0];
}

export function saveWallpaper(value: DesktopWallpaper) {
  saveDeskPreference(preferenceKey, value.id);
}
