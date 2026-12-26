import type {CatSurface} from './cat-types';

// In the tree's local space the right edge is x=0 and the fork is y=0.
// Both the bark renderer and Mochi's grip sample this same contour.
export const branchWidth=112;
export const forkX=-52;
export const perchX=-120;
export function trunkEdge(t:number){
  const v=Math.min(1,Math.max(0,t));
  return -50+8*Math.sin(v*6.4-.75)-5*Math.sin(v*12+.3)
    -22*Math.exp(-v*17)-19*v**15+1.5*Math.sin(v*27);
}

export function trunkGrip(branch:CatSurface,y:number,width:number,height:number,scale:number){
  const unit=(branch.right-branch.left)/branchWidth;
  const depth=Math.max(1,height-branch.top);
  const edge=(at:number)=>trunkEdge((at-branch.top)/depth)*unit;
  const centre=y-43*scale;
  const left=edge(centre);
  // Paws wrap a little way around the lit edge. The slope is measured
  // between the shoulder and hip, so all four feet can follow a bend.
  return {
    x:width+left-23*scale,
    slope:(edge(centre-40*scale)-edge(centre+40*scale))/(80*scale),
  };
}
