import './network-cat.css';

export type NetworkState='online'|'offline'|'checking'|'failed';

// One SVG unit is two screen pixels. The router hides the cat as it ducks.
export function NetworkCat({state}:{state:NetworkState}){
  const unplugged=state==='offline'||state==='failed';
  const checking=state==='checking';
  return <svg className="network-cat" viewBox="0 0 48 44" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#e1d6c1" d="M4 39h38v1h3v1h-4v1H6v-1H2v-1h2z"/>
    <g className="wire-tail">
      <path d="M30 33v-7h6v-2h2v-3h1v-3h-1v-3h-1v-3h1v-1h4v1h2v3h1v8h-1v3h-2v3h-3v2h-4v2z"/>
      <path fill="#444459" d="M36 28h3v-2h2v-2h1v-5h2v4h-1v3h-2v2h-2v1h-3z"/>
      <path fill="#fffaf0" d="M38 12h4v1h1v3h-2v1h-2v-2h-1z"/>
    </g>
    <path d="M5 31V17h1v-1h2v1h1v14z"/>
    <path fill="#7691a5" d="M6 17h1v11H6z"/>
    <g className="wire-kitten">
      <path d="M10 32V20h1V9h1V8h3v1h1v1h1v1h1v1h1v1h7v-1h1v-1h1v-1h1V9h1V8h3v1h1v11h1v7h-1v2h-1v3z"/>
      <path fill="#434359" d="M11 25v-5h1V9h2v1h1v1h1v1h1v1h1v1h9v-1h1v-1h1v-1h1v-1h1V9h2v9h-1v-2h-2v-1h-2v1H17v1h-2v1h-1v2h-1v5z"/>
      <path fill="#f19d9e" d="M13 11h1v1h1v1h1v1h1v1h-2v1h-2zM32 11h-1v1h-1v1h-1v1h-1v1h2v1h2z"/>
      <path fill="#fff8e7" d="M17 31v-4h2v-2h2v-1h3v1h2v2h2v4z"/>
      <g className="wire-eyes">
        <path fill="#ffce63" d="M15 19h4v1h1v4h-1v1h-4v-1h-1v-4h1zM26 19h4v1h1v4h-1v1h-4v-1h-1v-4h1z"/>
        <g className="wire-pupils">
          <path d="M16 19h2v5h-2zM27 19h2v5h-2z"/>
          <path fill="white" d="M16 20h1v1h-1zM27 20h1v1h-1z"/>
        </g>
      </g>
      <path fill="#f49998" d="M21 24h3v1h-1v1h-1v-1h-1z"/>
      <path d="M22 26h1v1h2v1h-2v-1h-1v1h-2v-1h2zM8 24h4v1H8zM9 27h4v1H9zM33 24h4v1h-4zM32 27h4v1h-4z"/>
    </g>
    <path d="M3 32h1v-2h1v-2h6v1h23v-1h6v2h1v2h1v7h-2v1h-3v-1H8v1H5v-1H3z"/>
    <path fill="#fffdf3" d="M6 29h33v2h1v1H5v-1h1z"/>
    <path fill="#90c7da" d="M4 33h37v5H4z"/>
    <path fill="#5985a7" d="M4 37h37v1H4z"/>
    <path d="M7 34h13v3H7zM28 34h1v2h-1zM31 34h1v2h-1zM34 34h1v2h-1zM37 34h1v2h-1z"/>
    <g className="wire-lights">
      <path d="M8 35h2v1H8z"/><path d="M12 35h2v1h-2z"/><path d="M16 35h2v1h-2z"/>
    </g>
    {[12,26].map(x=><g key={x} transform={'translate('+x+' 28)'}>
      <path d="M0 1h1V0h6v1h1v3H7v1H1V4H0z"/>
      <path fill="#fffaf2" d="M1 1h6v3H1z"/>
      <path fill="#d6bba4" d="M2 3h1v1H2zM5 3h1v1H5z"/>
    </g>)}
    {checking?<g fill="#4778ae" className="wire-dots">
      <path d="M16 8h3v3h-3z"/><path d="M21 8h3v3h-3z"/><path d="M26 8h3v3h-3z"/>
    </g>:unplugged?<>
      <path fill="#d04c40" d="M5 3h3v3H7v4H5zM5 12h2v2H5z"/>
      <g className="wire-plug">
        <path stroke="currentColor" strokeWidth="2" fill="none" d="M22 28h4v-1h3v-1h5v1h2v1h2v2h4"/>
        <path stroke="#9ab6ff" fill="none" d="M22 27.5h4.5v-1h3v-1h5v1h2v1h2v2H42"/>
        <path d="M40 27h6v2h2v3h-2v1h-6z"/>
        <path fill="#f8b344" d="M41 28h4v4h-4z"/>
        <path fill="#fff4dc" d="M45 30h2v1h-2z"/>
      </g>
    </>:<g className="wire-spark">
      <path fill="#eb9822" d="M5 5h1v2h1v1h2v1H7v1H6v2H5v-2H4V9H2V8h2V7h1zM27 1h1v2h2v1h-2v2h-1V4h-2V3h2z"/>
      <path fill="#f5c34e" d="M17 5h1V4h1v1h1v1h-1v1h-1V6h-1z"/>
    </g>}
  </svg>;
}
