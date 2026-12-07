'use client';

import {useState} from 'react';
import Link from 'next/link';
import {ArrowLeft,Flower2,Leaf,Snowflake,Sun} from 'lucide-react';
import type {Season} from './seasonal-types';
import {SeasonalFXLayer} from './SeasonalFXLayer';
import {ThreeSeasonalFXLayer} from './ThreeSeasonalFXLayer';
import {WinterSnowWorkerLayer} from './WinterSnowWorkerLayer';
import {THEMES} from './themes';
import './effects-test.css';

const seasons:Season[]=['spring','summer','autumn','winter'];
type Engine='current'|'three';

const icons={spring:Flower2,summer:Sun,autumn:Leaf,winter:Snowflake};

export function SeasonEffectsTest(){
  const [season,setSeason]=useState<Season>('spring');
  const [engine,setEngine]=useState<Engine>('three');
  const [backdrop,setBackdrop]=useState<'scenery'|'navy'>('navy');
  const Icon=icons[season];
  const isWinterSnow=engine==='three'&&season==='winter';

  return <main className="effects-test-page" data-season={season}>
    <header className="effects-test-topbar">
      <Link href="/" className="effects-test-back"><ArrowLeft size={16}/> Portfolio</Link>
      <span>VISUAL LAB <i/> SEASONAL FX</span>
    </header>
    <section className="effects-test-content">
      <div className="effects-test-heading">
        <div><small>COMPARE BEFORE SHIPPING</small><h1>Seasonal effects lab</h1><p>Switch seasons and compare the current effect with the Three.js preview on the same scene.</p></div>
      </div>

      <div className="effects-test-controls">
        <div className="effects-test-season-controls" role="group" aria-label="Preview season">
          {seasons.map(value=>{const SeasonIcon=icons[value];return <button key={value} type="button" data-season={value} aria-pressed={season===value} onClick={()=>setSeason(value)}><SeasonIcon size={16}/>{THEMES[value].label}</button>})}
        </div>
        <div className="effects-test-engine-controls" role="group" aria-label="Effect engine">
          <button type="button" aria-pressed={engine==='current'} onClick={()=>setEngine('current')}>Current SeasonalFX</button>
          <button type="button" aria-pressed={engine==='three'} onClick={()=>setEngine('three')}>Three.js preview</button>
        </div>
      </div>
      <div className="effects-test-backdrop-controls" role="group" aria-label="Preview background">
        <span>Contrast check:</span>
        <button type="button" aria-pressed={backdrop==='navy'} onClick={()=>setBackdrop('navy')}>Dark navy</button>
        <button type="button" aria-pressed={backdrop==='scenery'} onClick={()=>setBackdrop('scenery')}>Season scenery</button>
      </div>

      <div className="effects-test-card">
        <div className="effects-test-card-heading"><span><Icon size={17}/>{THEMES[season].label}</span><small>{engine==='current'?'CURRENT LOOK':'NEW PREVIEW'}</small></div>
        <div className="effects-test-stage" data-season={season} data-backdrop={backdrop}>
          <div className="effects-test-wallpaper" style={{backgroundImage:backdrop==='navy'?'radial-gradient(ellipse at 80% 8%,#284a67 0%,transparent 42%),radial-gradient(ellipse at 8% 90%,#162c43 0%,transparent 55%),linear-gradient(145deg,#071321 0%,#0c1b2b 54%,#13283a 100%)':`url(${THEMES[season].background})`}} aria-hidden="true"/>
          {engine==='current'&&<SeasonalFXLayer season={season} className="effects-test-effect-canvas"/>}
          {engine==='three'&&season!=='winter'&&<ThreeSeasonalFXLayer season={season} className="effects-test-effect-canvas"/>}
          {isWinterSnow&&<WinterSnowWorkerLayer season="winter" className="effects-test-effect-canvas"/>}
          <article className="effects-test-sample-copy rooftop">
            <small>FIELD NOTES · 01</small>
            <h2>Nature in motion</h2>
            <p>Soft depth, gentle drift, and enough open space for the page to stay readable.</p>
          </article>
          <span className="effects-test-stage-tag">{isWinterSnow?'WINTER SNOW':engine==='three'?'THREE.JS INSTANCED SPRITES':'CURRENT SEASONALFX'}</span>
        </div>
        <p className="effects-test-caption" aria-live="polite">{isWinterSnow?'Winter preview uses canvas snowfall. The Three.js layer handles spring, summer, and autumn.':engine==='three'?'Three.js uses a single transparent WebGL canvas with seeded instanced sprites.':'This is the current SeasonalFX version, loaded only while this comparison is selected.'}</p>
      </div>

      <section className="effects-test-assets" aria-labelledby="effects-test-assets-title">
        <div><small>REPLACEABLE SPRITES</small><h2 id="effects-test-assets-title">Texture files</h2><p>These starter textures are placeholders. Replace them at the same paths when your illustrated sprites are ready.</p></div>
        <ul><li><code>public/assets/sprites/botanical-specimens.webp</code><span>12-cell texture atlas used by the Three.js seasonal effects.</span></li><li><code>Procedural firefly shader</code><span>Summer glow sprites are generated in the WebGL layer.</span></li></ul>
      </section>
    </section>
  </main>;
}
