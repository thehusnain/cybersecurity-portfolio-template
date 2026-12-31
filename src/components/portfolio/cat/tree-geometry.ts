import type {CatSurface} from './cat-types';

// In the tree's local space the trunk is x=0 and the fork is y=0.
// The trunk axis runs through the centre of the original artwork.
export const branchWidth=228;
export const forkX=-98;
export const perchX=-190;
// Keep the lower flowering shoots inside the unscaled band as well. On
// portrait displays only the bare stem should extend down to the floor.
export const treeShape={halfWidth:410,crown:410,depth:310,above:94,below:138};

// Distance from the centre line to the outside of the bark at 10-unit
// intervals below the fork, excluding the crown and perch.
const contour=[
  110,109,104,93,72,55,47,46,43,41,39,38,37,35,36,39,
  42,47,50,52,54,55,61,63,66,67,65,66,63,64,62,64,64,
];
function trunkEdge(y:number){
  const i=Math.max(0,Math.min(treeShape.depth,y))/10;
  const k=Math.floor(i);
  return -(contour[k]+(contour[k+1]-contour[k])*(i-k));
}

// Match the two strips in paintTree. Only the wood below the fork stretches.
export function trunkEdgeAt(branch:CatSurface,y:number,height:number){
  const unit=(branch.right-branch.left)/branchWidth;
  const depth=Math.max(1,height-branch.top);
  const split=treeShape.below*unit;
  const dy=y-branch.top;
  const v=dy<split?dy/unit:treeShape.below+(dy-split)*(treeShape.depth-treeShape.below)/Math.max(1,depth-split);
  return branch.right+(-perchX-branchWidth/2+trunkEdge(v))*unit;
}

export function trunkGrip(branch:CatSurface,y:number,height:number,scale:number){
  const edge=(at:number)=>trunkEdgeAt(branch,at,height);
  const centre=y-43*scale;
  const left=edge(centre);
  // Paws wrap a little way around the lit edge. The slope is measured
  // between the shoulder and hip, so all four feet can follow a bend.
  return {
    x:left-29*scale,
    slope:(edge(centre-40*scale)-edge(centre+40*scale))/(80*scale),
  };
}
