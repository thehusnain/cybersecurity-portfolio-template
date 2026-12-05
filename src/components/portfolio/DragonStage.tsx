'use client';
import {useEffect, useRef} from 'react';

const chapters = ['home','honors','certifications','ctfs','projects','internships','contact'];
// Screen-space center, width as a viewport fraction, yaw, pitch, roll, clip time.
const shots = [
  [.57,.52,.56,-.17,-.03,.02,.03], [.80,.36,.39,.37,-.16,-.18,.24],
  [.89,.30,.29,-.24,.16,.15,.40], [.83,.39,.40,.30,-.32,.26,.55],
  [.86,.34,.34,-.30,.17,-.13,.72], [.86,.38,.30,.21,.14,-.08,.86],
  [.72,.52,.44,-.15,-.09,.05,.99],
];
export function DragonStage(){
  const stage=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=stage.current!;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let stopped=false,frame=0,draw:((pose:number[],w:number,h:number)=>void)|undefined;
    let release:(()=>void)|undefined;
    const elements=chapters.map(id=>document.getElementById(id)!);
    let stops:number[]=[];
    function measure(){
      const limit=document.documentElement.scrollHeight-innerHeight;
      stops=elements.map((node,i)=>Math.max(0,Math.min(limit,node.getBoundingClientRect().top+scrollY-(i?innerHeight*.14:0))));
      schedule();
    }
    function paint(){
      frame=0;
      const w=innerWidth,h=el.clientHeight,small=w<760;
      let index=0;
      while(index<stops.length-2&&scrollY>=stops[index+1])index++;
      let t=Math.max(0,Math.min(1,(scrollY-stops[index])/Math.max(1,stops[index+1]-stops[index])));
      t=t*t*(3-2*t);
      const pose=shots[index].map((v,k)=>v+(shots[index+1][k]-v)*t);
      if(small){
        const intro=index===0?1-t:0;
        pose[0]=.87-.36*intro;pose[1]=.20+.23*intro;
        pose[2]=.43+.47*intro;
      }
      // Keep evidence legible even when the renderer or motion is unavailable.
      el.style.setProperty('--dx',pose[0]*100+'%');
      el.style.setProperty('--dy',pose[1]*100+'%');
      el.style.setProperty('--dw',Math.min(w*pose[2],h*(small?.83:1.01))+'px');
      el.style.setProperty('--stage-opacity',small&&index!==0?'.34':'1');
      el.style.setProperty('--turn',pose[5]+'rad');
      const status=document.querySelector<HTMLElement>('.folio-progress');
      if(status)status.style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')';
      draw?.(pose,w,h);
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
    const resize=new ResizeObserver(measure);resize.observe(document.body);
    window.addEventListener('resize',measure);window.addEventListener('scroll',schedule,{passive:true});
    async function start(){
      if(motion.matches)return;
      try{
        const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/examples/jsm/loaders/GLTFLoader.js')]);
        if(stopped)return;
        const model=await new GLTFLoader().loadAsync('/assets/dragon/serpent.glb');
        const freeModel=()=>{model.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const m=o.material as import('three').MeshBasicMaterial;m.map?.dispose();m.dispose()}})};
        if(stopped){freeModel();return}
        const canvas=el.querySelector('canvas')!;
        const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
        renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
        const scene=new T.Scene();scene.add(model.scene);
        const camera=new T.PerspectiveCamera(34,1,.1,200);
        camera.position.z=10;
        const mixer=new T.AnimationMixer(model.scene);
        mixer.clipAction(model.animations[0]).play();
        let width=0,height=0;
        draw=(pose,w,h)=>{
          if(motion.matches){el.removeAttribute('data-ready');return;}
          if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
          const planeHeight=20*Math.tan(17*Math.PI/180);
          const size=Math.min(w*pose[2],h*(w<760?.83:1.01));
          const scale=size/h*planeHeight/3;
          model.scene.scale.setScalar(scale);
          model.scene.position.set((pose[0]-.5)*planeHeight*w/h,(.5-pose[1])*planeHeight,0);
          model.scene.rotation.set(pose[4],pose[3],pose[5]);
          mixer.setTime(pose[6]);renderer.render(scene,camera);
          el.dataset.ready='true';
        };
        release=()=>{mixer.stopAllAction();freeModel();renderer.dispose()};
        schedule();
      }catch{el.removeAttribute('data-ready')}
    }
    const preference=()=>{if(!motion.matches&&!draw)void start();schedule()};
    motion.addEventListener('change',preference);
    measure();void start();
    return()=>{stopped=true;release?.();resize.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',measure);window.removeEventListener('scroll',schedule);motion.removeEventListener('change',preference)};
  },[]);
  return <div className="dragon-stage" ref={stage} aria-hidden="true"><div className="dragon-poster"/><canvas/></div>;
}

