export type ResultKind='Ranked'|'Solves'|'Badges'|'Participation';

function Cup(){
  return <>
    <path fill="#412d32" d="M3 1h12v1h3v5h-1v2h-3v1h-2v1h-2v2h3v1h1v3H4v-3h1v-1h3v-2H6v-1H4V9H1V7H0V2h3z"/>
    <path fill="#ffb630" d="M1 3h3v1H2v3h2v1H2V7H1zM14 3h3v4h-1v1h-2V7h2V4h-2zM4 2h10v5h-1v2h-2v1h-1v1H8v-1H7V9H5V7H4zM9 11h1v3h2v1H6v-1h3z"/>
    <path fill="#ffe36a" d="M4 2h10v1H4zM5 4h6v4H6V7H5zM5 15h8v1H5z"/>
    <path fill="#fffbe3" d="M5 2h4v1H5zM5 4h1v3H5z"/>
    <path fill="#d26e23" d="M12 4h1v3h-1v1h-1v1h-1V7h2z"/>
  </>;
}

export function ContestMark({kind}:{kind:ResultKind}){
  return <svg aria-hidden="true" className="contest-mark" viewBox="0 0 18 18" shapeRendering="crispEdges" fill="#22364c">
    {kind==='Ranked'?<Cup/>:kind==='Solves'?<>
      <path d="M5 3h6v1h2v2h2v2h1v5h-2v2h-2v2H5v-1H3v-2H1V7h1V5h2V4h1z"/>
      <path fill="#78b7f5" d="M5 4h6v1h2v2h1v2h1v3h-1v2h-2v1h-2v1H6v-1H4v-2H2V8h1V6h2z"/>
      <path fill="#fff" d="M6 6h5v1h1v2h1v3h-2v2H6v-1H5v-1H4V9h1V7h1z"/>
      <path fill="#2673ad" d="M7 8h3v1h1v3H7v-1H6V9h1z"/>
      <path d="M8 9h1V8h1V7h1V6h1V2h2V1h2v2h2v2h-2v1h-3v1h-1v1h-1v1h-1v1H8z"/>
      <path fill="#ffa852" d="M13 3h2v1h2v1h-4z"/>
    </>:kind==='Badges'?<>
      <path d="M3 1h5v2h2V1h5v4h-1v2h1v2h1v5h-2v2h-2v1H6v-1H4v-2H2V9h1V7h1V5H3z"/>
      <path fill="#9b84de" d="M4 2h3v2h4V2h3v3h-1v2H5V5H4z"/>
      <path fill="#ffcb58" d="M6 7h6v1h2v2h1v3h-2v2h-2v1H7v-1H5v-2H3v-3h1V8h2z"/>
      <path fill="#92541d" d="M8 8h2v2h3v1h-1v1h-1v2H7v-2H6v-1H5v-1h3z"/>
    </>:<>
      <path d="M2 1h3v2h4v1h4V3h4v9h-4v1H9v-1H5v3h2v2H1v-2h2V4H2z"/>
      <path fill="#75d6b8" d="M5 4h4v1h5V4h2v7h-3v1H9v-1H5z"/>
      <path fill="#308277" d="M9 9h4v3H9zM14 9h2v2h-2z"/>
      <path fill="#fffbdc" d="M6 5h2v1H6zM8 6h2v2H8z"/>
      <path fill="#ffbf45" d="M3 2h1v1H3z"/>
    </>}
  </svg>;
}

function Cloud({x,y}:{x:number;y:number}){
  return <g transform={'translate('+x+' '+y+')'}>
    <path fill="#fffdf0" d="M0 11h4V8h5V6h6V3h4V1h10v2h4v4h6v2h3v2h5v2H0z"/>
    <path fill="#e9f7ff" d="M4 13h36v1H4zM12 16h16v1H12z"/>
  </g>;
}

