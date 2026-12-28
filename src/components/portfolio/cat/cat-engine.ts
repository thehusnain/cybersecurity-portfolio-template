import {measureFooting} from './cat-footing';
import {enhancedStrideLength} from './cat-gait-enhanced';
import {branchWidth,trunkGrip} from './tree-geometry';
import {treeScenes} from './tree-life';
import type {BirdChoice} from './tree-robins';
import {findFollowClimbRail,perchSteps} from './cat-route';
import {createPlay,type ToyKind} from './cat-play';
import {drinkingAt,drinkDuration} from './cat-lick';
import {createCatAnimationController} from './cat-animation';
import {createCatAudio} from './cat-audio';
import {createCatBehavior} from './cat-behavior';
import {createEnhancedCatPainter} from './cat-painter-enhanced';
import {
  sampleJumpArc,
  solveJumpArc,
  stepFreeFall,
  stepPendulum,
  type JumpArc,
  type PendulumState,
} from './cat-physics';
import {
  clampToSurface,
  measureSurfaces,
  minHeadroom,
  surfaceBelow,
} from './cat-surfaces';
import type {
  CatBehaviorState,
  CatSurface,
  PathStep,
  Point,
} from './cat-types';

export type CatCommand='Pet'|'Ball'|'Walk'|'Climb'|'Petal'|'Follow'|'Nap';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
function ease(n:number){
  const t=clamp(n,0,1);
  return t*t*(3-2*t);
}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

// Scale the paws, climb stride and hit target together, including on resize.
const catScale=(width:number,height:number)=>Math.min(width<=760 ? .44 : .8,height/850);

const WALK_SPEED=128;
const TROT_SPEED=205;
const RUN_SPEED=315;

const COMPLAIN_FALL=[
  'Hey! Watch where you drop me!',
  'Whoa! Do I look like a parachute?',
  'Seriously?! My paws hurt!',
  'Rude! I was cozy up there!',
];
const COMPLAIN_SUPPORT=[
  'Hey! My seat moved!',
  'Whoa! Warn me before moving that!',
];
const RUB_REACTIONS=[
  'Purrrr… right there!',
  'Mmm, so cozy!',
  'Don’t stop!',
  'Best scratches ever…',
];
const MILK_REACTIONS=[
  'Mlem! Delicious!',
  'Best milk ever!',
  'Purrrr… thank you!',
];

