'use client';

import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {SimplexNoise} from 'three/addons/math/SimplexNoise.js';
import * as THREE from 'three';
import type {Season} from './seasonal-types';

const MAX_LEAVES=60;
const atlasPath='/assets/sprites/botanical-specimens.webp';
const mobileQuery='(max-width: 700px)';
const motionQuery='(prefers-reduced-motion: reduce)';

type FloatingSprite={
  x:number;y:number;z:number;scale:number;speed:number;tumble:number;roll:number;slip:number;
  phase:number;palette:number;sprite:number;aspect:number;softFocus:number;seed:number;isFlower:boolean;baseColor:THREE.Color;
};
type Firefly={x:number;y:number;z:number;phase:number;speed:number;slip:number;size:number};
type SeasonalSpriteConfig={sprites:number[];count:number;palette:string[]};

// The full cherry blossom and the green leaves live on different atlas rows.
const blossom=7;

const SPRITE_CONFIG:Record<'spring'|'summer'|'autumn',SeasonalSpriteConfig>={
  spring:{sprites:[blossom,10,8,blossom,11],count:34,palette:['#ffffff']},
  summer:{sprites:[8,9,10,11],count:24,palette:['#eff2c1','#d8e8b2','#c5dfbb','#dce6c1']},
  autumn:{sprites:[0,1,2,3],count:34,palette:['#fff7ad','#ffda72','#ffe39b','#ffe591']},
};

const atlasRect=(index:number)=>{
  const column=index%4,row=Math.floor(index/4),cellW=1/4,cellH=1/3;
  const insetU=1/1024,insetV=1/768;
  const u=column*cellW+insetU;
  const v=1-(row+1)*cellH+insetV;
  return [u,v,cellW-insetU*2,cellH-insetV*2] as const;
};

function seededRandom(seed:number){
  let state=seed>>>0;
  return()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296};
}

function seasonSeed(season:Season){
  let hash=2166136261;
  for(const char of season)hash=Math.imul(hash^char.charCodeAt(0),16777619);
  return hash>>>0;
}

function wrap(value:number,min:number,max:number){
  const span=max-min;
  return ((value-min)%span+span)%span+min;
}

