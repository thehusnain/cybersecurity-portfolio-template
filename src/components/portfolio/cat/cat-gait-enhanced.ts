/**
 * Enhanced multi-gait kinematics preserving Tommy's exact grey tabby coat,
 * silhouette, white socks, and paw shapes.
 * Stride lengths are measured in the cat's local pixel space so stance paws
 * move backward at exactly the desktop travel speed (no foot sliding).
 */
export const enhancedStrideLength={
  walk:78,
  trot:98,
  run:128,
  climb:86,
} as const;

export type EnhancedGait=keyof typeof enhancedStrideLength;
const {sin,PI}=Math;

export type FootState={x:number;y:number;fold:number;roll:number};
export type BodyStridePose={
  hip:number;
  shoulder:number;
  rump:number;
  chest:number;
  arch:number;
  spineSlope?:number;
  front:FootState;
  hind:FootState;
  farFront:FootState;
  farHind:FootState;
};

/**
 * Computes four-beat walk, diagonal two-beat trot, rotary gallop run, or
 * alternating pull climb with weight transfer and zero-slip stance travel.
 */
export function enhancedStridePose(
  gait:EnhancedGait,
  phase:number,
  air:number,
  amount:number
):BodyStridePose{
  const climbing=gait==='climb';
  const trotting=gait==='trot';
  const running=gait==='run';
  const step=enhancedStrideLength[gait];
  const contact=running?0.36:trotting?0.48:0.59;
  const cycle=phase*PI*2;

  const pull=climbing?sin(2*cycle):0;
  const weight=climbing?0:1-air;

  // Spine flexion: gentle in walk, crisp in trot, strong spring in run.
  const bound=running?sin(cycle-0.3):0;
  const lift=climbing
    ? 1.6*sin(cycle)
    : running
      ? 5.8*weight*sin(cycle+0.55)
      : trotting
        ? 2.8*weight*sin(2*cycle-0.4)
        : 1.35*weight*sin(2*cycle-0.55);

  const rollHip=weight*sin(cycle-1.8)*(running?1.4:1);
  const rollShoulder=weight*sin(cycle-3.1)*(running?1.4:1);

  const hip=-24-amount*(8-2*pull-1.6*rollHip+(running?4*bound:0));
  const shoulder=14+amount*(17-2*pull+1.6*rollShoulder+(running?6*bound:0));
  const rump=-26-amount*(23+lift+3*pull+1.8*rollHip-(running?4.5*bound:0));
  const chest=-64+amount*(14+lift+(climbing?7-2*pull:1.4*rollShoulder)+(running?5.2*bound:0));

  function foot(front:boolean,far:boolean):FootState{
    // Gait footfall offsets:
    // walk: 4-beat lateral sequence
    // trot: diagonal pairs in sync
    // run: rotary bound/gallop (fore pair leads slightly after hind pair)
    const offset=climbing
      ? (front?0:0.21)+(far?0.5:0)
      : running
        ? (front?0.46:0)+(far?0.12:0)
        : trotting
          ? ((front===far)?0:0.5)
          : (front?0:0.21)+(far?0.5:0);

    const t=((phase+offset)%1+1)%1;
    const swing=Math.max(0,(t-contact)/(1-contact));
    const fold=Math.pow(sin(swing*PI),running?1.25:1.45);
    const roll=sin(2*PI*swing);
    const travel=t<contact
      ? contact*0.5-t
      : -contact*0.5+swing*swing*(3-2*swing)-(1-contact)*swing;

    const rest=front?(far?28:8):-20;
    const start=climbing?(front?42:-32):(front?34:-35);
    const airReach=front?(running?30:24):(running?-30:-24);
    const x=start+(far?2:-2)+step*travel*(1-air)+air*airReach;
    const liftAmp=climbing?10:running?20:trotting?15:front?12:11;
    const y=-5-(far&&!climbing?2:0)-fold*liftAmp*(1-air)*amount-air*(front?11:8);
    return {x:rest+amount*(x-rest),y,fold:fold*amount*(1-air),roll:roll*(1-air)};
  }

  return {
    hip,
    shoulder,
    rump,
    chest,
    arch:amount*(2*pull+weight*(2.5+(running?8.5*bound:sin(2*cycle)))),
    front:foot(true,false),
    hind:foot(false,false),
    farFront:foot(true,true),
    farHind:foot(false,true),
  };
}

