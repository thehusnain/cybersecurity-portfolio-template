export const wallpapers=[
  {id:'packet-atlas',name:'Packet Atlas',tone:'dark',previous:'cream'},
  {id:'cipher-wheel',name:'Cipher Wheel',tone:'light',previous:'amber'},
  {id:'signal-watch',name:'Signal Watch',tone:'dark',previous:'sage'},
  {id:'silicon-trace',name:'Silicon Trace',tone:'light',previous:'cloud'},
  {id:'latent-print',name:'Latent Print',tone:'dark',previous:'lilac'},
] as const;
type Wallpaper=typeof wallpapers[number];

export const wallpaperKey='sheriff-desk-paper';
export function resolveWallpaper(id:string|null|undefined){
  return wallpapers.find(paper=>paper.id===id||paper.previous===id)??wallpapers[0];
}
export function applyWallpaper(paper:Wallpaper){
  const root=document.documentElement;
  root.dataset.deskPaper=paper.id;
  root.dataset.paperTone=paper.tone;
  root.style.setProperty('--system-wallpaper',`url("/assets/desktop/wallpapers/${paper.id}.webp")`);
}
