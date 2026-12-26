import {branchWidth,trunkEdge} from './tree-geometry';

type Context=CanvasRenderingContext2D;
const {sin,cos,PI}=Math;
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

function layer(el:HTMLCanvasElement,w:number,h:number,u:number,y:number){
  const c=el.getContext('2d');
  if(!c)return;
  const dpr=Math.min(devicePixelRatio,2);
  el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
  c.setTransform(u*dpr,0,0,u*dpr,w*dpr,y*dpr);
  c.lineCap='round';
  return c;
}

// Cache the detailed trunk and the load-bearing branch separately. Neither
// texture needs repainting when the canopy sways or the branch gives way.
export function paintTree(trunk:HTMLCanvasElement,branch:HTMLCanvasElement,ledge:HTMLElement,texture:HTMLImageElement){
  const w=trunk.clientWidth,h=trunk.clientHeight,top=ledge.offsetTop;
  const u=ledge.offsetWidth/branchWidth;
  if(!w||!h||!u)return;
  const base=(h-top)/u,sky=-top/u;
  const wood=layer(trunk,w,h,u,top);
  const bough=layer(branch,w,branch.clientHeight,u,top);
  if(!wood||!bough)return;
  let seed=762;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  function stroke(c:Context,d:string,width:number,col:string){
    c.strokeStyle=col;c.lineWidth=width;c.stroke(new Path2D(d));
  }
  function twig(c:Context,x:number,y:number,angle:number,len:number,depth:number,shade=0){
    const ex=x+cos(angle)*len,ey=y+sin(angle)*len;
    const curve=(rand()-.5)*len*.42;
    const d=`M${x} ${y} q${(ex-x)/2+curve} ${(ey-y)/2-curve} ${ex-x} ${ey-y}`;
    stroke(c,d,.8+depth**2*.44,'#513b2f');
    if(depth){
      stroke(c,d,.4+depth**2*.2,'#9e784e');
      for(const side of [-1,1]){
        twig(c,ex,ey,angle+side*(.33+rand()*.53),len*(.55+rand()*.23),depth-1,shade);
      }
    }
    if(depth>=2)return;
    for(let i=0;i<(depth?6:10);i++){
      const k=.12+.87*i/(depth?5:9);
      const size=.26+rand()*.55;
      c.save();
      c.translate(x+(ex-x)*k,y+(ey-y)*k);
      c.rotate(angle+(i%2?1:-1)*(.39+rand()*.96));
      c.scale(size,size*(.72+rand()*.56));
      paintLeaf(c,71+rand()*32,24+rand()*29+shade);
      c.restore();
    }
  }

  // Keep the photograph's relief in the same curved space as the paws.
  // Tilt each narrow band to follow the trunk. The uneven silhouette
  // and shafts of light break up the edges without obscuring footholds.
  function edge(y:number){
    return y>=0?trunkEdge(y/base):-26-56*Math.exp(y/37)+4*sin(y*.05);
  }
  const outside=new Path2D();
  outside.moveTo(8,sky);
  for(let y=sky;y<base+2;y+=1)outside.lineTo(edge(y)+rand()*2-1,y);
  outside.lineTo(8,base+2);outside.closePath();
  wood.save();wood.clip(outside);
  wood.fillStyle='#624e39';wood.fill(outside);
  if(texture.naturalWidth){
    const rows=texture.naturalHeight;
    const size=Math.min(530,(base-sky)*.76);
    const pattern=wood.createPattern(texture,'repeat');
    if(pattern){
      wood.fillStyle=pattern;
      const step=6;
      for(let y=sky;y<base;y+=step){
        const left=edge(y);
        const tilt=(edge(y+step)-left)/step;
        wood.save();
        wood.translate(left,y);
        wood.transform(1,0,tilt*.48,1,0,0);
        wood.translate(-size*.41,sky-y);
        wood.scale(size/rows,size/rows);
        wood.fillRect(0,(y-sky)*rows/size,rows,(step+1)*rows/size);
        wood.restore();
      }
    }
  }
  for(let y=sky;y<=base;y++){
    const x=edge(y),light=wood.createLinearGradient(x,0,9,0);
    light.addColorStop(0,'#2418127d');light.addColorStop(.18,'#ffdd9336');
    light.addColorStop(.5,'#67432a20');light.addColorStop(1,'#140f10ac');
    wood.fillStyle=light;wood.fillRect(x-2,y,11-x,1);
  }
  const shade=wood.createLinearGradient(0,-120,0,base);
  shade.addColorStop(0,'#18190871');shade.addColorStop(120/(base+120),'#141107ae');
  shade.addColorStop(.48,'#5c34081a');shade.addColorStop(.77,'#b4a1490c');shade.addColorStop(1,'#1b190e87');
  wood.fillStyle=shade;wood.fill(outside);
  wood.restore();

  // A separate seed keeps the canopy stable as the trunk gains or loses
  // rows on resize. Keep the low leaves clear of Pip on short screens.
  seed=1836592173;
  const crown=Math.min(sky,-144);
  // Grow the upper fork behind the trunk. Its twigs disappear into
  // foliage above the perch, leaving the head and the guide clear.
  wood.save();
  wood.globalCompositeOperation='destination-over';
  twig(wood,-10,-66,-2.34,68,3,-8);
  twig(wood,-12,-80,-2.99,78,3,-5);
  twig(wood,-18,-108,-3.11,64,3,1);
  wood.restore();
  for(let i=0;i<6;i++){
    twig(wood,-16-i*35,crown-28,1.1+rand()*.93,22+rand()*18,2,i%2?-9:0);
  }
  twig(wood,-36,crown-12,1.73,34,2,-4);
  twig(wood,-157,crown-2,2.13,36,2,3);

  const limb=new Path2D('M-17 -40 C-55 -5 -64 -2 -96 0 Q-131 2 -174 -3 L-215 -17 L-191 -3 Q-176 9 -146 13 C-94 21 -65 17 -45 83 L-18 38Z');
  bough.save();bough.clip(limb);
  bough.fillStyle='#60442e';bough.fill(limb);
  if(texture.naturalWidth){
    bough.save();
    bough.translate(-228,13);
    bough.rotate(PI*.53);
    bough.drawImage(texture,-124,-248,285,285);
    bough.restore();
  }
  const bark=bough.createLinearGradient(0,-7,0,34);
  bark.addColorStop(0,'#ecde922e');bark.addColorStop(.23,'#b678372e');
  bark.addColorStop(.56,'#26160da8');bark.addColorStop(1,'#271d12b0');
  bough.fillStyle=bark;bough.fill(limb);
  bough.globalCompositeOperation='destination-out';
  // Only blend where there is solid wood underneath, even at full flex.
  const fade=bough.createLinearGradient(-53,0,-24,0);
  fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
  bough.fillStyle=fade;bough.fill(limb);
  const join=bough.createLinearGradient(0,-25,0,5);
  join.addColorStop(0,'black');join.addColorStop(1,'transparent');
  bough.fillStyle=join;bough.fillRect(-72,-44,72,50);
  bough.restore();
  // Moss collects in patches around the fork.
  for(let i=0;i<620;i++){
    const x=-191+rand()*101;
    const y=rand()*6-1+sin(x*.21)-5*((x+115)/80)**2;
    bough.fillStyle=`hsla(${61+rand()*27},38%,${16+rand()*31}%,.73)`;
    bough.beginPath();bough.arc(x,y,rand()*1.4+.18,0,PI*2);bough.fill();
  }
  twig(bough,-168,1,-2.8,32,2,-10);
  twig(bough,-181,-5,-1.97,33,2,-8);
  twig(bough,-183,0,-2.58,27,2,5);
  twig(bough,-164,5,3.18,18,2);
}
