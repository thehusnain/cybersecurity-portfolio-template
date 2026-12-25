export type Point={x:number;y:number};
type Rail=Point & {base:number; facing:number};

// The canvas origin is at the feet. In the climbing pose the paws reach
// 43 units sideways and the leading pair grips about 84 units higher.
export function climbTarget(pointer:Point,scale:number,width:number,ground:number):Rail|null{
  const reach=43*scale;
  const top=130*scale,base=ground-72*scale;
  if(base<top||pointer.y>=base)return null;
  const icons=Array.from(document.querySelectorAll('.desktop-shortcuts .shortcut-art'),
    icon=>icon.getBoundingClientRect()).filter(r=>r.width&&r.bottom>0&&r.top<base);
  let nearest:DOMRect|undefined;
  let best=Infinity;
  for(const r of icons){
    const dx=Math.max(0,r.left-pointer.x,pointer.x-r.right);
    const dy=Math.max(0,r.top-pointer.y,pointer.y-r.bottom);
    if(dx>r.width*.75||dy>r.height*.86)continue;
    const distance=dx*dx+dy*dy;
    if(distance<best){nearest=r;best=distance}
  }
  if(!nearest){
    // Empty space has no footholds. Only the actual screen edges can be climbed.
    const facing=pointer.x<32?-1:pointer.x>width-32?1:0;
    if(!facing)return null;
    return {facing,x:facing===1?width-reach:reach,base,y:Math.min(base,Math.max(top,pointer.y+70*scale))};
  }
  const target=nearest;
  const facing=target.right+100*scale<width?-1:1;
  const x=facing<0?target.right+reach-4*scale:target.left-reach+4*scale;
  // Use the live positions so a dragged launcher moves its foothold too.
  const rowY=(r:DOMRect)=>Math.min(base,Math.max(top,r.top+r.height/2+84*scale));
  let start=rowY(target);
  for(const r of icons){
    if(Math.abs(r.left-target.left)<target.width*.35)start=Math.max(start,rowY(r));
  }
  return {x,y:rowY(target),base:start,facing};
}
