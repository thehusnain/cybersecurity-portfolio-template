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

// The first tap sends the flower back up. The second folds it down with
// the paw, following the same half-sine as the seated swipe in cat-animation.
function blossom(t:number,source:Point,arrival:number){
  const u=clamp(t/arrival);
  const tap=t-arrival,catchTime=tap-1.08;
  const swipe=Math.abs(tap)<.23||Math.abs(catchTime)<.23;
  const state:CatBehaviorState=swipe?'paw_swipe':'sit';
  const lift=arc(clamp(tap/1.08));
  const fold=1-Math.cos(clamp(catchTime/.23)*Math.PI/2);
  const flutter=arc(u)*Math.sin(u*Math.PI*3.6);
  const dx=source.x+(41-source.x)*ease(u)+18*flutter+24*lift-31*fold;
  const dy=-source.y+(source.y-45)*u*(.34+.66*u)+7*flutter-66*lift+35*fold;
  const spin=1-Math.exp(-3*Math.max(0,tap));
  const angle=.62*Math.sin(4*t)+.35*t+3.9*spin;
  const tilt=.66*Math.sin(5*t)+.32*Math.cos(3*t);
  return {state,duration:swipe?.46:0,cat:0,dx,dy,angle,tilt};
}

export function petalTravelTime(source:Point){
  return Math.max(1.4,Math.min(3.8,Math.hypot(source.x,source.y)/185));
}

export function createPlay(toy:'ball'|Point,start:number,room:{left:number;right:number},scale:number){
  const ball=toy==='ball';
  const facing=ball&&room.left>room.right?-1:1;
  const run=Math.max(118,Math.min(212+Math.random()*48,Math.max(room.left,room.right)/scale-120));
  const arrival=ball?1:petalTravelTime(toy);
  const end=ball?4.1:arrival+1.96;
  let elapsed=0;
  return (dt:number)=>{
    const prev=elapsed;
    elapsed+=dt;
    if(elapsed>=end)return null;
    const pose=ball?yarn(elapsed,run):blossom(elapsed,toy,arrival);
    const touched=(time:number)=>prev<time&&elapsed>=time;
    return {
      state:pose.state,duration:pose.duration,facing,
      x:start+pose.cat*facing*scale,
      dx:pose.dx*facing*scale,dy:pose.dy*scale,angle:pose.angle*facing,tilt:pose.tilt,
      opacity:clamp(Math.min(elapsed/.18,(end-elapsed)/.35)),
      hit:touched(arrival)||touched(ball?3.16:arrival+1.08),
    };
  };
}