export function ThreeSeasonalFXLayer({season,className=''}:{season:Season;className?:string}){
  const [fallback,setFallback]=useState(false);
  const targetRef=useRef<HTMLDivElement>(null);
  const currentSeason=useRef(season);
  const syncSeason=useRef<((value:Season)=>void)|null>(null);


  useEffect(()=>{
    const target=targetRef.current;
    if(!target)return;

    const scene=new THREE.Scene();
    const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,300);
    camera.position.set(0,0,100);
    camera.lookAt(0,0,0);

    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}
    catch{
      const frame=requestAnimationFrame(()=>setFallback(true));
      return ()=>cancelAnimationFrame(frame);
    }
    const breeze=new SimplexNoise();
    renderer.setClearColor(0x000000,0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.domElement.setAttribute('aria-hidden','true');
    renderer.domElement.className='three-seasonal-canvas';
    target.appendChild(renderer.domElement);

    const textureLoader=new THREE.TextureLoader();
    const atlas=textureLoader.load(atlasPath);
    atlas.colorSpace=THREE.SRGBColorSpace;
    atlas.magFilter=THREE.LinearFilter;
    atlas.minFilter=THREE.LinearMipmapLinearFilter;
    atlas.generateMipmaps=true;
    atlas.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);

    const sky=new THREE.HemisphereLight(0xfff7e2,0xacafb1,1.65);
    const sun=new THREE.DirectionalLight(0xffedc8,1.45);
    sun.position.set(-1,2,3);
    scene.add(sky,sun);
    const geometry=new THREE.PlaneGeometry(1,1,10,12);
    const vertices=geometry.getAttribute('position') as THREE.BufferAttribute;
    for(let index=0;index<vertices.count;index++){
      const x=vertices.getX(index),y=vertices.getY(index);
      vertices.setZ(index,.22*x*x+.14*Math.sin(y*4)*x+.11*y*y-.065*Math.abs(x));
    }
    vertices.needsUpdate=true;
    geometry.computeVertexNormals();
    const atlasRects=new Float32Array(MAX_LEAVES*4);
    const softFocus=new Float32Array(MAX_LEAVES);
    geometry.setAttribute('aAtlasRect',new THREE.InstancedBufferAttribute(atlasRects,4));
    geometry.setAttribute('aSoftFocus',new THREE.InstancedBufferAttribute(softFocus,1));
    const flexTime={value:0};
    const springLight={value:false};
    const material=new THREE.MeshLambertMaterial({
      map:atlas,transparent:true,opacity:.99,alphaTest:.045,side:THREE.DoubleSide,
      depthWrite:false,toneMapped:false,
    });
    material.onBeforeCompile=shader=>{
      shader.uniforms.flexTime=flexTime;
      shader.uniforms.springLight=springLight;
      shader.vertexShader='uniform float flexTime;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float phase = flexTime * 2.2 + float(gl_InstanceID) * 1.87;
        transformed.z += .12 * sin(phase + position.y * 4.) * position.y +
                         .16 * sin(phase * .77 + position.x * 5.) * abs(position.x);`);
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\nattribute vec4 aAtlasRect;\nattribute float aSoftFocus;\nvarying float vSoftFocus;`);
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = aAtlasRect.xy + uv * aAtlasRect.zw;\n#endif\n vSoftFocus = aSoftFocus;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vSoftFocus;\nuniform bool springLight;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`vec4 atlasSample = texture2D(map, vMapUv);\nif (vSoftFocus > 0.01) {\n vec2 blurStep = vec2(1.0 / 1024.0, 1.0 / 768.0) * vSoftFocus * 2.0;\n atlasSample = (atlasSample + texture2D(map, vMapUv + vec2(blurStep.x, 0.0)) + texture2D(map, vMapUv - vec2(blurStep.x, 0.0)) + texture2D(map, vMapUv + vec2(0.0, blurStep.y)) + texture2D(map, vMapUv - vec2(0.0, blurStep.y))) * 0.2;\n}
        if (springLight) {
          // Suppress the translucent atlas backdrop without a hard cutout.
          atlasSample.a = smoothstep(.36, .92, atlasSample.a);
          // Enhance the existing blush, leaving the golden stamens and greens intact.
          float blush = smoothstep(.0, .055, atlasSample.b - atlasSample.g);
          atlasSample.g *= 1.0 - .26 * blush;
          atlasSample.b *= 1.0 - .08 * blush;
        } else if (!gl_FrontFacing) {
          atlasSample.rgb *= vec3(1.03, 1.06, .93);
        }
        diffuseColor *= atlasSample;`);
    };
    material.customProgramCacheKey=()=> 'seasonal-atlas-instanced-backs-v1';
    const mesh=new THREE.InstancedMesh(geometry,material,MAX_LEAVES);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;
    scene.add(mesh);

    const glowGeometry=new THREE.BufferGeometry();
    const fireflyPositions=new Float32Array(24*3);
    const fireflySizes=new Float32Array(24);
    glowGeometry.setAttribute('position',new THREE.BufferAttribute(fireflyPositions,3).setUsage(THREE.DynamicDrawUsage));
    glowGeometry.setAttribute('aGlowSize',new THREE.BufferAttribute(fireflySizes,1));
    const glowMaterial=new THREE.ShaderMaterial({
      uniforms:{flightTime:flexTime,pixelRatio:{value:renderer.getPixelRatio()}},
      transparent:true,depthWrite:false,
      vertexShader:`
        attribute float aGlowSize;
        uniform float pixelRatio;
        varying float seed;
        void main(){
          seed=float(gl_VertexID)*2.39996;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_PointSize=aGlowSize*pixelRatio;
        }`,
      fragmentShader:`
        uniform float flightTime;
        varying float seed;
        void main(){
          vec2 uv=gl_PointCoord-.5;
          float angle=seed+sin(flightTime*.64+seed)*1.4;
          vec2 p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*uv;
          float beat=.5+.5*sin(flightTime*58.+seed);
          float wing=1.-smoothstep(.65,1.,length(vec2((abs(p.x)-.13)/(.07+.11*beat),(p.y+abs(p.x)*.48)/.09)));
          float body=1.-smoothstep(.7,1.,length(p/vec2(.055,.18)));
          float tail=1.-smoothstep(.45,1.,length((p-vec2(0.,.105))/vec2(.05,.063)));
          float pulse=.32+.68*pow(.5+.5*sin(flightTime*2.+seed),3.);
          float halo=exp(-18.*length(p-vec2(0.,.11)))*pulse;
          vec3 color=mix(vec3(.93,.87,.48),vec3(.84,.87,.79),wing);
          color=mix(color,vec3(.13,.115,.074),body);
          color=mix(color,vec3(1.,.88,.39),tail*pulse);
          gl_FragColor=vec4(color,max(max(halo,.56*wing),body));
        }`
    });
    const fireflies=new THREE.Points(glowGeometry,glowMaterial);
    fireflies.frustumCulled=false;
    scene.add(fireflies);

    const dummy=new THREE.Object3D();
    const resizeObserver=new ResizeObserver(resize);
    const motion=window.matchMedia(motionQuery);
    const mobile=window.matchMedia(mobileQuery);
    let width=0,height=0,particles:FloatingSprite[]=[],glows:Firefly[]=[];
    let activeSeason:Season=currentSeason.current;
    let reduced=motion.matches,hidden=document.hidden,frame=0,lastTime=0,elapsed=0;

    function resize(){
      const box=target!.getBoundingClientRect();
      width=Math.max(1,box.width);height=Math.max(1,box.height);
      camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;
      camera.updateProjectionMatrix();
      renderer.setSize(width,height,false);
      if(!frame)renderStatic();
    }

    function configure(value:Season){
      activeSeason=value;
      particles=[];glows=[];
      mesh.count=0;fireflies.visible=false;glowGeometry.setDrawRange(0,0);
      if(value==='winter'){renderer.clear(true,true,true);return;}
      const config=SPRITE_CONFIG[value];
      const spring=value==='spring';
      springLight.value=spring;
      sky.color.setHex(spring?0xfffcff:0xfff7e2);
      sky.intensity=spring?2.15:1.65;
      sun.color.setHex(spring?0xfff9f5:0xffedc8);
      const count=mobile.matches?Math.ceil(config.count/2):config.count;
      const random=seededRandom(seasonSeed(value));
      for(let index=0;index<count;index++){
        const sprite=config.sprites[spring?index%config.sprites.length:Math.floor(random()*config.sprites.length)];
        const isFlower=sprite===blossom;
        const layer=spring?index/count:random();
        const depth=spring
          ?layer<.25?{z:34,focus:.12,dim:1,kind:'foreground' as const}:layer<.73?{z:0,focus:0,dim:.94,kind:'middle' as const}:{z:-36,focus:.7,dim:.8,kind:'distant' as const}
          :layer>.86?{z:34,focus:.32,dim:1,kind:'foreground' as const}:{z:layer<.27?-36:0,focus:0,dim:layer<.27?.74:1,kind:layer<.27?'distant' as const:'middle' as const};
        const aspect=.94+random()*.12;
        const rect=atlasRect(sprite);
        const rectAttr=geometry.getAttribute('aAtlasRect') as THREE.InstancedBufferAttribute;
        const blurAttr=geometry.getAttribute('aSoftFocus') as THREE.InstancedBufferAttribute;
        rectAttr.array.set(rect,index*4);blurAttr.array[index]=depth.focus;
        const baseColor=new THREE.Color(config.palette[Math.floor(random()*config.palette.length)]).multiplyScalar(depth.dim);
        mesh.setColorAt(index,baseColor);
        const distance=depth.kind==='foreground'?1.45:depth.kind==='middle'?1:.58;
        const scale=(isFlower?28+random()*10:spring?18+random()*10:17+random()*18)*distance;
        const x=(random()-.5)*width;
        const y=(random()-.5)*height;
        particles.push({
          x,y,z:depth.z,scale,
          speed:(value==='spring'?22+random()*19:35+random()*23)*distance,tumble:.85+random()*2.4,
          roll:(random()-.5)*2.6,slip:value==='spring'?(isFlower?8+random()*6:30+random()*30):8+random()*28,phase:random()*Math.PI*2,
          palette:Math.floor(random()*config.palette.length),sprite,aspect,
          softFocus:depth.focus,seed:random(),isFlower,baseColor,
        });
      }
      mesh.count=count;
      rectAttrUpdate();
      const fireflyCount=value==='summer'?(mobile.matches?6:14):0;
      for(let index=0;index<fireflyCount;index++){
        const glow={x:(random()-.5)*width,y:(random()-.5)*height,z:-10+random()*32,phase:random()*Math.PI*2,speed:.25+random()*.7,slip:6+random()*20,size:12+random()*12};
        glows.push(glow);fireflySizes[index]=glow.size;
      }
      (glowGeometry.getAttribute('aGlowSize') as THREE.BufferAttribute).needsUpdate=true;
      fireflies.visible=fireflyCount>0;
      glowGeometry.setDrawRange(0,fireflyCount);
      updateMatrices(0);
    }

    function rectAttrUpdate(){
      (geometry.getAttribute('aAtlasRect') as THREE.InstancedBufferAttribute).needsUpdate=true;
      (geometry.getAttribute('aSoftFocus') as THREE.InstancedBufferAttribute).needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }

    function updateMatrices(time:number,delta=0){
      flexTime.value=time*.001;
      const wind=Math.sin(time*.00019)+Math.sin(time*.000067+1.9)*.48;
      const halfW=width/2,halfH=height/2;
      particles.forEach((particle,index)=>{
        if(delta){
          // Nearby leaves share a gust, while each leaf rocks and stalls on its own cycle.
          const gust=breeze.noise(particle.y/360,time*.00021);
          const flutter=Math.sin(time*.001*particle.tumble+particle.phase);
          particle.y-=(particle.speed*(.8+.44*flutter)-gust*14)*delta;
          particle.x+=(wind*18+gust*48+flutter*particle.slip*1.35)*delta;
          particle.x=wrap(particle.x,-halfW-particle.scale,halfW+particle.scale);
          if(particle.y < -halfH-particle.scale)particle.y=halfH+particle.scale;
        }
        const tumble=time*.001*particle.tumble+particle.phase;
        dummy.position.set(particle.x,particle.y,particle.z);
        if(particle.isFlower){
          // Blossoms rock and spin on the breeze while individual leaves tumble.
          dummy.rotation.set(.16+Math.sin(tumble*.64)*.52,Math.sin(tumble*.45)*.8,particle.phase+time*.00036*particle.roll);
        }else dummy.rotation.set(.22+Math.sin(tumble*.64)*.75,
          tumble*.39+Math.sin(tumble)*.68,Math.sin(tumble*.78)*.9+particle.roll*.55);
        dummy.scale.set(particle.scale,particle.scale*particle.aspect,particle.scale);
        dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
      const positions=glowGeometry.getAttribute('position') as THREE.BufferAttribute;
      glows.forEach((glow,index)=>{
        const phase=time*.001*glow.speed+glow.phase;
        positions.setXYZ(index,glow.x+breeze.noise(glow.phase,phase*.43)*65,glow.y+breeze.noise(phase*.6,glow.phase)*42,glow.z);

      });
      positions.needsUpdate=true;
      (glowGeometry.getAttribute('aGlowSize') as THREE.BufferAttribute).needsUpdate=true;
    }

    function renderStatic(){
      if(hidden||target!.clientWidth===0||target!.clientHeight===0)return;
      updateMatrices(elapsed);
      renderer.render(scene,camera);
    }

    function animate(time:number){
      frame=0;
      if(hidden)return;
      if(currentSeason.current!==activeSeason)configure(currentSeason.current);
      if(activeSeason==='winter')return;
      const delta=lastTime?Math.min((time-lastTime)/1000,.05):0;
      lastTime=time;elapsed=time;
      updateMatrices(time,delta);
      renderer.render(scene,camera);
      if(!reduced)frame=requestAnimationFrame(animate);
    }

    function start(){
      if(hidden)return;
      if(frame)cancelAnimationFrame(frame);
      lastTime=0;
      frame=requestAnimationFrame(animate);
    }

    function onMotionChange(){
      reduced=motion.matches;
      if(reduced){if(frame)cancelAnimationFrame(frame);frame=0;renderStatic()}
      else start();
    }
    function onVisibilityChange(){
      hidden=document.hidden;
      if(hidden){if(frame)cancelAnimationFrame(frame);frame=0;lastTime=0}
      else if(reduced)renderStatic();else start();
    }
    function onMobileChange(){configure(activeSeason);if(reduced)renderStatic();else start()}

    resizeObserver.observe(target);
    window.addEventListener('resize',resize);
    motion.addEventListener('change',onMotionChange);
    mobile.addEventListener('change',onMobileChange);
    document.addEventListener('visibilitychange',onVisibilityChange);
    syncSeason.current=value=>{if(value!==activeSeason){configure(value);if(reduced)renderStatic();else start()}};
    resize();configure(activeSeason);renderStatic();
    if(!reduced&&!hidden)start();

    return()=>{
      if(frame)cancelAnimationFrame(frame);
      syncSeason.current=null;
      resizeObserver.disconnect();window.removeEventListener('resize',resize);
      motion.removeEventListener('change',onMotionChange);mobile.removeEventListener('change',onMobileChange);
      document.removeEventListener('visibilitychange',onVisibilityChange);
      scene.remove(mesh,fireflies);
      geometry.dispose();material.dispose();atlas.dispose();glowGeometry.dispose();glowMaterial.dispose();
      renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
    };
  },[]);

  useEffect(()=>{currentSeason.current=season;syncSeason.current?.(season)},[season]);

  return <div ref={targetRef} data-season={season} className={['three-seasonal-layer',className].filter(Boolean).join(' ')} aria-hidden="true">
    {fallback&&season==='spring'&&<svg width="0" height="0">
      <filter id="spring-edges"><feComponentTransfer><feFuncA type="linear" slope="2" intercept="-.76"/></feComponentTransfer></filter>
    </svg>}
    {fallback&&season!=='winter'&&Array.from({length:24},(_,i)=>{
      const sprites=SPRITE_CONFIG[season].sprites;
      const sprite=sprites[i%sprites.length];
      const row=Math.floor(sprite/4),column=sprite%4;
      const style={left:`${(i*37)%100}%`,backgroundPosition:`${column/3*100}% ${row*50}%`,
        '--fall-time':`${10+i%9}s`,'--delay':`-${i*2.67}s`,'--size':`${sprite===blossom?28+i%10:12+i%17}px`} as CSSProperties;
      return <i key={i} className="season-drift" data-blossom={sprite===blossom} style={style}/>;
    })}
  </div>;
}
