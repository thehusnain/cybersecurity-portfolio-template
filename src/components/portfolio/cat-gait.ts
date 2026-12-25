// Stride is measured in the same local coordinates as the paws. During stance
// a paw moves backwards exactly as far as the desktop has moved forwards.
export const strideLength={walk:78,climb:86};
export type Gait=keyof typeof strideLength;
const {sin,PI}=Math;
type Foot={x:number;y:number;fold:number;roll:number};

export function stridePose(gait:Gait,phase:number,air:number,amount:number){
  const climbing=gait==='climb';
  const step=strideLength[gait];
  const contact=.59;
  const cycle=phase*PI*2;
  // The back flexes with each pull while the rear paws push off the wall.
  const pull=climbing ? sin(2*cycle) : 0;
  // The near hip rises as its leg swings. The shoulder follows a beat later.
  const weight=climbing?0:1-air;
  const lift=climbing?1.6*sin(cycle):1.3*weight*sin(2*cycle-.55);
  const rollHip=weight*sin(cycle-1.8);
  const rollShoulder=weight*sin(cycle-3.1);
  const hip=-24-amount*(8-2*pull-1.6*rollHip);
  const shoulder=14+amount*(17-2*pull+1.6*rollShoulder);
  const rump=-26-amount*(23+lift+3*pull+1.8*rollHip);
  const chest=-64+amount*(14+lift+(climbing?7-2*pull:1.4*rollShoulder));
  function foot(front:boolean,far:boolean):Foot{
    // A four-beat walk, with each hind paw leading its forepaw.
    const offset=(front?0:.21)+(far ? .5:0);
    const t=(phase+offset)%1;
    const swing=Math.max(0,(t-contact)/(1-contact));
    const fold=sin(swing*PI)**1.45;
    const roll=sin(2*PI*swing);
    // Match the ground velocity at toe-off and touch-down.
    const travel=t<contact ? contact*.5-t : -contact*.5+swing*swing*(3-2*swing)-(1-contact)*swing;
    const rest=front?(far?28:8):-20;
    const start=climbing ? (front?42:-32) : (front?34:-35);
    const x=start+(far?2:-2)+step*travel*(1-air)+air*(front?24:-24);
    const y=-5-(far&&!climbing?2:0)-fold*(climbing?10:front?12:11)*(1-air)-air*(front?10:7);
    return {x:rest+amount*(x-rest),y,fold:fold*amount*(1-air),roll:roll*(1-air)};
  }
  return {hip,shoulder,rump,chest,arch:amount*(2*pull+weight*(2.5+sin(2*cycle))),front:foot(true,false),hind:foot(false,false),
    farFront:foot(true,true),farHind:foot(false,true)};
}

type Stride=ReturnType<typeof stridePose>;

// A fall has no walk cycle. Spread the feet in flight, then hold all
// four contacts fixed while the shoulder and hip absorb the landing.
export function landingPose(stance:number,reach:number,brace:number):Stride{
  const hip=-24-7*stance;
  const shoulder=14+16*stance;
  const rump=-26-stance*(25-13*brace);
  const chest=-64+stance*(12+16*brace);
  function paw(front:boolean,far:boolean):Foot{
    const rest=front?(far?28:8):-20;
    const contact=(front?35:-32)+(far?9:-9);
    const spread=(front?1:-1)*reach*(front===far?15:4);
    return {x:rest+(contact-rest)*stance+spread,y:(far?-7:-5)-reach*(far?7:3),
      fold:reach*.18,roll:0};
  }
  return {hip,shoulder,rump,chest,arch:3*stance+12*(1-stance),front:paw(true,false),hind:paw(false,false),
    farFront:paw(true,true),farHind:paw(false,true)};
}

// Both outlines run from the shoulder to the same wrist. The elbow folds
// toward the ribs on the way up, then opens as the paw reaches forward.
function foreleg(s:Stride,f:Foot){
  const {x,y,fold,roll}=f;
  const dx=x-s.shoulder;
  const elbow=s.shoulder-3+dx*.48-3*fold;
  const bend=s.chest+(y-s.chest)*.52;
  const wrist=x-2-4*fold-.12*dx+roll;
  return `C${s.shoulder+18} ${s.chest+18} ${elbow+7} ${bend-7} ${elbow+7} ${bend}
    C${elbow+6} ${bend+5} ${wrist+5} ${y-10} ${x+3} ${y-1}
    Q${x-2} ${y+4} ${x-6} ${y}
    C${wrist-6} ${y-11} ${elbow-7} ${bend+7} ${elbow-7} ${bend+1}
    Q${elbow-8} ${bend-4} ${s.shoulder-15} ${s.chest+17}`;
}

