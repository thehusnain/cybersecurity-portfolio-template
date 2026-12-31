import type {ReactNode} from 'react';

// Small ink drawings in the same palette as the desktop shortcuts.
function Artwork({children}:{children:ReactNode}){
  return <svg className="tray-art" viewBox="0 0 72 64" fill="none" stroke="currentColor"
    strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>;
}

export function Sky({code=2}:{code?:number}){
  const snow=(code>=71&&code<=77)||code===85||code===86;
  const rain=code>=51&&!snow&&code<95;
  return <Artwork>
    {code<3&&<g transform={code===0?'translate(36 32) scale(1.2)':'translate(27 26)'}>
      <circle r="15" fill="#ffcd58"/>
      <path d="M-9-3q2-6 8-7" stroke="#fff7d9" strokeWidth="3"/>
      <g className="sun-rays">{Array.from({length:8},(_,i)=><path key={i} transform={'rotate('+45*i+')'} d="M0-20v-4"/>)}</g>
    </g>}
    {code>0&&<g transform={code===3?'translate(-5 -5)':'translate(0 '+(code>3?-10:0)+')'}>
      <path fill={code>=95?'#9cbedb':'#fffdf5'} d="M19 53a10 10 0 1 1 3-20c3-19 30-20 34 0a10 10 0 1 1 2 20Z"/>
      <path d="M27 36q1-9 11-10" stroke="#a5cfea" strokeWidth="3"/>
      <path d="M8 48h19m18 10h14" stroke="#477297" strokeWidth="2"/>
    </g>}
    {code>=95?<path fill="#ffcf63" d="M37 35h11l-7 10h7L32 61l3-12h-7Z"/>:
      snow?<path d="M23 52h.1M34 58h.1M47 52h.1" strokeWidth="5"/>:
      rain?<path d="m26 50-4 7m16-7-4 7m16-7-4 7" stroke="#3771a2" strokeWidth="3"/>:
      code>3?<path d="M18 51h22m-7 6h23"/>:null}
  </Artwork>;
}

export function ClockFace({date}:{date:Date}){
  return <Artwork>
    <circle cx="37" cy="34" r="28" fill="#6597bb"/>
    <circle cx="35" cy="31" r="28" fill="#ffcf75"/>
    <circle cx="35" cy="31" r="23" fill="#fffef6"/>
    <g transform="translate(35 31)">
      {Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+30*i+')'} d="M0-19v2" strokeWidth={i%3?1.3:2.4}/>)}
      <path transform={'rotate('+(date.getHours()*30+date.getMinutes()/2)+')'} d="M0 0v-10" strokeWidth="3.6"/>
      <path transform={'rotate('+date.getMinutes()*6+')'} d="M0 0v-15" strokeWidth="2.6"/>
      <path transform={'rotate('+date.getSeconds()*6+')'} d="M0 4V-17" stroke="#c44e36" strokeWidth="1.7"/>
      <circle r="2" fill="#f97c59" strokeWidth="1.6"/>
    </g>
  </Artwork>;
}