// Keep the rib cage above the elbows. A short weight shift over planted
// hind paws lets the front legs stretch without folding the belly in half.
export function stretchPose():BodyStridePose{
  return {
    hip:-32,shoulder:25,rump:-51,chest:-34,arch:2,
    front:{x:59,y:-5,fold:0,roll:0},
    farFront:{x:70,y:-8,fold:0,roll:0},
    hind:{x:-42,y:-5,fold:.12,roll:0},
    farHind:{x:-27,y:-8,fold:.1,roll:0},
  };
}

export function pouncePose(push:number):BodyStridePose{
  return {
    hip:-34+10*push,shoulder:21+16*push,rump:-40-5*push,chest:-39+4*push,arch:3,
    front:{x:36+27*push,y:-5,fold:0,roll:0},
    farFront:{x:51+26*push,y:-8,fold:0,roll:0},
    hind:{x:-39,y:-5,fold:0.25*(1-push),roll:0},
    farHind:{x:-24,y:-8,fold:0.22*(1-push),roll:0},
  };
}

/** Drinking / lapping milk pose (front leaned forward & down so snout hovers right over the bowl rim). */
export function drinkPose():BodyStridePose{
  return {
    hip:-32,shoulder:19,rump:-46,chest:-37,arch:-1,
    front:{x:21,y:-5,fold:0.06,roll:0},
    farFront:{x:29,y:-7,fold:0.04,roll:0},
    hind:{x:-30,y:-5,fold:0,roll:0},
    farHind:{x:-38,y:-7,fold:0,roll:0},
  };
}

/** Low predatory crouch before jumping or pouncing. */
export function crouchPose(amount:number):BodyStridePose{
  const k=amount;
  return {
    hip:-32,
    shoulder:30,
    rump:-38+10*k,
    chest:-38+11*k,
    arch:-4*k,
    front:{x:38+4*k,y:-5,fold:0.25*k,roll:0.1},
    farFront:{x:43+3*k,y:-7,fold:0.2*k,roll:0.08},
    hind:{x:-38,y:-5,fold:0.35*k,roll:0},
    farHind:{x:-31,y:-7,fold:0.3*k,roll:0},
  };
}

/** Hang / pull-up pose when gripping a ledge edge with forepaws. */
export function hangPose(pullProgress:number):BodyStridePose{
  const p=Math.max(0,Math.min(1,pullProgress));
  return {
    hip:-28+p*4,
    shoulder:28,
    rump:-28-p*26,
    chest:-48-p*18,
    arch:4*(1-p),
    front:{x:32+p*4,y:-24-p*20,fold:0.3,roll:0.1},
    farFront:{x:38+p*3,y:-26-p*20,fold:0.28,roll:0.08},
    hind:{x:-36+p*14,y:-4-p*2,fold:0.2*(1-p),roll:0},
    farHind:{x:-29+p*12,y:-6-p*2,fold:0.2*(1-p),roll:0},
  };
}

/** Mid-air spread & landing shock absorption (low or deep high fall). */
export function enhancedLandingPose(stance:number,reach:number,brace:number):BodyStridePose{
  const hip=-24-7*stance;
  const shoulder=14+16*stance;
  const rump=-26-stance*(25-15*brace);
  const chest=-64+stance*(12+19*brace);
  function paw(front:boolean,far:boolean):FootState{
    const rest=front?(far?28:8):-20;
    const contact=(front?35:-32)+(far?9:-9);
    const spread=(front?1:-1)*reach*(front===far?16:5);
    return {
      x:rest+(contact-rest)*stance+spread,
      y:(far?-7:-5)-reach*(far?8:3),
      fold:reach*0.2,
      roll:0,
    };
  }
  return {
    hip,
    shoulder,
    rump,
    chest,
    arch:3*stance+13*(1-stance)-5*brace,
    front:paw(true,false),
    hind:paw(false,false),
    farFront:paw(true,true),
    farHind:paw(false,true),
  };
}

