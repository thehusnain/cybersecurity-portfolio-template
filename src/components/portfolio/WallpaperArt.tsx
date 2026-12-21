import type {DesktopWallpaper} from './desktop-wallpapers';
import './wallpaper-art.css';

type ArtId=DesktopWallpaper['id'];
const sparkle='M0 -12 Q1 -1 9 0 Q1 2 0 12 Q-1 2 -9 0 Q-2 -1 0 -12Z';

function Stars({night=false}:{night?:boolean}){
  return [[78,70,1],[161,117,.6],[273,55,.8],[325,119,.5],[479,37,.6],[537,103,1],[667,64,.6],[745,123,1]].map(([x,y,k],i)=>
    <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
      <path className="art-star" style={{animationDelay:`-${i*.7}s`}} d={sparkle} fill={night?'#fff6bc':'#ffcd63'}/>
    </g>);
}

function Paws({top}:{top:boolean}){
  return <g stroke="#974f5b" fill="#e68886">
    {Array.from({length:top?12:5},(_,i)=>{
      const y=70+Math.sin(i*.68)*26+(i%2?17:-17);
      return <g key={i} transform={`translate(${44+i*62} ${y}) rotate(${80+26*Math.cos(i*.68)})`}>
        <g className="art-pad" style={{animationDelay:`${i*.42-5}s`}}>
          <path d="M-12 8Q-3 -12 6 -2C16 9 14 16 5 14Q0 12 -5 14Q-16 17 -12 8Z"/>
          {[-13,-5,5,13].map(x=><ellipse key={x} cx={x} cy={Math.abs(x)>8?-6:-14} rx="3.5" ry="5"/>)}
        </g>
      </g>;
    })}
    {!top&&<>
      <path fill="none" strokeWidth="3" d="M384 111C447 133 452 74 500 101S613 152 618 93S560 106 617 119S699 61 763 93"/>
      <g className="art-yarn" strokeWidth="3" fill="#ff9e8d">
        <circle cx="398" cy="78" r="39"/>
        <path fill="none" d="M375 47Q412 55 430 100M366 57Q404 64 421 109M361 68Q395 73 409 115M372 107Q375 91 388 80M383 113Q386 99 397 91M389 41Q401 46 407 53Q413 48 418 46M407 63L426 52M415 72L432 61M421 82L436 72"/>
      </g>
      <path d={sparkle} transform="translate(491 61)" fill="#fff3ce"/>
    </>}
  </g>;
}

function Sketch({top}:{top:boolean}){
  return <g stroke="#456489">
    <Stars/>
    <path className="art-ink" strokeWidth="3" pathLength="1" d={top?
      'M66 104C123 47 205 109 236 74C291 14 225 25 240 63C270 130 367 48 394 77C425 34 467 67 399 113C326 84 364 46 395 77Q504 132 571 87T728 47':
      'M57 89Q130 146 189 87C248 29 234 128 273 90S339 77 320 100Q341 83 381 106'}/>
    {!top&&<g className="art-pencil" strokeWidth="3">
      <path fill="#ffce69" d="M381 106L390 79L462 25Q469 22 476 34T476 46L405 100Z"/>
      <path fill="#ffead1" d="M381 106L390 79L405 100Z"/>
      <path fill="#456489" d="M381 106L385 96L391 103Z"/>
      <path fill="#f49b9e" d="M451 33L462 25Q469 22 476 34T476 46L465 54Z"/>
      <path d="M444 39L459 59M398 90L451 50"/>
    </g>}
  </g>;
}

function Bubbles(){
  return <g stroke="#337e87">
    {[[60,80,28],[160,56,14],[236,105,33],[310,44,18],[392,83,42],[459,48,15],[504,107,24],[618,74,37],[710,97,20],[756,54,11]].map(([x,y,r],i)=>
      <g key={x} transform={`translate(${x} ${y})`}>
        <g className="art-bubble" style={{animationDelay:`-${i*1.3}s`}}>
          <circle r={r} fill={['#99e3ec','#ffe0dd','#bdbdf8'][i%3]}/>
          <path d={`M${-r*.7} 0Q${-r*.64} ${-r*.6} 0 ${-r*.7}`} stroke="#fff" strokeWidth={r*.16}/>
          <circle cx={r*.48} cy={r*.42} r={r*.11} fill="white" stroke="none"/>
        </g>
      </g>)}
    <Stars/>
  </g>;
}

