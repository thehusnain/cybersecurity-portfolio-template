import {paintBird} from './tree-bird';
import {forkX,perchX} from './tree-geometry';

type Flight='perched'|'fleeing'|'away'|'returning'|'pouncing'|'caught'|'released'|'eating'|'finished';
type Cue='lastEscape'|'escape'|'lift'|'waiting'|'miss'|'release'|'thanks'|'continue';
export type RobinMotion=ReturnType<ReturnType<typeof createRobins>['update']>;
export type BirdChoice='eat'|'release';
export type CatActivity={napAge:number;songTime:number;carried:boolean;squirrel:boolean};
type Frame=CatActivity&{
  compact:boolean; time:number; dt:number; unit:number; forkY:number; dx:number; dy:number;
  alert:boolean; close:boolean; seated:boolean; grounded:boolean; quiet:boolean;
  silent:boolean; landing:boolean;
};
const {sin,PI}=Math;
const flightTime=2.95,returnTime=2.3,stagger=.15,branchWait=10;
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
    canvas,ctx:canvas.getContext('2d'),last:-1,eye:{x:0,y:-46},
  }));
  const chase=root.querySelector<HTMLButtonElement>('.cat-bird-button')!;
  // Keep the disabled state here. A fixed JSX disabled prop also blocks
  // React's click handler after the canvas and bird texture become ready.
  chase.disabled=true;
  const reply=root.querySelector<HTMLElement>('.robin-speech')!;
  const photo=new Image();
  photo.src='/assets/desktop/mochi/robin.webp';
  let flight:Flight='perched',age=0,wait=0,lunge=0,mateLead=0;
  let statusBottom=0;
  let escapes=0;
  let alarm:'lift'|'squirrel'|undefined;
  let count=2,searchTime=0;
  let lastFlight=false;
  const solo=()=>count===1;
  const warnings=['We heard that bell!', 'Pip, that’s the same bell!', 'I hear jingling. Fly!', 'Nice try, Tommy!'];
  function measureFlight(){
    statusBottom=document.querySelector('.desk-status')?.getBoundingClientRect().bottom??0;
  }
  let choice:BirdChoice|undefined;
  function choose(action:BirdChoice){
    if(flight==='caught'&&!choice)choice=action;
  }
  const perched=()=>count>0&&flight==='perched'&&photo.naturalWidth>0;
  function finishMeal(){
    count--;
    searchTime=0;
    if(solo()){
      chase.title='Chase the last robin with Tommy';
      chase.setAttribute('aria-label',chase.title);
    }
  }
  function change(next:Flight,reason?:'lift'|'squirrel'){
    if(next==='fleeing'||next==='returning'||next==='pouncing'||next==='released')measureFlight();
    // A jump over a bowl can interrupt a return flight. Only a real
    // escape from the perch ends the last robin's visit.
    lastFlight=solo()&&next==='fleeing'&&flight!=='returning'&&reason!=='squirrel';
    alarm=reason;
    flight=next;
    choice=undefined;
    age=0;
    for(const b of birds)b.last=-1;
  }

  function update(frame:Frame){
    const {dt,time,unit,forkY,dx,dy,alert,close,seated,grounded,quiet,silent,landing}=frame;
    let cue:Cue|undefined;
    const previous=flight;
    let touchdown=false,wingbeat=0;
    age+=dt;
    if(quiet){
      if(lastFlight)count=0;
      const resting=count&&grounded?'perched':'away';
      if(flight!==resting)change(resting);
      wait=lunge=0;
    }else{
      if(flight==='perched'&&solo()&&!close)searchTime+=dt;
      if(flight==='perched'&&frame.squirrel){
        // A startle doesn't consume Tommy's chance at the last robin.
        change('fleeing','squirrel');
      }else if(flight==='perched'&&close){
        if(frame.carried){
          change('fleeing','lift');
          cue='lift';
        }else if(!silent){
          change('fleeing');
          escapes++;
          cue=solo()?'lastEscape':'escape';
        }else if(landing){
          lunge=0;
          change('pouncing');
        }
      }else if(flight==='returning'&&(!grounded||close)){
        const progress=clamp(age/returnTime);
        change('fleeing',frame.squirrel?'squirrel':undefined);
        age=flightTime*(1-progress);
      }else if(flight==='fleeing'&&age>=flightTime+stagger){
        if(lastFlight)count=0;
        change('away');
      }else if(flight==='away'){
        if(!grounded||close)age=0;
        else if(count&&age>1.25)change('returning');
      }else if(flight==='returning'&&age>=returnTime+stagger){
        change('perched');
        touchdown=true;
      }else if(flight==='pouncing'){
        // Pip stays on the twig while the other robin takes off. The catch
        // only completes once Tommy's paws are planted and the head dips.
        if(!silent||!landing){
          if(solo())cue='lastEscape';
          change('fleeing');
        }
        else if(seated){
          lunge+=dt;
          if(lunge>=.3){escapes=0;mateLead=age;change('caught');}
        }
      }else if(flight==='caught'||flight==='eating'){
        if(!seated||!silent||choice==='release'){
          if(choice==='release')cue='release';
          if(flight==='eating'&&age>=lastBite){
            finishMeal();
            change('away');
          }else change('released');
        }else if(choice==='eat')change('eating');
        else if(flight==='eating'&&age>=mealDuration){
          finishMeal();
          change('finished');
          cue='thanks';
        }
      }else if((flight==='released'||flight==='finished')&&age>=3.2){
        if(flight==='released')count=0;
        change('away');
        if(seated)cue='continue';
      }
      // Count from paws settling on the branch, including the flight away.
      if(count===2&&seated&&(flight==='fleeing'||flight==='away')&&!cue){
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
    const carrying=caught||(eating&&age<lastBite);
    const target=solo()?1:0;
    const searching=solo()&&flight==='perched'&&!quiet?searchPose(searchTime):null;
    // A returning bird only hears the song once it lands.
    const listening=flight==='perched'&&!alert?Math.min(frame.songTime,quiet?Infinity:age):0;
    let speech:{left:number;top:number;right:number;bottom:number}|undefined;
    const warning=alarm==='squirrel'?'What was that?!':alarm==='lift'?'No lifts, Tommy! That’s cheating!':
      lastFlight?'I’m finding a safer tree!':escapes?warnings[(escapes-1)%warnings.length]:'';
    function showLine(line:string,speaker:number,headTop:number){
      if(reply.hidden)reply.hidden=false;
      if(reply.textContent!==line)reply.textContent=line;
      const w=reply.offsetWidth,h=reply.offsetHeight;
      const left=Math.max(9,Math.min(innerWidth-w-10,speaker-w/2));
      const top=Math.max(8,headTop-h-10);
      speech={left,top,right:left+w,bottom:top+h};
      reply.style.setProperty('--tip',speaker-left+'px');
      reply.style.transform=`translate3d(${left}px,${top}px,0)`;
    }
    for(const [i,b] of birds.entries()){
      const {ctx,canvas}=b;
      const pip=i===0;
      const prey=i===target;
      const held=prey&&carrying;
      // Keep the departing mate in flight for the first part of the catch.
      const mateFlight=!prey&&sneak;
      const elapsed=mateFlight&&caught?age+mateLead:age;
      const hidden=count===0||(pip&&solo())||held||!photo.naturalWidth||flight==='away'||flight==='finished'||eating||
        (!prey&&(released||(caught&&elapsed>=flightTime)));
      if(canvas.hidden!==hidden)canvas.hidden=hidden;
      if(!ctx||!photo.naturalWidth||(hidden&&!held))continue;
      const back=flight==='returning';
      const progress=clamp((elapsed-(mateFlight||solo()?0:i*stagger))/(back?returnTime:flightTime));
      const p=held||flight==='perched'||(prey&&catching)?0:back?1-progress:progress;
      const flying=p>0;
      const clock=i?time*.92+1.86:time;
      // The spread wings in paintBird complete five strokes per second.
      // Emit one impulse on each downstroke, quieter farther from the tree.
      const beats=i?4.6:5;
      if(!quiet&&(flying||held&&caught&&age<1.2)&&
         Math.floor(clock*5)!==Math.floor(clock*5-dt*beats)){
        wingbeat=Math.max(wingbeat,held?.6:1-.91*p);
      }
      const {step,hop}=searching&&!alert?searching:shuffle(clock,alert);
      const dodge=prey&&catching?smooth(age/.36):0;
      const rest=solo()?2:((pip?-1:1)*(19+step*(alert?7:4)));
      const px=perchX+rest-24*dodge-(searching?.offset??0);
      const rise=hop*(alert?8:5);
      // Give the call a gentler start, then accelerate into the glide.
      const turn=.54;
      const distance=(p<turn?p*p/turn:2*p-turn)/(2-turn);
      const climb=1-(1-clamp(p/.29))**3;
      const cruise=frame.compact?forkY-75*unit:Math.max(statusBottom+52*unit,forkY*.44);
      const startX=released?perchX-28:px;
      // Match the slight rise of the bark towards the trunk.
      const bark=pip?.2:-1.6;
      const startY=released?-34:bark-rise-7*sin(dodge*PI);
      const x=(startX*unit+dx)*(1-distance)-(innerWidth+42*unit)*distance;
      const takeoff=forkY+dy*(px-forkX)/(perchX-forkX)+startY*unit;
      const glide=cruise+unit*(9*sin(11*p+i)+i*14);
      const y=takeoff+(glide-takeoff)*climb;
      const size=(pip?.79:.72)*unit*(1-distance*.26);
      const angle=flying||pip?0:-.05;
      canvas.style.transform=`translate3d(${x}px,${y}px,0) rotate(${angle}rad) scale(${size})`;
      if(flying||alert||held||searching?.hop||time-b.last>.065||b.last<0){
        b.eye=paintBird(ctx,photo,clock,{flying,right:flying?back:alert?pip:searching?searching.right:!held&&pip,alert,hop,held,
          dip:alert?0:searching?.dip??0,
          flutter:held&&caught?(1-smooth(age/1.5))+.42*Math.max(0,sin(age*3))**6:0})??b.eye;
        b.last=time;
      }
      // The escaping mate speaks during a catch. Otherwise follow the
      // leading robin and retire its bubble as its head leaves the screen.
      const call=mateFlight?'Pip, look out!':!prey?'':
        flight==='fleeing'?warning:released?(solo()?'Thank you for letting me go!':'Wait for me!'):'';
      const teasing=count===2&&flight==='perched'&&!alert&&frame.napAge>3.6&&frame.napAge<10.5;
      const joke=listening>1.5&&listening<4.5&&prey?'Who’s singing that sad little tune?':
        listening>4.8&&listening<7.4&&!pip&&!solo()?'Tommy. His bowl is only half full.':
        teasing&&pip&&frame.napAge<6.6?'Look at that sleepy cat!':
        teasing&&!pip&&frame.napAge>7?'Shh. He’s catching us in his dreams.':'';
      const line=call||joke||(!alert&&searching?.line);
      const speaker=innerWidth+x+b.eye.x*size;
      if(line&&speaker>=8){
        // Keep the pointer on the head without shaking the text with each wingbeat.
        showLine(line,speaker,y+(flying?-54:b.eye.y-10)*size);
      }
    }
    if(!speech&&!reply.hidden)reply.hidden=true;
    const lean=meal?.lean??(catching?smooth(lunge/.3):caught?1-.83*smooth(age/.48):released?.17*(1-smooth(age/.22)):0);
    const jaw=meal?.jaw??(catching?smooth(lunge/.19):caught?.58+.42*(1-smooth(age/.2)):released?.88*(1-smooth(age/.34)):0);
    return {
      transition:!quiet&&previous!==flight?flight:undefined,wingbeat,speech,
      departing:released||flight==='fleeing',
      cleanMuzzle:eating&&age>=lickStart+.1&&age-dt<lickStart+.1,
      bite:eating&&bites.some(t=>age>=t+.23&&age-dt<t+.23),
      cue,touchdown,lean,jaw,meal,solo:solo(),empty:count===0,perched:perched(),carried:carrying?birds[target].canvas:undefined,
      prompt:caught&&age>=1.95,
      busy:!!searching?.line||wait>0||sneak||released||eating||flight==='finished'||flight==='fleeing',
    };
  }
  return {update,choose,measureFlight,perched,solo};
}

// Two hops to Pip's empty spot, a look below the branch and a turn back.
// The dialogue plays once. The robin keeps scanning quietly afterwards.
function searchPose(t:number){
  if(t>=12){
    // Visit both ends of the bare patch. Pause to peck and look up
    // between hops, changing direction while the feet are off the wood.
    const phase=(t-12)%9.8;
    const out=clamp((phase-1.2)/.34),over=clamp((phase-2.1)/.28);
    const back=clamp((phase-5.3)/.37),home=clamp((phase-6.1)/.32);
    const hop=1.7*(sin(PI*out)+sin(PI*over)+sin(PI*back)+sin(PI*home));
    const peck=(at:number)=>sin(PI*clamp((phase-at)/.46))**2;
    return {
      step:0,hop,line:'',dip:peck(3.1)+.7*peck(3.7)+peck(7.8),
      offset:19*smooth(out)+14*smooth(over)-23*smooth(back)-10*smooth(home),
      right:phase>5.47&&phase<8.9,
    };
  }
  const a=clamp((t-2.8)/.34),b=clamp((t-3.55)/.31),back=clamp((t-7.5)/.37);
  const hop=1.9*(sin(PI*a)+sin(PI*b)+sin(PI*back));
  const dip=smooth((t-4.1)/.6)*(1-smooth((t-5.7)/.7));
  const line=t>.6&&t<2.8?'Pip? Where are you?':
    t>4&&t<7?'You always sat right here.':
    t>8.1&&t<12?'I miss you, Pip. I’ll save your spot.':'';
  return {
    step:0,hop,dip,line,
    offset:-17+22*smooth(a)+21*smooth(b)-26*smooth(back),
    right:t>7.5&&t<9.4,
  };
}

// Each bite closes after the neck reaches forward. A brief pull follows
// the bite, then a longer pause to swallow and clean the muzzle.
const bites=[.46,1.13,1.74,2.66,3.34,4.18];
const lastBite=bites[bites.length-1]+.52;
const lickStart=lastBite+.8;
const mealDuration=lastBite+1.72;
function mealPose(t:number){
  let open=0,pull=0,draw=0,drop=0;
  for(const [i,start] of bites.entries()){
    const phase=(t-start)/.54;
    open+=sin(PI*clamp(phase/.58))**2;
    pull+=sin(PI*clamp((phase-.28)/.72))**2;
    draw+=smooth((phase-.38)/.56)/bites.length;
    if((i===0||i===3||i===5)&&phase>.56&&phase<1.51)drop=(phase-.56)/.95;
  }
  const swallow=t-lastBite;
  const lift=smooth((swallow+.35)/.64);
  const gulp=sin(PI*clamp((swallow-.14)/.65))**2;
  const lick=sin(PI*clamp((t-lickStart)/.55))**2;
  return {
    lean:.17+.87*smooth(t/.52)+.12*open-.34*pull-1.04*lift-.26*gulp,
    tilt:.17*open-.21*pull-.14*gulp,
    jaw:clamp(.58+.4*open-.33*pull-.58*lift+.18*gulp),
    blink:Math.max(.12*pull,gulp),
    blood:smooth((t-.6)/.18)*(1-smooth((swallow-.92)/.38)),
    draw,lick,drop,
  };
}