export function mountEnhancedCat(
  root:HTMLDivElement,
  button:HTMLButtonElement,
  canvas:HTMLCanvasElement,
  shadowEl:HTMLDivElement,
  bubble:HTMLSpanElement
){
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  let listeners:AbortController|undefined;

  const painter=createEnhancedCatPainter(canvas);
  const anim=createCatAnimationController();
  const behavior=createCatBehavior();
  const audio=createCatAudio();

  let width=window.innerWidth;
  let height=window.innerHeight;
  let compact=width<=760;
  let scale=catScale(width,height);

  let surfaces:CatSurface[]=[];
  let support:CatSurface|null=null;
  let footing:ReturnType<typeof measureFooting>;

  let x=width*0.6;
  let y=height-28;
  let vx=0;
  let vy=0;
  let facing=1;
  let peakY=y;
  let fallReason:'drop'|'displaced'='drop';
  let complainIndex=0;

  let state:CatBehaviorState='sit';
  let stateAge=0;
  let stateDuration=0;
  let onStateDone:(()=>void)|undefined;

  let pathSteps:PathStep[]=[];
  let activeStep:PathStep|null=null;
  let pendingAfterNav:(()=>void)|undefined;
  let jumpArc:JumpArc|null=null;

  let pendulum:PendulumState={angle:0,omega:0};
  let pointer:Point={x:width*0.5,y:height*0.42};
  let gazeTarget:Point={x:width*0.5,y:height*0.42};

  // Follow mode state (including real vertical climbing along the trunk).
  let following=false;
  let followPending:Point|null=null;
  let followDelayAt=0;
  let followGoal:Point|null=null;
  let followRail:Point|null=null;
  let followStoppedAt=0;

  // Milk bowl state.
  let milkLevel=0;
  let milkActive=false;
  let lastLap=0;
  let bowlUnit=1;
  let goingToMilk=false;

  let paused=false;
  let manualNap=false;
  let stoolVisible=false;
  let nextDecisionAt=4.5;
  let nextHuntAt=9+Math.random()*4;
  let descent:{phase:'look'|'leap'|'bark';turn:number;after?:()=>void}|null=null;
  let tailDrape=0;
  const toy=root.querySelector<HTMLElement>('.kitten-toy')!;
  let play:ReturnType<typeof createPlay>|null=null;
  let afterPlay:(()=>void)|undefined;
  const bellButton=root.querySelector<HTMLButtonElement>('.kitten-bell')!;
  const choicePanel=root.querySelector<HTMLElement>('.kitten-choice')!;
  const choiceText=choicePanel.querySelector<HTMLElement>('#mochi-choice')!;
  let misses=0,bellOff=false;
  const attempts=[
    {start:'Two robins on a date? I’ll sneak up on them.',wait:'They heard my bell! Maybe they’ll come back.',end:'No sign of them. I’ll head down.'},
    {start:'Round two. I’ll take it one paw at a time.',wait:'Even on tiptoe, that bell gave me away.',end:'I need a quieter plan.'},
    {start:'They’re back. I’ll wait until they look away.',wait:'Pip spotted me just as I reached the branch.',end:'They’re keeping their distance.'},
    {start:'What if I keep my head perfectly still?',wait:'My bell rang on the very last step!',end:'Back down I go. Watch the tail.'},
  ];
  // Once the introductory pair of attempts is over, rotate only the retries.
  const attempt=(index:number)=>attempts[index<2?index:2+(index-2)%(attempts.length-2)];
  let clock=0;
  let sayUntil=0;

  // Genuine rub-gesture detection (requires back-and-forth horizontal strokes!).
  let overPet=0;
  let purr=0;
  let rubLastX=0;
  let rubLastT=0;
  let rubDir=0;
  let rubReversals=0;
  let rubWindowEnd=0;
  let rubReactCooldown=0;
  let swipeCooldown=0;
  let rubMsgIndex=0;

  // Drag / long-press touch handling.
  let grab:{
    id:number;
    startX:number;
    startY:number;
    dx:number;
    dy:number;
    lastT:number;
    lastX:number;
    lastY:number;
    handVx:number;
    handVy:number;
    pointerType:string;
    longPressTimer?:ReturnType<typeof setTimeout>;
  }|null=null;
  let dragging=false;

  let lastSurfaceMeasure=0;
  let surfaceDirty=true;

  function speak(text:string,seconds=2.2){
    bubble.textContent=text;
    sayUntil=clock+seconds;
  }

  function choose(action:BirdChoice){
    if(choicePanel.hidden||!support?.element||support.kind!=='tree')return;
    treeScenes.get(support.element)?.choose(action);
    if(choicePanel.contains(document.activeElement))button.focus({preventScroll:true});
    choicePanel.hidden=true;
  }

  function floorY(){
    return surfaces.find(s=>s.kind==='floor')?.ledgeY??(height-24);
  }

  function emitMilkProgress(level:number,drinking:boolean,ripple=0){
    window.dispatchEvent(new CustomEvent('portfolio:cat-milk-progress',{detail:{level,drinking,ripple}}));
  }

  function emitNapStool(visible:boolean){
    if(stoolVisible===visible)return;
    stoolVisible=visible;
    window.dispatchEvent(new CustomEvent('portfolio:cat-nap-stool',{detail:{visible}}));
  }

  function stoolSpot():Point|null{
    const el=document.querySelector<HTMLElement>('[data-cat-nap-stool="true"]');
    if(!el)return null;
    const r=el.getBoundingClientRect();
    if(r.width<20)return null;
    // offsetTop ignores the slide-in transform, so we aim for the final cushion.
    return {x:r.left+r.width/2,y:el.offsetTop+r.height*14/76};
  }

  function bowlSpot():Point|null{
    const r=footing.bowl;
    if(!r?.width)return null;
    bowlUnit=r.width/118;
    // The bowl center is (82,22) in the SVG. The muzzle reaches 62 cat
    // units left, with the tip just inside the near half of the bowl.
    const center=r.left+82*bowlUnit;
    return {x:center+62*scale+7*bowlUnit,y:floorY()};
  }

  function cancelMilk(){
    if(!milkActive)return;
    milkActive=goingToMilk=false;
    pendingAfterNav=undefined;
    milkLevel=0;
    emitMilkProgress(0,false);
  }

  function clearFloorX(target:number){
    return footing.clear(target,width);
  }

  function restingX(){
    return clearFloorX(width*(compact?.32:.35));
  }

  function refreshSurfaces(force=false){
    if(!force&&clock-lastSurfaceMeasure<0.28&&!surfaceDirty)return;
    lastSurfaceMeasure=clock;
    surfaceDirty=false;
    const resized=width!==window.innerWidth||height!==window.innerHeight;
    width=window.innerWidth;
    height=window.innerHeight;
    compact=width<=760;
    scale=catScale(width,height);
    surfaces=measureSurfaces(width,height,scale);
    footing=measureFooting(floorY(),scale);

    if(play&&resized)stopPlay();
    const headroom=minHeadroom(scale);
    // Keep a resting cat on the same part of its perch across resizes.
    if(activeStep?.surfaceId==='tree'){
      const branch=surfaces.find(s=>s.kind==='tree');
      if(!branch){
        if(support){activeStep=null;pendingAfterNav=undefined;setState('sit',0);}
        else startFall();
      }else if(resized&&state==='climb'){
        activeStep.to.y=descent?floorY():followRail?clamp(followRail.y,branch.ledgeY+80*scale,floorY()):branch.ledgeY+80*scale;
        y=clamp(y,branch.ledgeY+80*scale,floorY());
        x=trunkGrip(branch,y,height,scale).x;
        if(descent)descent.turn=1;
      }
    }
    if(goingToMilk&&!document.querySelector('.cat-station-svg'))cancelMilk();
    if(state==='drink'){
      const spot=bowlSpot();
      if(spot){x=spot.x;y=spot.y;}
      else {cancelMilk();setState('sit',0);}
    }else if(stoolVisible&&manualNap&&(state==='lie_down'||state==='sleep')){
      const spot=stoolSpot();
      if(spot){x=spot.x;y=spot.y;}
      else {manualNap=false;emitNapStool(false);startFall();}
    }
    if(support){
      const updated=surfaces.find(s=>s.id===support!.id);
      if(!updated||updated.ledgeY<headroom||updated.element!==support.element){
        support=null;
        if(state!=='held'&&state!=='fall'&&state!=='jump'&&state!=='climb'){
          startFall(facing*-35,0,'displaced');
        }
      }else if(support.kind==='floor'){
        support=updated;
        if(resized&&state==='sit')x=restingX();
        y=updated.ledgeY;
      }else if(resized){
        const fraction=clamp((x-support.left)/Math.max(1,support.right-support.left),0,1);
        support=updated;
        x=updated.left+fraction*(updated.right-updated.left);
        y=updated.ledgeY;
      }
    }
  }

  function placeInitial(){
    descent=null;
    stopPlay();
    refreshSurfaces(true);
    const floor=surfaces.find(s=>s.kind==='floor');
    x=restingX();
    y=floor?floor.ledgeY:height-24;
    vx=0;vy=0;peakY=y;
    support=floor??null;
    setState('sit',0);
    nextDecisionAt=clock+2.6+Math.random()*1.3;
  }

  function setState(next:CatBehaviorState,duration=0,done?:()=>void){
    if(state!==next)audio.action(next,support?.kind==='tree');
    state=next;
    stateAge=0;
    stateDuration=duration;
    onStateDone=done;
    root.dataset.motion=next;
    if(next!=='fall')peakY=y;
    if(next!=='fall'&&next!=='walk'&&next!=='trot'&&next!=='run'&&next!=='climb'&&next!=='jump'&&next!=='pull_up'){
      vx=0;vy=0;
    }
    if(next==='pet'){
      purr=Math.max(purr,0.85);
      audio.setPurr(true);
    }else if(next!=='sleep'&&next!=='drink'){
      audio.setPurr(false);
    }
    if(next!=='sleep'&&next!=='lie_down'&&next!=='crouch'&&next!=='jump'&&next!=='walk'&&next!=='trot'&&next!=='run'&&manualNap===false){
      emitNapStool(false);
    }
  }

  function startFall(initVx=0,initVy=0,reason:'drop'|'displaced'='drop'){
    descent=null;
    stopPlay();
    support=null;
    activeStep=null;
    pathSteps=[];
    jumpArc=null;
    followRail=null;
    pendingAfterNav=undefined;
    sayUntil=0;
    bubble.hidden=true;
    fallReason=reason;
    vx=clamp(initVx,-900,900);
    vy=clamp(initVy,-900,900);
    peakY=y;
    setState('fall',0);
  }

  function navigateTo(goal:Point){
    const to={x:clamp(goal.x,32*scale,width-32*scale),y:floorY()};
    pathSteps=[{type:'walk',surfaceId:'floor',from:{x,y},to}];
    advancePathStep();
  }

  function startClimbToRail(rail:Point){
    const branch=surfaces.find(s=>s.kind==='tree');
    if(!branch){setState('follow_wait',0);return;}
    followRail=rail;
    activeStep={type:'climb',from:{x,y},to:rail,surfaceId:'tree'};
    jumpToTrunk(branch,rail.y);
  }

  function onTree(){
    return !!descent||support?.kind==='tree'||(activeStep?.surfaceId==='tree'&&!support);
  }

  function landFromTree(){
    const after=descent?.after;
    descent=null;
    activeStep=null;
    support=surfaces.find(s=>s.kind==='floor')!;
    y=support.ledgeY;
    setState('land_low',.33,()=>{
      facing=-1;
      setState(following?'follow_wait':'sit',0);
      nextDecisionAt=clock+1.2;
      if(after){after();return;}
      if(following)return;
      const branch=surfaces.find(s=>s.kind==='tree');
      if(misses!==1&&branch&&floorY()-branch.ledgeY>187*scale&&!quiet.matches&&!root.dataset.windowOpen){
        startPlay('petal',walkPastBowls);
      }else walkPastBowls();
    });
  }

  // Watch the landing spot, shift weight onto the hips and spring out.
  // Commands arriving during the preparation or flight wait for touchdown.
  function climbDown(after?:()=>void){
    if(descent){descent.after=after;return;}
    const branch=surfaces.find(s=>s.kind==='tree');
    if(!branch){placeInitial();after?.();return;}
    pendingAfterNav=undefined;
    pathSteps=[];
    jumpArc=null;
    followRail=null;
    facing=-1;
    if(support?.kind==='tree'){
      descent={phase:'look',turn:0,after};
      activeStep=null;
      setState('crouch',1.55,()=>{
        if(!descent)return;
        const to={x:clearFloorX(x-Math.min(width*.27,335*scale)),y:floorY()};
        descent.phase='leap';
        support=null;
        jumpArc=solveJumpArc({x,y},to,scale,0,true);
        setState('jump',jumpArc.duration,landFromTree);
      });
      return;
    }
    // Follow mode can also stop partway up the trunk.
    descent={phase:'bark',turn:1,after};
    activeStep={type:'climb',surfaceId:'tree',from:{x,y},to:{x,y:floorY()}};
    support=null;
    setState('climb',0);
  }

  function jumpToTrunk(branch:CatSurface,topY:number){
    facing=1;
    const gripY=Math.max(topY,floorY()-Math.min(105*scale,(floorY()-branch.ledgeY)*.23));
    const grip={x:trunkGrip(branch,gripY,height,scale).x,y:gripY};
    const spring=()=>{
      support=null;
      const arc=solveJumpArc({x,y},grip,scale);
      jumpArc=arc;
      setState('jump',arc.duration,()=>{
        activeStep={type:'climb',from:grip,to:{x:grip.x,y:topY},surfaceId:'tree'};
        setState('climb',0);
      });
    };
    // A brief head lift, hind-leg compression, then the first grab.
    const crouch=()=>setState('crouch',.2,spring);
    if(following)crouch();
    else setState('idle',bellOff?.4:misses===0?.85:misses%2?1.35:2,crouch);
  }

  function jumpAcross(end:number,clearance:number,resume:CatBehaviorState){
    const step=activeStep;
    setState('crouch',.15,()=>{
      const arc=solveJumpArc({x,y},{x:end,y:floorY()},scale,clearance);
      support=null;
      jumpArc=arc;
      setState('jump',arc.duration,()=>{
        support=surfaces.find(s=>s.kind==='floor')!;
        y=support.ledgeY;
        setState('land_low',.17,()=>{
          if(!step||Math.abs(step.to.x-x)<3)advancePathStep();
          else setState(resume,0);
        });
      });
    });
  }

  function advancePathStep(){
    const next=pathSteps.shift()??null;
    activeStep=next;
    if(!next){
      if(pendingAfterNav){
        const done=pendingAfterNav;
        pendingAfterNav=undefined;
        done();
        return;
      }
      if(following){
        setState('follow_wait',0);
        followStoppedAt=clock;
        return;
      }
      setState('sit',0);
      return;
    }

    const dist=Math.hypot(next.to.x-x,next.to.y-y);
    if(next.type==='walk'){
      facing=next.to.x>=x?1:-1;
      const mode:CatBehaviorState=
        (following||goingToMilk)&&dist>220*scale?'run':(following||goingToMilk)&&dist>110*scale?'trot':
        pathSteps[0]?.surfaceId==='tree'&&!misses&&dist>420*scale?'trot':'walk';
      setState(mode,0);
    }else{
      const branch=surfaces.find(s=>s.id===next.surfaceId);
      if(branch)jumpToTrunk(branch,branch.ledgeY+80*scale);
      else advancePathStep();
    }
  }

  function triggerCommand(cmd:CatCommand){
    paused=false;
    if(quiet.matches&&cmd!=='Nap'&&cmd!=='Pet'){
      speak('Reduced motion is on.',1.8);
      return;
    }
    stopPlay();
    if(onTree()){
      if(cmd==='Climb'&&!descent){
        if(following&&activeStep){
          following=false;
          followRail=null;
          activeStep.to.y=(surfaces.find(s=>s.kind==='tree')?.ledgeY??y)+80*scale;
          pendingAfterNav=settleOnBranch;
        }
        return;
      }
      if(cmd==='Follow'){
        following=!following;
        followGoal=null;
        followPending=following?pointer:null;
        climbDown();
        return;
      }
      following=false;
      climbDown(()=>triggerCommand(cmd));
      return;
    }
    cancelMilk();
    manualNap=false;
    pendingAfterNav=undefined;
    activeStep=null;
    pathSteps=[];
    followRail=null;
    sayUntil=0;
    if(cmd!=='Follow')following=false;
    if(cmd!=='Nap')emitNapStool(false);
    // A new command may interrupt a jump, a climb or a nap on the stool.
    // Regain support before starting a ground-based action.
    if(!support&&y<floorY()-6){
      const floor=surfaces.find(s=>s.kind==='floor');
      if(floor){
        const land=()=>{
          support=floor;
          y=floor.ledgeY;
          triggerCommand(cmd);
        };
        if(quiet.matches)land();
        else{
          jumpArc=solveJumpArc({x,y},{x,y:floor.ledgeY},scale);
          setState('jump',jumpArc.duration,land);
        }
        return;
      }
    }
    switch(cmd){
      case 'Pet':
        behavior.boostAffection(0.2);
        purr=0.95;
        audio.setPurr(true);
        speak(RUB_REACTIONS[rubMsgIndex++%RUB_REACTIONS.length],1.9);
        setState('pet',1.6,()=>setState('sit',0));
        break;
      case 'Nap':{
        manualNap=true;
        emitNapStool(true);
        speak('Time for a catnap.',1.6);
        const fy=floorY();
        const spot=stoolSpot();
        if(!spot||quiet.matches){
          if(spot){support=null;x=spot.x;y=spot.y;}
          setState('lie_down',0.6,()=>setState('sleep',0));
          break;
        }
        // Walk near the stool, then hop straight up onto the soft cushion and sleep!
        const hopUp=()=>{
          const target=stoolSpot()??spot;
          const arc=solveJumpArc({x,y},target,scale);
          facing=target.x>=x?1:-1;
          setState('crouch',0.16,()=>{
            support=null;
            jumpArc=arc;
            setState('jump',arc.duration,()=>{
              x=target.x;
              y=target.y;
              setState('lie_down',0.55,()=>setState('sleep',0));
            });
          });
        };
        const approachX=spot.x+(x>=spot.x?88*scale:-88*scale);
        if(Math.abs(x-approachX)<38*scale&&Math.abs(y-fy)<20*scale){
          hopUp();
        }else{
          pendingAfterNav=hopUp;
          navigateTo({x:clamp(approachX,40*scale,width-40*scale),y:fy});
        }
        break;
      }
      case 'Follow':
        following=!following;
        if(following){
          followGoal=null;
          followPending=null;
          followRail=null;
          setState('follow_wait',0);
          speak(matchMedia('(pointer: coarse)').matches?'Tap where you want me to climb or run!':'Move your mouse — I’ll follow & climb!',2.4);
        }else{
          activeStep=null;pathSteps=[];followRail=null;
          if(!support&&y<floorY()-6)startFall(0,0);
          else setState('sit',0);
          speak('Stopping here.',1.4);
        }
        break;
      case 'Walk':{
        refreshSurfaces(true);
        const floor=surfaces.find(s=>s.kind==='floor');
        if(floor){
          const destX=x>width/2?Math.max(floor.left+60,width*0.3):Math.min(floor.right-60,width*0.72);
          navigateTo({x:clearFloorX(destX),y:floor.ledgeY});
        }
        break;
      }
      case 'Ball':
      case 'Petal':
        startPlay(cmd==='Ball'?'ball':'petal');
        break;
      case 'Climb':{
        refreshSurfaces(true);
        const high=surfaces.find(s=>s.kind==='tree');
        if(high)visitPerch(high);
        else setState('sit',0);
        break;
      }
    }
  }

  function startDrinkAtBowl(){
    goingToMilk=false;
    if(!milkActive)return;
    const spot=bowlSpot();
    if(!spot){cancelMilk();setState('sit',0);return;}
    x=spot.x;
    y=spot.y;
    support=surfaces.find(s=>s.kind==='floor')??null;
    facing=-1;
    purr=0.8;
    audio.setPurr(true);
    lastLap=0;
    speak('Mlem, mlem…',1.8);
    emitMilkProgress(milkLevel,true);
    setState('drink',drinkDuration);
  }

  function handleMilkAdded(){
    const spot=bowlSpot();
    if(milkActive||!spot||grab)return;
    stopPlay();
    if(onTree()){following=false;climbDown(handleMilkAdded);return;}
    pendingAfterNav=undefined;
    milkLevel=1;
    milkActive=true;
    manualNap=false;
    emitNapStool(false);
    paused=false;
    following=false;
    followRail=null;
    followPending=null;
    grab=null;
    dragging=false;
    goingToMilk=true;
    behavior.boostAffection(0.18);
    audio.chirp();
    speak('Milk? On my way!',1.8);
    emitMilkProgress(1,false);

    if(quiet.matches){
      startDrinkAtBowl();
      return;
    }
    if(Math.hypot(x-spot.x,y-spot.y)<4*scale){
      startDrinkAtBowl();
      return;
    }
    if(!support&&y<floorY()-8){
      startFall(clamp((spot.x-x)*0.9,-260,260),0);
      return;
    }
    walkToBowl(spot);
  }

  function walkToBowl(spot:Point){
    pendingAfterNav=startDrinkAtBowl;
    navigateTo(spot);
  }

  function stopPlay(){
    if(!play)return;
    play=null;
    afterPlay=undefined;
    toy.hidden=true;
    setState('sit',0);
    nextDecisionAt=clock+1.5+Math.random()*2;
  }

  function startPlay(kind:ToyKind,done?:()=>void){
    let toyStart:'ball'|Point='ball';
    if(kind==='petal'){
      const branch=surfaces.find(s=>s.kind==='tree');
      if(!branch){
        setState('sit',0);
        nextDecisionAt=clock+2;
        done?.();
        return;
      }
      // Catch blossoms between the bowls and the trunk. Both automatic play
      // and the menu command use the ordinary route over the dock and rims.
      const gap=(footing.bowl?.right??branch.left)+74*scale;
      const spot=Math.min(width-58*scale,Math.max(gap,trunkGrip(branch,floorY(),height,scale).x-45*scale));
      if(Math.abs(x-spot)>6*scale){
        pendingAfterNav=()=>startPlay('petal',done);
        navigateTo({x:spot,y:floorY()});
        if(Math.abs(x-spot)>220*scale)setState('trot',0);
        return;
      }
      const unit=(branch.right-branch.left)/branchWidth;
      toyStart={x:(x-branch.left-16*unit)/scale,y:(y-branch.ledgeY+9*unit)/scale};
    }
    behavior.spendPlay(.14);
    behavior.remember(kind);
    play=createPlay(toyStart,x,footing.playRoom(x,width),scale);
    afterPlay=done;
    toy.dataset.kind=kind;
    toy.style.opacity='0';
    toy.hidden=false;
    setState('sit',0);
  }

  function walkPastBowls(){
    pendingAfterNav=()=>{
      setState('sit',0);
      nextDecisionAt=clock+(misses?10:2);
      if(misses)nextHuntAt=clock+(misses===1?18:36+Math.random()*24);
    };
    navigateTo({x:clearFloorX(width*.69),y});
  }

  function visitPerch(target:CatSurface){
    nextHuntAt=clock+52+Math.random()*42;
    pathSteps=perchSteps({x,y},target,scale,height);
    const scene=target.element?treeScenes.get(target.element):undefined;
    if(scene?.perched()){
      facing=1;
      const line=scene.solo()?'One robin left. I get one chance.':attempt(misses).start;
      speak(bellOff?'Thanks! Now I can sneak up without a sound.':line,3.4);
    }
    pendingAfterNav=settleOnBranch;
    advancePathStep();
  }

  function settleOnBranch(){
    facing=-1;
    setState('sit',0);
    nextDecisionAt=clock+4;
  }

  function runAutonomous(){
    if(following||paused||manualNap||quiet.matches||grab||milkActive||state==='held'||state==='fall'||state==='drink')return;
    refreshSurfaces(false);
    if(root.dataset.windowOpen){nextDecisionAt=clock+1;return;}
    const floor=surfaces.find(s=>s.kind==='floor')!;
    if(support?.kind==='tree'){climbDown();return;}
    const branch=surfaces.find(s=>s.kind==='tree');
    const scene=branch?.element?treeScenes.get(branch.element):undefined;
    if(branch&&scene?.perched()){
      if(clock>=nextHuntAt){visitPerch(branch);return;}
      if(scene.solo()){
        nextDecisionAt=nextHuntAt;
        return;
      }
    }
    const decision=behavior.decide(floor,x);
    nextDecisionAt=clock+3.2+Math.random()*2.5;
    switch(decision.kind){
      case 'ball':
      case 'petal':
        startPlay(decision.kind);
        break;
      case 'scratch':
        setState('scratch',1.45,()=>setState('sit',0));
        break;
      case 'groom':
        setState('groom',2.4+Math.random()*1.8,()=>setState('sit',0));
        break;
      case 'stretch':
        setState('stretch',1.25+Math.random()*0.6,()=>setState('sit',0));
        break;
      case 'yawn':
        setState('yawn',1.1,()=>setState('sit',0));
        break;
      case 'explore':
        navigateTo({x:clearFloorX(decision.target.x),y});
        break;
      default:
        setState('sit',0);
        break;
    }
  }

  function handlePointerDown(event:PointerEvent){
    if(!event.isPrimary||event.button!==0||paused||!choicePanel.hidden)return;
    dragging=false;
    const g:NonNullable<typeof grab>={
      id:event.pointerId,
      startX:event.clientX,
      startY:event.clientY,
      dx:x-event.clientX,
      dy:y-event.clientY,
      lastT:event.timeStamp,
      lastX:event.clientX,
      lastY:event.clientY,
      handVx:0,
      handVy:0,
      pointerType:event.pointerType,
    };
    grab=g;
    if(event.pointerType==='touch'){
      g.longPressTimer=setTimeout(()=>{
        if(grab===g&&!dragging){
          beginDrag(g);
        }
      },300);
    }
    button.setPointerCapture(event.pointerId);
  }

  function beginDrag(g:NonNullable<typeof grab>){
    descent=null;
    stopPlay();
    dragging=true;
    manualNap=false;
    emitNapStool(false);
    paused=false;
    following=false;
    followRail=null;
    cancelMilk();
    pendingAfterNav=undefined;
    activeStep=null;
    pathSteps=[];
    jumpArc=null;
    support=null;
    pendulum={angle:0,omega:0};
    setState('held',0);
    speak('Hey! Put me down!',1.4);
    void g;
  }

  function handleRubMove(event:PointerEvent){
    if(descent||!choicePanel.hidden||play||activeStep||state==='land_high'||state==='get_up')return;
    if(grab||paused||milkActive||manualNap||state==='held'||state==='fall'||state==='jump'||state==='climb'||state==='drink')return;
    const distToCat=Math.hypot(pointer.x-x,pointer.y-(y-56*scale));
    if(distToCat>76*scale){
      // Reset rub counter when leaving the cat.
      if(clock>rubWindowEnd){rubReversals=0;rubDir=0;}
      return;
    }

    const dt=Math.max(0.008,(event.timeStamp-rubLastT)/1000);
    const dx=pointer.x-rubLastX;
    rubLastX=pointer.x;
    rubLastT=event.timeStamp;
    if(dt>0.35||Math.abs(dx)<3)return;

    const dir=dx>0?1:-1;
    const speed=Math.abs(dx)/dt;
    rubWindowEnd=clock+1.1;

    // Require real back-and-forth rubbing strokes (direction reversals)!
    if(rubDir!==0&&dir!==rubDir){
      rubReversals++;
      if(speed>460){
        overPet=Math.min(1,overPet+0.24);
      }
      if(rubReversals>=2&&rubReactCooldown<=0){
        if(overPet>0.72&&swipeCooldown<=0){
          swipeCooldown=2.2;
          overPet=0.2;
          purr=0;
          rubReversals=0;
          audio.setPurr(false);
          audio.swipe();
          speak('Hey! Gentle, please!',1.8);
          setState('paw_swipe',0.46,()=>setState('sit',0));
        }else{
          rubReactCooldown=0.95;
          rubReversals=0;
          behavior.boostAffection(0.12);
          purr=1;
          overPet=Math.min(0.8,overPet+0.09);
          audio.setPurr(true);
          speak(RUB_REACTIONS[rubMsgIndex++%RUB_REACTIONS.length],1.9);
          setState('pet',1.45,()=>setState('sit',0));
        }
      }
    }
    rubDir=dir;
  }

  function handlePointerMove(event:PointerEvent){
    if(!event.isPrimary||paused||root.dataset.windowOpen)return;
    pointer={x:event.clientX,y:event.clientY};

    // Follow mode: queue target with short natural reaction delay.
    if(following&&!grab&&!paused&&!button.contains(event.target as Node)){
      const moved=followPending?Math.hypot(pointer.x-followPending.x,pointer.y-followPending.y):999;
      if(moved>8){
        if(!followPending)followDelayAt=clock+0.14;
        followPending={...pointer};
      }
    }

    // Genuine back-and-forth rubbing reaction (never just parking the cursor!).
    handleRubMove(event);

    if(!grab||grab.id!==event.pointerId)return;
    const distFromStart=Math.hypot(event.clientX-grab.startX,event.clientY-grab.startY);
    if(!dragging){
      if(distFromStart>=(grab.pointerType==='touch'?12:6)){
        beginDrag(grab);
      }else{
        return;
      }
    }
    const dt=Math.max(0.008,(event.timeStamp-grab.lastT)/1000);
    const headroom=minHeadroom(scale);
    const nx=clamp(event.clientX+grab.dx,40*scale,width-40*scale);
    const ny=clamp(event.clientY+grab.dy,headroom,height-14);
    const rawVx=(nx-x)/dt;
    const rawVy=(ny-y)/dt;
    const ax=(rawVx-grab.handVx)/dt;
    grab.handVx=lerp(grab.handVx,rawVx,0.5);
    grab.handVy=lerp(grab.handVy,rawVy,0.5);
    pendulum=stepPendulum(pendulum,grab.handVx,ax,dt);
    x=nx;
    y=ny;
    vx=clamp(grab.handVx,-950,950);
    vy=clamp(grab.handVy,-850,850);
    grab.lastX=event.clientX;
    grab.lastY=event.clientY;
    grab.lastT=event.timeStamp;
  }

  function handlePointerUp(event:PointerEvent){
    if(!grab||grab.id!==event.pointerId)return;
    if(grab.longPressTimer)clearTimeout(grab.longPressTimer);
    const wasDragging=dragging;
    const stale=event.timeStamp-grab.lastT>110||event.type!=='pointerup';
    const releaseVx=stale?0:vx;
    const releaseVy=stale?0:vy;
    const isTouch=grab.pointerType==='touch';
    grab=null;

    if(!wasDragging){
      if(isTouch&&!paused&&!milkActive&&state==='sit'&&event.type==='pointerup'){
        behavior.boostAffection(0.18);
        purr=0.95;
        audio.setPurr(true);
        audio.chirp();
        speak(RUB_REACTIONS[rubMsgIndex++%RUB_REACTIONS.length],1.6);
        setState('pet',1.35,()=>setState('sit',0));
      }
      return;
    }

    sayUntil=0;
    if(quiet.matches){
      const hit=surfaceBelow(x,y,surfaces,8)??surfaces.find(s=>s.kind==='floor')??null;
      if(hit){x=clampToSurface(x,hit,12);y=hit.ledgeY;support=hit;}
      setState('sit',0);
      return;
    }

    startFall(releaseVx,releaseVy,'drop');
  }

  let clicks:number[]=[];
  let nextReminder=0;
  function handlePointerDownGlobal(event:PointerEvent){
    if(!event.isPrimary||event.button!==0||paused||grab||root.dataset.windowOpen)return;
    if(event.target instanceof Element&&!event.target.closest('.kitten-panel,.desk-kitten,.cat-station,.cat-bird-button,input,textarea,[contenteditable]')&&
       event.timeStamp>=nextReminder&&state!=='fall'&&state!=='land_high'){
      clicks=clicks.filter(t=>event.timeStamp-t<800);
      clicks.push(event.timeStamp);
      if(clicks.length>=4){
        clicks=[];
        nextReminder=event.timeStamp+3000;
        speak('Easy there! Your mouse has a family too.',2.8);
      }
    }
    if(!following)return;
    if(button.contains(event.target as Node))return;
    followPending={x:event.clientX,y:event.clientY};
    followDelayAt=clock+0.08;
  }

  function handleTerminalMeow(){
    behavior.notifyTerminalMeow();
    stopPlay();
    audio.meow();
    speak('Meow! I hear you.',2);
    if(state==='sit')setState('meow',.85,()=>setState('sit',0));
  }

  function updateFollowTarget(goal:Point){
    refreshSurfaces(true);
    const fy=floorY();
    const rail=findFollowClimbRail(goal,surfaces,scale,fy,height);
    pendingAfterNav=undefined;
    if(state==='climb'&&!rail){
      followPending=goal;
      followGoal=null;
      climbDown();
      return;
    }

    if(rail){
      // Already clinging on the same rail? Slide straight up/down to match cursor height.
      if(state==='climb'){
        followRail=rail;
        activeStep={type:'climb',from:{x,y},to:{x:rail.x,y:rail.y},surfaceId:'tree'};
        return;
      }
      followRail=rail;
      // Walk/run to base of rail, then jump on and climb up!
      const approachX=clamp(rail.x-44*scale,38*scale,width-38*scale);
      if(Math.abs(x-approachX)<46*scale&&Math.abs(y-fy)<24*scale){
        startClimbToRail(rail);
      }else{
        pendingAfterNav=()=>startClimbToRail(rail);
        navigateTo({x:approachX,y:fy});
      }
      return;
    }

    followRail=null;
    navigateTo({x:clamp(goal.x,36*scale,width-36*scale),y:fy});
  }

  function updateShadow(){
    const onStool=stoolVisible&&manualNap&&(state==='sleep'||state==='lie_down');
    const hit=onStool?null:surfaceBelow(x,y-2,surfaces,6);
    const sy=onStool?y:hit?hit.ledgeY:floorY();
    const heightAbove=Math.max(0,sy-y);
    const fade=clamp(1-heightAbove/(260*scale),0.08,1);
    const sScale=clamp(1-heightAbove/(420*scale),0.38,1)*scale;
    shadowEl.style.transform=`translate3d(${x}px,${sy}px,0) translate(-50%,-50%) scale(${sScale},${sScale*0.32})`;
    shadowEl.style.opacity=String(state==='held'?fade*0.55:fade*0.72);
    return sy;
  }

  function step(dt:number){
    clock+=dt;
    stateAge+=dt;
    if(swipeCooldown>0)swipeCooldown=Math.max(0,swipeCooldown-dt);
    if(rubReactCooldown>0)rubReactCooldown=Math.max(0,rubReactCooldown-dt);
    if(clock>rubWindowEnd){rubReversals=0;rubDir=0;}

    purr=Math.max(0,purr-dt*(state==='pet'||state==='drink'?0.05:0.38));
    overPet=Math.max(0,overPet-dt*0.12);
    audio.setPurr(state==='sleep'||purr>0.3&&(state==='pet'||state==='drink'));

    behavior.drift(
      dt,
      state==='sleep'?'sleep':state==='pet'||state==='drink'?'pet':state==='walk'||state==='trot'||state==='run'||state==='climb'||state==='jump'?'active':'idle'
    );

    refreshSurfaces(false);
    const headroom=minHeadroom(scale);

    // Handle milk drink interruption once we land from a jump/fall.
    if(goingToMilk&&support&&state==='sit'){
      const spot=bowlSpot();
      if(spot){
        if(Math.hypot(x-spot.x,y-spot.y)<26*scale)startDrinkAtBowl();
        else walkToBowl(spot);
      }else{
        cancelMilk();
      }
    }

    // Handle delayed Follow updates even while walking/running on the floor (so climbing reacts fast!).
    if(
      following&&!descent&&
      !milkActive&&
      followPending&&
      clock>=followDelayAt&&
      state!=='held'&&
      state!=='fall'&&
      state!=='jump'&&
      state!=='land_low'&&state!=='crouch'
    ){
      const moved=followGoal?Math.hypot(followPending.x-followGoal.x,followPending.y-followGoal.y):999;
      if(moved>18){
        followGoal={...followPending};
        followPending=null;
        updateFollowTarget(followGoal);
      }else{
        followPending=null;
      }
    }

    let travelDist=0;
    const prevX=x,prevY=y;
    const branch=surfaces.find(s=>s.kind==='tree');

    const action=play&&!quiet.matches&&!root.dataset.windowOpen?play(dt):null;
    if(play&&!action){
      const done=afterPlay;
      stopPlay();
      const space=clearFloorX(x);
      if(done)done();
      else if(!quiet.matches&&!root.dataset.windowOpen&&Math.abs(space-x)>5)navigateTo({x:space,y});
    }
    if(action){
      if(action.state!==state)setState(action.state,action.duration);
      facing=action.facing;
      x=action.x;
      vx=(x-prevX)/Math.max(.001,dt);
      toy.style.transform='translate3d('+action.dx+'px,'+action.dy+'px,0) rotate('+action.angle+'rad) rotateX('+action.tilt+'rad) scale('+scale+')';
      toy.style.opacity=String(action.opacity);
      if(action.hit)audio.swipe(toy.dataset.kind==='ball');
    }else if(state==='held'){
      if(grab&&performance.now()-grab.lastT>60){
        pendulum=stepPendulum(pendulum,0,0,dt);
      }
    }else if(state==='drink'){
      const lap=drinkingAt(stateAge);
      milkLevel=lap.level;
      if(lap.contact>lastLap){
        lastLap=lap.contact;
        audio.lap();
      }
      if(stateAge>=drinkDuration){
        cancelMilk();
        behavior.boostAffection(0.25);
        speak(MILK_REACTIONS[Math.floor(Math.random()*MILK_REACTIONS.length)],2.2);
        nextDecisionAt=clock+4;
        setState('groom',1.8,()=>setState('sit',0));
      }else{
        emitMilkProgress(milkLevel,true,quiet.matches?0:lap.ripple);
      }
    }else if(state==='fall'){
      const res=stepFreeFall(x,y,vx,vy,peakY,dt,width,scale,surfaces);
      x=res.x;y=res.y;vx=res.vx;vy=res.vy;peakY=res.peakY;
      if(res.landedOn){
        support=res.landedOn;
        if(goingToMilk){
          setState('land_low',0.2,()=>setState('sit',0));
        }else if(fallReason==='displaced'||res.severity==='high'){
          const replies=fallReason==='displaced'?COMPLAIN_SUPPORT:COMPLAIN_FALL;
          setState('land_high',0.48,()=>{
            setState('get_up',0.9,()=>setState('sit',0));
            speak(replies[complainIndex++%replies.length],2.4);
            nextDecisionAt=clock+3;
          });
        }else{
          setState('land_low',0.24,()=>setState('sit',0));
        }
      }
    }else if(state==='jump'&&jumpArc){
      jumpArc.elapsed+=dt;
      const pt=sampleJumpArc(jumpArc,scale);
      vx=jumpArc.vx;
      vy=jumpArc.vy;
      x=clamp(pt.x,28*scale,width-28*scale);
      y=Math.max(headroom,pt.y);
      if(jumpArc.elapsed>=jumpArc.duration){
        x=clamp(jumpArc.endX,28*scale,width-28*scale);
        y=Math.max(headroom,jumpArc.endY);
        jumpArc=null;
        if(onStateDone){
          const fn=onStateDone;onStateDone=undefined;fn();
        }else{
          const hit=activeStep?surfaces.find(s=>s.id===activeStep!.surfaceId)??null:surfaceBelow(x,y-8,surfaces,18);
          support=hit;
          if(hit)y=hit.ledgeY;
          if(hit?.kind==='tree')setState('land_low',.16,advancePathStep);
          else advancePathStep();
        }
      }
    }else if(state==='climb'&&activeStep&&branch){
      const targetY=clamp(activeStep.to.y,headroom,floorY());
      const dy=targetY-y;
      if(Math.abs(dy)>1)facing=dy>0?-1:1;
      const pull=1-.32*Math.cos(stateAge*2*Math.PI*2.4);
      const speed=descent?83:misses&&!bellOff?77:103;
      y+=Math.sign(dy)*Math.min(Math.abs(dy),speed*scale*dt*pull);
      const grip=trunkGrip(branch,y,height,scale);
      if(descent){
        descent.turn=ease((targetY-y)/(44*scale));
        x=grip.x-34*scale*(1-descent.turn);
      }else x=grip.x;
      vy=(y-prevY)/Math.max(dt,.001);
      if(Math.abs(targetY-y)<2){
        if(descent){
          landFromTree();
        }else if(followRail){
          vy=0;
          followStoppedAt=clock;
        }else{
          facing=-1;
          const perch={x:(branch.left+branch.right)/2,y:branch.ledgeY};
          jumpArc=solveJumpArc({x,y},perch,scale);
          setState('jump',jumpArc.duration);
        }
      }
    }else if((state==='walk'||state==='trot'||state==='run')&&activeStep){
      const speed=(state==='run'?RUN_SPEED:state==='trot'?TROT_SPEED:WALK_SPEED)*scale;
      const dx=activeStep.to.x-x;
      facing=dx>=0?1:-1;
      const hop=!quiet.matches&&footing.hop(x,activeStep.to.x);
      if(hop){
        jumpAcross(hop.end,hop.height,state);
      }else{
        const move=Math.sign(dx)*Math.min(Math.abs(dx),speed*dt);
        x+=move;
        vx=move/Math.max(dt,0.001);
        if(support)y=support.ledgeY;
        if(Math.abs(activeStep.to.x-x)<3){
          x=activeStep.to.x;
          advancePathStep();
        }
      }
    }else{
      if(stateDuration>0&&stateAge>=stateDuration){
        const done=onStateDone;
        onStateDone=undefined;
        if(done)done();
        else setState('sit',0);
      }else if(state==='sit'&&!following&&!paused&&!manualNap&&!milkActive&&clock>=nextDecisionAt){
        runAutonomous();
      }else if(state==='follow_wait'&&clock-followStoppedAt>4.5){
        gazeTarget=pointer;
      }
    }

    // Hard final safety clamp so the full cat is NEVER cut off at top or sides.
    x=clamp(x,34*scale,width-34*scale);
    y=clamp(y,headroom,height-10);

    travelDist=state==='climb'?Math.abs(y-prevY):Math.abs(x-prevX);

    if(action){
      gazeTarget={x:x+action.dx,y:y+action.dy};
    }else if(state==='drink'){
      gazeTarget={x:x-56*scale,y:y-12};
    }else if(following||state==='follow_wait'||state==='unreachable'||state==='pet'||state==='sit'||state==='idle'){
      gazeTarget=pointer;
    }else if(activeStep){
      gazeTarget=activeStep.to;
    }

    const treeStep=activeStep?.surfaceId==='tree';
    const approaching=treeStep&&(state==='idle'||state==='crouch');
    const climbing=treeStep&&state==='climb';
    const near=branch&&x>branch.left-40*scale&&Math.abs(y-branch.ledgeY)<136*scale;
    const contact=support?.kind==='tree'?'perch':climbing?'climb':
      treeStep&&state==='jump'?'launch':near?'near':approaching?'watch':'clear';
    const scene=branch?.element&&treeScenes.get(branch.element);
    const seated=contact==='perch'&&state==='sit'&&!following;
    const landing=contact==='perch'||(treeStep&&state==='jump'&&!onStateDone);
    const grounded=support?.kind==='floor'&&!stoolVisible;
    const motion=scene?.update(dt,contact,y,quiet.matches,grounded,seated,scale,bellOff,landing);
    if(motion)audio.birds(motion,dt);
    if(motion?.busy){
      nextDecisionAt=clock+1;
      gazeTarget={x:x-100*scale,y:y-50*scale};
    }
    switch(motion?.cue){
      case 'lastEscape':
        misses=0;
        speak('There goes my last chance!',2.6);
        break;
      case 'escape':
        misses++;
        speak(misses===1?'There they go!':misses===2?'So close!':'Oh, feathers!',.55);
        break;
      case 'waiting':speak(attempt(Math.max(0,misses-1)).wait,4.1);break;
      case 'miss':speak(attempt(Math.max(0,misses-1)).end,2);break;
      case 'release':
      case 'thanks':
        misses=0;
        nextHuntAt=clock+80+Math.random()*40;
        if(motion.cue==='release')speak(motion.solo?'Off you go, little robin.':'You’ve got a kind heart. Fly home, Pip!',3.1);
        else speak('That hit the spot. Thanks for helping me!',3.1);
        break;
      case 'continue':nextDecisionAt=clock;break;
    }
    // One quiet attempt. A new command, a drag or leaving the tree ends it.
    if(bellOff&&(!scene||(!treeStep&&!landing&&!pathSteps.some(step=>step.surfaceId==='tree'))))bellOff=false;
    if(motion?.touchdown&&misses&&grounded&&!milkActive&&!following){
      speak(misses===1?'They’re back! Take off my bell so they can’t hear me.':'Want to help? Take off my bell for a silent climb.',3.2);
      nextDecisionAt=Math.max(nextDecisionAt,clock+10);
    }
    // The last robin won't return after a miss. Offer the quiet approach
    // on its very first visit, with time to see it search for Pip.
    if(motion?.touchdown&&motion.solo)nextHuntAt=clock+24;
    const offerBell=motion?.perched===true&&(misses>0||motion.solo)&&grounded&&!quiet.matches&&!bellOff&&!following&&
      !grab&&!play&&!milkActive&&!root.dataset.windowOpen&&state==='sit'&&sayUntil<=clock;
    if(bellButton.hidden===offerBell){
      if(offerBell){
        const detail=motion.solo?'for one quiet try':'and try again';
        bellButton.querySelector('span')!.textContent=detail;
        bellButton.setAttribute('aria-label','Remove bell '+detail);
      }
      bellButton.hidden=!offerBell;
    }
    if(offerBell){
      const half=bellButton.offsetWidth/2+6;
      const centre=compact?x+(x<105?1:-1)*(half+28):x;
      bellButton.style.left=clamp(centre,half,width-half)-x+'px';
    }
    const deciding=motion?.prompt===true;
    if(choicePanel.hidden===deciding){
      if(deciding)choiceText.textContent=motion.solo?'I caught the last robin. What now?':'I caught Pip! What now?';
      choicePanel.hidden=!deciding;
    }
    if(deciding){
      const half=choicePanel.offsetWidth/2+10;
      choicePanel.style.left=clamp(compact?half:x,half,width-half)-x+'px';
      choicePanel.style.top=compact?12-y+'px':Math.min(72*scale,height-y-choicePanel.offsetHeight-10)+'px';
    }
    if(branch&&approaching)gazeTarget={x:(branch.left+branch.right)/2,y:branch.top-24*scale};

    const distToFloor=Math.max(0,floorY()-y);
    const darkBackdrop=Boolean(document.querySelector('.book-site[data-dark-wallpaper]'));
    const mood=behavior.mood(overPet,state==='land_high'||state==='get_up',following);

    const pose=anim.update(dt,{
      state,
      mood,
      facing,
      speedX:vx,
      speedY:vy,
      travelDist,
      handVx:grab?.handVx??0,
      pendulumAngle:pendulum.angle,
      milkDepth:(19-4.2*(1-milkLevel))*bowlUnit/scale,
      distanceToFloor:distToFloor,
      stateAge,
      stateDuration,
      gazeTarget,
      x,
      y,
      scale,
      darkBackdrop,
      reducedMotion:quiet.matches,
      purrLevel:purr,
      earAnnoyance:overPet,
    });

    audio.move(state,pose.stride,pose.lick,bellOff);
    if(approaching&&motion?.perched){
      pose.watchBird=state==='idle'?Math.min(1,stateAge*4):1;
    }
    if(branch&&treeStep){
      if(state==='jump'&&jumpArc){
        const progress=jumpArc.elapsed/jumpArc.duration;
        // Reach for the trunk before contact and unwind on the hop up.
        const turn=onStateDone?clamp((progress-.32)/.68,0,1):1-clamp(progress*1.7,0,1);
        pose.climb=turn*turn*(3-2*turn);
        pose.air=1-pose.climb;
        pose.gait='climb';
      }else if(climbing){
        pose.descending=facing<0;
        pose.climb=descent?.turn??1;
        if(descent){
          pose.stance=1-pose.climb;
          pose.stride=.16+Math.max(0,y-branch.ledgeY-80*scale)/(enhancedStrideLength.climb*scale);
        }
        pose.barkSlope=facing*trunkGrip(branch,y,height,scale).slope*pose.climb;
      }
    }
    if(descent?.phase==='look'){
      const load=ease((stateAge-1.15)/.32);
      pose.peer=ease((stateAge-.12)/.57)*(1-.55*load);
      pose.gazeY=1;
      pose.stance=ease(stateAge/.34);
      pose.crouch=load;
      pose.brace=load;
    }else if(descent?.phase==='leap'&&jumpArc){
      pose.bound=jumpArc.elapsed/jumpArc.duration;
      pose.dive=true;
      pose.gazeY=1;
      pose.air=1;
      pose.crouch=0;
    }
    // The last step has already brought the torso level with the floor.
    if(!treeStep)pose.climb=0;
    // Let the tail settle over the branch on landing, then lift as
    // the hind paws leave it. A drag releases the perch immediately.
    const perched=contact==='perch'&&(!descent||stateAge<.45);
    tailDrape=quiet.matches?Number(perched):perched?Math.min(1,tailDrape+dt/.32):
      descent?Math.max(0,tailDrape-dt/.26):0;
    pose.tailDrape=tailDrape*tailDrape*(3-2*tailDrape);
    pose.bellOff=bellOff;
    pose.caughtBird=motion?.carried;
    pose.catchLean=motion?.lean;
    pose.jaw=motion?.jaw;
    if(motion?.meal){
      pose.meal=motion.meal;
      pose.blink=Math.max(pose.blink,motion.meal.blink);
      pose.lipLick=motion.meal.lick;
    }
    if(state==='jump'&&activeStep?.surfaceId==='floor'&&jumpArc){
      pose.bound=jumpArc.elapsed/jumpArc.duration;
      pose.air=1;
      pose.crouch=0;
    }
    const {station,bowl}=footing;
    const crossing=!!bowl&&state==='jump'&&x>bowl.left-42*scale&&x<bowl.right+42*scale;
    if(station&&station.hasAttribute('data-crossing')!==crossing)station.toggleAttribute('data-crossing',crossing);
    painter(pose);
    updateShadow();
    shadowEl.style.translate=contact==='perch'&&motion?`${motion.x}px ${motion.y}px`:'';

    root.style.transform=`translate3d(${x+(motion?.x??0)}px,${y+(motion?.y??0)}px,0)`;
    root.style.setProperty('--kitten-scale',String(scale));

    bubble.hidden=paused||sayUntil<=clock;
    if(!bubble.hidden){
      bubble.toggleAttribute('data-perched',seated);
      const half=bubble.offsetWidth/2+8;
      const top=scale*128;
      const byTree=seated||((climbing||landing)&&motion?.busy);
      const left=byTree&&branch?(compact?half+6:width-70*scale-half):x;
      const bottom=byTree?(compact?y-74:-bubble.offsetHeight-68*scale):
        y>top+bubble.offsetHeight+8?top:-bubble.offsetHeight-8;
      bubble.style.left=clamp(left,half,width-half)-x+'px';
      bubble.style.bottom=bottom+'px';
    }
  }

  const resizeObserver=new ResizeObserver(()=>{surfaceDirty=true;});
  // Observe structural changes only. The cat, shadow and milk move every frame.
  const mutationObserver=new MutationObserver(()=>{surfaceDirty=true;});

  let raf=0;
  let last=performance.now();
  function frame(now:number){
    raf=requestAnimationFrame(frame);
    // Resume at the same point, even if a window opened mid-jump.
    const chase=onTree()||activeStep?.surfaceId==='tree'||pathSteps.some(step=>step.surfaceId==='tree');
    if(document.hidden||paused||(root.dataset.windowOpen&&(chase||play))){last=now;return;}
    const delta=now-last;
    if(delta<14)return;
    last=now;
    step(Math.min(0.05,delta/1000));
  }

  function start(){
    if(listeners)return;
    listeners=new AbortController();
    const {signal}=listeners;
    audio.enable(signal);
    audio.setMuted(!!root.dataset.windowOpen);
    resizeObserver.observe(document.body);
    mutationObserver.observe(document.body,{childList:true,subtree:true});
    button.addEventListener('pointerdown',handlePointerDown,{signal});
    window.addEventListener('pointerdown',handlePointerDownGlobal,{signal});
    window.addEventListener('pointermove',handlePointerMove,{signal});
    window.addEventListener('pointerup',handlePointerUp,{signal});
    window.addEventListener('pointercancel',handlePointerUp,{signal});
    window.addEventListener('resize',()=>{surfaceDirty=true;refreshSurfaces(true);},{signal});
    window.addEventListener('scroll',()=>{surfaceDirty=true;},{signal,passive:true});
    window.addEventListener('portfolio:cat-meow',handleTerminalMeow,{signal});
    window.addEventListener('portfolio:cat-milk',handleMilkAdded,{signal});
    bellButton.addEventListener('click',()=>{
      if(bellButton.hidden||paused||grab||quiet.matches||support?.kind!=='floor')return;
      bellButton.hidden=true;
      button.focus({preventScroll:true});
      bellOff=true;
      triggerCommand('Climb');
    },{signal});
    window.addEventListener('portfolio:chase-pip',()=>{
      if(grab||root.dataset.windowOpen||activeStep?.surfaceId==='tree'||pathSteps.some(step=>step.surfaceId==='tree'))return;
      if(quiet.matches){speak('The robins are safe. I’m on a snack break.',2.6);return;}
      triggerCommand('Climb');
    },{signal});
    quiet.addEventListener('change',()=>{surfaceDirty=true;refreshSurfaces(true);},{signal});

    // The viewport or fonts may have changed during loading.
    if(width!==innerWidth||height!==innerHeight)placeInitial();
    else surfaceDirty=true;
    last=performance.now();
    raf=requestAnimationFrame(frame);
  }

  function stop(){
    if(grab?.longPressTimer)clearTimeout(grab.longPressTimer);
    grab=null;
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    mutationObserver.disconnect();
    listeners?.abort();
    listeners=undefined;
    audio.setMuted(true);
  }

  placeInitial();
  step(0.016);

  return {
    start,stop,
    setWindowOpen(open:boolean){audio.setMuted(open||!listeners);},
    choose,
    act:triggerCommand,
    following:()=>following,
    toggleMenu(keyboard:boolean){
      if(!keyboard&&dragging){dragging=false;return false;}
      paused=true;
      bellButton.hidden=true;
      choicePanel.hidden=true;
      bubble.hidden=true;
      audio.setPurr(false);
      return true;
    },
    resume(){paused=false;nextDecisionAt=clock+5+Math.random()*4;},
    destroy(){
      stop();
      audio.dispose();
    },
  };
}
