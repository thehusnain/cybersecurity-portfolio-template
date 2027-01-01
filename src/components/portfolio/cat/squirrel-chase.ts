import type {CatBehaviorState,CatSurface,Point} from './cat-types';
import {GRAVITY_BASE} from './cat-physics';
import {branchWidth,perchX,trunkEdgeAt} from './tree-geometry';
import {createSquirrelPainter} from './squirrel-art';
import {measureTitle} from './title-chase';
import type {measureClimb} from './shortcut-climb';

const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const ease=(n:number)=>clamp(n)**2*(3-2*clamp(n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const arc=(n:number)=>4*clamp(n)*(1-clamp(n));
const dropTime=2.05;
const squirrelStep=.33;

type ChaseFrame=Point&{
  state:CatBehaviorState;facing:number;target:Point;grip:number;step?:number;bound?:number;landed?:boolean;
};

export function createSquirrelChase(root:HTMLElement){
  const layer=root.parentElement!;
  const home=layer.querySelector<HTMLButtonElement>('.squirrel-home')!;
  const reset=layer.querySelector<HTMLButtonElement>('.reset-shortcuts')!;
  const canvas=layer.querySelector<HTMLCanvasElement>('.desk-squirrel')!;
  const reply=layer.querySelector<HTMLElement>('.squirrel-speech')!;
  const paint=createSquirrelPainter(canvas);
  let fork={x:0,y:0},listener={x:0,y:0},unit=1;
  let bark:(y:number)=>number;
  let climb:ReturnType<typeof measureClimb>=null;
  let title:ReturnType<typeof measureTitle>=null;
  let measure:typeof measureClimb|undefined;
  let loading=false;
  let run:((age:number)=>ChaseFrame)|undefined;
  let age=0;
  let settleTime:number|undefined;
  // One automatic chase per page load. Resetting the icons only enables manual replays.
  let autoPending=true,requested=false;

  function layout(branch:CatSurface|undefined,base:number,hidden:boolean){
    home.hidden=!branch||hidden;
    if(home.hidden||!branch){canvas.hidden=reply.hidden=true;return;}
    unit=(branch.right-branch.left)/branchWidth;
    bark=y=>trunkEdgeAt(branch,y,base);
    const y=mix(branch.top,base,.4);
    const x=bark(y);
    listener={x,y};
    const axis=branch.right+(-perchX-branchWidth/2)*unit;
    fork={x:axis-56*unit,y:branch.top+13*unit};
    home.style.transform='translate('+fork.x+'px,'+fork.y+'px) translate(-50%,-50%)';
    reply.style.transform='translate('+(x-27*unit-10)+'px,'+y+'px)';
  }

  // The robins get the first line. The listener can still pop up while
  // the fallen shortcuts are waiting to be reset.
  function listenToSong(time:number,robins:boolean){
    if(run)return;
    const lineTime=robins?time-6:time;
    const peek=home.hidden?0:ease((time-1)/.62)*(1-ease((lineTime-5.45)/.55));
    if(!peek){
      if(!canvas.hidden)canvas.hidden=true;
      if(!reply.hidden)reply.hidden=true;
      return;
    }
    reply.hidden=lineTime<1.66||lineTime>5.42;
    paint({...listener,behind:bark,scale:unit,direction:-1,angle:0,beat:time*3,reach:0,glide:0,
      peek,blink:time%4.5>3.12&&time%4.5<3.26});
  }

  function begin(origin:number,width:number,floor:number,scale:number,phone:boolean){
    if(home.hidden||home.disabled||run||climb)return;
    if(!phone&&!measure){
      if(!loading){
        loading=true;
        import('./shortcut-climb').then(module=>{measure=module.measureClimb;}).catch(()=>{
          requested=false;autoPending=false;loading=false;
        });
      }
      return;
    }
    const dock=document.querySelector('.utilities')?.getBoundingClientRect();
    const bowl=layer.querySelector('.cat-station-svg')?.getBoundingClientRect();
    const chaseDelay=phone?.56:.95;
    const size=phone?Math.max(.5,scale*1.12):scale*.98;
    climb=phone?null:measure!(width,floor,scale);
    if(phone){
      const milk=layer.querySelector('.cat-bowl-action')?.getBoundingClientRect();
      const clearEdge=Math.min(bowl?.left||width*.7,milk?.left||width);
      title=measureTitle(floor,scale,clearEdge,chaseDelay,size);
    }
    const route=climb??title;
    if(!route)return;
    requested=false;
    autoPending=false;
    home.disabled=true;
    root.dataset.pursuit='watch';
    const obstacles=[bowl,dock].filter((r):r is DOMRect=>!!r&&r.top<floor&&r.width>0);
    const landingX=bark(floor)-27*(phone?size:scale);
    const {pads,landing,release,hold}=route;
    const corner=pads[0].x;
    const sprint=Math.max(1.3,Math.min(3,(landingX-corner)/(740*scale)));
    const runEnd=dropTime+sprint;
    const first=hold(0);
    // Plant the paws beyond the dock before turning. Reversing over the
    // centre of a jump made Tommy appear to climb up out of the floor.
    const minTurn=dock&&dock.top<floor?dock.right+80*scale:0;
    const maxTurn=bowl?bowl.left-80*scale:landingX;
    const turnX=Math.max(origin,Math.min(maxTurn,Math.max(minTurn,origin+width*.24)));
    const turnAt=dropTime+sprint*clamp((landingX-turnX)/(landingX-corner))+.14;
    const flyAt=runEnd+(title?.flyAfter??pads.length*squirrelStep+.14);
    const from=hold(release);
    const fallTime=Math.sqrt(2*(floor-from.y)/(GRAVITY_BASE*scale));
    const flyTime=title?Math.min(1.65,.48+fallTime):2.02;
    const bankLeft=title&&fork.y-pads[1].y>width*.48;
    // The perch continues in front of the trunk. Mask the tail against
    // the upright fork until the shoulders have cleared the branch.
    const forkEdge=(y:number)=>fork.x+Math.min(12*unit,(y-fork.y)*.24);
    age=0;

    // Clear both the bowls and the dock during the sprint. Start each
    // arc before the leading paw reaches the obstacle.
    function hop(x:number,pad:number){
      for(const r of obstacles){
        if(x>=r.left-pad&&x<=r.right+pad)return (r.right+pad-x)/(r.width+2*pad);
      }
      return 0;
    }
    function squirrel(t:number){
      let x=fork.x,y=fork.y,angle=0,direction=-1,reach=0,glide=0,cling=0;
      let behind:typeof bark|undefined;
      let zoom=size,beat=t*7,stream=0,bound=0,ground:number|undefined;
      if(t<dropTime){
        // Pop around the trunk, turn head first, then pivot onto the floor.
        // The point (x,y) is the contact between the feet and the bark.
        const out=ease(t/.4);
        const tip=ease((t-.32)/.37);
        const down=clamp((t-.44)/(dropTime-.44));
        const turn=ease((t-dropTime+.26)/.26);
        cling=tip*(1-turn);
        const travel=down*down*(2-down);
        y=mix(fork.y,floor,travel);
        const slope=(bark(y+19*size)-bark(y-19*size))/(38*size);
        angle=cling*(Math.PI/2+Math.atan(slope))+.13*(1-tip);
        x=mix(fork.x+40*size,bark(y)+size*(4-10*(1-tip)),out);
        x=mix(x,landingX,turn);
        beat=(y-fork.y)/(8*size);
        reach=.26+.32*cling+.2*Math.sin(beat);
        stream=1-ease((t-.58)/.42);
        if(t<.72)behind=forkEdge;
      }else if(t<runEnd){
        const u=(t-dropTime)/sprint;
        x=mix(landingX,corner,u);
        const jump=hop(x,43*scale);
        // A hind-foot push, airborne stretch and front-foot landing
        // cover one stride. Enter a longer bound above the bowls or dock.
        const leap=arc(jump);
        beat=(landingX-x)/(19*scale)-Math.PI*.5;
        const extension=.5+.5*Math.sin(beat);
        bound=ease(u*12)*(1-ease((u-.94)/.06));
        reach=mix(.26,.1+.89*extension,bound)*(1-leap)+leap;
        stream=.35*bound+.45*leap;
        y=floor-scale*(bound*7*extension**3+leap*73);
        angle=bound*(-.12*Math.cos(beat)*(1-leap)+.58*leap*(2*jump-1));
        ground=floor;
      }else if(t<flyAt&&title){
        ({x,y,angle,direction,reach,cling,beat,stream,bound}=title.scurry(t-runEnd));
        if(bankLeft&&t>flyAt-.12)direction=-1;
      }else if(t<flyAt){
        const elapsed=t-runEnd;
        const i=Math.min(pads.length-1,Math.floor(elapsed/squirrelStep));
        const u=clamp((elapsed/squirrelStep-i)/.78);
        const from=pads[i-1]??{x:corner,y:floor};
        const to=pads[i];
        x=mix(from.x,to.x,ease(u));
        y=mix(from.y,to.y,u)-arc(u)*scale*34;
        direction=i===pads.length-1&&u>.8?1:Math.sign(to.x-from.x)||-1;
        angle=-.48*arc(u);
        reach=.94*arc(u);
        beat=elapsed*18;
      }else if(t<flyAt+flyTime){
        // Spring up, coast with a spread membrane, then flare to brake
        // against the tree. Round the trunk nose first, tail last.
        const elapsed=t-flyAt;
        const tuck=title?.3:.46;
        const flight=flyTime-tuck;
        const u=clamp(elapsed/flight);
        const brake=ease((u-.79)/.21);
        const enter=clamp((elapsed-flight)/tuck);
        const from=pads[pads.length-1];
        direction=1;
        const touch=fork.y;
        const contact=fork.x-27*size;
        const travel=u+u*(1-u)*(.12+.88*u**6);
        glide=ease(u/.17)*(1-brake);
        stream=ease(u/.16);
        if(bankLeft){
          // The name is almost directly above the tree on narrow phones.
          // Sweep out over the desk, then bank back toward the fork.
          const bend=.43;
          const outer=width*.24;
          const out=u<bend;
          const phase=out?u/bend:(u-bend)/(1-bend);
          direction=out?-1:1;
          x=out?mix(from.x,outer,phase*(2-phase)):mix(outer,contact,phase*phase);
          y=mix(from.y,touch,ease(u))-arc(u)*30*size;
          const dx=out?2*(from.x-outer)*(1-phase)/bend:2*(contact-outer)*phase/(1-bend);
          const dy=6*u*(1-u)*(touch-from.y)-120*size*(1-2*u);
          angle=mix(Math.atan2(dy,dx),-.18,brake)*(1-ease(enter/.35));
          // Rotate about the body centre when swapping which flank is visible.
          x-=direction*Math.sin(angle)*15*size*glide;
        }else{
          x=mix(from.x,contact,travel);
          y=mix(from.y,touch,travel*(.29+.71*travel))-arc(travel)*Math.min(70*scale,from.y*1.5);
          y+=Math.sin(travel*Math.PI)*Math.sin(2*Math.PI*travel)*12*scale;
          const slope=Math.atan2(touch-from.y,contact-from.x);
          const cruise=mix(-.24,slope+.12,ease(u/.66));
          angle=mix(cruise,-.18,brake)*(1-ease(enter/.35));
        }
        beat=elapsed*5;
        reach=.72*glide+.22+.44*enter;
        if(u>.91)behind=forkEdge;
        if(enter>0){
          x=mix(contact,fork.x+82*size,enter*enter*(1.7-.7*enter));
          y=touch-arc(enter)*6*size;
          zoom*=1-.15*enter;
        }
      }else{canvas.hidden=true;return fork;}
      paint({x,y,scale:zoom,direction,angle,reach,glide,beat,cling,behind,stream,bound,ground});
      return {x,y};
    }

    run=(t:number)=>{
      const target=squirrel(t);
      const sinceTurn=t-turnAt;
      const up=t-runEnd-chaseDelay;
      const fall=up-release;
      const frame:ChaseFrame={x:origin,y:floor,state:'sit',target,facing:1,grip:0};
      if(t<dropTime)return frame;

      if(climb&&!climb.draw((t-runEnd)/squirrelStep-.78,up))settleTime=up;
      if(title){title.draw(up);settleTime=up;}
      if(up<-.31){
        const outward=sinceTurn<0;
        const u=clamp(outward?(t-dropTime)/(turnAt-dropTime):sinceTurn/(runEnd+chaseDelay-.31-turnAt));
        const x=outward?mix(origin,turnX,u):mix(turnX,first.x+56*scale,u);
        const jump=hop(x,74*scale);
        frame.x=x;
        frame.facing=outward?1:-1;
        frame.state='run';
        if(jump){
          frame.bound=outward?1-jump:jump;
          frame.y-=arc(jump)*96*scale;
          frame.state='jump';
        }
      }else if(up<0){
        const u=1+up/.31;
        frame.x=first.x+56*scale*(1-u);
        frame.y=mix(floor,first.y,u);
        frame.facing=-1;
        frame.state='run';
      }else if(fall<0){
        Object.assign(frame,hold(up));
        frame.facing=-1;
        frame.grip=ease(up/.16);
        frame.state='climb';
      }else{
        const u=clamp(fall/fallTime);
        frame.state='fall';
        frame.facing=-1;
        frame.x=mix(from.x,landing,u);
        frame.y=mix(from.y,floor,u*u);
        frame.grip=1-ease(u/.24);
        frame.landed=u===1;
      }
      return frame;
    };
  }

  function tick(dt:number){
    if(!run){
      // The lighter final shortcut may still be bouncing when Tommy lands.
      if(settleTime!==undefined){
        settleTime+=dt;
        if(climb?.draw(Infinity,settleTime)||title?.draw(settleTime)){
          settleTime=undefined;
          title=null;
          home.disabled=!!climb;
        }
      }
      return;
    }
    age+=dt;
    const frame=run(age);
    if(frame.landed){
      run=undefined;
      canvas.hidden=true;
      reset.hidden=!climb;
      delete root.dataset.pursuit;
    }else if(frame.state!==root.dataset.pursuit)root.dataset.pursuit=frame.state;
    return frame;
  }

  function positionReset(x:number,y:number,scale:number,width:number){
    if(reset.hidden||reset.style.transform&&reset.matches(':hover,:focus-visible'))return;
    // Keep the control beside Tommy, leaving his apology above his head.
    const w=reset.offsetWidth;
    const gap=78*scale;
    const left=x+gap+w+10<width?x+gap:x-gap-w;
    reset.style.transform=`translate3d(${Math.round(left)}px,${Math.round(Math.max(8,y-54*scale-reset.offsetHeight/2))}px,0)`;
  }

  function clear(animate:boolean){
    const interrupted=!!run;
    run=undefined;
    settleTime=undefined;
    requested=false;
    delete root.dataset.pursuit;
    climb?.restore(animate);
    climb=null;
    title?.restore();
    title=null;
    home.disabled=false;
    reset.hidden=true;
    reset.style.removeProperty('transform');
    canvas.hidden=reply.hidden=true;
    return interrupted;
  }

  return {
    layout,tick,clear,begin,listenToSong,positionReset,
    get active(){return !!run;},
    get pending(){return requested;},
    get pileEdge(){return climb?.right??0;},
    get ledges(){return climb?.ledges??[];},
    get due(){return !home.hidden&&!home.disabled&&(requested||autoPending);},
    listen(signal:AbortSignal,onReset:()=>void){
      home.addEventListener('click',()=>{requested=true;},{signal});
      reset.addEventListener('click',onReset,{signal});
    },
  };
}
