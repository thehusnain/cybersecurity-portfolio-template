import type {CatSurface,PathStep,Point} from './cat-types';

// Skip a stop if the landing is hidden or too narrow for Mochi.
const circuit=['tree','terminal','name','tagline','floor'];

export function nextPerch(surfaces:CatSurface[],current:string|undefined,scale:number){
  const after=circuit.indexOf(current??'floor')+1;
  const stops=after===0?['floor']:circuit.slice(after%circuit.length);
  for(const id of stops){
    const site=surfaces.find(s=>s.id===id&&!s.avoid&&s.right-s.left>=80*scale);
    if(site&&site.id!==current)return site;
  }
}

export function perchSteps(from:Point,current:CatSurface|null,target:CatSurface,floor:CatSurface,scale:number):PathStep[]{
  const steps:PathStep[]=[];
  let point=from;
  function add(type:PathStep['type'],surface:CatSurface,x:number,y=surface.ledgeY){
    const to={x,y};
    steps.push({type,from:point,to,surfaceId:surface.id});
    point=to;
  }
  if(target.kind==='tree'){
    // Approach on foot, jumping over the system tray to grip the trunk.
    const base=target.right-340*scale;
    if(current?.kind!=='floor')add('jump_down',floor,Math.min(base,from.x));
    if(Math.abs(point.x-base)>4)add('walk',floor,base);
    add('climb',target,(target.left+target.right)/2);
  }else{
    const span=target.right-target.left;
    const fraction=target.kind==='tagline' ? .78 : target.kind==='name' ? .6 : .5;
    const x=target.left+span*fraction;
    add(target.ledgeY<from.y?'jump_up':'jump_down',target,x);
  }
  return steps;
}
