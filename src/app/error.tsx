'use client';
import {CatReaction} from '@/components/portfolio/CatReaction';
import './fallback.css';

export default function PortfolioError({retry}:{error:Error;retry:()=>void}){
  return <main className="desk-fallback">
    <section>
      <h1>The desktop couldn’t open</h1>
      <CatReaction cat="fight"/>
      <p>I fought the bug. The bug wants a rematch.</p>
      <button onClick={retry}>Retry desktop</button>
    </section>
  </main>;
}
