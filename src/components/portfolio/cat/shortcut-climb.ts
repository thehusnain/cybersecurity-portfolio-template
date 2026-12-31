import {Bodies,Body,Composite,Engine} from 'matter-js';
import type {CatSurface} from './cat-types';
import {GRAVITY_BASE} from './cat-physics';

const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const stepTime=.38;
const lastGrip=.97;
const fixedStep=1/120;

export function measureClimb(width:number,floor:number,scale:number){
  const buttons=document.querySelectorAll<HTMLButtonElement>('.desk-launcher > .desktop-shortcuts button[data-launch]');
  const steps=Array.from(buttons,button=>{
    const r=button.getBoundingClientRect();
    const art=button.querySelector('.shortcut-art')!.getBoundingClientRect();
    const label=button.querySelector('.rooftop')!.getBoundingClientRect();
    return {button,x:r.left+r.width/2,y:art.top+art.height/2,cy:r.top+r.height/2,
      w:Math.max(label.width+2,art.width+4),h:r.height-3,top:art.top};
  });
  if(!steps.length||steps.some(s=>!s.w||!s.h))return null;
  // Follow a continuous snake up the two columns.
  steps.sort((a,b)=>b.y-a.y||a.x-b.x);
  for(let i=0,right=false;i<steps.length-1;i++){
    if(Math.abs(steps[i].y-steps[i+1].y)>2)continue;
    if(right)[steps[i],steps[i+1]]=[steps[i+1],steps[i]];
    right=!right;
    i++;
  }
  const last=steps.length-1;
  const release=last*stepTime+lastGrip;
  const right=Math.min(width*.324,462);
  const landing=right+80*scale;
  const grip=steps.map(s=>({x:s.x+45*scale,y:Math.min(floor-8,s.y+71*scale)}));
  const pads=steps.map(s=>({x:s.x,y:Math.max(50*scale,s.top+7*scale)}));

  // Only released buttons become rigid bodies. A fixed time step keeps
  // collisions consistent even on a busy desk or a high-refresh display.
  const engine=Engine.create({positionIterations:9});
  engine.gravity.y=GRAVITY_BASE*scale/1000;
  const wall={isStatic:true,friction:.74};
  Composite.add(engine.world,[
    Bodies.rectangle(right/2,floor+42,right+140,72,wall),
    Bodies.rectangle(-33,floor/2,80,floor*2,{isStatic:true,friction:0}),
    Bodies.rectangle(right+40,floor/2,80,floor*2,{isStatic:true,friction:0}),
  ]);
  const size=Math.min(1,Math.sqrt(right*floor*.51/steps.reduce((sum,s)=>sum+s.w*s.h,0)));
  const pieces=steps.map((s,i)=>({
    ...s,body:Bodies.rectangle(s.x,s.cy,s.w*size,s.h*size,{
      chamfer:{radius:12*size},friction:.44,frictionStatic:.8,frictionAir:.009,restitution:.21,
    }),start:i===last?release:i*stepTime+.16,
  }));
  let simulated=0,released=0,still=0;
  const ledges:CatSurface[]=[];

  function drop(i:number){
    const s=pieces[i];
    const {body}=s;
    s.button.dataset.tumbled='falling';
    Body.setPosition(body,{x:s.x+3,y:Math.min(floor-body.bounds.max.y+s.cy,s.cy+(i===last?21:8))});
    Body.setAngle(body,i===last?.32:.12);
    // The paw pushes the shortcut as it lets go. Let the contacts decide
    // where it comes to rest, including when a later impact wakes it up.
    const side=i%3===1?-1:1;
    Body.setVelocity(body,{x:scale*(side<0?-3.2:3.8+i%4),y:1.2});
    Body.setAngularVelocity(body,side*.062);
    Composite.add(engine.world,body);
  }

  function simulate(time:number){
    while(simulated+fixedStep<=time){
      simulated+=fixedStep;
      while(released<pieces.length&&simulated>=pieces[released].start)drop(released++);
      for(let i=0;i<released;i++){
        const body=pieces[i].body;
        // A weak restoring torque keeps the labels readable while allowing
        // the shortcuts to rock freely, slide and lean on one another.
        const excess=Math.abs(body.angle)-.43;
        if(excess>0)Body.setAngularVelocity(body,body.angularVelocity*.8-Math.sign(body.angle)*excess*.05);
      }
      Engine.update(engine,fixedStep*1000);
      if(released===pieces.length){
        const stable=pieces.every(({body})=>body.speed<.16&&body.angularSpeed<.01);
        still=stable?still+fixedStep:0;
      }
    }
  }

  function draw(squirrelTime:number,catTime:number){
    simulate(catTime);
    const done=still>.32||catTime>release+4.5;
    pieces.forEach(({button,body,x,cy,start},i)=>{
      const touch=squirrelTime-i;
      if(touch<0)return;
      const load=catTime-i*stepTime;
      if(i<released){
        const zoom=mix(1,size,clamp((catTime-start)/.15));
        button.style.transform='translate3d('+(body.position.x-x)+'px,'+(body.position.y-cy)+'px,0) rotate('+body.angle+'rad) scale('+zoom+')';
        if(done)button.dataset.tumbled='settled';
      }else if(load<0){
        const wobble=Math.sin(touch*11)*Math.exp(-touch*2);
        button.style.transform='translateY('+4*Math.abs(wobble)+'px) rotate('+9*wobble+'deg)';
      }else{
        const pull=clamp(load/.13),strain=i===last?load/lastGrip:0;
        const dx=3*pull+Math.sin(load*48)*strain*4;
        const dy=8*pull+13*strain*strain;
        const angle=7*pull+strain*(13+8*Math.sin(load*19));
        button.style.transform='translate3d('+dx+'px,'+dy+'px,0) rotate('+angle+'deg)';
      }
    });
    // The upper face is a perch, even if another piece is still settling.
    // Share the live objects with the cat rather than reading transformed DOM.
    if(catTime>release+.38){
      for(const [i,{button,body,w,h}] of pieces.entries()){
        const half=h*size/2;
        const centre=body.position.x+Math.sin(body.angle)*half;
        const top=body.position.y-Math.cos(body.angle)*half;
        const span=w*size/2;
        const pad=ledges[i]??={
          id:'shortcut-'+button.dataset.launch,kind:'pile',element:button,
          left:0,right:0,top:0,bottom:0,ledgeY:0,
        };
        pad.left=centre-span;pad.right=centre+span;
        pad.top=top;pad.bottom=body.position.y+half;pad.ledgeY=top+3*size;
        pad.angle=body.angle;
      }
    }
    return done;
  }
  function restore(animate:boolean){
    Composite.clear(engine.world,false);
    Engine.clear(engine);
    ledges.length=0;
    steps.forEach(({button},i)=>{
      const from=button.style.transform;
      button.style.removeProperty('transform');
      delete button.dataset.tumbled;
      if(animate&&from)button.animate([{transform:from},{transform:'none'}],{
        duration:430,delay:(last-i)*25,easing:'cubic-bezier(.22,.8,.28,1.12)',fill:'backwards',
      });
    });
  }
  function hold(t:number){
    const index=Math.min(last,Math.floor(t/stepTime));
    const at=grip[index],to=grip[Math.min(index+1,last)];
    const elapsed=t-index*stepTime;
    const u=index===last?0:clamp((elapsed-.13)/(stepTime-.13));
    const reach=u*u*(3-2*u);
    const slip=index===last?13*(elapsed/lastGrip)**2:0;
    const pull=8*clamp(elapsed/.13)*(1-reach);
    return {step:index,x:mix(at.x,to.x,reach),y:mix(at.y,to.y,reach)+pull+slip-14*scale*Math.sin(u*Math.PI)};
  }
  return {pads,hold,draw,restore,landing,release,right,ledges};
}
