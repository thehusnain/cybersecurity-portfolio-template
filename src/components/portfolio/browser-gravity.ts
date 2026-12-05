import {Bodies, Body, Composite, Engine} from 'matter-js';

// Move the actual controls so their hit targets and keyboard actions follow them.
export function dropControls(win:HTMLElement,onResize:()=>void){
  const view=win.getBoundingClientRect();
  const width=win.clientWidth, height=win.clientHeight;
  const engine=Engine.create({enableSleeping:true});
  const wall={isStatic:true,friction:.65};
  Composite.add(engine.world,[
    Bodies.rectangle(width/2,height+40,width+160,84,wall),
    Bodies.rectangle(-40,height/2,84,height*3,wall),
    Bodies.rectangle(width+40,height/2,84,height*3,wall),
  ]);
  const pieces=Array.from(win.querySelectorAll<HTMLElement>('[data-falls], [data-slot=dialog-close]')).map((el,i)=>{
    const rect=el.getBoundingClientRect();
    const x=rect.left-view.left-win.clientLeft+rect.width/2;
    const y=rect.top-view.top-win.clientTop+rect.height/2;
    const body=Bodies.rectangle(x,y,rect.width,rect.height,{restitution:.32,friction:.58,frictionAir:.008});
    if(el.matches('button,label,section')||rect.width>width*.65)Body.setInertia(body,Infinity);
    else Body.setAngularVelocity(body,(i%2?1:-1)*.018);
    Body.setVelocity(body,{x:(i%3-1)*1.35,y:0});
    Composite.add(engine.world,body);
    return {el,x,y,body};
  });
  let frame=0,previous=performance.now(),accumulated=0,steps=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(){
    for(const {el,x,y,body} of pieces){
      el.style.transform='translate('+ (body.position.x-x)+'px,'+(body.position.y-y)+'px) rotate('+body.angle+'rad)';
    }
  }
  function step(now:number){
    accumulated+=Math.min(60,now-previous);previous=now;
    while(accumulated>=1000/60){Engine.update(engine,1000/60);accumulated-=1000/60;steps++}
    draw();
    if(steps<420&&!pieces.every(p=>p.body.isSleeping))frame=requestAnimationFrame(step);
  }
  if(reduced){for(let i=0;i<300;i++)Engine.update(engine,1000/60);draw()}
  else frame=requestAnimationFrame(step);
  const resize=new ResizeObserver(()=>{if(win.clientWidth!==width||win.clientHeight!==height)onResize()});
  resize.observe(win);
  return ()=>{cancelAnimationFrame(frame);resize.disconnect();for(const {el} of pieces)el.style.removeProperty('transform');Composite.clear(engine.world,false);Engine.clear(engine)};
}
