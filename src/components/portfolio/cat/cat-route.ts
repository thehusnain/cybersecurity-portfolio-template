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
