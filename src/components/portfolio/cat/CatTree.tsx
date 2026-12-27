'use client';

import {useLayoutEffect,useRef} from 'react';
import {createTreeScene,treeScenes} from './tree-life';

export function CatTree(){
  const wood=useRef<HTMLDivElement>(null);
  const branch=useRef<HTMLSpanElement>(null);
  const pair=useRef<HTMLDivElement>(null);
  const leaves=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const tree=wood.current!,ledge=branch.current!,falling=leaves.current!;
    const scene=createTreeScene(ledge,tree,falling,pair.current!);
    treeScenes.set(ledge,scene);
    const observer=new ResizeObserver(scene.resize);
    observer.observe(tree);
    observer.observe(ledge);
    return ()=>{
      observer.disconnect();
      treeScenes.delete(ledge);
      scene.dispose();
      falling.replaceChildren();
    };
  },[]);
  return <div className="cat-tree" data-no-spider="">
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
        aria-label="Chase Pip and the other robin with Mochi" title="Click to play with Mochi and the robins"
        onClick={()=>window.dispatchEvent(new Event('portfolio:chase-pip'))}/>
      <span className="robin-speech" hidden aria-hidden="true"/>
    </div>
  </div>;
}
