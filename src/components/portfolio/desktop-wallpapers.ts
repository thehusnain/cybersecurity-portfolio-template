import {useDeskPreference,saveDeskPreference} from './desk-preferences';

export const desktopWallpapers = [
  {id: 'luminous-cyber-security-pixel-wall', label: 'Pixel Wall', dark: false},
  {id: 'latent-print', label: 'Latent Print', dark: true},
  {id: 'cipher-wheel', label: 'Cipher Wheel', dark: false},
  {id: 'signal-watch', label: 'Signal Watch', dark: true},
  {id: 'packet-atlas', label: 'Packet Atlas', dark: true},
  {id: 'silicon-trace', label: 'Silicon Trace', dark: false},
] as const;

export type DesktopWallpaper = (typeof desktopWallpapers)[number];

export function wallpaperUrl(wallpaper: DesktopWallpaper, preview = false) {
  return '/assets/desktop/wallpapers/' + (preview ? 'previews/' : '') + wallpaper.id + '.webp';
}

const preferenceKey = 'sheriff-desk-wallpaper';

export function useDesktopWallpaper() {
  const id = useDeskPreference(preferenceKey, desktopWallpapers[0].id);
  return desktopWallpapers.find(item => item.id === id) ?? desktopWallpapers[0];
}

export function saveWallpaper(value: DesktopWallpaper) {
  saveDeskPreference(preferenceKey, value.id);
}