// Keep the pads planted through the look and crouch, then extend the hind
// legs, reach with the forepaws and settle onto all four at touchdown.
export function branchDeparture(stance:number,peer:number,load:number,flight:number):BodyStridePose{
  const pose=enhancedLandingPose(stance,0,0);
  const arc=sin(PI*flight);
  const push=sin(PI*Math.min(1,flight/.68));
  const reach=sin(PI*Math.max(0,(flight-.17)/.83));
  const tuck=sin(PI*Math.min(1,flight/.36));
  pose.shoulder+=10*peer-9*load+7*push;
  pose.hip+=4*peer-7*load;
  pose.chest+=20*peer+9*load-4*push+7*reach;
  pose.rump+=20*load-4*peer-21*arc;
  if(peer||flight>0&&flight<1)pose.spineSlope=Math.max(peer,arc)*(pose.chest-pose.rump);
  for(const foot of [pose.front,pose.farFront]){
    foot.x+=22*reach-6*tuck;
    foot.y-=16*tuck+3*arc;
    foot.fold=.54*peer+.23*load+.35*tuck;
    foot.roll=tuck-.45*reach;
  }
  for(const foot of [pose.hind,pose.farHind]){
    foot.x+=8*reach-29*push;
    foot.y-=24*arc+9*reach;
    foot.fold=.42*load+.6*arc;
    foot.roll=-arc;
  }
  return pose;
}

function blendFoot(a:FootState,b:FootState,t:number):FootState{
  return {
    x:a.x+(b.x-a.x)*t,
    y:a.y+(b.y-a.y)*t,
    fold:a.fold+(b.fold-a.fold)*t,
    roll:a.roll+(b.roll-a.roll)*t,
  };
}

export function blendStride(a:BodyStridePose,b:BodyStridePose,t:number):BodyStridePose{
  if(t<=0.001)return a;
  if(t>=0.999)return b;
  const mix=(u:number,v:number)=>u+(v-u)*t;
  return {
    hip:mix(a.hip,b.hip),
    shoulder:mix(a.shoulder,b.shoulder),
    rump:mix(a.rump,b.rump),
    chest:mix(a.chest,b.chest),
    arch:mix(a.arch,b.arch),
    front:blendFoot(a.front,b.front,t),
    hind:blendFoot(a.hind,b.hind,t),
    farFront:blendFoot(a.farFront,b.farFront,t),
    farHind:blendFoot(a.farHind,b.farHind,t),
  };
}

function forelegPath(s:BodyStridePose,f:FootState,play:number){
  const {x,y,fold,roll}=f;
  const dx=x-s.shoulder;
  // Rotate the wrist and elbow into the forward reach. The far paw
  // reaches further, so its wrist needs a wider diagonal silhouette.
  const elbow=s.shoulder-3+dx*0.48-3*fold;
  const bend=s.chest+(y-s.chest)*0.52;
  const wrist=x-2-4*fold-0.12*dx+roll;
  const reach=play*Math.min(1,Math.max(0,dx/32));
  // During a long stretch the elbow tucks under the chest, with one
  // continuous curve from the shoulder through the wrist to the toes.
  const extend=(a:number,b:number)=>a+(b-a)*reach;
  const midX=extend(elbow+7,(s.shoulder+x)*.5+6);
  const midY=extend(bend,(s.chest+y)*.5-4);
  return `C${s.shoulder+18} ${s.chest+18-15*reach} ${midX-3*reach} ${midY-7+4*reach} ${midX} ${midY}
    C${midX-1+4*reach} ${midY+5-2*reach} ${wrist+5} ${y-10} ${x+3} ${y-1}
    Q${x-2} ${y+4} ${x-6} ${y}
    C${extend(wrist-6,x-15)} ${y-11+6*reach} ${elbow-7+4*reach} ${bend+7+2*reach} ${extend(elbow-7,s.shoulder-1)} ${extend(bend+1,s.chest+18)}
    Q${extend(elbow-8,s.shoulder-9)} ${extend(bend-4,s.chest+17)} ${s.shoulder-15} ${s.chest+17-3*play}`;
}

