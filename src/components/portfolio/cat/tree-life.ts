import {createPetal,paintTree} from './tree-art';
import {loadTreeImage} from './tree-image';
import {createRobins,type CatActivity} from './tree-robins';
import {branchWidth,forkX,perchX} from './tree-geometry';

type Interaction='watch'|'launch'|'climb'|'perch'|'near'|'clear';
type Gust={x:number;y:number;duration:number};
type Petal={el:HTMLCanvasElement;x:number;y:number;age:number;phase:number;speed:number;gust?:Gust};
const {sin,cos,PI}=Math;

// The cat and tree share one clock. Pausing, unmounting or hiding the
// desktop can't leave an independent animation or respawn timer running.
export const treeScenes=new WeakMap<Element,ReturnType<typeof createTreeScene>>();

export function createTreeScene(ledge:HTMLElement,wood:HTMLElement,leaves:HTMLElement,pair:HTMLElement){
  const [trunk,branch]=wood.querySelectorAll('canvas');
  const robins=createRobins(pair);
  let treeArt:HTMLImageElement|undefined;
  const listeners=new AbortController();
  const {signal}=listeners;
  let unit=1,forkY=0,h=0,compact=false;
  let time=0,flex=0,flexSpeed=0,sway=0,swaySpeed=0;
  let previous:Interaction='clear',lastPull=0,nextPetal=3;
  let litter:Petal[]=[];
  function shed(count:number,gust?:Gust){
    for(let i=0;i<count&&litter.length<10;i++){
      const el=createPetal();
      leaves.appendChild(el);
      litter.push({el,x:perchX-102-Math.random()*38,y:Math.random()*27-14,
        phase:Math.random()*PI*2,age:-i*.1,speed:85+Math.random()*55,
        gust:gust&&{...gust,x:gust.x+(Math.random()-.5)*150*unit,duration:gust.duration*(.92+Math.random()*.24)}});
    }
  }
  function flutter(dt:number){
    litter=litter.filter(l=>{
      const age=l.age+=dt;
      if(age<=0)return true;
      const a=age*4+l.phase;
      const fall=l.speed*(age-.24*(1-Math.exp(-age/.24)));
      let y=forkY+unit*(l.y+fall+8*sin(a));
      let x=unit*(l.x-33*age+36*(sin(a)-sin(l.phase)));
      if(l.gust){
        const p=age/l.gust.duration;
        const u=Math.min(1,p);
        x=l.x*unit+(l.gust.x-l.x*unit)*u*u*(3-2*u)+unit*26*sin(a);
        y=forkY+(l.gust.y-forkY)*p*(.34+.66*p)+unit*(l.y+8*sin(a));
      }
      if(age>4.6||y>h+17){l.el.remove();return false}
      const size=Math.max(.55,unit);
      l.el.style.opacity=String(Math.max(0,Math.min(1,age*10,4.6-age,(h-y)/50)));
      l.el.style.transform=`translate3d(${x}px,${y}px,0) rotate(${1.5*sin(a)+age*2}rad) scale(${size},${size*cos(a*.78)})`;
      return true;
    });
  }
  function update(dt:number,contact:Interaction,catY:number,quiet:boolean,grounded:boolean,seated:boolean,scale:number,silent:boolean,landing:boolean,activity:CatActivity){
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
    const birds=robins.update({dt,time,unit,forkY,compact,dx:offset,dy,alert:(!silent&&(climbing||contact==='launch'))||landing,
      close,seated,grounded,quiet,silent,landing,...activity});
    if(birds.touchdown)flexSpeed+=20;
    if(litter.length)flutter(dt);
    return {
      x:climbing?(catY-h)*skew:loaded?offset:0,
      y:loaded?dy:0,
      ...birds,
    };
  }

  function resize(){
    h=wood.clientHeight;
    if(!h||!treeArt)return;
    const perch=ledge.getBoundingClientRect();
    unit=perch.width/branchWidth;
    forkY=ledge.offsetTop;
    compact=!!getComputedStyle(ledge).getPropertyValue('--phone');
    robins.measureFlight();
    branch.style.transformOrigin=`calc(100% + ${forkX*unit}px) ${forkY-branch.offsetTop}px`;
    // The perch and both birds become available together, after the first paint.
    ledge.toggleAttribute('data-ready',paintTree(trunk,branch,unit,forkY,treeArt,compact));
  }
  async function prepare(){
    if(ledge.hasAttribute('data-ready'))return;
    try{
      treeArt=await loadTreeImage();
      if(!signal.aborted)wood.style.setProperty('--cherry',`url("${treeArt.src}")`);
    }catch{
      // Try again on entry or when the connection returns.
      return;
    }
    if(!signal.aborted&&!ledge.hasAttribute('data-ready'))resize();
  }
  void prepare();
  window.addEventListener('portfolio:splash-complete',prepare,{signal});
  window.addEventListener('online',prepare,{signal});
  for(const canvas of [trunk,branch])canvas.addEventListener('contextrestored',resize,{signal});
  return {
    update,resize,
    driftTo(x:number,y:number,duration:number){shed(3,{x:x-innerWidth,y,duration});},
    perched:robins.perched,solo:robins.solo,choose:robins.choose,
    dispose(){listeners.abort();ledge.removeAttribute('data-ready')},
  };
}
