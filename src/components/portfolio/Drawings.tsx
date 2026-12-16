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
  tryhackme:<>
    <path fill={sky} d="M12 47C-1 43 2 25 14 24C14 5 45 2 48 23C66 21 65 48 52 48Z"/>
    <path fill={cream} d="M27 35v-5a7 7 0 1 1 14 0v7h-5v-6c0-4-5-4-5 0v5Z"/>
    <rect x="20" y="34" width="27" height="21" rx="4" fill={honey}/><path d="M33 42v6" strokeWidth="4"/>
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
  arcade:<>
    <path d="M24 31Q6 13 10 8m14 28Q4 27 5 19m18 22Q8 35 6 49m21-4Q15 45 16 57m24-26Q58 13 54 8M40 36Q60 27 59 19M41 41Q56 35 58 49M37 45Q49 45 48 57" strokeWidth="3.5"/>
    <ellipse cx="32" cy="26" rx="14" ry="18" fill={blue}/><ellipse cx="32" cy="40" rx="17" ry="13" fill="#bcdff1"/>
    {[26,38].map(x=><g key={x}><circle cx={x} cy="38" r="5.5" fill={cream}/><circle cx={x+1} cy="39" r="2" fill="#142d46"/></g>)}
    <path d="M29 46q3 3 6 0"/>
  </>,
  settings:<>
    <path fill={blue} d="M26 5h12l1 8 6 2 7-4 6 10-6 5 1 6 7 3-3 11-9-1-4 5 1 7-11 3-4-8-6-1-6 6-9-7 3-8-3-5-7-2 1-11 8-1 3-5-3-7 10-4 4 6Z"/>
    <circle cx="31" cy="32" r="12" fill={cream}/><circle cx="31" cy="32" r="6" fill={sky}/>
  </>,
  music:<>
    <path fill={orange} d="M18 43V14L53 6V45C53 54 32 55 35 43Q37 38 47 39V20L24 25V49C24 60 2 60 5 49Q7 42 18 43Z"/>
    <path d="M27 17l15-4"/>
  </>,
};
export type Drawing=keyof typeof drawings;
export function InkIcon({name,className=''}:{name:Drawing;className?:string}){
  return <svg viewBox="0 0 64 64" className={'ink-icon '+className} fill="none" stroke="#162f45" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" aria-hidden="true">{drawings[name]}</svg>;
}
