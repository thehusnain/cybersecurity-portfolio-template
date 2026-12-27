import {paintBird} from './tree-bird';
import {forkX,perchX} from './tree-geometry';

type Flight='perched'|'fleeing'|'away'|'returning'|'pouncing'|'caught'|'released'|'eating'|'finished';
type Cue='escape'|'waiting'|'miss'|'release'|'thanks'|'continue';
export type BirdChoice='eat'|'release';
type Frame={
  time:number; dt:number; unit:number; forkY:number; dx:number; dy:number;
  alert:boolean; close:boolean; seated:boolean; grounded:boolean; quiet:boolean;
  silent:boolean; landing:boolean;
};
const {sin,PI}=Math;
const flightTime=2.3,stagger=.15,branchWait=10;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
function smooth(n:number){
  const f=clamp(n);
  return f*f*(3-2*f);
}

// A short hop, a pause to look around, then a hop back.
function shuffle(t:number,alert:boolean){
  const period=alert?1.15:5.7;
  const phase=t%period;
  const first=clamp(phase/.18),second=clamp((phase-period*.48)/.18);
  return {step:smooth(first)-smooth(second),hop:sin(PI*first)**2+sin(PI*second)**2};
}

export function createRobins(root:HTMLElement){
  const birds=Array.from(root.querySelectorAll('canvas'),canvas=>({
    canvas,ctx:canvas.getContext('2d'),last:-1,
  }));
  const chase=root.querySelector<HTMLButtonElement>('.cat-bird-button')!;
  // Keep the disabled state here. A fixed JSX disabled prop also blocks
  // React's click handler after the canvas and bird texture become ready.
  chase.disabled=true;
  const reply=root.querySelector<HTMLElement>('.robin-speech')!;
  const photo=new Image();
  photo.src='/assets/desktop/mochi/robin.webp';
  let flight:Flight='perched',age=0,wait=0,lunge=0,mateLead=0;
  let choice:BirdChoice|undefined;
  function choose(action:BirdChoice){
    if(flight==='caught'&&!choice)choice=action;
  }
  const perched=()=>flight==='perched'&&photo.naturalWidth>0;
  function change(next:Flight){
    flight=next;
    choice=undefined;
    age=0;
    for(const b of birds)b.last=-1;
  }

  function update(frame:Frame){
    const {dt,time,unit,forkY,dx,dy,alert,close,seated,grounded,quiet,silent,landing}=frame;
    let cue:Cue|undefined;
    let touchdown=false;
    age+=dt;
    if(quiet){
      if(flight!==(grounded?'perched':'away'))change(grounded?'perched':'away');
      wait=lunge=0;
    }else{
      if(flight==='perched'&&close){
        if(!silent){
          change('fleeing');
          cue='escape';
        }else if(landing){
          lunge=0;
          change('pouncing');
        }
      }else if(flight==='returning'&&(!grounded||close)){
        const progress=clamp(age/flightTime);
        change('fleeing');
        age=flightTime*(1-progress);
      }else if(flight==='fleeing'&&age>=flightTime+stagger){
        change('away');
      }else if(flight==='away'){
        if(!grounded||close)age=0;
        else if(age>1.25)change('returning');
      }else if(flight==='returning'&&age>=flightTime+stagger){
        change('perched');
        touchdown=true;
      }else if(flight==='pouncing'){
        // Pip stays on the twig while the other robin takes off. The catch
        // only completes once Mochi's paws are planted and the head dips.
        if(!silent||!landing)change('fleeing');
        else if(seated){
          lunge+=dt;
          if(lunge>=.3){mateLead=age;change('caught');}
        }
      }else if(flight==='caught'||flight==='eating'){
        if(!seated||!silent||choice==='release'){
          if(choice==='release')cue='release';
          change(flight==='eating'&&age>4?'away':'released');
        }else if(choice==='eat')change('eating');
        else if(flight==='eating'&&age>=5.6){
          change('finished');
          cue='thanks';
        }
      }else if((flight==='released'||flight==='finished')&&age>=3.2){
        change('away');
        if(seated)cue='continue';
      }
      // Count from paws settling on the branch, including the flight away.
      if(seated&&(flight==='fleeing'||flight==='away')&&!cue){
        const elapsed=wait;
        wait+=dt;
        if(elapsed<1.5&&wait>=1.5)cue='waiting';
        else if(elapsed<branchWait-2&&wait>=branchWait-2)cue='miss';
        else if(wait>=branchWait)cue='continue';
      }else wait=0;
    }
    const disabled=!perched()||alert;
    if(chase.disabled!==disabled)chase.disabled=disabled;
    const catching=flight==='pouncing',caught=flight==='caught',released=flight==='released';
    const eating=flight==='eating',sneak=catching||caught;
    const meal=eating?mealPose(age):undefined;
    const carrying=caught||(eating&&age<4.3);
    let speaking=false;
    for(const [i,b] of birds.entries()){
      const {ctx,canvas}=b;
      const pip=i===0;
      const held=pip&&carrying;
      // Keep the departing mate in flight for the first part of the catch.
      const mateFlight=!pip&&sneak;
      const elapsed=mateFlight&&caught?age+mateLead:age;
      const hidden=held||!photo.naturalWidth||flight==='away'||flight==='finished'||eating||
        (!pip&&(released||(caught&&elapsed>=flightTime)));
      if(canvas.hidden!==hidden)canvas.hidden=hidden;
      if(!ctx||!photo.naturalWidth||(hidden&&!held))continue;
      const back=flight==='returning';
      const progress=clamp((elapsed-(mateFlight?0:i*stagger))/flightTime);
      const p=held||flight==='perched'||(pip&&catching)?0:back?1-progress:progress;
      const flying=p>0;
      const clock=i?time*.92+1.86:time;
      const {step,hop}=shuffle(clock,alert);
      const dodge=pip&&catching?smooth(age/.36):0;
      const px=perchX+(pip?-1:1)*(19+step*(alert?7:4))-24*dodge;
      const rise=hop*(alert?8:5);
      const distance=p*(.46+.54*p);
      const lift=Math.min(88*unit,forkY*.53)*(1-Math.exp(-18*p))*(.8+.19*sin(11*p+i));
      const startX=released?perchX-28:px;
      // Match the slight rise of the bark towards the trunk.
      const bark=pip?.2:-1.6;
      const startY=released?-34:bark-rise-7*sin(dodge*PI);
      const x=startX*unit+dx-(innerWidth+100)*distance;
      const y=forkY+dy*(px-forkX)/(perchX-forkX)+startY*unit-lift+unit*(i?18:0)*sin(p*PI);
      const size=(pip?.79:.72)*unit*(1-distance*.26);
      const angle=flying||pip?0:-.05;
      canvas.style.transform=`translate3d(${x}px,${y}px,0) rotate(${angle}rad) scale(${size})`;
      if(flying||alert||held||time-b.last>.065||b.last<0){
        paintBird(ctx,photo,clock,{flying,right:flying?back:!held&&pip,alert,hop,held,
          flutter:held&&caught?(1-smooth(age/1.5))+.42*Math.max(0,sin(age*3))**6:0});
        b.last=time;
      }
      const line=mateFlight?'Pip, look out!':pip&&flight==='fleeing'?'We heard that bell!':
        pip&&released?'Wait for me!':'';
      if(line&&elapsed>.58&&elapsed<1.92){
        speaking=true;
        if(reply.hidden)reply.hidden=false;
        if(reply.textContent!==line)reply.textContent=line;
        const left=Math.max(7-innerWidth,Math.min(-reply.offsetWidth-12,x+41*unit));
        reply.style.transform=`translate3d(${left}px,${unit<.6?46:Math.max(67,y-18*unit)}px,0)`;
      }
    }
    if(!speaking&&!reply.hidden)reply.hidden=true;
    const lean=meal?.lean??(catching?smooth(lunge/.3):caught?1-.83*smooth(age/.48):released?.17*(1-smooth(age/.22)):0);
    const jaw=meal?.jaw??(catching?smooth(lunge/.19):caught?.58+.42*(1-smooth(age/.2)):released?.88*(1-smooth(age/.34)):0);
    return {
      cue,touchdown,lean,jaw,meal,perched:perched(),carried:carrying?birds[0].canvas:undefined,
      prompt:caught&&age>=1.95,
      busy:wait>0||sneak||released||eating||flight==='finished'||flight==='fleeing',
    };
  }
  return {update,choose,perched,returning:()=>flight==='returning'||flight==='away'};
}

// Uneven bites, a pause to swallow, then a lick. Each tug draws the
// feathers further behind the muzzle on the closing part of the bite.
function mealPose(t:number){
  const bites=[.48,1.12,1.62,2.51,3.12,3.78];
  let bite=0,draw=0;
  for(const start of bites){
    const phase=(t-start)/.5;
    bite+=sin(PI*clamp(phase))**2;
    draw+=smooth((phase-.43)/.57)/bites.length;
  }
  const swallow=smooth((t-4.16)/.35)*(1-smooth((t-4.51)/.48));
  return {
    lean:.17+.88*smooth(t/.55)-.31*bite-1.05*smooth((t-4)/.54)-.21*swallow,
    jaw:.58+.38*bite-.58*smooth((t-4.12)/.28),
    blink:Math.max(.72*bite,swallow),
    lick:sin(PI*clamp((t-4.86)/.48))**2,
    draw,
  };
}
