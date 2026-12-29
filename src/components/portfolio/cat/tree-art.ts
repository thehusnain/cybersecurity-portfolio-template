import {forkX,treeShape} from './tree-geometry';

type Context=CanvasRenderingContext2D;
// Both windblown and paw-batted petals use this same centered sprite.
export function createPetal(){
  const el=document.createElement('canvas');
  el.width=60;el.height=40;
  const c=el.getContext('2d');
  if(c){
    c.setTransform(2,0,0,2,6,24);
    paintPetal(c);
  }
  return el;
}

function paintPetal(c:Context){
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
export function paintTree(trunk:HTMLCanvasElement,branch:HTMLCanvasElement,scale:number,forkY:number,tree:HTMLImageElement,compact:boolean){
  if(!tree.naturalWidth||!trunk.clientHeight||!scale)return false;
  const dpr=Math.min(devicePixelRatio,2);
  const unit=dpr*scale;
  const source=tree.naturalHeight/(crown+depth);
  if(compact){
    // The tree and flexible perch are native image layers on mobile. A
    // small optional canvas adds the flared base and petals at ground level.
    branch.width=branch.height=1;
    trunk.width=Math.round(trunk.clientWidth*dpr);
    trunk.height=Math.round(trunk.clientHeight*dpr);
    const wood=trunk.getContext('2d');
    const ground=trunk.height-Math.round(7*dpr);
    const stem=trunk.parentElement!.clientHeight-7-forkY-below*scale;
    if(wood&&stem>0&&ground>0){
      const rows=(depth-below)*source*ground/(stem*dpr);
      const width=Math.round(72*unit);
      wood.drawImage(tree,tree.naturalWidth/2-72*source,tree.naturalHeight-rows,72*source,rows,
        trunk.width-width,0,width,ground);
      finishBase(wood,trunk.width,ground,unit);
    }
    return true;
  }
  const wood=trunk.getContext('2d'),bough=branch.getContext('2d');
  if(!wood||!bough)return false;
  // Preserve the crown's proportions and stretch only the low, bare trunk.
  const top=Math.round(forkY*dpr);
  const sky=top-Math.round(crown*unit);
  // Vertical landmarks belong to the trunk. The width of the crown can
  // change independently without shifting the branch relative to the birds.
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
  const ground=trunk.height;
  if(ground>low){
    wood.drawImage(tree,origin,to,visible,tree.naturalHeight-to,left,low,w,ground-low);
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

// The mobile trunk ends on Tommy's walking surface above the dock. Broaden
// just the last few rows of bark so the grain continues down to the ground.
function finishBase(c:Context,right:number,ground:number,unit:number){
  const rows=Math.round(46*unit);
  const width=Math.round(72*unit);
  for(let i=0;i<rows;i++){
    const y=ground-rows+i;
    const span=width+Math.round(33*unit*((i+1)/rows)**3);
    c.drawImage(c.canvas,right-width,y,width,1,right-span,y,span,1);
  }
  c.save();
  c.setTransform(unit,0,0,unit,right,ground);
  c.globalCompositeOperation='destination-over';
  c.scale(1,.09);
  const shade=c.createRadialGradient(-42,0,4,-42,0,84);
  shade.addColorStop(0,'#33223670');
  shade.addColorStop(1,'#33223600');
  c.fillStyle=shade;
  c.fillRect(-126,-84,126,168);
  c.restore();
  for(const [x,y,angle] of [[-117,2,.16],[-87,0,-.38],[-73,0,.32],[-38,4,-.15],[-19,0,-.26]]){
    c.save();
    c.translate(right+x*unit,ground+y*unit);
    c.rotate(angle);
    c.scale(unit,.65*unit);
    paintPetal(c);
    c.restore();
  }
}
