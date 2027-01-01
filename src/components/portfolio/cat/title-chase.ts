import {GRAVITY_BASE} from './cat-physics';

const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>clamp(n)**2*(3-2*clamp(n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;

// On phones the shortcuts are in a drawer. Use the actual title as a ledge,
// keeping both words in their normal layout so the links below never shift.
export function measureTitle(floor:number,scale:number,bowlLeft:number,delay:number,size:number){
  const launcher=document.querySelector<HTMLElement>('.desk-launcher');
  if(!launcher)return null;
  const words=Array.from(launcher.querySelectorAll<HTMLElement>('.desk-copy h1 span'),el=>{
    const r=el.getBoundingClientRect();
    return {el,x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};
  });
  if(words.length!==2||words.some(w=>!w.w||!w.h))return null;
  const [first,last]=words;
  const ledge=first.y-first.h*.31;
  const edge=first.x-first.w/2;
  const corner=40*size;
  const wall=50*scale;
  const rise=Math.min(2.4,Math.max(.75,(floor-ledge)/(580*scale)));
  const touchdown=rise+.36;
  const flyAfter=touchdown+.96;
  const catchAt=flyAfter-delay+.08;
  const release=catchAt+.42;
  const sag=22*scale;
  const gripY=Math.min(floor-sag-1,ledge+99*scale);
  const landing=88*scale+5;
  const pads=[{x:corner,y:floor},{x:last.x,y:ledge}];
  const fallTime=Math.sqrt(2*(floor-gripY-sag)/(GRAVITY_BASE*scale));
  // Leave space for Tommy on the left and the bowls on the right. On a wide
  // screen keep the name on one line, below Tommy's speech bubble.
  const left=landing+62*scale+5;
  const room=bowlLeft-left-7;
  const lineWidth=last.x+last.w/2-edge;
  const oneLine=room>=lineWidth*.8;
  const textScale=Math.min(1,Math.max(.45,room/(oneLine?lineWidth:first.w)));
  const hop=Math.min(58*size,Math.max(10,ledge-60));
  const start=edge+first.w*.18;
  launcher.dataset.titleChase='';

  function hold(t:number){
    const climb=clamp(t/rise);
    const reach=ease((t-rise)/(catchAt-rise));
    return {
      x:mix(wall,edge+first.w*.065+wall,reach),
      y:mix(floor,gripY+54*scale,climb)-54*scale*reach+sag*ease((t-catchAt)/(release-catchAt)),
    };
  }

  function scurry(t:number){
    const turn=ease(t/.16);
    const height=ledge+46*size;
    if(t<rise){
      const y=mix(floor,height,t/rise);
      const beat=(floor-y)/(8*size);
      return {x:mix(corner,2*size,turn),y,direction:-1,angle:-Math.PI*.5*turn,
        cling:turn,beat,reach:.52+.22*Math.sin(beat),bound:0,stream:0};
    }
    // Pivot around the shoulders. Flipping at the paws hides the body
    // beyond the left edge until the first leap is almost over.
    if(t<touchdown){
      const u=(t-rise)/(touchdown-rise);
      const leap=Math.sin(Math.PI*u);
      const grip=1-ease(u/.65);
      return {x:mix(32*size,start,u),y:mix(height,ledge,u)-hop*leap,
        direction:1,angle:-1.5*grip+.18*leap,cling:grip,beat:u*5,
        reach:.35+.6*leap,bound:0,stream:.55*leap};
    }
    // Drive the stride from distance, so both pairs of feet gather
    // and push off as they do in the sprint across the floor.
    const u=clamp((t-touchdown)/.79);
    const x=mix(start,last.x,u*u*(3-2*u));
    const beat=(x-start)/(18*size)-Math.PI*.5;
    const bound=ease(u*9)*(1-ease((u-.83)/.17));
    const stretch=.5+.5*Math.sin(beat);
    return {
      x,y:ledge-size*bound*7*stretch**3,direction:1,angle:-.12*Math.cos(beat)*bound,
      cling:0,beat,reach:mix(.22,.1+.86*stretch,bound),bound,stream:.35*bound,
    };
  }

  const restore=()=>{
    delete launcher.dataset.titleChase;
    for(const {el} of words){
      el.style.removeProperty('translate');
      el.style.removeProperty('rotate');
      el.style.removeProperty('scale');
    }
  };

  // The squirrel only nudges the letters. Tommy hangs on for a moment,
  // then the two words break loose and land just beside him.
  function draw(t:number){
    if(t+delay<touchdown)return false;
    const fall=t-release;
    if(fall>fallTime+1.94){restore();return true;}
    words.forEach(({el,x,y,h},i)=>{
      const tap=clamp((t+delay-touchdown-i*.56)/.18);
      const wobble=Math.sin(Math.PI*tap);
      const pull=ease((t-catchAt-i*.1)/.42);
      const time=fall-(oneLine?i:1-i)*.085;
      const u=clamp(time/fallTime);
      const bounce=clamp((time-fallTime)/.23);
      const lift=ease((fall-fallTime-1.15-i*.08)/.7);
      const endX=left+textScale*(oneLine?x-edge:first.w/2);
      const endY=floor-h*textScale*(oneLine||i===1 ? .41 : 1.23);
      const drop=mix(sag*pull+3*wobble,endY-y,u*u)-Math.sin(Math.PI*bounce)*13*scale;
      const tilt=(i?1:-1)*(wobble+pull*3+Math.sin(u*Math.PI)*11-1.5*ease(bounce));
      el.style.translate=(endX-x)*ease(u)*(1-lift)+'px '+drop*(1-lift)+'px';
      el.style.rotate=tilt*(1-lift)+'deg';
      el.style.scale=String(mix(1,textScale,ease(u)*(1-lift)));
    });
    return false;
  }
  return {pads,hold,landing,release,flyAfter,scurry,draw,restore};
}
