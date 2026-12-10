import type {Season} from './seasonal-types';

type Intensity='minimal'|'subtle'|'moderate'|'bold';
type SeasonVariant={
  winter:'light'|'holiday'|'blizzard';
  spring:'sakura'|'softPetals'|'pollen';
  summer:'heatHaze'|'sunDust'|'fireflies';
  autumn:'maple'|'dryLeaves'|'windy';
};

type ThemeEffect<S extends Season>=
  {variant:SeasonVariant[S];intensity:Intensity;mobileVariant:SeasonVariant[S];mobileIntensity:Intensity;alternativeVariant?:SeasonVariant[S]};
type Theme<S extends Season>={
  label:string;background:string;accent:string;muted:string;ink:string;halo:string;wash:string;effect:ThemeEffect<S>
};

export const THEMES={
  spring:{
    label:'Spring',background:'/assets/desktop/wallpapers/realistic/spring-photo.webp',accent:'#a85d83',muted:'#614f5b',ink:'#231c26',halo:'#fffaf5',wash:'#f6e5e9',
    effect:{variant:'sakura',intensity:'subtle',mobileVariant:'sakura',mobileIntensity:'minimal',alternativeVariant:'softPetals'}
  },
  summer:{
    label:'Summer',background:'/assets/desktop/wallpapers/realistic/summer-photo.webp',accent:'#3d6f45',muted:'#4a5b4a',ink:'#1b2921',halo:'#fffaf0',wash:'#f1ebd5',
    effect:{variant:'fireflies',intensity:'minimal',mobileVariant:'fireflies',mobileIntensity:'minimal',alternativeVariant:'sunDust'}
  },
  autumn:{
    label:'Autumn',background:'/assets/desktop/wallpapers/realistic/autumn-photo.webp',accent:'#9b5c34',muted:'#5e4d43',ink:'#261d19',halo:'#fff8ec',wash:'#f4e5d5',
    effect:{variant:'dryLeaves',intensity:'moderate',mobileVariant:'dryLeaves',mobileIntensity:'subtle',alternativeVariant:'maple'}
  },
  winter:{
    label:'Winter',background:'/assets/desktop/wallpapers/realistic/winter-photo.webp',accent:'#6fa0b4',muted:'#b9c8d0',ink:'#f6f8ff',halo:'#0a1224',wash:'#e5eef0',
    effect:{variant:'holiday',intensity:'moderate',mobileVariant:'light',mobileIntensity:'subtle',alternativeVariant:'blizzard'}
  }
} satisfies {[S in Season]:Theme<S>};

export function themeEffectOptions(season:Season,mobile=false){
  const effect=THEMES[season].effect;
  return mobile?{variant:effect.mobileVariant,intensity:effect.mobileIntensity}:{variant:effect.variant,intensity:effect.intensity};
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
  delete root.dataset.paperTone;
  root.style.removeProperty('--system-wallpaper');
  if(season==='winter')root.dataset.paperTone='dark';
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
