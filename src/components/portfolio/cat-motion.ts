import {catPainter,type CatPose} from './cat-painter';
import {climbTarget,type Point} from './cat-follow';
import {strideLength} from './cat-gait';
import {enableDesktopDrag} from './desktop-drag';

export type CatAction='Walk'|'Climb'|'Perch'|'Follow'|'Nap'|'Pet';
type Motion='walk'|'sit'|'climb'|'jump'|'toss'|'land'|'stand'|'carry'|'perch'|'nap'|'pet'|'follow';
const limit=(v:number,low:number,high:number)=>Math.max(low,Math.min(high,v));
const ease=(t:number)=>t*t*(3-2*t);
const anticipationTime=.14;
const walkSpeed=132;
const perchSeconds=8;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const wave=(t:number)=>Math.sin(t*Math.PI);

export function mountCat(root:HTMLDivElement,button:HTMLButtonElement,canvas:HTMLCanvasElement,bubble:HTMLSpanElement){

  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const listeners=new AbortController();
  const {signal}=listeners;
  enableDesktopDrag(signal);
  const paint=catPainter(canvas);
  let blinkAt=2.5;
  const pose:CatPose={time:0,stride:0,gait:'walk',tailLift:0,facing:1,gazeX:0,gazeY:0,stance:0,reach:0,brace:0,walk:0,climb:0,air:0,hang:0,
    sleep:0,pet:0,squash:0,swing:0,blink:0,wave:0,dizzy:0};
  let width=0,height=0,scale=1,ground=0,home=0,compact=false;
  let x=0,y=0,origin={x,y},goal={x,y},cursor={x,y};
  let state:Motion='sit',age=0,duration=0,then:(()=>void)|undefined;
  let wallLeap:'onto'|'off'|null=null;
  let speedX=0,speedY=0,clock=0,sayUntil=0,landed=-1,grumpyUntil=0;
  let nextWalk=10,round=0,manualNap=false;
  let trail:Point|null=null,pace=0,following=false;
  let rail:ReturnType<typeof climbTarget>=null;
  let targetChanged=false,drops=0;
  let reaction:'drop'|'displaced'|null=null;
  function stopFollow(){
    following=false;trail=null;pace=0;rail=null;targetChanged=false;
  }
  let paused=false,windowOpen=false;
  let support:{node:Element;left:number;top:number}|null=null;
  let complaints=0;
  let held:{id:number;startX:number;startY:number;dx:number;dy:number;last:number}|null=null;
  let dragged=false;
  const left=()=>compact?scale*78:Math.max(scale*85,width*.27);
  const right=()=>compact?width-scale*75:Math.min(width-scale*85,width*.73);
  function place(){
    stopFollow();
    width=window.innerWidth;height=window.innerHeight;
    compact=width<=760;
    scale=Math.min(compact ? .49:.91,width/620,height/760);
    const last=document.querySelector('[data-launch="model"]')?.getBoundingClientRect();
    ground=compact&&last?Math.min(last.bottom,height-14):height-Math.max(18,height*.035);
    home=compact?width*.81:width*.6;
    x=home;y=ground;
    cursor={x:width/2,y:height*.42};
    held=null;speedX=speedY=0;support=null;
    begin(manualNap?'nap':'sit');
  }
  function speak(message:string,seconds=2.2){
    bubble.textContent=message;
    sayUntil=clock+seconds;
  }
  function begin(mode:Motion,seconds=0,destination={x,y},done?:()=>void){
    wallLeap=mode==='jump'&&state==='climb'?'off':null;
    state=mode;age=0;duration=seconds;then=done;
    origin={x,y};goal=destination;root.dataset.motion=mode;
    if(mode==='sit')nextWalk=clock+4;
    if(mode==='perch'||mode==='follow'||mode==='nap')nextWalk=clock+perchSeconds;
    if(mode!=='perch'&&mode!=='pet'&&mode!=='nap'&&mode!=='follow')support=null;
    if(mode!=='toss')reaction=null;
    if(mode!=='follow'&&mode!=='climb')pace=0;
    if(mode==='walk'||(mode==='jump'&&!wallLeap))pose.facing=goal.x>=x?1:-1;
  }
  function settle(perched=false){
    landed=clock;
    begin(perched?'perch':'sit');
    if(!perched&&compact&&Math.abs(x-home)>width*.09)nextWalk=clock+.8;
  }
  function jump(point:Point,done:()=>void){
    const distance=Math.hypot(x-point.x,y-point.y);
    begin('jump',.55+Math.min(.45,distance/1200),point,done);
  }
  function walk(target:number,done:()=>void){
    const seconds=.16+Math.abs(x-target)/(scale*walkSpeed);
    begin('walk',seconds,{x:target,y:ground},done);
  }
  function floor(done:()=>void){
    if(y<ground-2)jump({x:limit(x,left(),right()),y:ground},done);
    else done();
  }
  function anchor(node:Element,rect:DOMRect,dropX?:number){
    support={node,left:rect.left,top:rect.top};
    x=rect.left+rect.width*.5;
    y=rect.top+1;
    if(node.matches('.computer'))y=rect.top+rect.height*.17;
    if(node.matches('h1')){
      // Use the lettering, excluding the line box and any empty column space.
      const range=document.createRange();range.selectNodeContents(node);
      const text=range.getBoundingClientRect();
      x=limit(dropX??x,text.left+30*scale,text.right-30*scale);
      y=rect.top+rect.height*.275;
    }
    pose.facing=x>width/2?-1:1;
    if(dropX!==undefined){
      speedX=speedY=sayUntil=0;
      if(!compact)speak(node.matches('h1')?'I found my spot!':'I can see the whole desk!');
    }
    settle(true);
  }
  // Accept both a pointer dropped on the object and paws placed on its edge.
  // A deliberate drop wins over release velocity, even on a quick touch drag.
  function dropOnDesk(pointer:PointerEvent){
    let nearest:Element|null=null,best=Infinity;
    for(const node of document.querySelectorAll('.computer, .desk-copy h1')){
      const r=node.getBoundingClientRect();
      if(!r.width||r.top<12||r.top>=ground)continue;
      const dx=Math.max(r.left-pointer.clientX,pointer.clientX-r.right,0);
      const dy=Math.max(r.top-pointer.clientY,pointer.clientY-r.bottom,0);
      const feet=Math.hypot(Math.max(r.left-x,x-r.right,0),r.top-y);
      const distance=Math.min(Math.hypot(dx,dy),feet);
      if(distance<=16&&distance<best){nearest=node;best=distance}
    }
    if(!nearest)return false;
    anchor(nearest,nearest.getBoundingClientRect(),pointer.clientX);
    return true;
  }
  function fall(){
    manualNap=false;stopFollow();
    speedX=x>width/2?-65:65;speedY=0;
    sayUntil=0;bubble.hidden=true;
    reaction='displaced';
    begin('toss');
  }
  function watchSupport(){
    if(!support)return;
    const r=support.node.getBoundingClientRect();
    if(!support.node.isConnected||Math.hypot(r.left-support.left,r.top-support.top)>13){
      if(quiet.matches)place();
      else fall();
    }
  }
  function perch(){
    const node=document.querySelector('.computer');
    const rect=node?.getBoundingClientRect();
    if(!node||!rect||rect.top<scale*118||rect.top>=ground){
      jump({x:home,y:ground},()=>settle());return;
    }
    const edge={x:rect.left+rect.width*.5,y:rect.top+rect.height*.17};
    jump(edge,()=>anchor(node,rect));
  }
  function climb(){
    const wall=width-43*scale;
    const tray=document.querySelector('.desk-toolbar .system-tray')?.getBoundingClientRect();
    const start=tray&&tray.top<ground?Math.min(right(),tray.left-82*scale):right();
    const ledge=tray?Math.min(ground-116*scale,tray.top-90*scale):ground-116*scale;
    walk(start,()=>{
      jump({x:wall,y:ledge},()=>{
        const top=Math.min(ledge,Math.max(156*scale,ground*.29));
        const cycles=(ledge-top)/(scale*strideLength.climb);
        begin('climb',.32+cycles/2.1,{x:wall,y:top},perch);
      });
      wallLeap='onto';
    });
  }
  function act(action:CatAction){
    paused=false;manualNap=false;sayUntil=0;
    if(quiet.matches&&action!=='Nap'&&action!=='Pet'){
      speak('Reduced motion is on. I’ll stay here.');return;
    }
    if(action!=='Follow')stopFollow();
    if(action==='Pet'){
      speak('That’s the spot!',1.7);
      begin('pet',1.2,{x,y},()=>{
        if(!support&&y<ground-2)floor(()=>settle());
        else begin(support?'perch':'sit');
      });return;
    }
    if(action==='Nap'){
      manualNap=true;speak('Time for a catnap.',1.4);
      if(support)begin('nap');
      else floor(()=>begin('nap'));
      return;
    }
    if(action==='Follow'){
      if(following){
        stopFollow();
        speak('I’ll stop following now.');
        if(support)begin('perch');
        else floor(()=>settle());
        return;
      }
      following=true;
      if(!support&&y<ground-2)floor(()=>begin('follow'));
      else begin('follow');
      speak(matchMedia('(pointer: coarse)').matches?'Tap where you want me to go.':'Move your mouse. I’ll follow!');
      return;
    }
    if(action==='Perch'){perch();return}
    floor(()=>{
      if(action==='Walk'){
        const dest=x>width/2?left():right();
        walk(dest,()=>walk(home,()=>settle()));
      }else climb();
    });
  }
  function grab(event:PointerEvent){
    if(windowOpen||!event.isPrimary||event.button!==0)return;
    dragged=false;
    held={id:event.pointerId,startX:event.clientX,startY:event.clientY,dx:x-event.clientX,dy:y-event.clientY,last:event.timeStamp};
    button.setPointerCapture(event.pointerId);
  }
  function followPointer(event:PointerEvent){
    if(!following||paused||held||!event.isPrimary||button.contains(event.target as Node))return;
    nextWalk=clock+perchSeconds;
    trail={x:event.clientX,y:event.clientY};targetChanged=true;
  }
  function track(event:PointerEvent){
    followPointer(event);
    cursor={x:event.clientX,y:event.clientY};
    if(!held||held.id!==event.pointerId)return;
    if(!dragged){
      if(Math.hypot(cursor.x-held.startX,cursor.y-held.startY)<6)return;
      dragged=true;manualNap=false;paused=false;stopFollow();
      begin('carry');speak('Where are we going?');
    }
    const dt=Math.max(.008,(event.timeStamp-held.last)/1000);
    const nx=limit(cursor.x+held.dx,48*scale,width-48*scale);
    const ny=limit(cursor.y+held.dy,120*scale,ground);
    speedX=limit(lerp(speedX,(nx-x)/dt,.5),-1200,1200);
    speedY=limit(lerp(speedY,(ny-y)/dt,.5),-1050,1050);
    x=nx;y=ny;held.last=event.timeStamp;
  }
  function release(event:PointerEvent){
    if(!held||event.pointerId!==held.id)return;
    const stale=event.timeStamp-held.last>90||event.type!=='pointerup';
    held=null;
    if(!dragged)return;
    if(stale)speedX=speedY=0;
    if(event.type==='pointerup'&&dropOnDesk(event))return;
    sayUntil=0;bubble.hidden=true;
    reaction=event.type==='pointerup'&&ground-y>160*scale?'drop':null;
    if(quiet.matches){landDrop();return}
    begin('toss');
  }
  function landDrop(){
    const reason=reaction;
    y=ground;speedX=speedY=0;
    function rest(){
      begin('sit');
      if(x<left()||x>right())nextWalk=clock+(reason?1.5:.95);
    }
    function stand(){
      if(reason==='displaced'){
        const replies=['Whoa! My seat moved!','Hey, I was sitting there!','Good thing I land on my paws!'];
        grumpyUntil=clock+.8;
        speak(replies[complaints++%replies.length]);
      }else{
        const lines=['Landed on all four paws!', 'That was a long way down!', 'I meant to do that.'];
        speak(lines[drops++%lines.length]);
      }
      if(quiet.matches)rest();
      else begin('stand',1.1,{x,y},rest);
    }
    if(!reason)rest();
    else if(quiet.matches)stand();
    else begin('land',.52,{x,y},stand);
  }
  // Alternate play with rests. A nap requested by the visitor lasts until touched.
  function wander(){
    if(state==='perch'){
      floor(()=>walk(home,()=>settle()));return;
    }
    if(state==='nap'){
      if(support)floor(()=>begin('nap'));
      else if(!manualNap&&age>17)begin('sit');
      return;
    }
    if(state!=='sit')return;
    if(Math.abs(x-home)>width*.085){walk(home,()=>settle());return}
    switch(round++%5){
      case 0:{
        const dest=compact?width*.69:width*.41;
        walk(dest,()=>{
          begin('sit');nextWalk=clock+1.4;
        });
        break;
      }
      case 1:climb();break;
      case 2:act('Walk');break;
      case 3:begin('pet',1.6,{x,y},()=>begin('sit'));break;
      case 4:begin('nap');break;
    }
  }
  function followStep(dt:number){
    if(trail&&pace>1)nextWalk=clock+perchSeconds;
    if(clock>=nextWalk){
      trail=null;rail=null;targetChanged=false;
    }
    if(trail&&targetChanged){
      rail=climbTarget(trail,scale,width,ground);
      targetChanged=false;
    }
    // Finish a jump before changing direction. Never chase diagonally through air.
    if(state==='climb'){
      if(!rail||Math.abs(rail.x-x)>5*scale||rail.facing!==pose.facing){
        const exit=limit(x-pose.facing*78*scale,80*scale,width-80*scale);
        jump({x:exit,y:ground},()=>{landed=clock;begin('follow')});
        return;
      }
      const dy=rail.y-y;
      pace=Math.min(180*scale,Math.abs(dy)*9);
      y+=Math.sign(dy)*Math.min(Math.abs(dy),pace*dt);
      return;
    }
    if(support){
      if(!trail&&clock<nextWalk)return;
      if(trail){
        const r=support.node.getBoundingClientRect();
        if(trail.x>=r.left&&trail.x<=r.right&&trail.y>=r.top&&trail.y<=r.bottom)return;
      }
      floor(()=>{landed=clock;begin('follow')});
      return;
    }
    if(!trail){pace=0;return}
    const destination=rail?rail.x-rail.facing*85*scale:trail.x;
    const dx=limit(destination,75*scale,width-75*scale)-x;
    const distance=Math.max(0,Math.abs(dx)-(rail?0:38*scale));
    if(rail&&distance<3*scale){
      const grip=rail;
      jump({x:grip.x,y:grip.base},()=>{
        pose.facing=grip.facing;
        begin('climb');
      });
      wallLeap='onto';
      return;
    }
    pace=lerp(pace,Math.min(walkSpeed*scale,distance*7),1-Math.exp(-dt*10));
    if(distance>1)pose.facing=Math.sign(dx);
    x+=Math.sign(dx)*Math.min(distance,pace*dt);
  }
  function step(dt:number){
    age+=dt;
    const t=duration?Math.min(1,age/duration):0;
    const prevX=x,prevY=y;
    if(following&&(state==='follow'||state==='climb')){
      followStep(dt);
    }else if(state==='toss'){
      speedY+=dt*2050; x+=speedX*dt;y+=speedY*dt;
      const edge=scale*55;
      if(x<edge||x>width-edge){x=limit(x,edge,width-edge);speedX*=-.44}
      if(y<120*scale){y=120*scale;speedY=Math.abs(speedY)*.36}
      if(y>=ground){
        landDrop();
      }
    }else if(state==='walk'||state==='climb'||state==='jump'){
      // Hold the first few frames for the crouch, then launch on a parabola.
      const leap=state==='jump';
      const wait=leap ? anticipationTime : state==='climb' ? .16/duration : 0;
      const u=Math.max(0,(t-wait)/(1-wait));
      // Only ease at the ends. Cruise at the same walking pace on every screen.
      const ramp=Math.min(.5,.16/(duration*(1-wait)));
      const edge=Math.min(u,1-u);
      const distance=(edge<ramp ? edge*edge/(2*ramp) : edge-ramp/2)/(1-ramp);
      const progress=leap ? u : u<.5 ? distance : 1-distance;
      x=lerp(origin.x,goal.x,progress);
      y=lerp(origin.y,goal.y,progress);
      if(wallLeap==='off'&&u>0)pose.facing=goal.x>=origin.x?1:-1;
      if(leap)y-=4*u*(1-u)*Math.min(110*scale,Math.min(origin.y,goal.y)-scale*106);
    }else if(clock>=nextWalk){
      if(!quiet.matches)wander();
      else if(support)place();
    }
    if(state==='climb'||state==='walk'||state==='follow'){
      pose.gait=state==='climb'?'climb':'walk';
      const travel=state==='climb'?prevY-y:Math.abs(x-prevX);
      const stride=travel/(scale*strideLength[pose.gait]);
      pose.stride=(pose.stride+stride+1)%1;
    }
    if(t===1)then?.();
  }

  // Keep rapid-click feedback with Mochi, away from editable fields and menus.
  let taps:number[]=[];
  let nextReminder=0;
  function countClicks(event:PointerEvent){
    if(windowOpen||paused||event.button!==0||event.timeStamp<nextReminder)return;
    if(!(event.target instanceof Element)||event.target.closest('input,textarea,[contenteditable],.desk-kitten,.kitten-panel'))return;
    taps=taps.filter(time=>event.timeStamp-time<800);
    taps.push(event.timeStamp);
    if(taps.length<4)return;
    taps=[];
    nextReminder=event.timeStamp+3000;
    speak('Easy there! Your mouse has a family too.',2.8);
  }

  function draw(dt:number){
    const still=quiet.matches;
    const smooth=(n:number,target:number,rate=14)=>still?target:lerp(n,target,1-Math.exp(-dt*rate));
    const t=duration?age/duration:0;
    const walking=state==='walk'||state==='follow'&&pace>8*scale;
    pose.tailLift=smooth(pose.tailLift,walking?1:0,7);
    pose.walk=smooth(pose.walk,walking?1:0);
    // Turn toward the wall in flight. On departure keep the paws planted
    // through anticipation, then unfold into the leap back to the desk.
    const airborne=state==='jump'&&t>anticipationTime;
    if(wallLeap==='onto'&&airborne){
      pose.climb=ease(limit((t-.56)/.4,0,1));
      if(pose.climb>.5)pose.gait='climb';
    }else if(wallLeap==='off'){
      pose.climb=1-ease(limit((t-anticipationTime)/.36,0,1));
    }else{
      pose.climb=smooth(pose.climb,state==='climb'?1:0,10);
    }
    const falling=state==='toss'&&!!reaction;
    const recovering=state==='land';
    pose.air=smooth(pose.air,(state==='toss'&&!falling)||airborne?1:0);
    // Uncurl under gravity, reach out, and level the paws before impact.
    pose.stance=falling?ease(Math.min(1,age/.16)):recovering?1:
      state==='stand'?1-ease(limit((t-.72)/.28,0,1)):0;
    pose.reach=falling?pose.stance*ease(limit((ground-y)/(130*scale),0,1)):0;
    pose.brace=recovering?ease(Math.min(1,t/.22))*(1-ease(limit((t-.30)/.70,0,1))):0;
    pose.hang=state==='carry'||(falling&&reaction==='drop'&&pose.stance<.15)?1:0;
    const movingHand=state==='carry'&&held&&performance.now()-held.last<80;
    pose.swing=smooth(pose.swing,!still&&(movingHand||state==='toss')?pose.facing*speedX/1000:0,8);
    if(falling)pose.swing*=pose.reach;
    if(recovering)pose.swing=0;
    pose.sleep=smooth(pose.sleep,state==='nap'?1:0,6);
    pose.pet=state==='pet'?wave(Math.min(1,t)):0;
    pose.dizzy=clock<grumpyUntil?1:0;
    pose.wave=still?0:state==='pet'?pose.pet:state==='sit'&&clock<1.6?wave(clock/1.6):0;
    if(clock>blinkAt+.2)blinkAt=clock+2+Math.random()*3.8;
    pose.blink=still?0:Math.max(pose.brace,1-Math.abs(clock-blinkAt-.1)*10);
    pose.gazeX=smooth(pose.gazeX,limit((cursor.x-x)/200,-1,1)*pose.facing);
    pose.gazeY=smooth(pose.gazeY,limit((cursor.y-y+90*scale)/180,-1,1));
    const landing=clock-landed;
    const anticipation=state==='jump'&&t<anticipationTime?wave(t/anticipationTime)*.18:0;
    pose.squash=still||falling||recovering?0:anticipation+(landing<.32 ? .23*Math.sin(landing*19)*Math.exp(-landing*7):0);
    pose.time=still?0:clock;
    root.style.transform='translate3d('+x+'px,'+y+'px,0)';
    const size=Math.min(scale,(y-2)/122);
    root.style.setProperty('--kitten-scale',String(size));

    bubble.hidden=paused||sayUntil<=clock;
    if(!bubble.hidden){
      const half=bubble.offsetWidth/2+6;
      bubble.style.left=limit(x,half,width-half)-x+'px';
      const top=size*126;
      bubble.style.bottom=(y>top+bubble.offsetHeight+6?top:-bubble.offsetHeight-6)+'px';
    }
    if(still&&lastStaticPose===state)return;
    lastStaticPose=still?state:null;
    paint(pose);
  }
  let id=0,last=performance.now(),lastStaticPose:Motion|null=null;
  function tick(now:number){
    id=requestAnimationFrame(tick);
    const delta=now-last;
    const resting=state==='sit'||state==='perch'||state==='nap'||state==='follow'&&pace<1;
    if(windowOpen||delta<(resting?50:16)||document.hidden)return;
    last=now;
    // Cap physics steps without stretching idle timers on slower devices.
    const dt=Math.min(.06,delta/1000);
    clock+=delta/1000;
    if(!paused&&(!held||dragged)){
      watchSupport();
      step(dt);
    }
    draw(dt);
  }
  document.addEventListener('pointerdown',countClicks,{capture:true,signal});
  button.addEventListener('pointerdown',grab,{signal});
  window.addEventListener('pointerdown',followPointer,{signal});
  window.addEventListener('pointermove',track,{signal});
  window.addEventListener('pointerup',release,{signal});
  window.addEventListener('pointercancel',release,{signal});
  window.addEventListener('resize',place,{signal});
  quiet.addEventListener('change',place,{signal});
  place();
  draw(.06);id=requestAnimationFrame(tick);
  return {
    act,
    following:()=>following,
    toggleMenu(keyboard:boolean){
      if(!keyboard&&dragged){dragged=false;return false}
      manualNap=false;
      if(state==='nap')begin(support?'perch':'sit');
      paused=true;
      return true;
    },
    resume(){paused=false;nextWalk=clock+(support?perchSeconds:12)},
    window(app:string|null){
      stopFollow();windowOpen=!!app;
      root.hidden=windowOpen;
      paused=false;held=null;taps=[];sayUntil=0;
      last=performance.now();
      if(!windowOpen)place();
    },
    destroy(){support=null;cancelAnimationFrame(id);listeners.abort()}
  };
}
