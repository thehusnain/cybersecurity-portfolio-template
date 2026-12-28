import type {CatSurface} from './cat-types';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

/**
 * Mochi's ears reach ~118 local pixels above the paws (y=0).
 * Keeping ledgeY >= minHeadroom ensures the full cat is ALWAYS visible on screen.
 */
export function minHeadroom(scale:number){
  return Math.ceil(128*Math.max(0.45,scale));
}

export function measureSurfaces(width:number,height:number,scale:number):CatSurface[]{
  const surfaces:CatSurface[]=[];
  const headroom=minHeadroom(scale);
  // Match the paws to the base of the dish (y=41 in its 46-unit viewBox).
  const bowl=document.querySelector('.cat-station-svg')?.getBoundingClientRect();
  const floorY=bowl?.height?bowl.bottom-bowl.height*5/46:height-Math.max(12,height*0.024);

  surfaces.push({
    id:'floor',
    kind:'floor',
    left:8,
    right:width-8,
    top:floorY,
    bottom:height,
    ledgeY:floorY,
  });

  const branch=document.querySelector('.cat-branch[data-ready]');
  if(branch){
    const r=branch.getBoundingClientRect();
    if(r.width>0&&r.top>=headroom&&r.top<floorY-70*scale){
      surfaces.push({
        id:'tree',kind:'tree',left:r.left,right:r.right,
        top:r.top,bottom:r.bottom,ledgeY:r.top+2,
        element:branch,
      });
    }
  }

  return surfaces;
}

/** Find the first valid surface directly underneath a point (raycast down). */
export function surfaceBelow(
  x:number,
  y:number,
  surfaces:CatSurface[],
  tolerance=4
):CatSurface|null{
  let best:CatSurface|null=null;
  let bestY=Infinity;
  for(const s of surfaces){
    if(x<s.left-6||x>s.right+6)continue;
    if(s.ledgeY>=y-tolerance&&s.ledgeY<bestY){
      bestY=s.ledgeY;
      best=s;
    }
  }
  return best;
}

/** Clamp a horizontal coordinate onto a surface's walkable span. */
export function clampToSurface(x:number,s:CatSurface,pad=14){
  const safePad=Math.min(pad,Math.max(0,(s.right-s.left)*0.32));
  return clamp(x,s.left+safePad,s.right-safePad);
}
