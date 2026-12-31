import {drinkingAt,groomingAt} from './cat-lick';
import type {CatBehaviorState,CatClip,CatMood} from './cat-types';
import {enhancedStrideLength,type EnhancedGait} from './cat-gait-enhanced';
import type {EnhancedCatPose} from './cat-painter-enhanced';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
// Lids close quickly, hold briefly, then open more gradually.
function lidPulse(t:number,close:number,hold:number,open:number){
  const u=clamp(Math.min(t/close,(close+hold+open-t)/open),0,1);
  return u*u*(3-2*u);
}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export const napTiming={settle:2.45,wake:2.15};

export type AnimInputs={
  state:CatBehaviorState;
  mood:CatMood;
  facing:number;
  speedX:number;
  speedY:number;
  travelDist:number;
  handVx:number;
  pendulumAngle:number;
  milkDepth:number;
  distanceToFloor:number;
  stateAge:number;
  stateDuration:number;
  gazeTarget:{x:number;y:number};
  x:number;
  y:number;
  scale:number;
  darkBackdrop:boolean;
  reducedMotion:boolean;
  purrLevel:number;
  earAnnoyance:number;
};

/**
 * Cross-fades all 27 cat animation clips/weights smoothly, keeps leg speed
 * synchronized with surface velocity (zero sliding), and drives secondary
 * spring motion (bell swing, tail mood, ear flicks, blink & breathing).
 */