function SummitCat(){
  return <g transform="translate(150 23)">
    <g className="summit-tail">
      <path fill="#18293f" d="M12 32H6v-1H3v-2H1v-4H0v-6h1v-3h3v1h1v3H4v5h2v2h6z"/>
      <path fill="#fff8ec" d="M2 17h2v3H1v-1h1z"/>
      <path fill="#455272" d="M2 21h1v5h1v2h3v1H4v-1H2z"/>
    </g>
    <path fill="#19273e" d="M8 33v-6h1v-3h2v-3H9v-2H8V9h1V1h1V0h3v2h2v2h2v1h8V4h2V2h2V0h3v1h1v9h1v9h-1v2h-2v2h-2v5h1v5z"/>
    <path fill="#414e6a" d="M10 2h3v2h2v2h3v1h7V6h2V5h2V3h1V2h2v7h-4V8H16v1h-3v2h-2v6H9v-6h1zM10 29v-4h2v-2h4v1h-2v2h-1v3z"/>
    <path fill="#ff9994" d="M11 3h1v2h2v2h-3zM31 3h-1v2h-2v2h3z"/>
    <path fill="#fff9e9" d="M17 17h2v-1h4v1h2v2h2v3h-2v3h-1v3h-6v-3h-1v-3h-2v-3h2zM11 30h4v2h-5v-1h1zM17 30h4v2h-4zM24 30h4v2h-4z"/>
    <g className="summit-eyes">
      <path fill="#ffcf65" d="M13 12h5v5h-5zM24 12h5v5h-5z"/>
      <path fill="#18293f" d="M14 12h2v4h-2zM25 12h2v4h-2z"/>
      <path fill="white" d="M14 13h1v1h-1zM25 13h1v1h-1z"/>
    </g>
    <path fill="#f48e86" d="M20 17h2v1h-2zM11 18h3v1h-3zM28 18h3v1h-3z"/>
    <path fill="#172535" d="M19 19h1v1h2v-1h1v1h-1v1h-2v-1h-1zM6 16h4v1H6zM32 16h4v1h-4z"/>
    <path fill="#fc795e" d="M16 22h10v2H16z"/>
    <path fill="#ffcb4f" d="M20 23h3v3h-3z"/>
  </g>;
}