// The hock follows the toes on push-off and leads them through the swing.
// Its angle reverses as the paw goes behind the hip.
function hindleg(s:Stride,f:Foot){
  const {x,y,fold,roll}=f;
  const dx=x-s.hip;
  const knee=s.hip+7+dx*.46+fold*2;
  const bend=s.rump+(y-s.rump)*.49;
  const hock=x-4-dx*.12+roll*2;
  const heel=y-12+fold*3;
  return `C${s.hip+13} ${s.rump+16} ${knee+6} ${bend-4} ${knee+3} ${bend+1}
    C${knee+1} ${bend+6} ${hock+4} ${heel-3} ${hock+5} ${heel+2}
    Q${hock+6} ${heel+6} ${x+3} ${y-2}
    Q${x-1} ${y+3} ${x-6} ${y}
    Q${hock-6} ${heel+4} ${hock-5} ${heel}
    C${hock-4} ${heel-4} ${knee-14} ${bend+3} ${knee-15} ${bend-1}
    C${s.hip-15} ${bend-8} ${s.hip-24} ${s.rump+10} ${s.hip-20} ${s.rump-4}`;
}

function toes(c:CanvasRenderingContext2D,f:Foot,far:boolean){
  c.save();c.translate(f.x-1,f.y);
  c.rotate(.43*f.fold+.16*f.roll);
  const sock=c.createRadialGradient(2,-2,1,0,0,9);
  sock.addColorStop(0,far?'#d3d1cf':'#fffff6');
  sock.addColorStop(.6,far?'#b0afb4':'#eee9e3');
  sock.addColorStop(1,far?'#676875':'#999aaa');
  c.fillStyle=sock;
  const toes=new Path2D('M-6 -4Q-3 -7 2 -4C9 -3 10 4 5 5Q0 6 -5 5Q-8 4 -6 -4Z');
  c.fill(toes);c.strokeStyle='#343b4a50';c.lineWidth=.65;c.stroke(new Path2D('M8 1Q8 6 3 5Q-6 6 -6 3'));
  c.lineWidth=.65;c.strokeStyle='#6f6c7766';
  c.stroke(new Path2D('M2 5Q3 3 2 2M5 5Q6 4 5 2'));
  c.restore();
}

export function drawStride(c:CanvasRenderingContext2D,s:Stride,fur:(far:boolean,hind:Foot,front:Foot)=>void){
  const {hip:h,shoulder:a,rump:r,chest:b,arch}=s;
  const back=`M${h-20} ${r-4} C${h-15} ${r-33} ${h+20} ${r-20-arch} ${h+31} ${r-21-arch}
    C${a-14} ${b-21-arch} ${a+3} ${b-30} ${a+12} ${b-25}
    Q${a+25} ${b-20} ${a+19} ${b}`;
  const belly=`C${a-26} ${b+26-Math.min(arch,3)} ${h+25} ${r+11} ${h+16} ${r+11}`;
  for(const far of [true,false]){
    const front=far?s.farFront:s.front,hind=far?s.farHind:s.hind;
    const silhouette=new Path2D(back+foreleg(s,front)+belly+hindleg(s,hind)+'Z');
    c.save();c.clip(silhouette);
    const coat=c.createLinearGradient(0,r-24,0,-4);
    coat.addColorStop(0,far?'#33394b':'#444a60');
    coat.addColorStop(.31,far?'#444a5c':'#9aa3b7');
    coat.addColorStop(.68,far?'#495064':'#747e94');
    coat.addColorStop(1,far?'#383d4b':'#505769');
    c.fillStyle=coat;c.fillRect(-104,-110,209,124);
    if(!far){
      // Shade the hips and shoulder under the same coat as the back.
      for(const [x,y] of [[h,r],[a-5,b+4]]){
        const light=c.createRadialGradient(x,y,0,x,y,24);
        light.addColorStop(0,'#dbe1ee80');light.addColorStop(1,'#b1bbd200');
        c.fillStyle=light;c.fillRect(x-25,y-25,50,50);
      }
    }
    fur(far,hind,front);
    for(const {x,y} of [front,hind]){
      const sock=c.createLinearGradient(0,y-13,0,y);
      sock.addColorStop(0,'#eeeef000');
      sock.addColorStop(.94,far?'#adaeb5':'#e5e1df');
      c.fillStyle=sock;c.beginPath();c.ellipse(x-2,y,10,13,0,0,2*PI);c.fill();
    }
    c.restore();
    toes(c,front,far);toes(c,hind,far);
  }
}
