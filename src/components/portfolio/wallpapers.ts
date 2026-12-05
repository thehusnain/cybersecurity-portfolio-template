export const wallpapers=[
  {id:'signal-map',name:'Signal Map',tone:'light',previous:'pixel-trace',asset:'/assets/desktop/wallpapers/signal-map.svg'},
  {id:'silicon-garden',name:'Silicon Garden',tone:'light',previous:'silicon-trace',asset:'/assets/desktop/wallpapers/silicon-garden.svg'},
  {id:'packet-atlas',name:'Packet Atlas',tone:'light',previous:'cream',asset:'/assets/desktop/wallpapers/packet-atlas.svg'},
  {id:'cipher-wheel',name:'Cipher Wheel',tone:'light',previous:'amber',asset:'/assets/desktop/wallpapers/cipher-wheel.svg'},
  {id:'forensic-print',name:'Forensic Print',tone:'light',previous:'latent-print',asset:'/assets/desktop/wallpapers/forensic-print.svg'},
  {id:'pixel-lab',name:'Pixel Lab',tone:'light',asset:'/assets/desktop/wallpapers/pixel-lab.svg?v=3'},
  {id:'pixel-arcade',name:'Pixel Arcade',tone:'light',asset:'/assets/desktop/wallpapers/pixel-arcade.svg?v=3'},
  {id:'pixel-grove',name:'Pixel Grove',tone:'light',asset:'/assets/desktop/wallpapers/pixel-grove.svg?v=4'},
] as const;
type Wallpaper=typeof wallpapers[number];

export const wallpaperKey='sheriff-desk-paper-v3';
export function resolveWallpaper(id:string|null|undefined){
  return wallpapers.find(paper=>paper.id===id||('previous' in paper&&paper.previous===id))??wallpapers[0];
}
export function applyWallpaper(paper:Wallpaper){
  const root=document.documentElement;
  root.dataset.deskPaper=paper.id;
  root.dataset.paperTone=paper.tone;
  root.style.setProperty('--system-wallpaper',`url("${paper.asset}")`);
}
