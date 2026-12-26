import {paintLeaf,paintTree} from './tree-art';
import {paintBird} from './tree-bird';
import {branchWidth,forkX,perchX} from './tree-geometry';

type Interaction='watch'|'launch'|'climb'|'perch'|'near'|'clear';
type Leaf={el:HTMLCanvasElement;x:number;y:number;age:number;phase:number;speed:number};
const {sin,cos,PI}=Math;

// The cat and tree share one clock. Pausing, unmounting or hiding the
// desktop can't leave an independent animation or respawn timer running.
export const treeScenes=new WeakMap<Element,ReturnType<typeof createTreeScene>>();

export function createTreeScene(ledge:HTMLElement,wood:HTMLElement,bird:HTMLCanvasElement,leaves:HTMLElement,button:HTMLButtonElement){
  const [trunk,branch]=wood.querySelectorAll('canvas');
  const birdCtx=bird.getContext('2d');
  const photo=new Image(),bark=new Image();
  button.disabled=true;
  let onFloor=false;
  let unit=1,forkY=0,h=0;
  let time=0,phase=0,flex=0,flexSpeed=0,sway=0,swaySpeed=0;
  let birdState:'perched'|'leaving'|'away'|'returning'='perched';
  let previous:Interaction='clear',lastPull=0,lastPaint=-1;
  let litter:Leaf[]=[];
  function shed(count:number){
    for(let i=0;i<count&&litter.length<10;i++){
      const el=document.createElement('canvas');
      el.width=60;el.height=40;
      const c=el.getContext('2d');
      if(!c)return;
      c.setTransform(2,0,0,2,6,24);
      paintLeaf(c,65+Math.random()*39,42+Math.random()*16);
      leaves.appendChild(el);
      litter.push({el,x:-181-Math.random()*47,y:Math.random()*36-25,
        phase:Math.random()*PI*2,age:-i*.083,speed:85+Math.random()*55});
    }
  }
  function flutter(dt:number){
    litter=litter.filter(l=>{
      const age=l.age+=dt;
      if(age<=0)return true;
      const a=age*4+l.phase;
      const fall=l.speed*(age-.24*(1-Math.exp(-age/.24)));
      const y=forkY+unit*(l.y+fall+8*sin(a));
      if(age>4.6||y>h+17){l.el.remove();return false}
      const x=unit*(l.x-33*age+36*(sin(a)-sin(l.phase)));
      l.el.style.opacity=String(Math.max(0,Math.min(1,age*10,4.6-age,(h-y)/50)));
      l.el.style.transform=`translate3d(${x}px,${y}px,0) rotate(${1.5*sin(a)+age*2}rad) scale(${unit},${unit*cos(a*.78)})`;
      return true;
    });
  }
  function animateBird(dt:number,danger:boolean,dx:number,dy:number){
    if(!birdCtx)return;
    phase+=dt;
    if((danger&&birdState==='perched')||((danger||!onFloor)&&birdState==='returning')){
      if(birdState==='returning')phase=Math.max(0,1-phase/1.95)*1.75;
      else phase=0;
      birdState='leaving';
    }
    if(birdState==='leaving'&&phase>=1.75){birdState='away';phase=0}
    if(birdState==='away'){
      if(danger||!onFloor)phase=0;
      if(phase<1.25){bird.hidden=true;button.disabled=true;return}
      birdState='returning';phase=0;
    }
    bird.hidden=false;
    const disabled=birdState!=='perched'||!photo.naturalWidth;
    if(button.disabled!==disabled)button.disabled=disabled;
    const flight=birdState!=='perched',back=birdState==='returning';
    const progress=Math.min(1,phase/(back?1.95:1.75));
    const p=back?1-progress:progress;
    const distance=flight?p*(.6+.4*p):0;
    const travel=(window.innerWidth+70)*distance;
    const lift=flight?Math.min(82*unit,forkY*.57)*(1-Math.exp(-16*p))*(.84+.23*sin(11*p)):0;
    const size=unit*(1-distance*.33);
    const bx=perchX*unit-travel+dx;
    const by=forkY+dy-lift;
    bird.style.transform=`translate3d(${bx}px,${by}px,0) scale(${size})`;
    if(flight||time-lastPaint>.072||lastPaint<0){
      paintBird(birdCtx,photo,time,flight?p:0,back);
      lastPaint=time;
    }
    if(back&&progress>=1){birdState='perched';phase=0;flexSpeed+=20}
  }
  function update(dt:number,contact:Interaction,catY:number,quiet:boolean,grounded:boolean){
    onFloor=grounded;
    if(quiet)dt=0;
    time+=dt;
    const climbing=contact==='climb',loaded=contact==='perch';
    if(!quiet){
      if(climbing&&previous!=='climb'){
        swaySpeed-=86;flexSpeed+=54;lastPull=catY;
        shed(3);
      }else if(climbing&&Math.abs(catY-lastPull)>78*unit){
        lastPull=catY;
        swaySpeed-=33;flexSpeed+=24;
        if(litter.length<5)shed(1);
      }
      if(loaded&&previous!=='perch'){flexSpeed+=96;swaySpeed-=56;shed(3)}
      if(!loaded&&previous==='perch')flexSpeed-=52;
    }else{
      flex=flexSpeed=sway=swaySpeed=0;
      litter.forEach(l=>l.el.remove());litter=[];
      birdState=loaded||climbing||!onFloor?'away':'perched';phase=0;
    }
    previous=contact;
    // Two damped springs. The canopy sways around the roots and the
    // thinner branch flexes vertically around the fork, under load.
    const target=loaded?5:climbing?1.7:0;
    for(let remaining=dt;remaining>0;remaining-=.012){
      const step=Math.min(.012,remaining);
      flexSpeed+=((target-flex)*174-11*flexSpeed)*step;
      flex+=flexSpeed*step;
      swaySpeed+=(-112*sway-7*swaySpeed)*step;
      sway+=swaySpeed*step;
    }
    const offset=unit*(sway+.88*sin(time*1.61));
    const skew=-offset/Math.max(1,h-forkY);
    wood.style.transform=`skewX(${skew}rad)`;
    const dip=flex+.38*sin(time*2.1);
    branch.style.transform=`rotate(${dip/(perchX-forkX)}rad)`;
    const dy=dip*unit;
    const watching=birdState==='perched'&&photo.naturalWidth>0;
    animateBird(dt,contact!=='clear'&&contact!=='watch',offset,dy);
    if(litter.length)flutter(dt);
    return {
      x:climbing?(catY-h)*skew:loaded?offset:0,
      y:loaded?dy:0,
      perched:birdState==='perched',
      tookOff:watching&&birdState==='leaving',
    };
  }

  function resize(){
    h=trunk.clientHeight;
    if(!h)return;
    unit=ledge.offsetWidth/branchWidth;
    forkY=ledge.offsetTop;
    branch.style.transformOrigin=`calc(100% + ${forkX*unit}px) ${forkY}px`;
    paintTree(trunk,branch,ledge,bark);
    update(0,previous,0,false,onFloor);
  }
  bark.onload=resize;
  photo.onload=()=>{lastPaint=-1;update(0,previous,0,false,onFloor)};
  bark.src='/assets/desktop/mochi/oak.webp';
  photo.src='/assets/desktop/mochi/robin.webp';
  return {
    update,resize,
    perched:()=>birdState==='perched'&&photo.naturalWidth>0,
    dispose(){photo.onload=bark.onload=null},
  };
}
