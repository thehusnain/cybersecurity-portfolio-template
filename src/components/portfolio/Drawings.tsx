// Small ink illustrations. Paths share a 64-unit artboard so the same drawing
// fits a shortcut, the guide, or the title strip of an open window.
const cream='#fffdf5',blue='#8ebce1',leaf='#85d3c4',honey='#ffda87',orange='#ffb262',sky='#abd7ef';
const drawings={
  about:<>
    <path fill={blue} d="M5 13Q21 8 32 15Q45 6 59 13L60 54Q43 49 33 56Q23 50 4 54Z"/>
    <path fill={cream} d="M9 8Q23 5 32 12Q43 4 55 8L55 48Q43 45 32 52Q23 46 9 49Z"/>
    <path d="M32 13V51M15 35l11 1m-11 5 9 1m14-22 11-2m-11 9 10-2m-10 9 7-1"/>
    <circle fill={honey} cx="20" cy="19" r="4"/><path fill={orange} d="M14 29q6-12 13 1zM43 8l1 9 3-3 3 2V7"/>
  </>,
  contact:<>
    <path fill={orange} d="M18 17Q20 11 55 16Q61 16 60 39Q60 49 51 49L55 58L39 50L21 50Z"/>
    <path fill={cream} d="M5 12Q9 5 42 8Q54 9 50 35Q49 43 27 42L10 52L13 41Q1 41 5 12Z"/>
    <path d="M14 17H41M14 24H35M14 31H27"/><path fill={blue} d="M39 30c-7-7-13 2 0 8 13-8 5-15 0-8Z"/>
  </>,
  projects:<>
    <path fill={honey} d="M5 51L4 13Q4 9 9 9L23 8L30 15L54 14Q59 15 57 50Z"/>
    <path fill={cream} d="M13 40L12 17L49 12L52 40Z"/><path fill="#ffe9ad" d="M4 53L10 24L61 21L55 53Q32 55 4 53Z"/>
    <path d="M24 33l-6 5 5 5m17-10 6 4-7 6m-5-14-6 17"/>
  </>,
  web:<>
    <circle cx="32" cy="32" r="27" fill="#5088b9"/>
    <path fill="#f2f9ff" d="M32 5a27 27 0 1 1 0 54z"/>
    <path fill="none" stroke="#265881" strokeWidth="3.7" d="M32 12a20 20 0 0 1 0 40M32 19a13 13 0 0 1 0 26M32 26a6 6 0 0 1 0 12"/>
    <path d="M32 5v53"/><path d="M12 33q0-11 10-17" stroke={cream} strokeWidth="4"/>
  </>,
  certifications:<>
    <path fill={sky} d="M4 10L60 9L59 49L5 50Z"/><path fill={cream} d="M10 15L54 14V43H10Z"/>
    <path d="M21 21H42M16 28h26M16 35h12"/><path fill={orange} d="M39 42l-4 16 8-4 6 5 3-17Z"/>
    <circle fill={honey} cx="46" cy="40" r="10"/><path d="M41 40l4 4 6-8"/>
  </>,
  ctfs:<>
    <path d="M13 58L12 8M6 58h15" strokeWidth="4"/><circle fill={honey} cx="12" cy="7" r="4"/>
    <path fill={orange} d="M13 12Q22 4 35 12Q47 19 58 10L56 40Q43 46 34 39Q23 32 13 40Z"/>
    <path fill={cream} d="M29 28c-9-13 22-14 14 1l-3 2v4l-9-2v-4Z"/><path d="M33 25v1m6 0v1" strokeWidth="3.5"/>
  </>,
  internships:<>
    <path fill={cream} d="M21 19V9Q31 5 43 9v11h-6v-6H27v6Z"/>
    <rect x="5" y="17" width="54" height="37" rx="5" fill={leaf}/>
    <path fill="#d3eedc" d="M5 21Q7 16 10 17H55Q60 17 59 24L58 31Q32 41 5 32Z"/>
    <rect x="27" y="31" width="10" height="10" rx="2" fill={honey}/><path d="M12 42v6h9"/>
  </>,
  map:<>
    <circle cx="31" cy="32" r="26" fill={sky}/>
    <path fill={leaf} d="M8 21l11-8 10 3-3 8-9 3 1 7-9-3ZM21 36l14 5-3 6-6 7-2-9-5-4ZM45 16l8 4 4 12-7 2-3 11-6-3-4-14Z"/>
    <path d="M14 27Q28 5 47 25M14 27Q17 45 44 42" strokeDasharray="3 5"/><circle cx="14" cy="27" r="4" fill={orange}/><circle cx="44" cy="42" r="4" fill={orange}/>
    <path fill={orange} d="M46 29C15-1 76-6 46 29Z"/><circle fill={cream} cx="46" cy="13" r="3"/>
  </>,
  cipher:<>
    <path fill={honey} d="M31 42L15 58L6 57L5 49L11 44L17 46L16 39L24 32C17 10 42 0 54 13C68 28 52 50 31 42Z"/>
    <circle cx="44" cy="22" r="6" fill={cream}/><path d="M14 51L30 35M30 23q1-7 7-9"/>
  </>,
  attacks:<>
    <path fill={cream} d="M6 12Q17 14 30 5Q40 13 54 12V29Q52 48 30 59Q6 47 6 27Z"/>
    <path fill="#ff957d" d="M12 18Q21 18 30 12Q38 18 48 18V29Q46 45 30 52Q14 44 12 29Z"/>
    <path fill={honey} d="M30 19L20 34H28L25 44L39 28H31L35 19Z"/>
    <circle fill={blue} cx="47" cy="43" r="12"/><path d="M56 52L61 58" strokeWidth="5"/>
    <path d="M40 43Q40 38 45 37" stroke={cream} strokeWidth="3"/>
  </>,
  model:<>
    <path d="M32 18V9"/><circle cx="32" cy="7" r="4.5" fill={orange}/>
    <rect x="2" y="29" width="60" height="14" rx="5" fill={blue}/>
    <path fill={leaf} d="M9 27Q9 15 21 15H43Q55 15 55 27V45Q55 55 44 55H20Q9 55 9 45Z"/>
    <rect x="15" y="24" width="34" height="20" rx="8" fill="#234761"/>
    <path d="M24 31V36M40 31V36" stroke={cream} strokeWidth="4"/>
    <path d="M28 38Q32 42 36 38" stroke={cream} strokeWidth="2"/>
    <path fill={honey} d="M52 6Q53 14 61 15Q53 16 52 24Q50 16 43 15Q51 14 52 6Z"/>
  </>,
  arcade:<>
    {/* Dorsal view. Each side has four jointed legs and a short palp. */}
    {[false,true].map(mirror=><g key={String(mirror)} transform={mirror?'translate(64 0) scale(-1 1)':undefined} fill="#192f41" strokeWidth="1.2">
      <path d="M29 32 18 21 14 9 7 2 16 8 20 19 31 28Z"/>
      <path d="M28 36 13 27 7 17 2 13 9 16 15 25 29 32Z"/>
      <path d="M27 36 12 35 4 42 2 51 6 43 14 38 28 40Z"/>
      <path d="M28 39 16 46 13 58 9 62 12 56 13 44 27 35Z"/>
      <path d="M29 42 26 47 28 51 28 47 31 43Z"/>
    </g>)}
    <path fill="#263f56" d="M32 31C21 30 17 9 32 7C47 9 43 30 32 31Z"/>
    <path fill="#172f44" d="M32 29C22 28 23 45 32 45C41 45 42 28 32 29Z"/>
    <path d="M27 15 32 12 37 15M28 21 32 19 36 21" stroke={orange} strokeWidth="2.4"/>
    <path d="M28 34q-1 3 1 5m7-5q1 3-1 5" stroke={blue} strokeWidth="1.8"/>
  </>,
  settings:<>
    <path fill="#a5cce5" d="M27 5H37L39 11 42 12 48 9 55 16 52 22 53 25 59 27V37L53 39 52 42 55 48 48 55 42 52 39 53 37 59H27L25 53 22 52 16 55 9 48 12 42 11 39 5 37V27L11 25 12 22 9 16 16 9 22 12 25 11Z"/>
    <circle cx="32" cy="32" r="15" fill="#6497ba" strokeWidth="2"/>
    <circle cx="32" cy="32" r="9" fill={cream}/>
    <path d="M20 34a12 12 0 0 1 12-14" stroke="#e9f6ff" strokeWidth="2.4"/>
  </>,
  music:<>
    <circle cx="29" cy="30" r="24" fill="#28475f"/>
    <path d="M10 30a19 19 0 0 1 17-19M15 30a14 14 0 0 1 12-14M46 24a18 18 0 0 0-6-8" stroke="#91bad5" strokeWidth="2"/>
    <circle cx="29" cy="30" r="9" fill={honey}/>
    <circle cx="29" cy="30" r="2.5" fill="#162f45" stroke="none"/>
    <path fill={orange} d="M46 26v20c-11-2-17 10-8 13 6 2 13-2 13-8V36l9 3v-8Z"/>
  </>,
};
export type Drawing=keyof typeof drawings;
export function InkIcon({name,className=''}:{name:Drawing;className?:string}){
  return <svg viewBox="0 0 64 64" className={'ink-icon '+className} fill="none" stroke="#162f45" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" aria-hidden="true">{drawings[name]}</svg>;
}
