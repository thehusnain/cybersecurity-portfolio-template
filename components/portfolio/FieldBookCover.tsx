'use client';
import {useEffect,useRef} from 'react';

export function PixelMask(){
  const surface=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=surface.current;
    const ctx=canvas?.getContext('2d');
    if(!canvas||!ctx)return;
    let live=true;
    const image=new Image();
    image.onload=()=>{
      if(!live)return;
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
      // A small, fixed palette keeps the mask readable at desktop and phone sizes.
      const palette=[[25,22,35],[42,36,49],[63,51,63],[88,70,79],[120,95,100],[153,120,117],[189,146,132],[221,172,150],[239,197,170],[228,214,207],[249,237,218]];
      for(let i=0;i<pixels.data.length;i+=4){
        if(pixels.data[i+3]<80){pixels.data[i+3]=0;continue}
        let nearest=palette[0],best=Infinity;
        for(const c of palette){
          const d=(pixels.data[i]-c[0])**2+(pixels.data[i+1]-c[1])**2*1.5+(pixels.data[i+2]-c[2])**2;
          if(d<best){best=d;nearest=c}
        }
        pixels.data.set(nearest,i);pixels.data[i+3]=255;
      }
      ctx.putImageData(pixels,0,0);canvas.dataset.painted='true';
    };
    image.src='/assets/persona-v2.webp';
    return()=>{live=false};
  },[]);
  return <canvas ref={surface} width="144" height="136" role="img" aria-label="Pixel illustration of the masked Mr. Robot-inspired persona in a top hat"/>;
}
export function FieldBookCover({open}:{open:()=>void}){
  return <button data-opening-sound className="field-cover" onClick={open} aria-label="Open Husnain’s field book">
    <span className="cover-binding" aria-hidden="true"/><span className="cover-art">
      <span className="cover-star one" aria-hidden="true">✦</span><span className="cover-star two" aria-hidden="true">✦</span>
      <PixelMask/>
    </span><span className="cover-label">Field book <b aria-hidden="true">↗</b></span>
  </button>;
}

