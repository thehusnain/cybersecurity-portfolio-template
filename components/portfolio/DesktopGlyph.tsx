import type {CSSProperties} from 'react';

// The atlas has six columns and two rows, with one 24-pixel drawing per cell.
const glyphs = ['about', 'messages', 'projects', 'search', 'resume', 'settings',
  'paint', 'weather', 'volume', 'wifi', 'music', 'internships'] as const;

export function DesktopGlyph({name, className = ''}: {
  name: typeof glyphs[number];
  className?: string;
}) {
  const index = glyphs.indexOf(name);
  const style = {'--glyph-position': (index % 6) * 20 + '% ' + Math.floor(index / 6) * 100 + '%'} as CSSProperties;
  return <span aria-hidden="true" className={'desktop-glyph ' + className} style={style}/>;
}