function Flight(){
  return <g stroke="#386495">
    {[90,303,526,672].map((x,i)=><g key={x} transform={`translate(${x} ${i%2?31:105}) scale(${i%2?.65:1})`}>
      <path className="art-cloud" fill="white" d="M-41 11C-62 6 -48 -18 -31 -12C-27 -39 11 -37 14 -16C30 -22 32 -13 33 -6Q60 -2 43 11Z"/>
    </g>)}
    <path className="art-route" strokeDasharray="7 9" d="M23 57C85 18 151 142 208 86S124 51 196 102Q270 148 378 90"/>
    <g className="art-plane" strokeWidth="3">
      <path fill="#fffef4" d="M353 68L467 39L416 122L398 94L378 111L379 85Z"/>
      <path fill="#91c3f1" d="M379 85L467 39L398 94L378 111Z"/>
      <path fill="#386495" d="M378 111L390 88L398 94Z"/>
    </g>
  </g>;
}

function Honey(){
  return <g stroke="#714b35">
    {[[95,81],[202,54],[299,102],[518,60],[614,106],[717,64]].map(([x,y],i)=>
      <g key={x} transform={`translate(${x} ${y}) scale(${i%2?.68:1})`}>
        <g className="art-flower" style={{animationDelay:`-${i}s`}}>
          {Array.from({length:6},(_,j)=><ellipse key={j} cy="-17" rx="9" ry="13" transform={`rotate(${60*j})`} fill={i%2?'#ffa199':'#fffdf1'}/>)}
          <circle r="10" fill="#ffa935"/>
        </g>
      </g>)}
    <path strokeDasharray="4 9" d="M124 103Q182 138 238 88T364 84"/>
    <g className="art-bee" strokeWidth="3">
      <path fill="#714b35" d="M374 84L357 88L374 93Z"/>
      <g className="art-wings" fill="#fffef7"><path d="M394 69C332 49 375 2 394 69C382 13 431 31 394 69Z"/></g>
      <ellipse cx="400" cy="85" rx="32" ry="24" fill="#ffbe32"/>
      <path strokeWidth="9" d="M384 68Q376 86 388 104M399 66Q392 83 404 105"/>
      <path d="M417 65L421 55M424 70L435 64M417 92Q422 97 427 91"/>
      <circle cx="415" cy="80" r="3" fill="#714b35"/>
    </g>
  </g>;
}

function Orbit({top}:{top:boolean}){
  return <g stroke="#b5d6ff">
    <Stars night/>
    {top?<g className="art-comet">
      <path d="M242 41L404 91M293 45L385 75" strokeWidth="3"/>
      <path transform="translate(412 94) scale(1.6)" d={sparkle} fill="#ffdf84"/>
    </g>:<g className="art-planet" strokeWidth="3">
      <ellipse cx="400" cy="80" rx="80" ry="15" transform="rotate(-18 400 80)" stroke="#ffdc92" strokeWidth="6"/>
      <circle cx="400" cy="80" r="42" fill="#9494ec"/>
      <path d="M363 61Q394 66 418 43M388 119Q419 114 441 94"/>
      <path d="M320 80A80 15 0 0 0 480 80" transform="rotate(-18 400 80)" stroke="#ffdc92" strokeWidth="6"/>
      <circle className="art-moon" cx="463" cy="101" r="8" fill="#eabaff"/>
    </g>}
  </g>;
}

function Illustration({id,top=false}:{id:ArtId;top?:boolean}){
  switch(id){
    case 'paw-trails':return <Paws top={top}/>;
    case 'paper':return <Sketch top={top}/>;
    case 'bubbles':return <Bubbles/>;
    case 'flight':return <Flight/>;
    case 'honey':return <Honey/>;
    case 'orbit':return <Orbit top={top}/>;
  }
}

export function WallpaperArt({wallpaper,preview=false}:{wallpaper:DesktopWallpaper;preview?:boolean}){
  const {id,color}=wallpaper;
  return <span aria-hidden="true" data-art={id} className={preview?'paper-sample':'desktop-wallpaper'} style={{backgroundColor:color}}>
    {!preview&&<svg className="art-top" viewBox="0 0 800 160"><Illustration id={id} top/></svg>}
    <svg className="art-bottom" viewBox={preview?'242 0 316 160':'0 0 800 160'}><Illustration id={id}/></svg>
  </span>;
}