function hindlegPath(s:BodyStridePose,f:FootState){
  const {x,y,fold,roll}=f;
  const dx=x-s.hip;
  const knee=s.hip+7+dx*0.46+fold*2;
  const bend=s.rump+(y-s.rump)*0.49;
  const hock=x-4-dx*0.12+roll*2;
  const heel=y-12+fold*3;
  return `C${s.hip+13} ${s.rump+16} ${knee+6} ${bend-4} ${knee+3} ${bend+1}
    C${knee+1} ${bend+6} ${hock+4} ${heel-3} ${hock+5} ${heel+2}
    Q${hock+6} ${heel+6} ${x+3} ${y-2}
    Q${x-1} ${y+3} ${x-6} ${y}
    Q${hock-6} ${heel+4} ${hock-5} ${heel}
    C${hock-4} ${heel-4} ${knee-14} ${bend+3} ${knee-15} ${bend-1}
    C${s.hip-15} ${bend-8} ${s.hip-24} ${s.rump+10} ${s.hip-20} ${s.rump-4}`;
}

function drawToes(c:CanvasRenderingContext2D,f:FootState,far:boolean){
  c.save();
  c.translate(f.x-1,f.y);
  c.rotate(0.43*f.fold+0.16*f.roll);
  const sock=c.createRadialGradient(2,-2,1,0,0,9);
  sock.addColorStop(0,far?'#d3d1cf':'#fffff6');
  sock.addColorStop(0.6,far?'#b0afb4':'#eee9e3');
  sock.addColorStop(1,far?'#676875':'#999aaa');
  c.fillStyle=sock;
  const toes=new Path2D('M-6 -4Q-3 -7 2 -4C9 -3 10 4 5 5Q0 6 -5 5Q-8 4 -6 -4Z');
  c.fill(toes);
  c.strokeStyle='#343b4a50';
  c.lineWidth=0.65;
  c.stroke(new Path2D('M8 1Q8 6 3 5Q-6 6 -6 3'));
  c.lineWidth=0.65;
  c.strokeStyle='#6f6c7766';
  c.stroke(new Path2D('M2 5Q3 3 2 2M5 5Q6 4 5 2'));
  c.restore();
}

export function drawEnhancedStride(
  c:CanvasRenderingContext2D,
  s:BodyStridePose,
  fur:(far:boolean,hind:FootState,front:FootState)=>void,
  play=0
){
  const {hip:h,shoulder:a,rump:r,chest:b,arch,spineSlope=0}=s;
  // Follow the pitch from hips to shoulders as the hindquarters rise in flight.
  const back=`M${h-20} ${r-4} C${h-15} ${r-33} ${h+20} ${r-20-arch+spineSlope*.32} ${h+31} ${r-21-arch+play*5+spineSlope*.5}
    C${a-14} ${b-21-arch-play*3-spineSlope*.24} ${a+3} ${b-30} ${a+12} ${b-25}
    Q${a+25} ${b-20} ${a+19} ${b}`;
  const belly=`C${a-26} ${b+19-Math.min(arch,3)-play*3} ${h+25} ${r+11+play*6+spineSlope*.36} ${h+16} ${r+11+play*6+spineSlope*.22}`;
  for(const far of [true,false]){
    const front=far?s.farFront:s.front;
    const hind=far?s.farHind:s.hind;
    const silhouette=new Path2D(back+forelegPath(s,front,play)+belly+hindlegPath(s,hind)+'Z');
    c.save();
    c.clip(silhouette);
    const coat=c.createLinearGradient(0,r-24,0,-4);
    coat.addColorStop(0,far?'#33394b':'#444a60');
    coat.addColorStop(0.31,far?'#444a5c':'#9aa3b7');
    coat.addColorStop(0.68,far?'#495064':'#747e94');
    coat.addColorStop(1,far?'#383d4b':'#505769');
    c.fillStyle=coat;
    c.fillRect(-104,-110,209,124);
    if(!far){
      for(const [x,y] of [[h,r],[a-5,b+4]]){
        const light=c.createRadialGradient(x,y,0,x,y,24);
        light.addColorStop(0,'#dbe1ee80');
        light.addColorStop(1,'#b1bbd200');
        c.fillStyle=light;
        c.fillRect(x-25,y-25,50,50);
      }
    }
    fur(far,hind,front);
    for(const {x,y} of [front,hind]){
      const sock=c.createLinearGradient(0,y-13,0,y);
      sock.addColorStop(0,'#eeeef000');
      sock.addColorStop(0.94,far?'#adaeb5':'#e5e1df');
      c.fillStyle=sock;
      c.beginPath();
      c.ellipse(x-2,y,10,13,0,0,2*PI);
      c.fill();
    }
    c.restore();
    drawToes(c,front,far);
    drawToes(c,hind,far);
  }
}