export function createCatAnimationController(){
  let clock=0;
  let nap=0;
  let stride=0;
  let blinkAt=2.2;
  let bellAngle=0;
  let bellOmega=0;
  let dust=0;

  const w:Record<CatClip,number>={
    idle:1,breathe:1,blink:0,walk:0,trot:0,run:0,turn:0,crouch:0,
    jump_up:0,jump_across:0,jump_down:0,climb:0,hang:0,pull_up:0,
    fall:0,land:0,get_up:0,sit:1,lie_down:0,sleep:0,stretch:0,
    yawn:0,groom:0,scratch:0,paw_swipe:0,pounce:0,held:0,drink:0,
  };
  let gazeX=0,gazeY=0,turn=0,twist=0,swing=0,tailLift=0,tailFlick=0,earAlert=0,earFlat=0;
  let gait:EnhancedGait='walk';

  function targetsFor(state:CatBehaviorState):Partial<Record<CatClip,number>>{
    switch(state){
      case 'walk':return {walk:1,sit:0};
      case 'trot':return {trot:1,sit:0};
      case 'run':return {run:1,sit:0};
      case 'turn':return {turn:1,sit:0.6};
      case 'crouch':return {crouch:1,sit:0};
      case 'jump':return {jump_across:1,sit:0};
      case 'climb':return {climb:1,sit:0};
      case 'hang':return {hang:1,sit:0};
      case 'pull_up':return {pull_up:1,sit:0};
      case 'fall':return {fall:1,sit:0};
      case 'land_low':return {land:0.75,sit:0};
      case 'land_high':return {land:1,sit:0};
      case 'get_up':return {get_up:1,sit:0.3};
      case 'held':return {held:1,sit:0};
      case 'lie_down':return {lie_down:1,sit:0};
      case 'sleep':return {sleep:1,lie_down:1,sit:0};
      case 'stretch':return {stretch:1,sit:0};
      case 'yawn':return {yawn:1,sit:1};
      case 'groom':return {groom:1,sit:1};
      case 'scratch':return {scratch:1,sit:0.8};
      case 'paw_swipe':return {paw_swipe:1,sit:0.7};
      case 'pounce':return {pounce:1,sit:0};
      case 'pet':return {sit:1};
      case 'meow':return {sit:1};
      case 'drink':return {drink:1,sit:0};
      case 'unreachable':return {sit:1,paw_swipe:0.25};
      case 'idle':
      case 'sit':
      default:
        return {sit:1,idle:1};
    }
  }

  function update(dt:number,input:AnimInputs):EnhancedCatPose{
    clock+=dt;
    const still=input.reducedMotion;
    const smooth=(cur:number,tgt:number,rate=10)=>still?tgt:lerp(cur,tgt,1-Math.exp(-dt*rate));

    // Reverse the same motion from the current frame if a pet interrupts a nap.
    const resting=input.state==='lie_down'||input.state==='sleep';
    const wake=input.state==='pet'||input.state==='sit';
    nap=still?Number(resting):clamp(nap+dt*(resting?1/napTiming.settle:wake?-1/napTiming.wake:-5),0,1);
    const phase=(start:number,end:number)=>{
      const t=clamp((nap-start)/(end-start),0,1);
      return t*t*(3-2*t);
    };
    const tgt=targetsFor(input.state);
    (Object.keys(w) as CatClip[]).forEach(k=>{
      if(k==='breathe'||k==='blink')return;
      const rate=k==='paw_swipe'||k==='land'||k==='held'?16:k==='sleep'||k==='lie_down'?5:10;
      w[k]=smooth(w[k],tgt[k]??0,rate);
    });

    // Determine active locomotion gait and sync stride phase strictly to distance traveled.
    if(input.state==='climb')gait='climb';
    else if(input.state==='run')gait='run';
    else if(input.state==='trot')gait='trot';
    else if(input.state==='walk'||input.state==='fall'||input.state==='land_high'||input.state==='land_low')gait='walk';

    if(input.state==='walk'||input.state==='trot'||input.state==='run'||input.state==='climb'){
      const len=enhancedStrideLength[gait]*Math.max(0.45,input.scale);
      stride=(stride+input.travelDist/len+10)%1;
    }

    // Keep sight of the ground in flight. The flinch starts on contact.
    if(!still&&clock>blinkAt+0.18){
      blinkAt=clock+2.1+Math.random()*3.8;
    }
    const naturalBlink=still?0:Math.max(0,1-Math.abs(clock-blinkAt-0.09)*11);
    const attentive=input.state==='pet'||input.state==='held'||input.state==='fall'||
      input.state==='land_high'||input.state==='land_low'||input.state==='get_up';
    const age=input.stateAge;
    let reaction=0;
    switch(input.state){
      case 'pet':reaction=.63*lidPulse(age,.32,.24,.72);break;
      case 'land_high':reaction=.94*lidPulse(age,.065,.075,.34);break;
      case 'land_low':reaction=.46*lidPulse(age,.05,.012,.14);break;
      case 'get_up':reaction=.45*lidPulse(age-.06,.1,.025,.36);break;
    }
    w.blink=still?0:attentive?reaction:naturalBlink*(1-phase(.12,.38));

    // Trigger soft dust burst when landing hard.
    if(input.state==='land_high'&&input.stateAge<0.12)dust=1;
    else dust=Math.max(0,dust-dt*2.4);

    // Smooth head & eye tracking toward active point of interest.
    const rawGx=clamp((input.gazeTarget.x-input.x)/(190*Math.max(0.5,input.scale)),-1,1)*input.facing;
    const rawGy=clamp((input.gazeTarget.y-(input.y-80*input.scale))/(170*Math.max(0.5,input.scale)),-1,1);
    gazeX=smooth(gazeX,rawGx,9);
    gazeY=smooth(gazeY,rawGy,9);
    turn=smooth(turn,gazeX*0.26,7);

    // Mid-air righting twist during fall.
    const airFactor=input.state==='fall'?1:input.state==='jump'?0.65:0;
    const targetTwist=input.state==='fall'?Math.sin(Math.min(Math.PI,input.stateAge*7.5))*0.24*(input.speedX>=0?1:-1):0;
    twist=smooth(twist,still?0:targetTwist,11);

    // Pendulum swing for held/toss + collar bell secondary physics.
    const targetSwing=input.state==='held'
      ? input.pendulumAngle
      : input.state==='fall'
        ? clamp(input.facing*input.speedX/900,-0.45,0.45)
        : 0;
    swing=smooth(swing,still?0:targetSwing,12);

    const bellDrive=-input.speedX*0.0022-input.pendulumAngle*1.4;
    const bellTorque=-34*bellAngle-5.5*bellOmega+bellDrive;
    bellOmega=clamp(bellOmega+bellTorque*dt,-10,10);
    bellAngle=clamp(bellAngle+bellOmega*dt,-0.65,0.65);

    // Mood-driven tail & ear posture.
    const happy=input.mood==='happy'||input.state==='pet'||input.state==='meow'||input.state==='drink';
    const annoyed=input.mood==='annoyed'||input.state==='land_high'||input.state==='get_up'||input.earAnnoyance>0.55;
    const alert=input.mood==='curious'||input.mood==='playful'||input.state==='crouch'||input.state==='pounce';

    tailLift=smooth(tailLift,happy||input.state==='walk'||input.state==='trot'?1:0,6);
    tailFlick=smooth(tailFlick,annoyed?0.9:input.state==='crouch'||input.state==='pounce'?0.65:input.earAnnoyance*0.7,8);
    earAlert=smooth(earAlert,alert?1:0,8);
    earFlat=smooth(earFlat,annoyed?1:input.state==='fall'?0.55:0,9);

    const drink=drinkingAt(input.stateAge);
    const groom=groomingAt(input.stateAge,input.stateDuration);
    const sipping=input.state==='drink';
    const washing=input.state==='groom';
    const tNorm=input.stateDuration>0?clamp(input.stateAge/input.stateDuration,0,1):0;
    const waveShape=Math.sin(tNorm*Math.PI);

    const stance=input.state==='fall'
      ? Math.min(1,input.stateAge/0.16)
      : input.state==='land_low'||input.state==='land_high'
        ? 1
        : input.state==='get_up'
          ? 1-Math.max(0,(tNorm-0.55)/0.45)
          : 0;

    const brace=input.state==='land_high'
      ? Math.sin(Math.min(1,tNorm/0.35)*Math.PI*0.5)*(1-Math.max(0,(tNorm-0.35)/0.65))
      : input.state==='land_low'
        ? 0.42*waveShape
        : 0;

    const reach=input.state==='fall'
      ? clamp(input.distanceToFloor/(125*Math.max(0.5,input.scale)),0,1)
      : 0;

    if(sipping)w.drink=still?1:drink.lower;
    return {
      time:still?0:clock,
      stride,
      gait,
      facing:input.facing,
      turn,
      gazeX,
      gazeY,
      mood:input.mood,

      walk:w.walk,
      trot:w.trot,
      run:w.run,
      climb:w.climb,
      hang:w.held,
      pullUp:w.pull_up,
      air:airFactor,
      fall:w.fall,
      stance,
      reach,
      brace,
      crouch:w.crouch,
      sit:w.sit,
      lieDown:phase(0,.78),
      restHead:phase(.09,.84),
      sleep:phase(.34,.84),
      blanket:phase(.46,1),
      stretch:w.stretch,
      yawn:input.state==='yawn'&&!still?waveShape**2:0,
      groom:washing&&!still?groom.lift:0,
      scratch:w.scratch,
      swipe:input.state==='paw_swipe'?waveShape:input.state==='unreachable'?w.paw_swipe:0,
      pounce:w.pounce,
      push:input.state==='pounce'?Math.sin(Math.PI*clamp((tNorm-0.18)/0.82,0,1))**2:0,
      pet:input.state==='pet'&&!still?waveShape:0,
      meow:input.state==='meow'?Math.sin(clamp(input.stateAge/0.65,0,1)*Math.PI):0,
      drink:w.drink,
      lick:still?0:sipping?drink.lick:washing?groom.lick:0,
      milkDepth:input.milkDepth,
      blink:w.blink,
      attentive,
      wave:input.state==='sit'&&clock<1.6&&!still?Math.sin(clock/1.6*Math.PI):0,
      dizzy:input.state==='land_high'||(input.state==='get_up'&&tNorm<0.65)?1:0,

      tailLift,
      tailFlick,
      earAlert,
      earFlat,
      swing,
      bellSwing:still?0:bellAngle,
      twist,
      breathAmp:still?0.2:1+.4*phase(.55,1),
      purr:input.purrLevel,
      dust:still?0:dust,
      darkBackdrop:input.darkBackdrop,
    };
  }

  function getWeights():Partial<Record<CatClip,number>>{
    const out:Partial<Record<CatClip,number>>={};
    (Object.keys(w) as CatClip[]).forEach(k=>{
      if(w[k]>0.02)out[k]=Math.round(w[k]*100)/100;
    });
    return out;
  }

  return {update,getWeights};
}
