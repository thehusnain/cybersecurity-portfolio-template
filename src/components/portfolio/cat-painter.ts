import {drawStride,landingPose,stridePose,type Gait} from './cat-gait';

// Coordinates are in the kitten's local space, with the floor at y = 0.
export type CatPose={
  time:number; stride:number; gait:Gait; tailLift:number; facing:number; gazeX:number; gazeY:number;
  stance:number; reach:number; brace:number;
  walk:number; climb:number; air:number; hang:number; sleep:number; pet:number;
  squash:number; swing:number; blink:number; wave:number; dizzy:number;
};

const tau=2*Math.PI;
const {cos,sin}=Math;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
type Paint=string|CanvasGradient;

export function catPainter(canvas:HTMLCanvasElement){
  canvas.width=560;
  canvas.height=480;
  const surface=canvas.getContext('2d')!;
  let c=surface;
  function oval(x:number,y:number,w:number,h:number,fill:Paint,angle=0){
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill();
  }
  function shape(d:string,fill:Paint){c.fillStyle=fill;c.fill(new Path2D(d))}
  function stroke(d:string,width:number,color:Paint){
    c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.stroke(new Path2D(d));
  }
  function shade(x:number,y:number,size:number,...colors:string[]){
    const g=c.createRadialGradient(x,y,0,x,y,size);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));return g;
  }
  const cream='#fffaf2';
  const silver='#82889a';
  const stripe='#303445';
  // Cache the fine guard hairs and tabby markings. Only the joints and expression
  // need redrawing as the kitten moves. A fixed seed keeps the fur from flickering.
  function coat(draw:()=>void,rx:number,ry:number,feather=false){
    const layer=document.createElement('canvas');
    layer.width=layer.height=240;
    c=layer.getContext('2d')!;
    c.setTransform(2,0,0,2,120,120);
    draw();
    let seed=67;
    function random(){seed=seed*16807%2147483647;return seed/2147483647}
    const pixels=c.getImageData(0,0,240,240).data;
    for(let i=0;i<7600;i++){
      const x=(random()*2-1)*rx,y=(random()*2-1)*ry;
      const idx=(Math.floor((y+60)*2)*240+Math.floor((x+60)*2))*4;
      if(pixels[idx+3]<200)continue;
      const light=random()*78-39;
      c.strokeStyle='rgb('+(pixels[idx]+light)+' '+(pixels[idx+1]+light)+' '+(pixels[idx+2]+light)+' / .54)';
      c.lineWidth=.3+.58*random();
      const dir=Math.atan2(y+ry*.38,x)+random()*.42-.21;
      const length=1+random()*3;
      c.beginPath();c.moveTo(x,y);c.lineTo(x+cos(dir)*length,y+sin(dir)*length);c.stroke();
    }
    if(feather){
      c.scale(rx,ry);
      c.globalCompositeOperation='destination-in';
      c.fillStyle=shade(0,0,1,'#fff','#fff','#fffe','#fff0');
      c.fillRect(-2,-2,4,4);
    }
    c=surface;
    return (x:number,y:number,w:number,h:number,rotation=0)=>{
      c.save();c.translate(x,y);c.rotate(rotation);c.scale(w/rx,h/ry);
      c.drawImage(layer,-60,-60,120,120);c.restore();
    };
  }
  function headCoat(turned:boolean){
    return coat(()=>{
      oval(0,0,34,30,shade(-6,-13,47,'#c8cbd2','#888e9f','#3b4155'));
      oval(0,9,36,21,shade(0,5,38,'#f7f6f1','#aab0bd','#656c7d'));
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        if(turned){
          // Carry the blaze and forehead stripes around the brow with the nose.
          if(side===1){
            shape('M-5 -29Q2 -29 4 -30L6 -17ZM8 -29L14 -10L16 -27ZM18 -26L20 -15L24 -21Z',stripe);
            shape('M13 -10Q15 5 34 12Q31 27 12 29Q-7 31 -21 20Q6 13 13 -10',cream);
          }else{
            shape('M34 -6Q24 -5 13 2L34 0M35 3L17 10L35 8M34 12L17 15L30 17',stripe);
          }
        }else{
          shape('M2 -30 Q2 -18 5 -10 Q6 -22 10 -28 M13 -27 L12 -16 L20 -24 M34 -5 Q29 -4 21 1 L34 0 M35 3 L23 8 L35 8 M34 12 L22 13 L30 17',stripe);
          shape('M0 -10 Q6 0 7 6 Q18 16 30 18 Q21 31 0 30Z',cream);
        }
        c.restore();
      }
    },36,30);
  }
  const head=headCoat(false),turnedHead=headCoat(true);
  const body=coat(()=>{
    oval(0,0,38,30,shade(-12,-18,55,'#a1a8b6','#6b748b','#2e3445'));
    c.beginPath();c.ellipse(0,0,38,30,0,0,tau);c.clip();
    for(let i=-2;i<=2;i++){
      const x=i*11;
      shape('M'+(x-4)+' '+(-30+Math.abs(i)*3)+' q3 0 9 0 q-7 10 -4 21 q-6 -8 -5 -21',stripe);
    }
    oval(12,20,17,8,'#c3c8d0');
  },38,30);
  const bib=coat(()=>oval(0,0,24,30,shade(-8,-13,46,'#fffdf5',cream,'#a3a6b2')),24,30);
  const ear=coat(()=>{
    shape('M-14 14 Q-18 -7 -12 -19 Q-8 -24 14 6 L14 15Z',shade(-8,-7,28,'#abaeb4',silver,'#343649'));
    shape('M-10 10 Q-13 -2 -10 -14 Q-5 -14 8 8Z',shade(-6,-6,17,'#ffc3ad','#d77d6a','#8d433c'));
    for(let i=0;i<7;i++)stroke('M-12 '+i+' l'+(4+i)+' '+(3+i),.85,'#f6ede8');
  },16,21);
  // Feathered patches share their edges with the moving leg silhouette.
  const flank=coat(()=>{
    oval(0,0,32,32,shade(-8,-13,46,'#adbbcb','#798396','#444d62'));
    shape('M-32 -11Q-14 -3 0 -6Q-10 1 -32 -3M-30 1Q-19 7 -7 6Q-14 13 -28 8',stripe);
  },32,32,true);
  const legFur=coat(()=>{
    oval(0,0,15,30,shade(3,-16,46,'#9ba5b9','#838ba0','#4d566a'));
    shape('M-15 -8Q-4 -2 8 -4Q0 0 -14 -2M-14 2Q-8 5 4 5Q-5 9 -12 7','#353e548f');
  },15,30,true);
  function eyes(side:number,pose:CatPose,turn:number,travel:number){
    const shut=Math.max(pose.blink,pose.sleep,pose.pet*.92);
    c.save();c.translate(14*side,-1);c.rotate(-side*.11);
    const scale=1-Math.max(0,side*turn)*(.43-.19*travel);
    c.scale(scale*.93,.87);
    if(shut>.89){
      stroke('M-9 0 Q0 5 9 -1',2.1,'#242432');
    }else{
      c.scale(1,1-shut);
      oval(0,-.6,9,9.2,'#38384a');
      oval(0,0,8.8,8.7,'#1d1c1b');
      oval(0,.5,7.8,7.8,shade(0,6,12,'#fcdf8d','#90b99a','#425d48'));
      const dx=mix(pose.gazeX*1.8,1.55,travel*.84);
      const dy=mix(pose.gazeY*1.55,-.35-1.45*pose.climb,travel*.85);
      oval(dx,dy,5.1+pose.dizzy,6.6,'#12171c');
      oval(-2.7,-3.5,2.2,2.3,'#fffffa');oval(3,2,1,1,'#ffffffc7');
    }
    c.restore();
  }
  function face(p:CatPose,turn:number){
    const travel=Math.max(p.walk,p.air,p.climb);
    const twitch=Math.pow(Math.max(0,cos(p.time*2.4)),32);
    for(const side of [-1,1]){
      c.save();c.scale(-side,1);
      ear(-22+turn*side*(3-6*travel),-21+p.pet*4,15-travel*(side+1),21-travel,-.17-.13*travel+.24*twitch*side-.36*p.dizzy);
      c.restore();
    }
    if(travel<.99)head(0,0,35,29);
    if(travel>.01){
      c.save();c.globalAlpha=travel;turnedHead(0,0,35,29);c.restore();
    }
    c.save();c.translate(13*turn,0);c.scale(1-Math.abs(turn)*(.22-.07*travel),1);
    for(const side of [-1,1]){
      eyes(side,p,turn,travel);
      oval(7*side+turn*4,13,10,8,shade(5*side,9,14,'#fffef6','#fff9ee','#d8c9c2'));
    }
    c.translate(turn*5,0);
    if(p.dizzy>.5||p.reach>.5)oval(0,18,3.4,3.8,'#6d3330');
    stroke('M0 12V15Q-3 19 -7 16M0 15Q3 19 7 16',1.18,'#714332');
    shape('M-5 9 Q0 7 5 9 Q4 12 0 13.5 Q-4 12-5 9',shade(-1,8,6,'#ffb49e','#aa5147','#562b22'));
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      for(let i=0;i<3;i++){
        oval(9+i%2*3,11+i*2,.65,.65,'#916249');
        stroke('M14 '+(11+i*2)+' Q29 '+(7+i*4)+' 43 '+(10+i*7),.76,'#fff8e6e8');
      }
      c.restore();
    }
    c.restore();
  }
  function paw(x:number,y:number,far=false){
    c.save();c.translate(x,y);
    shape('M-7 -4Q-3 -10 3 -5Q11 -4 8 3C6 6 0 6 -4 5Q-9 5 -7 -4Z',
      shade(0,-4,12,far?'#dedde0':'#fffef9',far?'#b3b4bc':cream,'#868791'));
    stroke('M1 5Q2 3 1 2M4 5Q5 3 4 2',.75,'#807c8580');
    c.restore();
  }
  function tail(p:CatPose,x:number,y:number){
    // A centerline of constant-length segments keeps the tail attached and
    // lets the tip trail the hips. Its curvature changes with the gait.
    const motion=Math.max(p.walk,p.air,p.climb,p.hang,p.stance);
    const points:{x:number;y:number;nx:number;ny:number;r:number}[]=[];
    const phase=p.stride*tau;
    for(let i=0;i<=28;i++){
      const k=i/28;
      const lag=p.time*2.15-3.1*k;
      const trail=phase-3*k;
      const rest=-.94+1.28*k+.54*k*sin(lag);
      const walk=.12+1.49*k+.46*sin(4*k)+(.13+.58*k*k)*sin(lag)+.08*sin(trail);
      const trailing=.12+.22*sin(trail)+.43*sin(5*k-1.4)+.61*k*k*sin(lag);
      const travel=mix(trailing,walk,Math.max(p.tailLift,p.reach*.9));
      const bend=mix(travel,.06+.42*sin(5*k-.7)+.41*k*sin(lag),p.climb);
      const drift=mix(bend,-.5+1.8*k*k+.24*sin(lag)+.2*p.swing,p.hang);
      const angle=Math.PI+mix(rest,drift,motion);
      const r=7.8-3.6*k;
      if(i){
        const length=2.74-.44*p.climb-.57*p.hang;
        x+=length*cos(angle);
        y=Math.min(-r,y+length*sin(angle));
      }
      points.push({x,y,nx:-sin(angle),ny:cos(angle),r});
    }
    // Draw the silver coat as one tapered ribbon with a shaded underside.
    // Crosswise marks follow the local normal rather than the screen axes.
    const trace=(offset:number,first:number,last:number)=>{
      const sign=first<last?1:-1;
      for(let i=first;i!==last+sign;i+=sign){
        const q=points[i];
        c.lineTo(q.x+q.nx*q.r*offset,q.y+q.ny*q.r*offset);
      }
    };
    function ribbon(low:number,high:number,from:number,to:number,color:string){
      c.beginPath();trace(low,from,to);trace(high,to,from);c.closePath();c.fillStyle=color;c.fill();
    }
    ribbon(-1,1,0,28,'#535b70');
    ribbon(-.6,.97,0,28,'#788398');
    ribbon(.05,.85,0,28,'#929cad');
    for(const i of [3,10,16,22]){
      const a=points[i],b=points[i+3];
      c.fillStyle='#2f374c9c';c.beginPath();
      c.moveTo(a.x-a.nx*a.r,a.y-a.ny*a.r);
      c.quadraticCurveTo(a.x-3,a.y,a.x+a.nx*a.r,a.y+a.ny*a.r);
      trace(1,i+1,i+3);
      c.quadraticCurveTo(b.x-1,b.y,b.x-b.nx*b.r,b.y-b.ny*b.r);
      trace(-1,i+2,i);c.fill();
    }
    const tip=points[28];
    ribbon(-1,1,25,28,'#454e62');
    oval(tip.x,tip.y,tip.r,tip.r,shade(tip.x,tip.y-2,7,'#687186','#303742'));
    for(let i=1;i<28;i++){
      const q=points[i];
      c.strokeStyle=i>24?'#8993aa77':'#d8dde665';c.lineWidth=.6;c.beginPath();
      for(let j=0;j<9;j++){
        const d=sin(i*45+j*7)*q.r;
        c.moveTo(q.x+q.nx*d,q.y+q.ny*d);
        c.lineTo(q.x+q.nx*d*1.19+q.ny*4,q.y+q.ny*d*1.19-q.nx*4);
      }
      c.stroke();
    }
  }
  const haunch=coat(()=>{
    oval(0,0,23,23,shade(-5,-11,35,'#bbc0cb','#777f91','#363c4b'));
    shape('M-23 -3Q-17 0 -5 -3Q-12 -7 -21 -8M-22 3Q-17 8 -8 7L-20 10Z',stripe);
  },23,23);
  // Let the resting tail wrap from behind the haunch around the hind
  // paws. The tip stays low and only twitches slightly with each breath.
  function curl(breath:number,sleep:number){
    const tip=-6+sleep*9;
    const d='M-39 -20 C-57 -5 -41 -6 -24 -6 Q-15 -6 '+tip+' '+(-7+breath*1.1);
    const fur=c.createLinearGradient(0,-16,0,0);
    fur.addColorStop(0,'#717c91');fur.addColorStop(.46,'#929cae');fur.addColorStop(1,'#444a60');
    stroke(d,12,fur);
    c.save();c.lineCap='butt';c.setLineDash([5,8]);c.lineWidth=11;c.strokeStyle='#30364a80';c.stroke(new Path2D(d));c.restore();
    flank(-36,-18,15,13,.4);
    for(let i=0;i<56;i++){
      const x=-42+i*.68,y=-6+5*sin(i*5);
      stroke('M'+x+' '+y+'l4 '+sin(i*3),.68,i%3?'#b6bed15e':'#48506896');
    }
    const end=c.createLinearGradient(tip-12,0,tip+6,0);
    end.addColorStop(0,'#5a627900');end.addColorStop(1,'#424a60');
    oval(tip-4,-7+breath*1.1,10,5.5,end);
  }

  // When picked up, the weight hangs from the shoulders. Keep the head by
  // the pointer and let the hips, feet and tail lag behind the hand.
  const belly=coat(()=>{
    oval(0,0,24,33,shade(-6,-5,38,'#c9cfd7','#838ba1','#404b62'));
    oval(0,3,16,27,shade(-4,-1,28,'#fffef8','#f5f2ea','#c9c6c3'));
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      shape('M23 -4L15 -1L24 2M23 6L15 9L22 11M21 14L14 16L19 19',stripe);
      c.restore();
    }
  },25,34);
  function carried(p:CatPose){
    const sway=p.swing*.32+.035*sin(p.time*3.1);
    c.save();
    c.translate(0,-80);c.rotate(sway);c.translate(0,80);
    tail(p,-8,-25);
    for(const side of [-1,1]){
      c.save();c.translate(side*12,-27);c.rotate(-side*.18+.08*sin(p.time*4+side));
      legFur(0,10,10,16);
      paw(0,22);c.restore();
    }
    belly(0,-41,23,31);
    for(const side of [-1,1]){
      c.save();c.translate(side*17,-59);c.rotate(side*.33+.07*sin(p.time*3+side));
      oval(0,9,8,14,shade(1,4,17,'#bfc6d2','#818ca0','#454f66'));
      legFur(0,8,10,16);
      paw(0,20);c.restore();
    }
    c.restore();
    c.save();c.translate(0,-85);c.rotate(-sway*.23);c.scale(.75,.75);
    stroke('M-22 22 Q1 35 22 22',6,'#137073');
    oval(0,32,5.5,5.5,shade(-2,29,8,'#fffdc2','#efb237','#91541a'));
    face(p,0);
    c.restore();
  }

  return (p:CatPose)=>{
    const moving=Math.max(p.walk,p.air,p.climb,p.stance);
    const phase=p.stride*tau,breath=sin(p.time*2.65);
    const sleep=p.sleep;
    c.setTransform(2,0,0,2,280,348);
    c.clearRect(-140,-174,280,240);
    c.save();c.scale(p.facing,1);
    if(p.hang){carried(p);c.restore();return}
    c.translate(0,-43);
    c.rotate(p.swing*.32-p.climb*Math.PI/2+p.reach*.14);
    c.translate(0,43);
    c.scale(1+p.squash*.5,1-p.squash);
    // Three-quarter seated profile. Keep a longer spine and a clear space
    // between the folded hindquarters and the two weight-bearing front legs.
    const idle=1-Math.max(moving,sleep);
    const hipX=-25+6*sleep,hipY=-26-19*moving+breath*.65;
    const lift=(1-cos(phase*2))*3*p.walk;
    const shoulderX=14+16*moving+5*sleep;
    const shoulderY=-64+15*moving+38*sleep-lift+breath;
    const torsoX=(hipX+shoulderX)/2,torsoY=(hipY+shoulderY)/2;
    function foreleg(far:boolean){
      const side=far?1:-1;
      const jointX=shoulderX+side*7;
      const jointY=shoulderY;
      const wave=far?p.wave:0;
      const x=jointX+side*2.6+wave*19+4+sleep*5;
      const y=-6-(far?3:0)-wave*(32+4*sin(p.time*17));
      const bend=mix(jointX,x,.45)-4;
      const mid=mix(jointY,y,.52);
      const width=10;
      // One continuous tapered contour from the shoulder through the wrist.
      // Fade it into the chest so no circular cap sits over the fur.
      const skin=new Path2D();
      skin.moveTo(jointX-width,jointY);
      skin.bezierCurveTo(jointX-width-2,mid,bend-7,mid,x-7,y);
      skin.quadraticCurveTo(x,y+4,x+4,y-2);
      skin.bezierCurveTo(x,mid+8,bend+10,mid+2,jointX+width,jointY);
      skin.quadraticCurveTo(jointX,jointY-10,jointX-width,jointY);
      skin.closePath();
      c.save();c.clip(skin);
      const coat=c.createLinearGradient(0,jointY-6,0,y);
      coat.addColorStop(0,far?'#414859':'#7d869900');
      coat.addColorStop(.33,far?'#515869':'#8c95a8cb');
      coat.addColorStop(.71,far?'#676e7e':'#687287');
      coat.addColorStop(.88,far?'#c2c3ca':'#f3eee6');
      coat.addColorStop(1,far?'#ceccd0':cream);
      c.fillStyle=coat;c.fillRect(-90,-106,190,154);
      c.globalAlpha=far ? .53 : 1;
      legFur(bend,mid-4,14,Math.max(12,(y-jointY)*.55),Math.atan2(jointX-x,y-jointY));
      c.restore();
      if(!far&&idle>.7)legFur(jointX-2,jointY+12,16,23,-.12);
      paw(x,y,far);
    }
    let headX:number,headY:number;
    if(moving>.14){
      const stride=p.stance>0?landingPose(p.stance,p.reach,p.brace):
        stridePose(p.gait,p.stride,p.air*(1-p.climb),moving);
      tail(p,stride.hip-12,stride.rump+3-8*p.walk);
      const {hip,shoulder,rump,chest}=stride;
      drawStride(c,stride,(far,hind,front)=>{
        if(!far){
          body((hip+shoulder)/2,(rump+chest)/2,54,27,Math.atan2(chest-rump,shoulder-hip));
          flank(hip,rump+2,24,26,-.28);
          legFur(shoulder-3,chest+10,16,26,-.2);
        }
        c.globalAlpha=far ? .54 : 1;
        for(const [foot,origin] of [[hind,hip],[front,shoulder]] as const){
          legFur((foot.x+origin)/2-4,foot.y-16,13,24,Math.atan2(origin-foot.x,30));
        }
        c.globalAlpha=1;
      });
      // The chest stays in front of the far leg when the nearer paw swings back.
      bib(shoulder+10,chest-2,11,17,.25);
      headX=shoulder+6+7*moving+5*p.climb;
      headY=chest-25+5*moving+6*p.climb-4*p.walk-5*p.stance+8*p.brace;
    }else{
      foreleg(true);
      body(torsoX-5*sleep,torsoY,46,21+3*sleep+breath*.75,Math.atan2(shoulderY-hipY,shoulderX-hipX));
      bib(shoulderX,shoulderY+6-sleep*5,17,22-sleep*8);
      haunch(hipX,hipY+2,20,20,-.35);
      curl(breath,sleep);
      foreleg(false);
      headX=shoulderX+6*idle+9*sleep;
      headY=shoulderY-25+16*sleep+p.pet*4;
    }
    c.save();c.translate(headX,headY);
    const size=.74+.08*sleep;
    c.scale(size,size);
    c.rotate(.07*p.gazeX*(1-moving)+.035*moving*sin(phase)+.18*p.pet+.12*sleep+1.16*p.climb+.15*p.dizzy*sin(p.time*18));
    if(sleep<.6){
      stroke('M-22 22 Q1 35 22 22',6,'#137073');
      oval(2,32,5.5,5.5,shade(0,29,8,'#fffdc2','#efb237','#91541a'));
      oval(2,34,1,1,'#714523');
    }
    // Keep both cheeks in view and turn the same face toward the next foothold.
    const turn=.18*p.gazeX*(1-sleep);
    face(p,mix(turn,1-.18*p.climb,moving));
    c.restore();
    c.restore();
  };
}
