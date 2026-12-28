import type {CatBehaviorState,Point} from './cat-types';

export type ToyKind='ball'|'petal';
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>n*n*(3-2*n);
const arc=(n:number)=>4*n*(1-n);

// Local units are the same as the painter. At the apex of a swipe the
// forward paw is at (40, -40), and a full pounce reaches 63 units.
function yarn(t:number,run:number){
  let state:CatBehaviorState='sit',duration=0;
  let cat=0,ball=56,lift=0;
  if(t<1){
    ball+=146*(1-t);
    lift=21*clamp((t-.8)/.2);
  }else{
    const roll=clamp((t-1)/1.7);
    ball+=run*roll*(2-roll);
    if(t<1.55){
      const u=(t-1)/.55;
      lift=21*(1-u)+38*arc(u);
    }else if(t<1.92)lift=17*arc((t-1.55)/.37);
    else if(t<2.14)lift=5*arc((t-1.92)/.22);
  }
  if(t>=.76&&t<1.24){state='paw_swipe';duration=.48;}
  else if(t>=1.24&&t<1.56)state='crouch';
  else if(t>=1.56&&t<2.47)state='trot';
  else if(t>=2.47&&t<2.78)state='crouch';
  else if(t>=2.78&&t<3.42){state='pounce';duration=.64;}
  cat=(run-70)*ease(clamp((t-1.56)/.91))+48*ease(clamp((t-2.87)/.29));
  const tap=clamp((t-3.16)/.92);
  ball+=132*tap*(2-tap);
  lift+=21*arc(clamp(tap*2));
  return {state,duration,cat,dx:ball-cat,dy:-17-lift,angle:ball/17,tilt:0};
}

function blossom(t:number,source?:Point){
  // Drift toward the paw, then tumble with a fresh impulse at each tap.
  const second=t>=1.6;
  const last=t>=2.94;
  const u=last?(t-2.94)/1.16:second?(t-1.6)/1.34:t/1.6;
  const swipe=Math.abs(t-1.6)<.23||Math.abs(t-2.94)<.23;
  const state:CatBehaviorState=swipe?'paw_swipe':'sit';
  const drift=(source?24:42)*Math.sin(2*Math.PI*u)+((source?.x??92)-47)*(1-u);
  const dx=47+(last?118*u:second?68*arc(u):drift);
  const dy=-42+(last?28*u-58*arc(u):second?-89*arc(u):-((source?.y??187)-42)*(1-u));
  const spin=(hit:number)=>1-Math.exp(-3*Math.max(0,t-hit));
  const angle=.55*Math.sin(4*t)+.35*t+3.7*spin(1.6)-4.8*spin(2.94);
  const tilt=.65*Math.sin(5*t)+.56*Math.cos(3*t);
  return {state,duration:swipe?.46:0,cat:0,dx,dy,angle,tilt};
}

export function createPlay(kind:ToyKind,start:number,room:{left:number;right:number},scale:number,source?:Point){
  const facing=source||room.left>room.right?-1:1;
  const run=Math.max(118,Math.min(212+Math.random()*48,Math.max(room.left,room.right)/scale-120));
  let elapsed=0;
  return (dt:number)=>{
    const prev=elapsed;
    elapsed+=dt;
    if(elapsed>=4.1)return null;
    const ball=kind==='ball';
    const pose=ball?yarn(elapsed,run):blossom(elapsed,source);
    const touched=(time:number)=>prev<time&&elapsed>=time;
    return {
      state:pose.state,duration:pose.duration,facing,
      x:start+pose.cat*facing*scale,
      dx:pose.dx*facing*scale,dy:pose.dy*scale,angle:pose.angle*facing,tilt:pose.tilt,
      opacity:clamp(Math.min(elapsed/.18,(4.1-elapsed)/.35)),
      hit:ball?touched(1)||touched(3.16):touched(1.6)||touched(2.94),
    };
  };
}
