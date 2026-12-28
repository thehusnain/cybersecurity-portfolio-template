import {forkX,treeShape} from './tree-geometry';

type Context=CanvasRenderingContext2D;
export function paintPetal(c:Context){
  c.beginPath();
  c.moveTo(4,-2);
  c.bezierCurveTo(10,-10,22,-10,18,-4);
  c.bezierCurveTo(23,0,15,5,4,-2);
  const pink=c.createLinearGradient(4,-2,19,-4);
  pink.addColorStop(0,'#be315c');
  pink.addColorStop(.64,'#ff92b3');
  pink.addColorStop(1,'#ffe3e7');
  c.fillStyle=pink;c.fill();
  c.beginPath();
  c.moveTo(4,-2);c.quadraticCurveTo(11,-6,17,-5);
  c.quadraticCurveTo(13,-4,4,-2);
  c.fillStyle='#ffedf166';c.fill();
}

// Crop at the centre of the full tree. Leave the middle band at
// natural scale so the paws and Pip always meet the same patch of bark.
const {halfWidth,crown,depth,above,below}=treeShape;
export function paintTree(trunk:HTMLCanvasElement,branch:HTMLCanvasElement,scale:number,forkY:number,tree:HTMLImageElement){
  if(!tree.naturalWidth||!trunk.clientHeight||!scale)return false;
  const wood=trunk.getContext('2d'),bough=branch.getContext('2d');
  if(!wood||!bough)return false;
  const dpr=Math.min(devicePixelRatio,2);
  const unit=dpr*scale;
  // Preserve the crown's proportions and stretch only the low, bare trunk.
  const top=Math.round(forkY*dpr);
  const sky=top-Math.round(crown*unit);
  // Vertical landmarks belong to the trunk. The width of the crown can
  // change independently without shifting the branch relative to the birds.
  const source=tree.naturalHeight/(crown+depth);
  const visible=halfWidth*source,origin=tree.naturalWidth/2-visible;
  for(const canvas of [trunk,branch]){
    canvas.width=Math.round(canvas.clientWidth*dpr);
    canvas.height=Math.round(canvas.clientHeight*dpr);
  }
  const axis=trunk.width;
  const w=Math.round(halfWidth*unit),left=axis-w;
  const high=top-Math.round(above*unit),low=top+Math.round(below*unit);
  const from=(crown-above)*source,to=(crown+below)*source;
  wood.imageSmoothingQuality='high';
  wood.drawImage(tree,origin,0,visible,from,left,sky,w,high-sky);
  wood.drawImage(tree,origin,from,visible,to-from,left,high,w,low-high);
  if(trunk.height>low){
    wood.drawImage(tree,origin,to,visible,tree.naturalHeight-to,left,low,w,trunk.height-low);
  }
  // Follow the gap between the low, flexible bough and the crown. Each
  // slice starts in empty sky, so the upper flowers never split in a gust.
  let start=0;
  for(const [x,y] of [[-265,-above],[-212,-65],[forkX,-33]]){
    const end=axis+Math.round(x*unit);
    const sy=top+Math.round(y*unit);
    const w=end-start,h=low-sy;
    // Overlap the pivot by a device pixel to avoid a hairline while swaying.
    const span=x===forkX?w+1:w;
    bough.drawImage(trunk,start,sy,span,h,start,sy,span,h);
    wood.clearRect(start,sy,w,h);
    start=end;
  }
  return true;
}
