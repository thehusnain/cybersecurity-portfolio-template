import type {DesktopWallpaper} from './desktop-wallpapers';
import './wallpaper-art.css';

const light='var(--light)',accent='var(--pop)',shade='var(--shade)';
const star=<path d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9Z" fill={accent} strokeWidth="1.6"/>;
const lock=<>
  <path d="M-15 1V-12A15 15 0 0 1 15-12V1H8V-12A8 8 0 0 0-8-12V1Z" fill={light}/>
  <rect x="-21" y="-4" width="42" height="32" rx="7" fill={shade}/>
  <rect x="-21" y="-8" width="42" height="31" rx="7" fill={accent}/>
  <path d="M-2 9a5 5 0 1 1 5 0l1 7h-7z" fill={light}/>
</>;
const key=<>
  <path d="M-10 5a17 17 0 1 1 0-11H33V6H25V14H16V6Z" fill={accent}/>
  <circle cx="-30" cy="-1" r="5.5" fill={light}/><path d="M-2-1h27"/>
</>;
const chip=<>
  {Array.from({length:4},(_,i)=><path key={i} transform={'rotate('+90*i+')'} d="M-17-21v-9M-6-21v-9M6-21v-9M17-21v-9"/>)}
  <rect x="-23" y="-23" width="46" height="46" rx="5" fill={shade}/>
  <rect x="-16" y="-16" width="32" height="32" rx="3" fill={light}/>
  <path d="M-6-6-12 0-6 6M6-6 12 0 6 6M2-8-2 8"/>
</>;
const planet=<>
  <circle r="23" fill={shade}/>
  <path d="M-20-9Q-7-3 6-11T20-9M-18 14Q-5 17 7 13" opacity=".6"/>
  <path d="M23-5C67-1 25 9-2 9S-65-1-23-5C-48 2-20 3 0 3S49 0 23-5Z" fill={accent}/>
</>;
const keyboard=<g transform="rotate(-8)">
  <rect x="-66" y="-26" width="132" height="61" rx="8" fill={shade}/>
  <rect x="-66" y="-30" width="132" height="59" rx="8" fill={light}/>
  {Array.from({length:4},(_,row)=><g key={row} transform={'translate(-59 '+(-23+row*12)+')'} strokeWidth="1.55">
    {Array.from({length:10},(_,i)=>row===3&&i>2&&i<8?null:<rect key={i} x={i*12} width={row===3&&i===2?69:9} height="9" rx="2"
      fill={row===3&&i===2||row===0&&!i?accent:row===2&&i>7?shade:'none'}/>)}
  </g>)}
</g>;
const mug=<>
  <path d="M19-9Q46-14 37 5Q33 14 17 15" strokeWidth="7"/>
  <path d="M19-9Q46-14 37 5Q33 14 17 15" stroke={light} strokeWidth="3"/>
  <ellipse cy="27" rx="40" ry="6" fill={shade}/>
  <path d="M-25-14H25Q25 27 9 27H-9Q-25 27-25-14Z" fill={light}/>
  <ellipse cy="-14" rx="25" ry="5" fill={accent}/>
  <path d="M-11 0-5 6-11 12M0 12h10M-6-26c-7-6 7-8 1-14M6-27c-5-5 6-6 3-11"/>
</>;
const satellite=<g transform="rotate(-24)">
  <path d="M-39 0H39M-12-25Q0-11 12-25Q0-31-12-25ZM0-26V-35"/>
  <circle cy="-35" r="3.3" fill={accent}/>
  {[-56,21].map(x=><g key={x} transform={'translate('+x+' -13)'}>
    <rect width="35" height="26" rx="2" fill={shade}/><path d="M12 0v26M23 0v26M0 13h35" strokeWidth="1.3"/>
  </g>)}
  <rect x="-13" y="-18" width="26" height="36" rx="5" fill={light}/>
  <path d="M-8 18-12 25H12L8 18ZM-13 6H13V12H-13Z" fill={accent}/>
  <circle cy="-6" r="5" fill={shade}/>
</g>;
const code=<g transform="rotate(6)">
  <rect x="-35" y="-25" rx="6" width="70" height="51" fill={light}/>
  <path d="M-35-13V-19Q-35-25-29-25H29Q35-25 35-19V-13Z" fill={shade}/>
  <path d="M-27-19h1m5 0h1m5 0h1M-10-1-19 6-10 13M10-1 19 6 10 13M3-4-3 16"/>
</g>;
const themes={
  'paw-trails':{main:<><g transform="translate(-23 -2) rotate(-12)">{lock}</g><g transform="translate(30 13) rotate(35) scale(.78)">{key}</g></>,detail:code},
  paper:{main:keyboard,detail:mug},
  bubbles:{main:chip,detail:lock},
  flight:{main:satellite,detail:planet},
  honey:{main:mug,detail:keyboard},
  orbit:{main:<g transform="rotate(-19) scale(1.45)">{planet}</g>,detail:satellite},
};

export function WallpaperArt({wallpaper:{id,color},preview=false}:{wallpaper:DesktopWallpaper;preview?:boolean}){
  const {main,detail}=themes[id];
  return <span aria-hidden="true" data-art={id} className={preview?'paper-sample':'desktop-wallpaper'} style={{backgroundColor:color}}>
    <svg className="paper-main" viewBox="0 0 524 110" strokeWidth="2.5">
      {[-1,1].map(side=><g key={side} transform={'translate(262 55) scale('+side+' 1)'} strokeWidth="1.8">
        {id==='bubbles'||id==='paw-trails'?<>
          <path d={(id==='bubbles'?'M30':'M60')+' 7H105L119-7H162L180 11H219M68-6H95L112-23H138M97 22H123L135 10H154'}/>
          <circle cx="219" cy="11" r="4" fill={light}/><circle cx="138" cy="-23" r="3" fill={accent}/><circle cx="154" cy="10" r="3" fill={shade}/>
        </>:id==='paper'&&side===-1?<path d="M8-27C60-82 113 49 151 9C174-16 120-20 143 6S199 15 229-4"/>:
          <path strokeDasharray="4 8" d={side===1?'M80 8C145 47 166-47 244-15':'M81-11C140-55 173 53 244 13'}/>}
        <g transform="translate(74 18) scale(.65)">{star}</g>
        <g transform={side<0?'translate(198 -19)':'translate(174 25)'}>{star}</g>
      </g>)}
      <g transform="translate(262 55)">{main}</g>
    </svg>
    {!preview&&<svg className="paper-detail" viewBox="0 0 212 112" strokeWidth="2.4">
      <g transform="translate(97 55) rotate(-12)">{detail}</g>
      <g transform="translate(30 40)">{star}</g><g transform="translate(168 68) scale(.76)">{star}</g>
      <path d="M145 24l5-10m2 16 12-6m-8 14 7-1M28 83l7-1m-2 9 7-4" strokeWidth="2"/>
    </svg>}
  </span>
}
