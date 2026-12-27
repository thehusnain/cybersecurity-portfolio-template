import {branchWidth,forkX,treeShape} from './tree-geometry';

type Context=CanvasRenderingContext2D;
let leaf:Path2D,half:Path2D,veins:Path2D;

export function paintLeaf(c:Context,hue:number,light:number){
  // Canvas paths exist only after the client mounts.
  leaf??=new Path2D('M0 0 C4 -6 10 -9 23 -4 C16 2 9 7 0 0');
  half??=new Path2D('M0 0 Q9 -3 23 -4 C16 2 9 7 0 0');
  veins??=new Path2D('M-2 1 Q8 -3 20 -4 M5 -1 L9 -5 M9 -2 L14 -6 M6 -1 L11 2 M11 -3 L16 0');
  const grad=c.createLinearGradient(0,0,22,-4);
  grad.addColorStop(0,`hsl(${hue+12} 40% ${light-13}%)`);
  grad.addColorStop(.65,`hsl(${hue} 44% ${light}%)`);
  grad.addColorStop(1,`hsl(${hue-12} 54% ${light+10}%)`);
  c.fillStyle=grad;c.fill(leaf);
  c.fillStyle='#102e2960';c.fill(half);
  c.lineWidth=.5;c.strokeStyle='#f7ed9d85';c.stroke(veins);
}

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
}

// Crop at the centre of the full tree. Leave the middle band at
// natural scale so the paws and Pip always meet the same patch of bark.
const {halfWidth,crown,above,below}=treeShape;
export function paintTree(trunk:HTMLCanvasElement,branch:HTMLCanvasElement,ledge:HTMLElement,tree:HTMLImageElement){
  if(!tree.naturalWidth||!trunk.clientHeight||!ledge.offsetWidth)return false;
  const wood=trunk.getContext('2d'),bough=branch.getContext('2d');
  if(!wood||!bough)return false;
  const dpr=Math.min(devicePixelRatio,2);
  const unit=dpr*ledge.getBoundingClientRect().width/branchWidth;
  const top=Math.round(ledge.offsetTop*dpr);
  const visible=tree.naturalWidth/2,source=visible/halfWidth;
  for(const canvas of [trunk,branch]){
    canvas.width=Math.round(canvas.clientWidth*dpr);
    canvas.height=Math.round(canvas.clientHeight*dpr);
  }
  const w=Math.round(halfWidth*unit),left=trunk.width-w;
  const high=top-Math.round(above*unit),low=top+Math.round(below*unit);
  const from=(crown-above)*source,to=(crown+below)*source;
  wood.imageSmoothingQuality='high';
  wood.drawImage(tree,0,0,visible,from,left,0,w,high);
  wood.drawImage(tree,0,from,visible,to-from,left,high,w,low-high);
  if(trunk.height>low){
    wood.drawImage(tree,0,to,visible,tree.naturalHeight-to,left,low,w,trunk.height-low);
  }
  // Follow the gap between the low, flexible bough and the crown. Each
  // slice starts in empty sky, so the upper flowers never split in a gust.
  let start=0;
  for(const [x,y] of [[-230,-above],[-185,-65],[forkX,-33]]){
    const end=trunk.width+Math.round(x*unit);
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
