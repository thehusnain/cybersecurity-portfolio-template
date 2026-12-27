import {trunkGrip} from './tree-geometry';
import {treeScenes} from './tree-life';
import type {BirdChoice} from './tree-robins';
import {nextPerch,perchSteps} from './cat-route';
import {drinkingAt,drinkDuration} from './cat-lick';
import {createCatAnimationController} from './cat-animation';
import {createCatAudio} from './cat-audio';
import {createCatBehavior} from './cat-behavior';
import {createEnhancedCatPainter} from './cat-painter-enhanced';
import {
  buildNavGraph,
  findCatPath,
  findFollowClimbRail,
  type FollowClimbRail,
  type NavGraph,
} from './cat-pathfinding';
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
  findBees,
  findSpider,
  measureSurfaces,
  minHeadroom,
  surfaceBelow,
  syncSupportLedge,
} from './cat-surfaces';
import type {
  CatBehaviorState,
  CatSurface,
  PathStep,
  Point,
} from './cat-types';

export type CatCommand='Pet'|'Play'|'Walk'|'Climb'|'Perch'|'Follow'|'Nap';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

const WALK_SPEED=128;
const TROT_SPEED=205;
const RUN_SPEED=315;
const CLIMB_SPEED=155;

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
  const listeners=new AbortController();
  const {signal}=listeners;

  const painter=createEnhancedCatPainter(canvas);
  const anim=createCatAnimationController();
  const behavior=createCatBehavior();
  const audio=createCatAudio();

  let width=window.innerWidth;
  let height=window.innerHeight;
  let compact=width<=760;
  let scale=Math.min(compact?0.49:0.9,width/620,height/760);

  let surfaces:CatSurface[]=[];
  let graph:NavGraph={nodes:[],edges:[],byId:new Map(),adj:new Map()};
  let support:CatSurface|null=null;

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

  // Follow mode state (including real vertical climbing along the trunk and terminal).
  let following=false;
  let followPending:Point|null=null;
  let followDelayAt=0;
  let followGoal:Point|null=null;
  let followRail:FollowClimbRail|null=null;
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
  let groundBreaks=0;
  const bellButton=root.querySelector<HTMLButtonElement>('.kitten-bell')!;
  const choicePanel=root.querySelector<HTMLElement>('.kitten-choice')!;
  let terminalWarningUntil=0;
  let birdLine=0,bellOff=false;
  const birdLines=[
    'Two robins on a date? Looks like lunch to me.',
    'Pip brought a friend. Better tuck in my tail.',
    'Two pairs of eyes. Four very quiet paws.',
    'There’s that pair again. Time to sneak up.',
  ];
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

  function openTerminal(event:Event){
    if(support?.id!=='terminal'||state!=='sit'||root.dataset.windowOpen)return;
    if(clock<terminalWarningUntil){
      terminalWarningUntil=sayUntil=0;
      // Detach before the new window hides the launcher. Otherwise the
      // loss of support during the crouch would trigger the fall reaction.
      if(quiet.matches)placeInitial();
      else{
        const arc=solveJumpArc({x,y},{x:restingX(),y:floorY()},scale);
        support=null;
        facing=arc.vx<0?-1:1;
        setState('crouch',.13,()=>{
          jumpArc=arc;
          setState('jump',arc.duration,placeInitial);
        });
      }
      return;
    }
    event.preventDefault();
    terminalWarningUntil=clock+5;
    nextDecisionAt=terminalWarningUntil;
    speak('I’m blocking Terminal! Drag me off or click again.',5);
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
    const r=document.querySelector('.cat-station-svg')?.getBoundingClientRect();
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

  function restingX(){
    const station=document.querySelector('.cat-station-svg')?.getBoundingClientRect();
    if(!station?.width)return width*0.58;
    return compact?Math.min(Math.max(114,width*.32),station.left-95*scale):station.left-138*scale;
  }

  function refreshSurfaces(force=false){
    if(!force&&clock-lastSurfaceMeasure<0.28&&!surfaceDirty)return;
    lastSurfaceMeasure=clock;
    surfaceDirty=false;
    const resized=width!==window.innerWidth||height!==window.innerHeight;
    width=window.innerWidth;
    height=window.innerHeight;
    compact=width<=760;
    scale=Math.min(compact?0.49:0.9,width/620,height/760);
    surfaces=measureSurfaces(width,height,scale);
    graph=buildNavGraph(surfaces,scale);

    const headroom=minHeadroom(scale);
    // Keep a resting cat on the same part of its perch across resizes.
    if(activeStep?.surfaceId==='tree'){
      const branch=surfaces.find(s=>s.kind==='tree');
      if(!branch){
        if(support){activeStep=null;pendingAfterNav=undefined;setState('sit',0);}
        else startFall();
      }else if(resized&&state==='climb'){
        activeStep.to.y=followRail?clamp(followRail.y,branch.ledgeY+80*scale,floorY()):branch.ledgeY+80*scale;
        y=clamp(y,branch.ledgeY+80*scale,floorY());
        x=trunkGrip(branch,y,width,height,scale).x;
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
      if(!updated||updated.avoid||updated.ledgeY<headroom||updated.element!==support.element){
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
    refreshSurfaces(true);
    const floor=surfaces.find(s=>s.kind==='floor');
    x=restingX();
    y=floor?floor.ledgeY:height-24;
    vx=0;vy=0;peakY=y;
    support=floor??null;
    setState('sit',0);
    nextDecisionAt=clock+3.2+Math.random()*2.5;
  }

  function setState(next:CatBehaviorState,duration=0,done?:()=>void){
    if(next!=='sit')terminalWarningUntil=0;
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

  function navigateTo(goal:Point,isFollow=false){
    refreshSurfaces(true);
    const clampedGoal={x:clamp(goal.x,32*scale,width-32*scale),y:Math.max(minHeadroom(scale),goal.y)};
    const plan=findCatPath({x,y},support?.id??null,clampedGoal,surfaces,graph,scale);
    if(!plan)return false;
    pathSteps=plan.steps;
    activeStep=null;
    if(!pathSteps.length&&!plan.reachable&&!isFollow){
      pendingAfterNav=undefined;
      handleUnreachable(clampedGoal);
      return true;
    }
    advancePathStep();
    return true;
  }

  function handleUnreachable(goal:Point){
    facing=goal.x>=x?1:-1;
    gazeTarget=goal;
    setState('unreachable',1.9,()=>{
      if(following)setState('follow_wait',0);
      else setState('sit',0);
    });
    if(Math.random()<0.55){
      audio.meow(1.08);
      speak('Too high for me!',1.8);
    }else{
      audio.swipe();
    }
  }

  function startClimbToRail(rail:FollowClimbRail){
    followRail=rail;
    const fy=floorY();
    const attachY=Math.max(rail.y,Math.min(fy-20*scale,rail.base));
    if(rail.surfaceId==='tree'){
      const branch=surfaces.find(s=>s.kind==='tree');
      if(branch){
        activeStep={type:'climb',from:{x,y},to:{x:rail.x,y:rail.y},surfaceId:'tree'};
        jumpToTrunk(branch,rail.y);
      }
      return;
    }
    const startJump=solveJumpArc({x,y},{x:rail.x,y:attachY},scale);
    support=null;
    jumpArc=startJump;
    facing=rail.facing;
    setState('crouch',0.12,()=>{
      jumpArc=startJump;
      setState('jump',startJump.duration,()=>{
        activeStep={type:'climb',from:{x:rail.x,y:attachY},to:{x:rail.x,y:rail.y},surfaceId:rail.surfaceId};
        facing=rail.facing;
        setState('climb',0);
      });
    });
  }

  function jumpToTrunk(branch:CatSurface,topY:number){
    facing=1;
    const gripY=Math.max(topY,floorY()-Math.min(105*scale,(floorY()-branch.ledgeY)*.23));
    const grip={x:trunkGrip(branch,gripY,width,height,scale).x,y:gripY};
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
    else setState('idle',.85,crouch);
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
        (following||goingToMilk)&&dist>220*scale?'run':(following||goingToMilk)&&dist>110*scale?'trot':'walk';
      setState(mode,0);
    }else if(next.type==='jump_up'||next.type==='jump_across'||next.type==='jump_down'||next.type==='drop_down'){
      facing=next.to.x>=x?1:-1;
      const targetPt={x:next.to.x,y:Math.max(minHeadroom(scale),next.to.y)};
      if(quiet.matches){
        x=targetPt.x;y=targetPt.y;
        support=surfaces.find(s=>s.id===next.surfaceId)??null;
        advancePathStep();
        return;
      }
      const arc=solveJumpArc({x,y},targetPt,scale);
      setState('crouch',0.13,()=>{
        support=null;
        jumpArc=arc;
        setState('jump',arc.duration);
      });
    }else if(next.type==='climb'){
      const destSurf=surfaces.find(s=>s.id===next.surfaceId);
      if(!destSurf){advancePathStep();return;}
      if(destSurf.kind==='tree'){
        jumpToTrunk(destSurf,destSurf.ledgeY+80*scale);
        return;
      }
      const wallX=next.side==='left'?destSurf.left-14*scale:destSurf.right+14*scale;
      facing=next.side==='left'?1:-1;
      const topY=Math.max(minHeadroom(scale),destSurf.ledgeY+16*scale);
      const attachY=Math.max(topY,Math.min(y,destSurf.bottom));
      const startJump=solveJumpArc({x,y},{x:wallX,y:attachY},scale);
      support=null;
      jumpArc=startJump;
      setState('jump',startJump.duration,()=>{
        activeStep={...next,to:{x:wallX,y:topY}};
        setState('climb',0);
      });
    }
  }

  function triggerCommand(cmd:CatCommand){
    paused=false;
    if(quiet.matches&&cmd!=='Nap'&&cmd!=='Pet'){
      speak('Reduced motion is on.',1.8);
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
          navigateTo({x:clamp(approachX,40*scale,width-40*scale),y:fy},false);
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
          navigateTo({x:destX,y:floor.ledgeY});
        }
        break;
      }
      case 'Play':{
        behavior.spendPlay(0.2);
        const bees=findBees();
        if(bees.length){
          const b=bees[0];
          pendingAfterNav=()=>{
            facing=b.x>=x?1:-1;gazeTarget=b;
            setState('crouch',0.38,()=>setState('pounce',0.42,()=>{
              audio.swipe();
              setState('paw_swipe',0.36,()=>setState('sit',0));
            }));
          };
          navigateTo(b);
          break;
        }
        setState('stretch',0.9,()=>setState('pounce',0.45,()=>setState('sit',0)));
        break;
      }
      case 'Perch':{
        refreshSurfaces(true);
        const pref=surfaces.find(s=>s.id==='terminal')??surfaces.find(s=>s.id==='name');
        if(pref){
          navigateTo({x:(pref.left+pref.right)/2,y:pref.ledgeY});
          speak('Great view!',1.6);
        }
        break;
      }
      case 'Climb':{
        refreshSurfaces(true);
        const high=nextPerch(surfaces,'floor',scale);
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
    // If clinging mid-wall or high up, hop down cleanly then rush to the bowl.
    if(state==='climb'||(!support&&y<floorY()-8)){
      startFall(clamp((spot.x-x)*0.9,-260,260),0);
      return;
    }
    walkToBowl(spot);
  }

  function walkToBowl(spot:Point){
    pendingAfterNav=startDrinkAtBowl;
    if(support?.kind==='floor'){
      pathSteps=[{type:'walk',from:{x,y},to:spot,surfaceId:support.id}];
      advancePathStep();
    }else if(!navigateTo(spot,false)){
      cancelMilk();
      setState('sit',0);
    }
  }

  function visitPerch(target:CatSurface){
    const floor=surfaces.find(s=>s.kind==='floor')!;
    pathSteps=perchSteps({x,y},support,target,floor,scale);
    const scene=target.kind==='tree'&&target.element?treeScenes.get(target.element):undefined;
    const chase=scene?.perched();
    if(chase){
      facing=1;
      speak(bellOff?'No bell. They’ll never hear me coming.':birdLines[birdLine++%birdLines.length],3);
    }
    pendingAfterNav=()=>{
      facing=target.kind==='tree'||target.kind==='terminal'?-1:1;
      setState('sit',0);
      if(target.kind==='floor')groundBreaks=2;
      // Keep text readable by making stops on lettering brief.
      const pause=target.kind==='tagline'?1.5:target.kind==='name'?2.5:4;
      nextDecisionAt=clock+pause+Math.random()*0.75;
    };
    advancePathStep();
  }

  function runAutonomous(){
    if(following||paused||manualNap||quiet.matches||grab||milkActive||state==='held'||state==='fall'||state==='drink')return;
    refreshSurfaces(false);
    if(root.dataset.windowOpen){nextDecisionAt=clock+1;return;}
    const floor=surfaces.find(s=>s.kind==='floor')!;
    const next=nextPerch(surfaces,support?.id,scale);
    if(next&&next.id!==support?.id&&(support?.kind!=='floor'||groundBreaks===0)){
      // Let the pair settle before starting the next circuit.
      if(next.kind==='tree'&&next.element&&treeScenes.get(next.element)?.returning()){
        nextDecisionAt=clock+1;
        return;
      }
      visitPerch(next);
      return;
    }
    groundBreaks=Math.max(0,groundBreaks-1);
    const decision=behavior.decide(floor);
    switch(decision.kind){
      case 'groom':
        setState('groom',2.4+Math.random()*1.8,()=>setState('sit',0));
        break;
      case 'stretch':
        setState('stretch',1.25+Math.random()*0.6,()=>setState('sit',0));
        break;
      case 'yawn':
        setState('yawn',1.1,()=>setState('sit',0));
        break;
      case 'watch_spider':
        gazeTarget=decision.target;
        facing=decision.target.x>=x?1:-1;
        setState('sit',2.8,()=>setState('sit',0));
        break;
      case 'explore':
        pathSteps=[{type:'walk',surfaceId:'floor',from:{x,y},to:decision.target}];
        advancePathStep();
        break;
      default:
        setState('sit',0);
        break;
    }
    nextDecisionAt=clock+5.2+Math.random()*6.8;
  }

  function handlePointerDown(event:PointerEvent){
    if(!event.isPrimary||event.button!==0||paused)return;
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
    if(!choicePanel.hidden)return;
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
    if(!event.isPrimary||paused)return;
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
    if(!event.isPrimary||event.button!==0||paused||grab)return;
    if(event.target instanceof Element&&!event.target.closest('.kitten-panel,.desk-kitten,.cat-station,.cat-bird-button,input,textarea,[contenteditable]')&&
       !root.dataset.windowOpen&&event.timeStamp>=nextReminder&&state!=='fall'&&state!=='land_high'){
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
    manualNap=false;
    emitNapStool(false);
    paused=false;
    cancelMilk();
    audio.meow(1.0);
    speak('Meow! Coming!',2.0);
    refreshSurfaces(true);
    const term=surfaces.find(s=>s.id==='terminal')??surfaces.find(s=>s.id==='window-terminal');
    if(term&&!term.avoid){
      pendingAfterNav=()=>{
        facing=term.left+term.right>x*2?1:-1;
        setState('meow',0.85,()=>setState('sit',0));
      };
      navigateTo({x:(term.left+term.right)/2,y:term.ledgeY});
    }else{
      if(term)gazeTarget={x:(term.left+term.right)/2,y:term.ledgeY};
      setState('meow',0.95,()=>setState('sit',0));
    }
  }

  function updateFollowTarget(goal:Point){
    refreshSurfaces(true);
    const fy=floorY();
    const rail=findFollowClimbRail(goal,surfaces,scale,width,fy,height);
    pendingAfterNav=undefined;
    if(state==='climb'&&(!rail||!followRail||rail.surfaceId!==followRail.surfaceId||(rail.surfaceId!=='tree'&&Math.abs(rail.x-x)>16*scale)||rail.facing!==facing)){
      // Keep the new destination until the paws are back on a surface.
      followPending=goal;
      followGoal=null;
      startFall(clamp((goal.x-x)*1.2,-220,220),0);
      return;
    }

    // If cursor is elevated near a climbable surface, climb vertically!
    if(rail){
      // Already clinging on the same rail? Slide straight up/down to match cursor height.
      if(state==='climb'){
        followRail=rail;
        activeStep={type:'climb',from:{x,y},to:{x:rail.x,y:rail.y},surfaceId:rail.surfaceId};
        return;
      }
      followRail=rail;
      // Walk/run to base of rail, then jump on and climb up!
      const approachX=clamp(rail.x-rail.facing*58*scale,38*scale,width-38*scale);
      if(Math.abs(x-approachX)<46*scale&&Math.abs(y-fy)<24*scale){
        startClimbToRail(rail);
      }else{
        pendingAfterNav=()=>startClimbToRail(rail);
        navigateTo({x:approachX,y:fy},true);
      }
      return;
    }

    followRail=null;
    navigateTo({x:clamp(goal.x,36*scale,width-36*scale),y:fy},true);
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
    audio.setPurr(purr>0.3&&(state==='pet'||state==='drink'));

    behavior.drift(
      dt,
      state==='sleep'?'sleep':state==='pet'||state==='drink'?'pet':state==='walk'||state==='trot'||state==='run'||state==='climb'||state==='jump'?'active':'idle'
    );

    refreshSurfaces(false);
    const headroom=minHeadroom(scale);

    // Follow moving support gently; if it shifts too far or vanishes, complain & fall.
    if(support&&state!=='held'&&state!=='fall'&&state!=='jump'&&state!=='climb'){
      const synced=syncSupportLedge(support,height,scale);
      if(synced.missing||synced.displaced||synced.surface.avoid){
        support=null;
        startFall(facing*-30,0,'displaced');
      }else{
        const dy=synced.surface.ledgeY-support.ledgeY;
        const dx=synced.surface.left-support.left;
        support=synced.surface;
        x=clamp(x+dx,30*scale,width-30*scale);
        y=Math.max(headroom,y+dy);
      }
    }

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
      following&&
      !milkActive&&
      followPending&&
      clock>=followDelayAt&&
      state!=='held'&&
      state!=='fall'&&
      state!=='jump'&&
      state!=='crouch'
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

    if(state==='held'){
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
        audio.thud(res.severity==='high'?0.95:0.4);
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
          audio.thud(0.28);
          if(hit?.kind==='tree')setState('land_low',.16,advancePathStep);
          else advancePathStep();
        }
      }
    }else if(state==='climb'&&activeStep){
      const targetY=Math.max(headroom,activeStep.to.y);
      const dy=targetY-y;
      // The hind legs push in short bursts, with a slower reset between grips.
      const onTrunk=branch&&activeStep.surfaceId==='tree';
      const pull=onTrunk?1-.43*Math.cos(stateAge*2*Math.PI*3.5):1;
      const stepY=Math.sign(dy)*Math.min(Math.abs(dy),(onTrunk?103:CLIMB_SPEED)*scale*dt*pull);
      y=clamp(y+stepY,headroom,floorY());
      if(onTrunk)x=trunkGrip(branch,y,width,height,scale).x;
      vy=stepY/Math.max(dt,0.001);
      if(Math.abs(targetY-y)<4){
        if(followRail){
          // Stay clinging at the mouse height in Follow mode!
          vy=0;
          followStoppedAt=clock;
        }else{
          const destSurf=surfaces.find(s=>s.id===activeStep!.surfaceId)??null;
          if(destSurf?.kind==='tree'){
            // Turn while vertical. The hop, landing and seated pose all face
            // out along the branch, so the hindquarters never swap sides.
            facing=-1;
            const perch={x:(destSurf.left+destSurf.right)/2,y:destSurf.ledgeY};
            jumpArc=solveJumpArc({x,y},perch,scale);
            setState('jump',jumpArc.duration);
          }else if(destSurf&&destSurf.ledgeY>=headroom){
            const rightSide=activeStep.side==='right';
            const ledgeTarget=rightSide?clampToSurface(destSurf.right-20,destSurf,10):clampToSurface(destSurf.left+20,destSurf,10);
            setState('pull_up',0.38,()=>{
              x=ledgeTarget;
              y=destSurf.ledgeY;
              support=destSurf;
              advancePathStep();
            });
          }else{
            startFall(0,0);
          }
        }
      }
    }else if((state==='walk'||state==='trot'||state==='run')&&activeStep){
      const speed=(state==='run'?RUN_SPEED:state==='trot'?TROT_SPEED:WALK_SPEED)*scale;
      const dx=activeStep.to.x-x;
      facing=dx>=0?1:-1;
      const move=Math.sign(dx)*Math.min(Math.abs(dx),speed*dt);
      x+=move;
      vx=move/Math.max(dt,0.001);
      if(support)y=support.ledgeY;
      if(Math.abs(activeStep.to.x-x)<3){
        x=activeStep.to.x;
        advancePathStep();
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

    travelDist=state==='climb'?prevY-y:Math.abs(x-prevX);

    if(state==='drink'){
      gazeTarget={x:x-56*scale,y:y-12};
    }else if(following||state==='follow_wait'||state==='unreachable'||state==='pet'){
      gazeTarget=pointer;
    }else if(state==='sit'||state==='idle'){
      const sp=findSpider();
      if(sp&&Math.hypot(sp.x-x,sp.y-y)<360*scale)gazeTarget=sp;
      else gazeTarget=pointer;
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
    if(motion?.busy){
      nextDecisionAt=clock+1;
      gazeTarget={x:x-100*scale,y:y-50*scale};
    }
    switch(motion?.cue){
      case 'escape':speak('There they go!',.55);break;
      case 'waiting':speak('I’ll wait here. Maybe they’ll come back.',4.1);break;
      case 'miss':speak('Still no robins. Time to move on.',2);break;
      case 'release':speak('You’ve got a kind heart. Fly home, Pip!',3.1);break;
      case 'thanks':speak('That hit the spot. Thanks for helping me!',3.1);break;
      case 'continue':nextDecisionAt=clock;break;
    }
    // One quiet attempt. A new command, a drag or leaving the tree ends it.
    if(bellOff&&(!scene||(!treeStep&&!landing&&!pathSteps.some(step=>step.surfaceId==='tree'))))bellOff=false;
    const offerBell=grounded&&motion?.perched===true&&!quiet.matches&&!bellOff&&!following&&
      !grab&&!milkActive&&!root.dataset.windowOpen&&state==='sit'&&sayUntil<=clock;
    if(bellButton.hidden===offerBell)bellButton.hidden=!offerBell;
    if(offerBell){
      const centre=compact?x+(x<96?84:-87):x;
      bellButton.style.left=clamp(centre,53,width-53)-x+'px';
    }
    const deciding=motion?.prompt===true;
    if(choicePanel.hidden===deciding)choicePanel.hidden=!deciding;
    if(deciding){
      const half=choicePanel.offsetWidth/2+10;
      choicePanel.style.left=clamp(compact?half:x,half,width-half)-x+'px';
      choicePanel.style.top=compact?12-y+'px':Math.min(48*scale,height-y-choicePanel.offsetHeight-10)+'px';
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
        pose.climb=1;
        pose.barkSlope=trunkGrip(branch,y,width,height,scale).slope;
      }
    }
    pose.bellOff=bellOff;
    pose.caughtBird=motion?.carried;
    pose.catchLean=motion?.lean;
    pose.jaw=motion?.jaw;
    if(motion?.meal){
      pose.biteProgress=motion.meal.draw;
      pose.blink=Math.max(pose.blink,motion.meal.blink);
      pose.lipLick=motion.meal.lick;
    }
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
      const left=byTree&&branch?(compact?half+6:width-70*scale-half):
        terminalWarningUntil>clock&&!compact?x-half-18:x;
      const bottom=byTree?(compact?y-74:-bubble.offsetHeight-68*scale):
        y>top+bubble.offsetHeight+8?top:-bubble.offsetHeight-8;
      bubble.style.left=clamp(left,half,width-half)-x+'px';
      bubble.style.bottom=bottom+'px';
    }
  }

  const resizeObserver=new ResizeObserver(()=>{surfaceDirty=true;});
  // The cat, shadow and milk move every frame. Observing their own styles
  // would rebuild the whole navigation graph on every animation frame.
  const mutationObserver=new MutationObserver(()=>{surfaceDirty=true;});

  let raf=0;
  let last=performance.now();
  function frame(now:number){
    raf=requestAnimationFrame(frame);
    if(document.hidden||paused){last=now;return;}
    const delta=now-last;
    if(delta<14)return;
    last=now;
    step(Math.min(0.05,delta/1000));
  }

  function start(){
    if(raf||signal.aborted)return;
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
    window.addEventListener('portfolio:open-terminal',openTerminal,{signal});
    window.addEventListener('portfolio:cat-milk',handleMilkAdded,{signal});
    bellButton.addEventListener('click',()=>{
      if(bellButton.hidden||paused||grab||quiet.matches||support?.kind!=='floor')return;
      bellButton.hidden=true;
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

  placeInitial();
  step(0.016);

  return {
    start,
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
      if(grab?.longPressTimer)clearTimeout(grab.longPressTimer);
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      audio.dispose();
      listeners.abort();
    },
  };
}
