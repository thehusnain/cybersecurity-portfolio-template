import {useId} from 'react';

/** Irregular spokes and slack threads. Fixed coordinates keep server and client output identical. */
const spokes=[
  [0,0],[107,0],[212,0],[280,0],[337,0],[390,0],[447,0],[520,9],
  [520,66],[520,131],[520,196],[520,281],[520,399],[520,520],
  [390,453],[299,408],[209,353],[133,294],[62,234],[18,151],[0,78],
];
const hub=[339,150];
const coord=(n:number)=>Math.round(n*10)/10;
function position(i:number,r:number){
  const [x,y]=spokes[i%spokes.length];
  return [coord(hub[0]+r*(x-hub[0])),coord(hub[1]+r*(y-hub[1]))];
}
const rings=[.065,.116,.176,.24,.31,.39,.48,.58,.69,.81,.93].map((radius,j)=>{
  const points=spokes.map((_,i)=>position(i,radius*(1+.047*Math.cos(i*15+j*2.6))));
  const pieces=points.map(([x,y],i)=>{
    const [a,b]=points[(i+1)%points.length];
    const mx=(x+a)/2,my=(y+b)/2;
    const cx=coord(mx+(hub[0]-mx)*.105),cy=coord(my+(hub[1]-my)*.105+radius*3);
    return {d:'M'+x+' '+y+' Q'+cx+' '+cy+' '+a+' '+b,
      drop:[coord((cx+mx)/2),coord((cy+my)/2)]};
  });
  return {d:pieces.map(p=>p.d).join(' '),drops:pieces.filter((_,i)=>(i*23+j*13)%7<2).map(p=>p.drop)};
});

export function Silk(){
  const dew=useId();
  return <svg className="silk" viewBox="0 0 520 520" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id={dew} cx=".34" cy=".25" r=".75">
        <stop stopColor="white"/><stop offset=".35" stopColor="#d6efff" stopOpacity=".3"/>
        <stop offset=".74" stopColor="#30424f" stopOpacity=".35"/><stop offset="1" stopColor="white"/>
      </radialGradient>
    </defs>
    <g stroke="currentColor" strokeWidth=".95">
      {spokes.map(([x,y],i)=><path key={i} d={'M339 150L'+x+' '+y} opacity={i%2?.78:1}/>)}
      <path d="M520 520 Q460 465 390 453 Q351 409 299 408 Q262 366 209 353 Q180 311 133 294 Q107 250 62 234 Q52 184 18 151 Q19 108 0 78 Q10 43 0 0" opacity=".55"/>
      {rings.map(({d},i)=><path key={i} d={d} opacity={i%3===0?.92:.65}/>)}
    </g>
    <g fill={'url(#'+dew+')'}>
      {rings.slice(2).flatMap(({drops},j)=>drops.map(([x,y],i)=><circle key={j+'-'+i} cx={x} cy={y} r={1.5+(i*j)%3}/>))}
    </g>
  </svg>;
}

// Tension lines run past the print, with shorter, bowed strands around its corners.
const wraps=[
  'M-22 28Q15 25 49 -20M-12 32Q20 23 50 -13M-16 20Q19 20 37 -15M-10 -5Q13 10 19 20M-5 5Q14 15 24 18M37 -7Q32 9 29 12 M18 21Q20 15 28 14Q23 10 32 6 M8 24Q12 18 8 14Q13 13 20 11Q21 8 24 3',
  'M-20 11Q6 24 53 -10M-16 2Q7 27 49 -16M-6 -17Q14 7 12 17M8 -18Q17 8 23 12M-12 31Q4 20 19 13Q23 7 34 6M-1 24Q8 17 4 14Q13 13 12 7Q18 10 19 4Q25 7 30 2M24 12Q22 9 15 10',
  'M-16 38Q19 12 33 -15M-20 30Q19 18 30 -9M-13 10Q9 11 15 19M-4 -7Q12 10 16 16M-11 5Q12 10 22 11M15 18Q16 12 23 9Q21 7 28 1M10 21Q8 15 1 12Q10 10 9 6Q16 9 17 2',
];
export function SilkWrap({index}:{index:number}){
  const dew=useId();
  const threads=useId();
  return <svg className="silk-wrap" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id={dew} cx=".3" cy=".25" r=".76">
        <stop stopColor="#fff"/><stop offset=".27" stopColor="#eefaff"/><stop offset=".65" stopColor="#6d99b1" stopOpacity=".65"/><stop offset="1" stopColor="#fff"/>
      </radialGradient>
      <g id={threads}>
        <path d={wraps[index%3]}/>
        <path transform="translate(64 64) rotate(180)" d={wraps[(index+1)%3]}/>
        <path d="M-9 44Q13 56 28 59M34 7Q52 8 78 26M41 7Q60 16 75 30M-11 49Q5 50 21 58"/>
      </g>
    </defs>
    <use href={'#'+threads} stroke="#244051" strokeWidth="1.65" opacity=".33" transform="translate(.15 .45)"/>
    <use href={'#'+threads} stroke="#fff" strokeWidth=".92" opacity=".97"/>
    <g fill={'url(#'+dew+')'} stroke="#3b5f74" strokeWidth=".4">
      <circle cx="14.5" cy="16" r="2.1"/><circle cx="8" cy="19" r="1.15"/>
      <circle cx="52" cy="48" r="1.7"/><circle cx="57" cy="15" r="1.25"/>
    </g>
  </svg>;
}
