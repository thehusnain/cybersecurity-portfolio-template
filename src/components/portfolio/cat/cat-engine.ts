import {measureFooting} from './cat-footing';
import {enhancedStrideLength} from './cat-gait-enhanced';
import {branchWidth,trunkGrip} from './tree-geometry';
import {treeScenes} from './tree-life';
import {createSquirrelChase} from './squirrel-chase';
import type {BirdChoice,RobinMotion} from './tree-robins';
import {perchSteps} from './cat-route';
import {createBlossom} from './cherry-blossom';
import {createPlay,petalTravelTime,type ToyKind} from './cat-play';
import {drinkingAt,drinkDuration,pouringAt,pourDuration} from './cat-lick';
import {createCatAnimationController,napTiming} from './cat-animation';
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

const branchPrepDuration=2.35;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
function ease(n:number){
  const t=clamp(n,0,1);
  return t*t*(3-2*t);
}
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

// Scale the paws, climb stride and hit target together, including on resize.
const catScale=(width:number,height:number,phone:boolean)=>phone
  ?clamp(Math.min(width/700,height/1250),.36,.58)
  :Math.min(.8,height/850);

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
  const head={x:0,y:0};
  const anim=createCatAnimationController();
  const behavior=createCatBehavior();
  const audio=createCatAudio();
  const squirrel=createSquirrelChase(root);

  let width=window.innerWidth;
  let height=window.innerHeight;
  const phoneLayout=()=>!!getComputedStyle(root).getPropertyValue('--phone');
  let compact=phoneLayout();
  let scale=catScale(width,height,compact);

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

  // Milk bowl state.
  let milkLevel=0;
  let milkActive=false;
  let pour=1;
  let lastLap=0;
  let bowlUnit=1;
  let goingToMilk=false;

  let nextDecisionAt=4.5;
  // Count only time on the desk. Give visitors a full play session before a nap.
  let napIn=75+Math.random()*25;
  let activities=0;
  let nextHuntAt=8;
  let squirrelAt=Infinity;
  let descent:{phase:'look'|'leap'|'bark';turn:number;after?:()=>void}|null=null;
  let tailDrape=0;
  const toy=root.querySelector<HTMLElement>('.kitten-toy')!;
  const flower=createBlossom();
  toy.appendChild(flower.el);
  let toyScale=scale;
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
  // Count visible use, including time spent inside an app. The invitation
  // itself waits for an idle moment on the desktop.
  let starRemaining=70;
  let noticedEmptyBranch=false;
  try{if(sessionStorage.getItem('hf-star-declined'))starRemaining=Infinity}catch{}
  let glance:{target:Point;start:number}|null=null;

  const songPrompt=root.querySelector<HTMLElement>('.kitten-song')!;
  const stopButton=root.querySelector<HTMLButtonElement>('.kitten-stop')!;
  let songAt=11;
  let song:ReturnType<typeof audio.sing>;
  let inviteTimer:number|undefined;

  function endSong(){
    if(!song&&songPrompt.hidden)return;
    window.clearTimeout(inviteTimer);
    song?.stop();
    if(document.activeElement===stopButton||songPrompt.contains(document.activeElement))button.focus({preventScroll:true});
    song=undefined;
    songPrompt.hidden=stopButton.hidden=true;
    nextDecisionAt=clock+1;
  }
  function offerSong(){
    songAt=Infinity;
    songPrompt.hidden=false;
    inviteTimer=window.setTimeout(endSong,7000);
  }
  function perform(){
    if(songPrompt.hidden||root.dataset.windowOpen)return;
    window.clearTimeout(inviteTimer);
    song=audio.sing();
    if(!song){endSong();return;}
    const focusStop=songPrompt.contains(document.activeElement);
    songPrompt.hidden=true;
    stopButton.hidden=false;
    placeCallout(stopButton,x,y,false);
    if(focusStop)stopButton.focus({preventScroll:true});
    facing=1;
    napIn=Math.max(napIn,40);
  }
  let lastPanel:HTMLElement|undefined;
  let anchorX=0,anchorY=0;
  function placeCallout(panel:HTMLElement,catX:number,catY:number,byTree:boolean,bird?:RobinMotion['speech']){
    const x=catX+head.x*scale,y=catY+head.y*scale;
    // Follow movement, but don't make a tap target bob with every breath.
    if(panel===bubble||panel!==lastPanel||Math.hypot(x-anchorX,y-anchorY)>3){
      anchorX=x;
      anchorY=y;
    }
    lastPanel=panel;
    const w=panel.offsetWidth,h=panel.offsetHeight;
    const above=anchorY-31*scale-h-8;
    const beside=anchorX-26*scale-w-9;
    let side=beside>=9&&(byTree||above<8)?'left':above<8?'below':'above';
    let left=side==='left'?beside:clamp(anchorX-w/2,9,width-w-10);
    let top=side==='left'?anchorY-h/2:side==='below'?anchorY+26*scale+9:above;
    if(squirrel.pileEdge&&side==='above'&&anchorX>squirrel.pileEdge+24){
      left=Math.max(left,squirrel.pileEdge+6);
    }
    if(bird&&left<bird.right+10&&left+w>bird.left-10&&top<bird.bottom+10&&top+h>bird.top-10){
      // Slide sideways while the tip can still point to Tommy.
      side='above';
      left=clamp(Math.max(anchorX-w/2,bird.right+10),9,Math.min(width-w-10,anchorX-16));
      top=left>=bird.right+10?above:Math.min(above,bird.top-h-10);
    }
    top=clamp(top,8,height-h-10);
    if(panel.dataset.side!==side)panel.dataset.side=side;
    panel.style.setProperty('--tip',anchorX-left+'px');
    panel.style.transform=`translate3d(${left-catX}px,${top-catY}px,0)`;
  }
  function musicPlaying(){
    return Array.from(document.querySelectorAll<HTMLAudioElement>('audio[data-portfolio-music]'))
      .some(player=>!player.paused);
  }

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
    glance=null;
    bubble.textContent=text;
    sayUntil=clock+seconds;
  }

  function lookUp(target:Point,line:string){
    facing=target.x<x?-1:1;
    speak(line,3.8);
    glance={target,start:clock};
    nextDecisionAt=Math.max(nextDecisionAt,sayUntil+.6);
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
    window.dispatchEvent(new CustomEvent('portfolio:cat-milk-progress',{detail:{level,drinking,ripple,pour}}));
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
    pour=1;
    pendingAfterNav=undefined;
    milkLevel=0;
    emitMilkProgress(0,false);
  }

  function clearFloorX(target:number){
    return footing.clear(Math.max(target,squirrel.pileEdge+65*scale),width);
  }

  function trunkBase(){
    return compact?floorY():height;
  }

  function routeToBranch(branch:CatSurface){
    return perchSteps({x,y:floorY()},branch,scale,trunkBase());
  }

  function restingX(){
    return clearFloorX(width*(compact?.32:.35));
  }

  function refreshSurfaces(force=false){
    if(!force&&clock-lastSurfaceMeasure<0.28&&!surfaceDirty)return;
    lastSurfaceMeasure=clock;
    surfaceDirty=false;
    const previousWidth=width;
    const resized=width!==window.innerWidth||height!==window.innerHeight;
    width=window.innerWidth;
    height=window.innerHeight;
    if(resized||force)compact=phoneLayout();
    scale=catScale(width,height,compact);
    surfaces=measureSurfaces(width,height,scale);
    footing=measureFooting(floorY(),scale);
    const tree=surfaces.find(s=>s.kind==='tree');
    if((resized||!tree||quiet.matches)&&squirrel.clear(false)){
      support=surfaces.find(s=>s.kind==='floor')!;
      x=restingX();y=floorY();
      setState('sit');
      nextDecisionAt=clock+3;
    }
    squirrel.layout(tree,trunkBase(),quiet.matches||clock<squirrelAt);
    surfaces.push(...squirrel.ledges);

    if(play&&resized)stopPlay();
    if(resized&&activeStep?.type==='walk'&&previousWidth){
      // A rotation can put the old destination beyond the new screen edge.
      const branch=surfaces.find(s=>s.kind==='tree');
      const spot=goingToMilk&&bowlSpot();
      if(branch&&pathSteps[0]?.surfaceId==='tree'){
        const approach=routeToBranch(branch);
        activeStep.to=approach[0].to;
        pathSteps[0]=approach[1];
      }else{
        activeStep.to=spot||{x:clearFloorX(activeStep.to.x*width/previousWidth),y:floorY()};
      }
    }
    const headroom=minHeadroom(scale);
    // Keep a resting cat on the same part of its perch across resizes.
    if(activeStep?.surfaceId==='tree'){
      const branch=surfaces.find(s=>s.kind==='tree');
      if(!branch){
        if(support){activeStep=null;pendingAfterNav=undefined;setState('sit',0);}
        else startFall();
      }else if(resized&&state==='jump'&&!descent&&!support){
        // Re-aim a jump in progress at the new perch.
        jumpToPerch();
      }else if(resized&&state==='climb'){
        activeStep.to.y=descent?floorY():branch.ledgeY+80*scale;
        y=clamp(y,branch.ledgeY+80*scale,floorY());
        x=trunkGrip(branch,y,trunkBase(),scale).x;
        if(descent)descent.turn=1;
      }
    }
    if(goingToMilk&&!document.querySelector('.cat-station-svg'))cancelMilk();
    if(state==='drink'){
      const spot=bowlSpot();
      if(spot){x=spot.x;y=spot.y;}
      else {cancelMilk();setState('sit',0);}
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
    if(state!==next&&(next==='groom'||next==='stretch'||next==='climb'||next==='walk'||next==='pounce'||next==='scratch'||next==='drink'))activities++;
    if(next!=='sit')endSong();
    if(state!==next)audio.action(next,support?.kind==='tree',bellOff,squirrel.active);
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
  }

  function startFall(initVx=0,initVy=0,reason:'drop'|'displaced'='drop'){
    descent=null;
    stopPlay();
    support=null;
    activeStep=null;
    pathSteps=[];
    jumpArc=null;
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

  function onTree(){
    return !!descent||support?.kind==='tree'||(activeStep?.surfaceId==='tree'&&!support);
  }

  function leavePile(after:()=>void){
    const floor=surfaces.find(s=>s.kind==='floor')!;
    const end={x:clearFloorX(squirrel.pileEdge+80*scale),y:floor.ledgeY};
    support=null;
    facing=1;
    jumpArc=solveJumpArc({x,y},end,scale);
    setState('jump',jumpArc.duration,()=>{
      support=floor;
      setState('land_low',.2,after);
    });
  }

  function landFromTree(){
    const after=descent?.after;
    descent=null;
    activeStep=null;
    support=surfaces.find(s=>s.kind==='floor')!;
    y=support.ledgeY;
    setState('land_low',.33,()=>{
      facing=-1;
      setState('sit',0);
      nextDecisionAt=clock+1.2;
      if(after){after();return;}
      const branch=surfaces.find(s=>s.kind==='tree');
      if(misses!==1&&branch&&footing.inPetalPath(x)&&floorY()-branch.ledgeY>187*scale&&!quiet.matches&&!root.dataset.windowOpen){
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
    facing=-1;
    if(support?.kind==='tree'){
      descent={phase:'look',turn:0,after};
      activeStep=null;
      setState('crouch',branchPrepDuration,()=>{
        if(!descent)return;
        const to={x:clearFloorX(x-Math.min(width*.27,335*scale)),y:floorY()};
        descent.phase='leap';
        support=null;
        jumpArc=solveJumpArc({x,y},to,scale,0,true);
        setState('jump',jumpArc.duration,landFromTree);
      });
      return;
    }
    descent={phase:'bark',turn:1,after};
    activeStep={type:'climb',surfaceId:'tree',from:{x,y},to:{x,y:floorY()}};
    support=null;
    setState('climb',0);
  }

  function jumpToPerch(){
    const branch=surfaces.find(s=>s.kind==='tree');
    if(!branch){startFall();return;}
    support=null;
    const start={x:clamp(x,0,width),y:Math.min(y,floorY())};
    const perch={x:(branch.left+branch.right)/2,y:branch.ledgeY};
    jumpArc=solveJumpArc(start,perch,scale,0,true);
    setState('jump',jumpArc.duration);
  }

  function jumpToTrunk(branch:CatSurface,topY:number){
    facing=1;
    const gripY=Math.max(topY,floorY()-Math.min(105*scale,(floorY()-branch.ledgeY)*.23));
    const grip={x:trunkGrip(branch,gripY,trunkBase(),scale).x,y:gripY};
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
    setState('idle',bellOff?.4:misses===0?.85:misses%2?1.35:2,crouch);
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
      setState('sit',0);
      return;
    }

    const dist=Math.hypot(next.to.x-x,next.to.y-y);
    if(next.type==='walk'){
      facing=next.to.x>=x?1:-1;
      const mode:CatBehaviorState=
        goingToMilk&&dist>220*scale?'run':goingToMilk&&dist>110*scale?'trot':
        pathSteps[0]?.surfaceId==='tree'&&!misses&&dist>420*scale?'trot':'walk';
      setState(mode,0);
    }else{
      const branch=surfaces.find(s=>s.id===next.surfaceId);
      if(branch)jumpToTrunk(branch,branch.ledgeY+80*scale);
      else advancePathStep();
    }
  }

  function pet(keyboard:boolean){
    if(squirrel.active)return;
    if(!keyboard&&dragging){dragging=false;return;}
    if(grab||play||activeStep||milkActive||onTree()||!choicePanel.hidden)return;
    if(state!=='sit'&&state!=='sleep'&&state!=='lie_down')return;
    napIn=Math.max(napIn,30);
    behavior.boostAffection(.18);
    audio.chirp();
    speak(state==='sit'?RUB_REACTIONS[rubMsgIndex++%RUB_REACTIONS.length]:'Oh, hi! I was just resting my eyes.',2.2);
    setState('pet',1.65,()=>setState('sit',0));
    nextDecisionAt=clock+3;
  }

  function chaseRobins(){
    if(onTree()||grab)return;
    if(support?.kind==='pile'){leavePile(chaseRobins);return;}
    stopPlay();
    cancelMilk();
    napIn=Math.max(napIn,30);
    pendingAfterNav=undefined;
    activeStep=null;
    pathSteps=[];
    if(!support&&y<floorY()-6){
      const floor=surfaces.find(s=>s.kind==='floor');
      if(floor){
        jumpArc=solveJumpArc({x,y},{x,y:floor.ledgeY},scale);
        setState('jump',jumpArc.duration,()=>{
          support=floor;
          y=floor.ledgeY;
          chaseRobins();
        });
        return;
      }
    }
    refreshSurfaces(true);
    const high=surfaces.find(s=>s.kind==='tree');
    if(high)visitPerch(high);
    else setState('sit',0);
  }

  function startDrinkAtBowl(){
    if(!milkActive)return;
    const spot=bowlSpot();
    if(!spot){cancelMilk();setState('sit',0);return;}
    x=spot.x;
    y=spot.y;
    support=surfaces.find(s=>s.kind==='floor')??null;
    facing=-1;
    if(pour<1){
      if(state!=='sit')setState('sit');
      return;
    }
    goingToMilk=false;
    purr=0.8;
    audio.setPurr(true);
    lastLap=0;
    speak('Mlem, mlem…',1.8);
    emitMilkProgress(milkLevel,true);
    setState('drink',drinkDuration);
  }

  function handleMilkAdded(){
    if(squirrel.active||milkActive||!bowlSpot()||grab)return;
    stopPlay();
    pendingAfterNav=undefined;
    napIn=Math.max(napIn,30);
    pour=quiet.matches?1:0;
    milkLevel=pour;
    milkActive=true;
    dragging=false;
    behavior.boostAffection(0.18);
    audio.chirp();
    speak('Milk? On my way!',1.8);
    emitMilkProgress(milkLevel,false);
    if(support?.kind==='pile'){leavePile(approachMilk);return;}
    if(onTree()){climbDown(approachMilk);return;}
    approachMilk();
  }

  function approachMilk(){
    if(!milkActive)return;
    const spot=bowlSpot();
    if(!spot){cancelMilk();return;}
    goingToMilk=true;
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
    toyScale=scale;
    if(kind==='petal'){
      const branch=surfaces.find(s=>s.kind==='tree');
      const scene=branch?.element&&treeScenes.get(branch.element);
      if(!branch||!scene||!footing.inPetalPath(x)){
        setState('sit',0);
        nextDecisionAt=clock+2;
        done?.();
        return;
      }
      // The cat stays put. A small drift crosses the open floor, with one
      // petal continuing into the two paw taps.
      const unit=(branch.right-branch.left)/branchWidth;
      toyScale=Math.max(.55,unit);
      toyStart={x:(branch.left+14*unit-x)/scale,y:(y-branch.ledgeY+9*unit)/scale};
      scene.driftTo(x+40*scale,y,petalTravelTime(toyStart));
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
    pathSteps=routeToBranch(target);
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
    if(support?.kind==='pile'){nextDecisionAt=clock+2;return;}
    if(song||!songPrompt.hidden||quiet.matches||grab||milkActive||state==='held'||state==='fall'||state==='drink')return;
    refreshSurfaces(false);
    if(root.dataset.windowOpen){nextDecisionAt=clock+1;return;}
    const floor=surfaces.find(s=>s.kind==='floor')!;
    if(support?.kind==='tree'){climbDown();return;}
    // A chase with a perch stop can last over 30 seconds. Keep playing
    // on the floor if the invitation is due during the next hunt.
    if(clock>=nextHuntAt&&starRemaining>0&&starRemaining<22&&document.querySelector('.star-count[data-invite]')){
      nextHuntAt=clock+starRemaining+1;
    }
    const branch=surfaces.find(s=>s.kind==='tree');
    const scene=branch?.element?treeScenes.get(branch.element):undefined;
    if(napIn<=0&&activities>=4&&support?.kind==='floor'&&!scene?.solo()&&clock>=sayUntil){
      napIn=110+Math.random()*50;
      activities=0;
      const settle=()=>{
        facing=x<width/2?1:-1;
        setState('lie_down',napTiming.settle,()=>setState('sleep',19+Math.random()*8,()=>{
          nextDecisionAt=clock+5;
          setState('sit',napTiming.wake,()=>setState('yawn',1.65,()=>setState('sit',0)));
        }));
      };
      const spot=clearFloorX(x);
      if(Math.abs(x-spot)>5){pendingAfterNav=settle;navigateTo({x:spot,y:floorY()});}
      else settle();
      return;
    }
    if(branch&&scene?.perched()){
      if(clock>=nextHuntAt){visitPerch(branch);return;}
      if(scene.solo()){
        nextDecisionAt=nextHuntAt;
        return;
      }
    }
    const decision=behavior.decide(floor,x,!!branch&&footing.inPetalPath(x));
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
    if(squirrel.active||!event.isPrimary||event.button!==0||!choicePanel.hidden)return;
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
    napIn=Math.max(napIn,30);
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
    if(song||!songPrompt.hidden||descent||!choicePanel.hidden||play||activeStep||state==='land_high'||state==='get_up')return;
    if(grab||milkActive||state==='held'||state==='fall'||state==='jump'||state==='climb'||state==='drink')return;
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
        napIn=Math.max(napIn,30);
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
    if(!event.isPrimary||root.dataset.windowOpen||squirrel.active)return;
    pointer={x:event.clientX,y:event.clientY};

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
    const ny=clamp(event.clientY+grab.dy,headroom,compact?floorY():height-14);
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
    grab=null;
    if(!wasDragging)return;
    sayUntil=0;
    // A pointer can be inside the stack while the paws extend below
    // it. Put Tommy on the topmost icon in that column in either case.
    const pile=squirrel.ledges;
    if(pile.length){
      const pad=surfaceBelow(x,0,pile)??surfaceBelow(event.clientX,0,pile);
      if(pad&&y>=pad.ledgeY-12*scale){
        support=pad;
        x=(pad.left+pad.right)/2;
        y=pad.ledgeY;
        setState('land_low',.25,()=>setState('sit'));
        return;
      }
    }
    if(quiet.matches){
      const hit=surfaceBelow(x,y,surfaces,8)??surfaces.find(s=>s.kind==='floor')??null;
      if(hit){x=clampToSurface(x,hit,12);y=hit.ledgeY;support=hit;}
      setState('sit',0);
      return;
    }

    startFall(releaseVx,releaseVy,'drop');
  }

  function handleTerminalMeow(){
    if(squirrel.active)return;
    behavior.notifyTerminalMeow();
    stopPlay();
    audio.meow();
    speak('Meow! I hear you.',2);
    if(state==='sit')setState('meow',.85,()=>setState('sit',0));
  }

  function updateShadow(){
    const hit=surfaceBelow(x,y-2,surfaces,6);
    const sy=hit?hit.ledgeY:floorY();
    const heightAbove=Math.max(0,sy-y);
    const fade=clamp(1-heightAbove/(260*scale),0.08,1);
    const sScale=clamp(1-heightAbove/(420*scale),0.38,1)*scale;
    shadowEl.style.transform=`translate3d(${x}px,${sy}px,0) translate(-50%,-50%) rotate(${support?.angle??0}rad) scale(${sScale},${sScale*0.32})`;
    shadowEl.style.opacity=String(state==='held'?fade*0.55:fade*0.72);
    return sy;
  }

  function step(dt:number){
    clock+=dt;
    if(!song&&!root.dataset.windowOpen&&!grab&&!quiet.matches&&state!=='sleep')napIn-=dt;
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
    if(pour<1){
      pour=quiet.matches?1:Math.min(1,pour+dt/pourDuration);
      const filling=pouringAt(pour);
      milkLevel=filling.level;
      emitMilkProgress(milkLevel,false,filling.ripple);
    }
    if(goingToMilk&&support&&state==='sit'){
      const spot=bowlSpot();
      if(spot){
        if(Math.hypot(x-spot.x,y-spot.y)<26*scale)startDrinkAtBowl();
        else walkToBowl(spot);
      }else{
        cancelMilk();
      }
    }

    let travelDist=0;
    const prevX=x,prevY=y;
    const branch=surfaces.find(s=>s.kind==='tree');

    if(squirrel.due&&branch&&support?.kind==='floor'&&!root.dataset.windowOpen&&
      !grab&&!milkActive&&!activeStep&&!song&&!quiet.matches&&
      (squirrel.pending||state==='sit'&&!onStateDone&&!play&&songPrompt.hidden&&clock>=sayUntil&&
        !document.querySelector('.tray-reader, .guide aside, .music-popover, .star-note, .desktop-shortcuts :is(:hover,:focus-visible)'))){
      if(squirrel.pending){
        endSong();
        stopPlay();
        sayUntil=0;
        setState('sit');
      }
      squirrel.begin(x,width,floorY(),scale,compact);
    }
    const pursuit=squirrel.tick(dt);
    if(squirrel.ledges.length&&!surfaces.some(s=>s.kind==='pile'))surfaces.push(...squirrel.ledges);
    if(support?.kind==='pile'){
      x=(support.left+support.right)/2;
      y=support.ledgeY;
    }
    const action=play&&!quiet.matches&&!root.dataset.windowOpen?play(dt):null;
    if(play&&!action){
      const done=afterPlay;
      stopPlay();
      const space=clearFloorX(x);
      if(done)done();
      else if(!quiet.matches&&!root.dataset.windowOpen&&Math.abs(space-x)>5)navigateTo({x:space,y});
    }
    if(pursuit){
      support=null;
      x=pursuit.x;y=pursuit.y;facing=pursuit.facing;
      if(pursuit.landed){
        support=surfaces.find(s=>s.kind==='floor')!;
        facing=1;
        setState('land_high',.46,()=>{
          setState('get_up',.88,()=>setState('sit'));
          speak(compact?'Sorry, Husnain! I dropped your name chasing that squirrel.':'Sorry, it was the squirrel’s fault! I thought those icons were stairs.',compact?3.6:4.5);
        });
        nextDecisionAt=clock+5;
        nextHuntAt=Math.max(nextHuntAt,clock+9);
        songAt=Math.max(songAt,clock+6);
      }else{
        if(state!==pursuit.state)setState(pursuit.state);
        vx=(x-prevX)/dt;vy=(y-prevY)/dt;
      }
    }else if(action){
      if(action.state!==state)setState(action.state,action.duration);
      facing=action.facing;
      x=action.x;
      vx=(x-prevX)/Math.max(.001,dt);
      const blossom=toy.dataset.kind==='petal';
      if(blossom)flower.draw(action.angle,action.tilt,action.phase);
      toy.style.transform=`translate3d(${action.dx}px,${action.dy}px,0) rotate(${blossom?0:action.angle}rad) scale(${toyScale})`;
      toy.style.opacity=String(action.opacity);
      if(action.hit)audio.swipe(toy.dataset.kind);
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
        if(support.kind==='pile'){
          x=(support.left+support.right)/2;
          setState('land_low',.25,()=>setState('sit'));
        }else if(goingToMilk){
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
      const grip=trunkGrip(branch,y,trunkBase(),scale);
      if(descent){
        descent.turn=ease((targetY-y)/(44*scale));
        x=grip.x-34*scale*(1-descent.turn);
      }else x=grip.x;
      vy=(y-prevY)/Math.max(dt,.001);
      if(Math.abs(targetY-y)<2){
        if(descent){
          landFromTree();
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
      }else if(state==='sit'&&!milkActive&&clock>=nextDecisionAt){
        runAutonomous();
      }
    }

    // Hard final safety clamp so the full cat is NEVER cut off at top or sides.
    x=clamp(x,34*scale,width-34*scale);
    y=clamp(y,headroom,height-10);

    travelDist=state==='climb'?Math.abs(y-prevY):Math.abs(x-prevX);

    if(pursuit){
      gazeTarget=pursuit.target;
      if(pursuit.grip)travelDist=Math.hypot(x-prevX,y-prevY);
    }else if(action){
      gazeTarget={x:x+action.dx,y:y+action.dy};
    }else if(state==='drink'){
      gazeTarget={x:x-56*scale,y:y-12};
    }else if(state==='unreachable'||state==='pet'||state==='sit'||state==='idle'){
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
    const seated=contact==='perch'&&state==='sit';
    const landing=contact==='perch'||(treeStep&&state==='jump'&&!onStateDone&&
      (!compact||!!jumpArc&&jumpArc.elapsed>=jumpArc.duration*.72));
    const grounded=support?.kind==='floor';
    if((!songPrompt.hidden||song)&&(!audio.canSing()||!grounded||milkActive||activeStep))endSong();
    const voice=song?.frame(dt);
    if(song&&!voice)endSong();
    squirrel.listenToSong(voice?.time??0,!!scene?.perched());
    const motion=scene?.update(dt,contact,y,quiet.matches,grounded,seated,scale,bellOff,landing,{
      napAge:state==='sleep'?stateAge:0,songTime:voice?.time??0,
      carried:state==='held'||(state==='fall'&&dragging&&fallReason==='drop'),
      squirrel:!!pursuit,
    });
    if(!song&&motion)audio.birds(motion,dt);
    if(motion?.busy){
      nextDecisionAt=clock+1;
      gazeTarget={x:x-100*scale,y:y-50*scale};
    }
    switch(motion?.cue){
      case 'lift':
        sayUntil=0;
        break;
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
    // Let the robins resettle after Tommy's first miss and give visitors
    // a moment to remove the bell before the squirrel can startle them.
    if(squirrelAt===Infinity&&misses>0&&grounded&&motion?.perched){
      squirrelAt=clock+6;
    }
    if(motion?.touchdown&&misses&&grounded&&clock>=sayUntil&&!milkActive&&!song&&songPrompt.hidden&&!glance){
      speak(misses===1?'They’re back! Take off my bell so they can’t hear me.':'Want to help? Take off my bell for a silent climb.',3.2);
      nextDecisionAt=Math.max(nextDecisionAt,clock+10);
    }
    // The last robin won't return after a miss. Offer the quiet approach
    // on its very first visit, with time to see it search for Pip.
    if(motion?.touchdown&&motion.solo)nextHuntAt=clock+24;
    const idle=grounded&&state==='sit'&&!onStateDone&&!activeStep&&!grab&&!play&&!milkActive&&
      !root.dataset.windowOpen&&!song&&songPrompt.hidden&&sayUntil<=clock&&!motion?.busy;
    if(idle&&branch&&motion?.empty&&!noticedEmptyBranch){
      noticedEmptyBranch=true;
      lookUp({x:(branch.left+branch.right)/2,y:branch.top},'No more robins. That branch is awfully quiet.');
    }else if(idle&&(starRemaining<=0||clock>=songAt)&&
      !document.querySelector('.tray-reader, .guide aside, .music-popover, .star-note')){
      const star=document.querySelector<HTMLElement>('.star-count');
      if(starRemaining<=0&&star?.hasAttribute('data-invite')){
        const r=star.getBoundingClientRect();
        lookUp({x:r.left+r.width/2,y:r.top},'Enjoying the portfolio? Tap the star up there!');
        star.dispatchEvent(new Event('mochi-invite'));
        starRemaining=Infinity;
        songAt=Math.max(songAt,clock+8.5);
      }else{
        if(starRemaining<=0&&star)starRemaining=Infinity;
        if(clock>=songAt&&(!branch||quiet.matches||clock>=squirrelAt+2)){
          if(audio.canSing()&&!musicPlaying())offerSong();
          else songAt=clock+4;
        }
      }
    }
    if(glance&&(clock>=sayUntil||state!=='sit'||!grounded||grab||play))glance=null;
    if(glance)gazeTarget=glance.target;
    const offerBell=idle&&songPrompt.hidden&&!glance&&motion?.perched===true&&(misses>0||motion.solo)&&!quiet.matches&&!bellOff;
    if(bellButton.hidden===offerBell){
      if(offerBell){
        const detail=motion.solo?'for one quiet try':'and try again';
        bellButton.querySelector('span')!.textContent=detail;
        bellButton.setAttribute('aria-label','Remove bell '+detail);
      }
      bellButton.hidden=!offerBell;
    }
    const deciding=motion?.prompt===true;
    if(choicePanel.hidden===deciding){
      if(deciding)choiceText.textContent=motion.solo?'I caught the last robin. What now?':'I caught Pip! What now?';
      choicePanel.hidden=!deciding;
    }
    if(branch&&approaching)gazeTarget={x:(branch.left+branch.right)/2,y:branch.top-24*scale};

    const distToFloor=Math.max(0,floorY()-y);
    const darkBackdrop=Boolean(document.querySelector('.book-site[data-dark-wallpaper]'));
    const mood=behavior.mood(overPet,state==='land_high'||state==='get_up');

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

    audio.move(state,pose.stride,pose.lick,bellOff,pursuit?.step);
    if(glance){
      const look=quiet.matches?1:ease((clock-glance.start)/.5)*ease((sayUntil-clock)/.45);
      const angle=Math.atan2(y-85*scale-glance.target.y,Math.abs(glance.target.x-x));
      pose.lookUp=look*clamp(angle,.48,.92);
      pose.turn=lerp(pose.turn,.95,look);
      pose.gazeX=lerp(pose.gazeX,1,look);
      pose.gazeY=lerp(pose.gazeY,-1,look);
      pose.wave=quiet.matches?0:look;
    }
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
        pose.barkSlope=facing*trunkGrip(branch,y,trunkBase(),scale).slope*pose.climb;
      }
    }
    if(descent?.phase==='look'||descent?.phase==='leap'){
      // Eyes lead the shoulders. Hold the low look long enough to read it,
      // rock back onto the haunches, then push through the same four paws.
      const flight=jumpArc?jumpArc.elapsed/jumpArc.duration:0;
      const age=jumpArc?branchPrepDuration:stateAge;
      const focus=ease(age/.42)*(1-ease((flight-.65)/.35));
      const load=ease((age-1.75)/.52);
      pose.stance=ease(age/.62);
      pose.brace=load*(1-ease(flight/.21));
      pose.peer=ease((age-.36)/.82)*(1-.52*load)*(1-ease(flight/.95));
      pose.gazeX=lerp(pose.gazeX,.5,focus);
      pose.gazeY=lerp(pose.gazeY,1,focus);
      pose.blink*=1-focus;
      pose.crouch=0;
      if(jumpArc){
        pose.bound=flight;
        pose.air=1;
      }
    }
    // The last step has already brought the torso level with the floor.
    if(!treeStep)pose.climb=0;
    if(pursuit&&!pursuit.landed){
      pose.climb=pursuit.grip;
      if(pursuit.grip)pose.gait='climb';
      if(pursuit.bound!==undefined){
        pose.air=1;
        if(!pose.climb)pose.bound=pursuit.bound;
      }
    }
    // Let the tail settle over the branch on landing, then lift as
    // the hind paws leave it. A drag releases the perch immediately.
    const perched=support?.kind==='pile'||contact==='perch'&&(!descent||stateAge<.58);
    tailDrape=quiet.matches?Number(perched):perched?Math.min(1,tailDrape+dt/.32):
      descent?Math.max(0,tailDrape-dt/.65):0;
    pose.tailDrape=tailDrape*tailDrape*(3-2*tailDrape);
    pose.perchAngle=support?.angle;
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
    if(voice){
      const rise=quiet.matches?1:ease((voice.time+.84)/.75)*ease(voice.remaining/.5);
      pose.song={time:voice.time,rise,mouth:voice.mouth,still:quiet.matches};
    }
    const prompt=deciding?choicePanel:!songPrompt.hidden?songPrompt:
      !stopButton.hidden?stopButton:offerBell?bellButton:undefined;
    bubble.hidden=!!prompt||sayUntil<=clock;
    const panel=prompt??(bubble.hidden?undefined:bubble);
    painter(pose,panel?head:undefined);
    updateShadow();
    shadowEl.style.translate=contact==='perch'&&motion?`${motion.x}px ${motion.y}px`:'';

    const catX=x+(motion?.x??0),catY=y+(motion?.y??0);
    root.style.transform=`translate3d(${catX}px,${catY}px,0)`;
    squirrel.positionReset(catX,catY,scale,width);
    root.style.setProperty('--kitten-scale',String(scale));

    if(panel)placeCallout(panel,catX,catY,(seated||climbing||landing)&&!motion?.departing,motion?.speech);
    else lastPanel=undefined;
  }

  const resizeObserver=new ResizeObserver(()=>{surfaceDirty=true;});
  // Observe structural changes only. The cat, shadow and milk move every frame.
  const mutationObserver=new MutationObserver(()=>{surfaceDirty=true;});

  let raf=0;
  let last=performance.now();
  let lastFlutter=last;
  function frame(now:number){
    raf=requestAnimationFrame(frame);
    // Resume at the same point, even if a window opened mid-jump.
    const chase=onTree()||activeStep?.surfaceId==='tree'||pathSteps.some(step=>step.surfaceId==='tree');
    // Keep lightweight blossoms at the display refresh rate even when a
    // high-refresh display skips a redraw of the much larger cat canvas.
    const paused=root.dataset.windowOpen&&(chase||play||squirrel.active);
    if(!document.hidden&&!paused&&!quiet.matches){
      const ledge=surfaces.find(s=>s.kind==='tree')?.element;
      if(ledge)treeScenes.get(ledge)?.flutter(clamp((now-lastFlutter)/1000,0,.05));
    }
    lastFlutter=now;
    const delta=now-last;
    if(delta<14&&!(play&&toy.dataset.kind==='petal'))return;
    last=now;
    if(document.hidden)return;
    starRemaining-=delta/1000;
    if(paused)return;
    step(Math.min(0.05,delta/1000));
  }

  function start(){
    if(listeners)return;
    listeners=new AbortController();
    const {signal}=listeners;
    audio.enable(signal);
    squirrel.listen(signal,()=>{
      const interrupted=squirrel.clear(!quiet.matches);
      surfaces=surfaces.filter(s=>s.kind!=='pile');
      if(interrupted||support?.kind==='pile'){
        startFall(120*scale,0,'displaced');
        nextDecisionAt=clock+3;
      }
    });
    songPrompt.querySelector('[data-sing]')!.addEventListener('click',perform,{signal});
    songPrompt.querySelector('[data-skip]')!.addEventListener('click',endSong,{signal});
    stopButton.addEventListener('click',endSong,{signal});
    window.addEventListener('keydown',event=>{if(event.key==='Escape')endSong();},{signal});
    document.addEventListener('play',event=>{
      if(event.target instanceof HTMLAudioElement&&event.target.hasAttribute('data-portfolio-music'))endSong();
    },{signal,capture:true});
    document.addEventListener('visibilitychange',()=>{
      lastFlutter=last=performance.now();
      if(document.hidden)endSong();
    },{signal});
    audio.setMuted(!!root.dataset.windowOpen);
    resizeObserver.observe(document.body);
    mutationObserver.observe(document.body,{childList:true,subtree:true});
    button.addEventListener('pointerdown',handlePointerDown,{signal});
    window.addEventListener('pointermove',handlePointerMove,{signal});
    window.addEventListener('pointerup',handlePointerUp,{signal});
    window.addEventListener('pointercancel',handlePointerUp,{signal});
    window.addEventListener('resize',()=>{
      surfaceDirty=true;
      refreshSurfaces(true);
    },{signal});
    window.addEventListener('scroll',()=>{surfaceDirty=true;},{signal,passive:true});
    window.addEventListener('portfolio:cat-meow',handleTerminalMeow,{signal});
    window.addEventListener('portfolio:cat-milk',handleMilkAdded,{signal});
    bellButton.addEventListener('click',()=>{
      if(bellButton.hidden||grab||quiet.matches||support?.kind!=='floor')return;
      bellButton.hidden=true;
      button.focus({preventScroll:true});
      bellOff=true;
      chaseRobins();
    },{signal});
    window.addEventListener('portfolio:chase-pip',()=>{
      if(squirrel.active||grab||root.dataset.windowOpen||activeStep?.surfaceId==='tree'||pathSteps.some(step=>step.surfaceId==='tree'))return;
      if(quiet.matches){speak('The robins are safe. I’m on a snack break.',2.6);return;}
      chaseRobins();
    },{signal});
    quiet.addEventListener('change',()=>{surfaceDirty=true;refreshSurfaces(true);},{signal});

    // The viewport or fonts may have changed during loading.
    if(width!==innerWidth||height!==innerHeight)placeInitial();
    else surfaceDirty=true;
    lastFlutter=last=performance.now();
    raf=requestAnimationFrame(frame);
  }

  function stop(){
    endSong();
    if(squirrel.clear(false)||support?.kind==='pile')placeInitial();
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
    setWindowOpen(open:boolean){if(open)endSong();audio.setMuted(open||!listeners);},
    choose,pet,
    destroy(){
      stop();
      flower.el.remove();
      audio.dispose();
    },
  };
}
