'use client';

import {type CSSProperties,useLayoutEffect,useRef} from 'react';
import {branchWidth,perchX} from './tree-geometry';
import cherry from '../../../../public/assets/desktop/mochi/robin-cherry-linked.webp';
import {createTreeScene,treeScenes} from './tree-life';

export function CatTree({enabled}:{enabled:boolean}){
  const wood=useRef<HTMLDivElement>(null);
  const branch=useRef<HTMLSpanElement>(null);
  const pair=useRef<HTMLDivElement>(null);
  const leaves=useRef<HTMLDivElement>(null);
  // A new render gets a new asset URL and refreshes the existing canvas.
  const treeUrl=cherry.src;
  useLayoutEffect(()=>{
    const tree=wood.current!,ledge=branch.current!,falling=leaves.current!;
    const scene=createTreeScene(ledge,tree,falling,pair.current!,treeUrl);
    treeScenes.set(ledge,scene);
    const observer=new ResizeObserver(scene.resize);
    observer.observe(tree);
    observer.observe(ledge);
    // Hiding Tommy collapses the phone garden without resizing the screen.
    observer.observe(tree.querySelector('.cat-bough')!);
    return ()=>{
      observer.disconnect();
      treeScenes.delete(ledge);
      scene.dispose();
      falling.replaceChildren();
    };
  },[treeUrl]);
  return <div className="cat-tree" inert={!enabled} style={{
    visibility:enabled?undefined:'hidden',
    '--perch':-perchX,'--span':branchWidth,
  } as CSSProperties}>
    <div className="cat-tree-wood" ref={wood} aria-hidden="true">
      <canvas/>
      <canvas className="cat-bough"/>
    </div>
    <span ref={branch} className="cat-branch"/>
    <div ref={leaves} className="cat-leaves" aria-hidden="true"/>
    <div ref={pair}>
      <canvas className="cat-bird" width={256} height={256} aria-hidden="true" hidden/>
      <canvas className="cat-bird" width={256} height={256} aria-hidden="true" hidden/>
      <button type="button" className="cat-bird-button"
        aria-label="Chase Pip and the other robin with Tommy" title="Click to play with Tommy and the robins"
        onClick={()=>window.dispatchEvent(new Event('portfolio:chase-pip'))}/>
      <span className="robin-speech" hidden aria-hidden="true"/>
    </div>
  </div>;
}
