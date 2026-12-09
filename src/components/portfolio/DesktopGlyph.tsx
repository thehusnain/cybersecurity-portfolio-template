import Image from 'next/image';

const glyphs={
  about:'/assets/desktop/icons/about-me.png?v=1',
  messages:'/assets/desktop/icons/message-svgrepo-com.svg',
  projects:'/assets/desktop/icons/projects-svgrepo.svg',
  ctf:'/assets/desktop/icons/ctf-transparent.png',
  internship:'/assets/desktop/icons/internships.png?v=1',
  certificate:'/assets/desktop/icons/certificate-svgrepo.svg',
  search:'/assets/desktop/icons/tor-browser.png',
  settings:'/assets/desktop/icons/settings-gear.svg',
  cipher:'/assets/desktop/icons/key-password.svg',
  theme:'/assets/desktop/icons/paint.png',
  weather:'/assets/desktop/icons/weather-svgrepo-com.svg',
  volume:'/assets/desktop/icons/volume-svgrepo-com.svg',
  wifi:'/assets/desktop/icons/wifi-computer-svgrepo-com.svg',
  music:'/assets/desktop/icons/listening-to-music.svg',
  tryhackme:'/assets/desktop/icons/tryhackme-logo.svg?v=2',
  internships:'/assets/desktop/icons/internships.png?v=1'
} as const;

export function DesktopGlyph({name, className = ''}: {
  name: keyof typeof glyphs;
  className?: string;
}) {
  return <Image aria-hidden="true" alt="" className={'desktop-glyph '+className} src={glyphs[name]} width={96} height={96} loading="eager" unoptimized draggable={false}/>;
}
