import {useDeskPreference,saveDeskPreference} from './desk-preferences';

export const desktopWallpapers = [
  {id:'paw-trails',label:'Paw Trails',color:'#ffd5d5'},
  {id:'paper',label:'Sketch Paper',color:'#fffdf7'},
  {id:'bubbles',label:'Bubble Pop',color:'#c8f1e4'},
  {id:'flight',label:'Paper Flight',color:'#cde7ff'},
  {id:'honey',label:'Honey Buzz',color:'#ffedb5'},
  {id:'orbit',label:'Night Orbit',color:'#192946'},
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
