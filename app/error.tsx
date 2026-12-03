'use client';
export default function PortfolioError({retry}:{error:Error;retry:()=>void}){
  return <main style={{maxWidth:'32rem',margin:'15vh auto',padding:'1.5rem',color:'#253b2e'}}><h1>The desktop couldn’t open.</h1><p>Try opening it again.</p><button onClick={retry}>Reload desktop</button></main>;
}
