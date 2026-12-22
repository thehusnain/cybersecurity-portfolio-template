import type {Season} from './seasonal-types';

type Theme={
  label:string;background:string;accent:string;muted:string;ink:string;halo:string;wash:string
};

export const THEMES={
  spring:{
    label:'Spring',background:'/assets/desktop/wallpapers/realistic/spring-photo.webp',accent:'#26766e',muted:'#614f5b',ink:'#231c26',halo:'#fffaf5',wash:'#e0f4f2',
  },
  summer:{
    label:'Summer',background:'/assets/desktop/wallpapers/realistic/summer-photo.webp',accent:'#3d6f45',muted:'#4a5b4a',ink:'#1b2921',halo:'#fffaf0',wash:'#f1ebd5',
  },
  autumn:{
    label:'Autumn',background:'/assets/desktop/wallpapers/realistic/autumn-photo.webp',accent:'#9b5c34',muted:'#5e4d43',ink:'#261d19',halo:'#fff8ec',wash:'#f4e5d5',
  },
  winter:{
    label:'Winter',background:'/assets/desktop/wallpapers/realistic/winter-photo.webp',accent:'#41697f',muted:'#47596a',ink:'#293745',halo:'#f7fcff',wash:'#e5eef0',
  }
} satisfies Record<Season,Theme>;

export function wallpaperSources(photo:string){
  const base=photo.slice(0,-'.webp'.length);
  return `${base}-1280.webp 1280w, ${photo} 1920w, ${base}-4k.webp 3840w`;
}

export function applySeasonTheme(season:Season|null){
  const root=document.documentElement;
  if(!season){
    delete root.dataset.season;
    delete root.dataset.theme;
    delete root.dataset.paperTone;
    for(const key of ['season-accent','season-muted','season-ink','season-wash','season-halo','icon-ink','icon-halo','glyph-ink'])root.style.removeProperty('--'+key);
    return;
  }
  const theme=THEMES[season];
  delete root.dataset.deskPaper;
  root.style.removeProperty('--system-wallpaper');
  delete root.dataset.paperTone;
  root.dataset.season=season;
  root.dataset.theme=season;
  root.style.setProperty('--season-accent',theme.accent);
  root.style.setProperty('--season-muted',theme.muted);
  root.style.setProperty('--season-ink',theme.ink);
  root.style.setProperty('--season-wash',theme.wash);
  root.style.setProperty('--season-halo',theme.halo);
  root.style.setProperty('--icon-ink',theme.ink);
  root.style.setProperty('--icon-halo',theme.halo);
  root.style.setProperty('--glyph-ink',theme.accent);
}
