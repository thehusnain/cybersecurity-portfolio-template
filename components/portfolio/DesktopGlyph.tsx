import Image from 'next/image';

const glyphs={
  about:'/assets/desktop/icons/about.png',
  messages:'/assets/desktop/icons/messaging.png',
  projects:'/assets/desktop/icons/project-folder.png',
  ctf:'/assets/desktop/icons/ctf.jpeg',
  internship:'/assets/desktop/icons/internship-case.svg',
  certificate:'/assets/desktop/icons/certificate-seal.svg',
  search:'/assets/desktop/icons/tor-browser.png',
  resume:'/assets/desktop/icons/resume.png',
  settings:'/assets/desktop/icons/settings.png',
  paint:'/assets/desktop/icons/paint.png',
  weather:'/assets/desktop/icons/weather.png',
  volume:'/assets/desktop/icons/volume.png',
  wifi:'/assets/desktop/icons/wifi.png',
  music:'/assets/desktop/icons/music-cd.svg',
  internships:'/assets/desktop/icons/toolbox-kit.png'
} as const;

export function DesktopGlyph({name, className = ''}: {
  name: keyof typeof glyphs;
  className?: string;
}) {
  return <Image aria-hidden="true" alt="" className={'desktop-glyph '+className} src={glyphs[name]} width={96} height={96} loading="eager" unoptimized draggable={false}/>;
}
