import type {CatSurface,PathStep,Point} from './cat-types';
import {trunkGrip} from './tree-geometry';

export function perchSteps(from:Point,branch:CatSurface,scale:number,height:number):PathStep[]{
  // Approach the trunk from the far side of the bowls.
  const base={x:trunkGrip(branch,from.y,height,scale).x-44*scale,y:from.y};
  return [
    {type:'walk',from,to:base,surfaceId:'floor'},
    {type:'climb',from:base,to:{x:(branch.left+branch.right)/2,y:branch.ledgeY},surfaceId:branch.id},
  ];
}

export function findFollowClimbRail(pointer:Point,surfaces:CatSurface[],scale:number,floorY:number,height:number){
  const tree=surfaces.find(s=>s.kind==='tree');
  if(!tree||pointer.y>=floorY-46*scale)return null;
  const top=tree.ledgeY+80*scale;
  const base=floorY-36*scale;
  if(base<=top)return null;
  const y=Math.max(top,Math.min(pointer.y+84*scale,base));
  const grip=trunkGrip(tree,y,height,scale);
  const nearBranch=pointer.x>=tree.left&&pointer.y<tree.bottom+36*scale;
  if(!nearBranch&&Math.abs(pointer.x-grip.x)>108*scale)return null;
  return {x:grip.x,y};
}