export function ContestSummit(){
  return <svg className="contest-summit" aria-hidden="true" viewBox="0 0 240 80" shapeRendering="crispEdges">
    <g className="summit-clouds">
      <Cloud x={5} y={26}/><Cloud x={80} y={6}/><Cloud x={206} y={26}/>
    </g>
    <path fill="#abcfe6" d="M0 80v-5h12v-4h9v-4h10v-4h7v-4h6v-4h6v-6h5v-4h5v-4h5v4h5v4h5v5h6v4h10v5h9v-5h6v-4h7v-6h6v-5h5v-4h7v5h8v4h6v6h9v6h50V51h9v-5h7v-4h6v-7h6v-5h8v50z"/>
    <path fill="#e6f4ff" d="M45 55h5v-6h5v-4h5v-4h5v4h5v4h5v5h5v4h-6v-3h-6v-4h-5v4h-6v-3h-5v3zM115 49h4v-6h5v-4h7v5h8v4h4v4h-9v-4h-6v-2h-4v3z"/>
    <path fill="#87c2c5" d="M8 80v-3h15v-5h8v-2h9v-3h8v-3h8v2h7v4h6v-7h7v-5h8v-5h8v-4h7v5h8v4h9v4h8v-3h19v-4h66v-4h9v-6h7v-3h9v-4h6v42z"/>
    <path fill="#4d9d85" d="M45 80v-6h5v-3h8v-2h5v-3h6v-2h7v3h9v5h20v-4h7v-4h7v-3h7v-5h5v-4h5v-2h8v3h5v5h40v-6h10v-5h6v-3h9v3h6v-6h6v-2h9v4h5v37z"/>
    <path fill="#7ccc81" d="M50 72h8v-3h5v-3h6v-2h7v3h7v2H69v2h-7v3H50zM199 48h6v-4h9v3h6v-6h6v-2h9v4h5v4h-10v-3h-5v6h-14v-2z"/>
    <g fill="#e59a2b" stroke="#835128" strokeWidth="1">
      {[ [79,40],[96,30],[114,23] ].map(([x,y])=><g key={x} transform={'translate('+x+' '+y+')'}>
        <g className="summit-coin">
          <path d="M-3-4h1v-1h4v1h1v8H2v1h-4V4h-1z"/>
          <path fill="#ffdb55" stroke="none" d="M-2-4h3v1h1v6H1v1h-3z"/>
          <path fill="#fffaca" stroke="none" d="M-2-3h1v5h-1zM-1-4h2v1h-2z"/>
        </g>
      </g>)}
    </g>
    <g>
      <path fill="#514244" d="M195 9h3v47h-3zM194 6h5v5h-5z"/>
      <path fill="#ffcc62" d="M195 7h3v3h-3zM196 11h1v45h-1z"/>
      <path fill="#9e3849" d="M198 11h12v2h6v2h11v-1h4v3h-2v3h-3v3h2v3h3v3h-15v-2h-6v-2h-12z"/>
      <path fill="#ff6f60" d="M198 12h11v2h6v2h13v2h-3v2h-2v4h2v2h3v1h-11v-2h-6v-2h-13z"/>
      <path fill="#fff4ce" d="M200 13h3v3h-3zM203 16h3v3h-3zM206 13h3v3h-3zM200 19h3v3h-3zM206 19h3v3h-3zM217 17h6v1h-6z"/>
    </g>
    <path fill="#513f44" d="M35 80v-4h23V66h44v9h12V64h16v-9h110v25z"/>
    <path fill="#b8734d" d="M59 80V68h42v12zM115 80V65h16v-8h109v23z"/>
    <path fill="#e09958" d="M60 76h9v4h-9zM75 75h6v3h-6zM94 75h6v5h-6zM117 75h13v4h-13zM138 64h7v5h-7zM151 72h14v6h-14zM173 66h10v3h-10zM205 73h9v4h-9zM216 65h8v6h-8zM231 76h7v4h-7z"/>
    <path fill="#885044" d="M68 73h5v3h-5zM87 78h6v2h-6zM127 74h5v3h-5zM132 64h5v9h-5zM142 75h5v5h-5zM161 66h4v3h-4zM174 73h8v3h-8zM187 66h11v4h-11zM198 77h4v3h-4zM215 70h7v4h-7zM230 66h6v5h-6z"/>
    <path fill="#287961" d="M35 77h24V67h42v6h-4v2h-5v-2H78v2h-5v-2H59v7H35zM115 65h16V56h109v8h-9v2h-5v-3h-12v2h-9v-2h-16v2h-5v-2h-27v3h-6v-3h-12v2h-5v6h-19z"/>
    <path fill="#92d655" d="M36 77h23V67h42v3H62v2h-3v7H36zM115 65h16V56h109v3h-10v2h-8v-2h-35v1h-8v-1h-39v2h-5v7h-20z"/>
    <path fill="#d8ee79" d="M59 67h42v1H59zM131 56h109v1H131z"/>
    <path fill="#25855a" d="M69 66v-3h-2v-3h2v2h2v-4h1v5h2v-3h2v4h-2v2zM208 55v-4h-2v-2h2v1h2v-5h2v6h3v-2h2v3h-3v3zM232 55v-5h-2v-2h3v2h1v-5h2v10z"/>
    <path fill="#fff7c8" d="M69 55h3v1h2v2h-2v1h-3v-1h-1v-2h1zM209 42h3v1h1v2h-1v1h-3v-1h-1v-2h1z"/>
    <path fill="#ff8b67" d="M70 56h2v2h-2zM210 43h2v2h-2z"/>
    <g transform="translate(130 38)"><Cup/></g>
    <SummitCat/>
    <path fill="#fffdf1" d="M60 15h1v2h2v1h-2v2h-1v-2h-2v-1h2zM135 22h1v3h3v1h-3v3h-1v-3h-3v-1h3zM166 9h1v2h2v1h-2v2h-1v-2h-2v-1h2z"/>
  </svg>;
}
