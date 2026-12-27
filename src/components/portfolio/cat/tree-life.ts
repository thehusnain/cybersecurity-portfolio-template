import {paintLeaf,paintPetal,paintTree} from './tree-art';
import {createRobins} from './tree-robins';
import {branchWidth,forkX,perchX} from './tree-geometry';

type Interaction='watch'|'launch'|'climb'|'perch'|'near'|'clear';
type Leaf={el:HTMLCanvasElement;x:number;y:number;age:number;phase:number;speed:number};
const {sin,cos,PI}=Math;

// The cat and tree share one clock. Pausing, unmounting or hiding the
// desktop can't leave an independent animation or respawn timer running.
export const treeScenes=new WeakMap<Element,ReturnType<typeof createTreeScene>>();

export function createTreeScene(ledge:HTMLElement,wood:HTMLElement,leaves:HTMLElement,pair:HTMLElement){
  const [trunk,branch]=wood.querySelectorAll('canvas');
  const robins=createRobins(pair);
  const treeArt=new Image();
  let unit=1,forkY=0,h=0;
  let time=0,flex=0,flexSpeed=0,sway=0,swaySpeed=0;
  let previous:Interaction='clear',lastPull=0,nextPetal=3;
  let litter:Leaf[]=[];
  function shed(count:number){
    for(let i=0;i<count&&litter.length<10;i++){
      const el=document.createElement('canvas');
      el.width=60;el.height=40;
      const c=el.getContext('2d');
      if(!c)return;
      c.setTransform(2,0,0,2,6,24);
      if(i===2&&Math.random()<.45)paintLeaf(c,65+Math.random()*26,42+Math.random()*16);
      else paintPetal(c);
      leaves.appendChild(el);
      litter.push({el,x:-215-Math.random()*38,y:Math.random()*27-14,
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
  function update(dt:number,contact:Interaction,catY:number,quiet:boolean,grounded:boolean,seated:boolean,scale:number,silent:boolean,landing:boolean){
    if(quiet)dt=0;
    time+=dt;
    const climbing=contact==='climb',loaded=contact==='perch';
    if(!quiet){
      if(time>=nextPetal){
        if(!litter.length)shed(1);
        nextPetal=time+4+Math.random()*6;
      }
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
    }
    previous=contact;
    // Two damped springs. The canopy sways around the base and the
    // thinner branch flexes vertically around the fork, under load.
    const target=loaded?4:climbing?1.2:0;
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
    const dip=.58*flex+.18*sin(time*2.1);
    branch.style.transform=`skewY(${Math.atan(dip/(perchX-forkX))}rad)`;
    const dy=dip*unit;
    const close=loaded||contact==='near'||landing||(climbing&&catY-forkY<124*scale);
    const birds=robins.update({dt,time,unit,forkY,dx:offset,dy,alert:(!silent&&(climbing||contact==='launch'))||landing,
      close,seated,grounded,quiet,silent,landing});
    if(birds.touchdown)flexSpeed+=20;
    if(litter.length)flutter(dt);
    return {
      x:climbing?(catY-h)*skew:loaded?offset:0,
      y:loaded?dy:0,
      ...birds,
    };
  }

  function resize(){
    h=trunk.clientHeight;
    if(!h)return;
    unit=ledge.getBoundingClientRect().width/branchWidth;
    forkY=ledge.offsetTop;
    branch.style.transformOrigin=`calc(100% + ${forkX*unit}px) ${forkY}px`;
    // The perch and both birds become available together, after the first paint.
    ledge.toggleAttribute('data-ready',paintTree(trunk,branch,ledge,treeArt));
  }
  treeArt.onload=resize;
  treeArt.src='/assets/desktop/mochi/robin-cherry.webp';
  return {
    update,resize,
    perched:robins.perched,returning:robins.returning,choose:robins.choose,
    dispose(){treeArt.onload=null;ledge.removeAttribute('data-ready')},
  };
}
