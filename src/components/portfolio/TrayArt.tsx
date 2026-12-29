import type {ReactNode} from 'react';

// Small ink drawings in the same palette as the desktop shortcuts.
function Artwork({children}:{children:ReactNode}){
  return <svg className="tray-art" viewBox="0 0 72 64" fill="none" stroke="currentColor"
    strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>;
}

export function Router({offline,checking}:{offline:boolean;checking:boolean}){
  return <Artwork>
    <ellipse cx="36" cy="55" rx="27" ry="3" fill="#183954" opacity=".12" stroke="none"/>
    <path d="M12 37 8 17m52 20 4-20" strokeWidth="4"/>
    <path d="M5 42l8-11q1-2 4-2h38q3 0 4 2l8 11" fill="#fffcef"/>
    <rect x="5" y="39" width="62" height="15" rx="5" fill="#84d4c0"/>
    <path d="M44 46h15M10 39h50"/>
    {[14,22,30].map((x,i)=><circle key={x} cx={x} cy="46.5" r="2.3" strokeWidth="1.4"
      fill={offline?'#ff9586':i===0?'#ffcd57':'#fffcef'}/>)}
    {offline?<path d="m30 9 12 12m0-12L30 21" stroke="#a53827" strokeWidth="4"/>:
      <g className={checking?'signal-check':'signal-waves'} strokeWidth="3">
        <circle cx="36" cy="23" r="1.7" fill="currentColor"/>
        <path d="M29 17q7-7 14 0"/><path d="M23 11q13-13 26 0"/>
      </g>}
  </Artwork>;
}

export function SpeakerBox({level}:{level:number}){
  return <Artwork>
    <ellipse cx="32" cy="57" rx="24" ry="3.5" stroke="none" fill="#183954" opacity=".12"/>
    <g transform="rotate(-6 31 32)">
      <rect x="12" y="6" width="40" height="49" rx="7" fill="#6295bb"/>
      <rect x="8" y="6" width="39" height="49" rx="6" fill="#97c8ee"/>
      <circle cx="27.5" cy="16" r="4" fill="#fffdf4"/>
      <circle cx="27.5" cy="36" r="13" fill="#325675"/>
      <circle cx="27.5" cy="36" r={5+level*2} fill={level?'#ffda81':'#f9f5eb'}/>
      <path d="m14 12 4 0" stroke="#fff"/>
    </g>
    {level?<g className="sound-waves" strokeWidth="3">
      <path d="M57 22q6 7 1 15"/>
      <path d="M62 15q12 13 3 27" opacity={level>.45?1:.16}/>
    </g>:<path d="m56 22 12 12m0-12L56 34" stroke="#ab3c2d" strokeWidth="3.2"/>}
  </Artwork>;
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
