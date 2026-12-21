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
