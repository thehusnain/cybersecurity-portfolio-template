import {
  blendStride,
  branchDeparture,
  crouchPose,
  drawEnhancedStride,
  drinkPose,
  enhancedLandingPose,
  enhancedStridePose,
  hangPose,
  pouncePose,
  stretchPose,
  type EnhancedGait,
} from './cat-gait-enhanced';
import type {CatMood} from './cat-types';

/** Pose shared by the gait solver and the tabby painter. */
export type EnhancedCatPose={
  time:number;
  stride:number;
  gait:EnhancedGait;
  facing:number;
  /** Head/face turn (-1..1), continuous parallax */
  turn:number;
  gazeX:number;
  gazeY:number;
  mood:CatMood;

  // Cross-faded animation weights (0..1)
  walk:number;
  trot:number;
  run:number;
  climb:number;
  barkSlope?:number;
  descending?:boolean;
  peer?:number;
  bound?:number;
  watchBird?:number;
  lookUp?:number;
  song?:{time:number;rise:number;mouth:number;still:boolean};
  catchLean?:number;
  caughtBird?:HTMLCanvasElement;
  jaw?:number;
  meal?:{draw:number;tilt:number;blood:number;drop:number};
  lipLick?:number;
  hang:number;
  pullUp:number;
  air:number;
  fall:number;
  stance:number;
  reach:number;
  brace:number;
  crouch:number;
  sit:number;
  lieDown:number;
  restHead:number;
  blanket:number;
  sleep:number;
  stretch:number;
  yawn:number;
  groom:number;
  scratch:number;
  swipe:number;
  pounce:number;
  push:number;
  pet:number;
  meow:number;
  drink:number;
  lick:number;
  milkDepth:number;
  blink:number;
  attentive:boolean;
  wave:number;
  dizzy:number;

  // Secondary physics
  tailDrape?:number;
  perchAngle?:number;
  tailLift:number;
  tailFlick:number;
  earAlert:number;
  earFlat:number;
  swing:number;
  bellSwing:number;
  bellOff?:boolean;
  twist:number;
  breathAmp:number;
  purr:number;
  dust:number;
  darkBackdrop:boolean;
};

const tau=2*Math.PI;
const {cos,sin}=Math;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
type Paint=string|CanvasGradient;

// Retain the nine immutable fur textures across visits to Settings. Never
// retain a painter or its live canvas when the companion is switched off.
const textures=new Map<string,HTMLCanvasElement>();

export function createEnhancedCatPainter(canvas:HTMLCanvasElement){
  canvas.width=600;
  canvas.height=520;
  const surface=canvas.getContext('2d')!;
  let c=surface;
  let speechAnchor:{x:number;y:number}|undefined;

  function oval(x:number,y:number,w:number,h:number,fill:Paint,angle=0){
    c.fillStyle=fill;
    c.beginPath();
    c.ellipse(x,y,w,h,angle,0,tau);
    c.fill();
  }
  function shape(d:string,fill:Paint){c.fillStyle=fill;c.fill(new Path2D(d));}
  function stroke(d:string,width:number,color:Paint){
    c.lineWidth=width;
    c.strokeStyle=color;
    c.lineCap='round';
    c.lineJoin='round';
    c.stroke(new Path2D(d));
  }
  function shade(x:number,y:number,size:number,...colors:string[]){
    const g=c.createRadialGradient(x,y,0,x,y,size);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }

  // Exact grey tabby palette matching original Tommy.
  const cream='#fffaf2';
  const silver='#82889a';
  const stripe='#303445';

  // Pre-rendered fine guard-hair coat patches (fixed seed = no flicker).
  function bakeCoat(draw:()=>void,rx:number,ry:number,feather:boolean){
    const layer=document.createElement('canvas');
    layer.width=layer.height=240;
    c=layer.getContext('2d')!;
    c.setTransform(2,0,0,2,120,120);
    draw();
    let seed=67;
    function random(){seed=(seed*16807)%2147483647;return seed/2147483647;}
    const pixels=c.getImageData(0,0,240,240).data;
    for(let i=0;i<8200;i++){
      const x=(random()*2-1)*rx;
      const y=(random()*2-1)*ry;
      const px=Math.floor((x+60)*2);
      const py=Math.floor((y+60)*2);
      if(px<0||px>=240||py<0||py>=240)continue;
      const idx=(py*240+px)*4;
      if(pixels[idx+3]<200)continue;
      const light=random()*80-40;
      c.strokeStyle=`rgb(${pixels[idx]+light} ${pixels[idx+1]+light} ${pixels[idx+2]+light} / .54)`;
      c.lineWidth=0.3+0.58*random();
      const dir=Math.atan2(y+ry*0.38,x)+random()*0.42-0.21;
      const length=1+random()*3.1;
      c.beginPath();
      c.moveTo(x,y);
      c.lineTo(x+cos(dir)*length,y+sin(dir)*length);
      c.stroke();
    }
    if(feather){
      c.scale(rx,ry);
      c.globalCompositeOperation='destination-in';
      c.fillStyle=shade(0,0,1,'#fff','#fff','#fffe','#fff0');
      c.fillRect(-2,-2,4,4);
    }
    c=surface;
    return layer;
  }
  function coat(name:string,draw:()=>void,rx:number,ry:number,feather=false){
    const layer=textures.get(name)??bakeCoat(draw,rx,ry,feather);
    textures.set(name,layer);
    return (x:number,y:number,w:number,h:number,rotation=0)=>{
      c.save();
      c.translate(x,y);
      c.rotate(rotation);
      c.scale(w/rx,h/ry);
      c.drawImage(layer,-60,-60,120,120);
      c.restore();
    };
  }

  function headCoat(turned:boolean){
    return coat(turned?'profile':'face',()=>{
      oval(0,0,34,30,shade(-6,-13,47,'#c8cbd2','#888e9f','#3b4155'));
      oval(0,9,36,21,shade(0,5,38,'#f7f6f1','#aab0bd','#656c7d'));
      for(const side of [-1,1]){
        c.save();
        c.scale(side,1);
        if(turned){
          if(side===1){
            shape('M-5 -29Q2 -29 4 -30L6 -17ZM8 -29L14 -10L16 -27ZM18 -26L20 -15L24 -21Z',stripe);
            shape('M13 -10Q15 5 34 12Q31 27 12 29Q-7 31 -21 20Q6 13 13 -10',cream);
          }else{
            shape('M34 -6Q24 -5 13 2L34 0M35 3L17 10L35 8M34 12L17 15L30 17',stripe);
          }
        }else{
          shape('M2 -30 Q2 -18 5 -10 Q6 -22 10 -28 M13 -27 L12 -16 L20 -24 M34 -5 Q29 -4 21 1 L34 0 M35 3 L23 8 L35 8 M34 12 L22 13 L30 17',stripe);
          shape('M0 -10 Q6 0 7 6 Q18 16 30 18 Q21 31 0 30Z',cream);
        }
        c.restore();
      }
    },36,30);
  }

  const head=headCoat(false);
  const turnedHead=headCoat(true);
  const body=coat('body',()=>{
    oval(0,0,38,30,shade(-12,-18,55,'#a1a8b6','#6b748b','#2e3445'));
    c.beginPath();
    c.ellipse(0,0,38,30,0,0,tau);
    c.clip();
    for(let i=-2;i<=2;i++){
      const x=i*11;
      shape(`M${x-4} ${-30+Math.abs(i)*3} q3 0 9 0 q-7 10 -4 21 q-6 -8 -5 -21`,stripe);
    }
    oval(12,20,17,8,'#c3c8d0');
  },38,30);
  const bib=coat('bib',()=>oval(0,0,24,30,shade(-8,-13,46,'#fffdf5',cream,'#a3a6b2')),24,30);
  const ear=coat('ear',()=>{
    shape('M-14 14 Q-18 -7 -12 -19 Q-8 -24 14 6 L14 15Z',shade(-8,-7,28,'#abaeb4',silver,'#343649'));
    shape('M-10 10 Q-13 -2 -10 -14 Q-5 -14 8 8Z',shade(-6,-6,17,'#ffc3ad','#d77d6a','#8d433c'));
    for(let i=0;i<7;i++)stroke(`M-12 ${i} l${4+i} ${3+i}`,0.85,'#f6ede8');
  },16,21);
  const flank=coat('flank',()=>{
    oval(0,0,32,32,shade(-8,-13,46,'#adbbcb','#798396','#444d62'));
    shape('M-32 -11Q-14 -3 0 -6Q-10 1 -32 -3M-30 1Q-19 7 -7 6Q-14 13 -28 8',stripe);
  },32,32,true);
  const legFur=coat('legFur',()=>{
    oval(0,0,15,30,shade(3,-16,46,'#9ba5b9','#838ba0','#4d566a'));
    shape('M-15 -8Q-4 -2 8 -4Q0 0 -14 -2M-14 2Q-8 5 4 5Q-5 9 -12 7','#353e548f');
  },15,30,true);
  const haunch=coat('haunch',()=>{
    oval(0,0,23,23,shade(-5,-11,35,'#bbc0cb','#777f91','#363c4b'));
    shape('M-23 -3Q-17 0 -5 -3Q-12 -7 -21 -8M-22 3Q-17 8 -8 7L-20 10Z',stripe);
  },23,23);
  const belly=coat('belly',()=>{
    oval(0,0,24,33,shade(-6,-5,38,'#c9cfd7','#838ba1','#404b62'));
    oval(0,3,16,27,shade(-4,-1,28,'#fffef8','#f5f2ea','#c9c6c3'));
    for(const side of [-1,1]){
      c.save();
      c.scale(side,1);
      shape('M23 -4L15 -1L24 2M23 6L15 9L22 11M21 14L14 16L19 19',stripe);
      c.restore();
    }
  },25,34);

  function eyes(side:number,p:EnhancedCatPose,turn:number,travel:number){
    const happySquint=Math.max(p.drink*0.94,p.groom*0.93);
    const sleepy=Math.max(p.sleep,p.lieDown*0.35,p.yawn*0.75);
    const shut=p.attentive?Math.max(p.blink,p.sleep):Math.max(p.blink,sleepy,happySquint);
    const annoyed=p.attentive?0:Math.max(p.mood==='annoyed'?0.65:0,p.swipe*0.6);
    const alert=Math.max(p.pounce,p.fall,p.dizzy*.8,p.pet*.35,p.mood==='playful'?0.45:0,p.mood==='startled'?0.7:0);

    c.save();
    c.translate(14*side,-1);
    c.rotate(-side*0.11+side*annoyed*0.18);
    const sx=1-Math.max(0,side*turn)*(0.43-0.19*travel);
    c.scale(sx*0.93,0.87);

    // Move the lids across the iris. The pupils and catchlights stay round.
    const soft=p.pet>.02||happySquint>.7;
    const seam=soft?-2.8:2.8;
    const upper=mix(-13.5,seam,shut);
    const lower=mix(12.5,seam,shut);
    if(shut>.9){
      // Curved eye for grooming and a relaxed arc for sleep.
      if(soft)stroke('M-9 2 Q0 -5 9 2',2.2,'#242432');
      else stroke('M-9 0 Q0 5 9 -1',2.1,'#242432');
    }else{
      if(shut>.01){
        c.save();
        c.beginPath();
        c.moveTo(-9.5,0);
        c.bezierCurveTo(-8,upper,8,upper,9.5,0);
        c.bezierCurveTo(8,lower,-8,lower,-9.5,0);
        c.clip();
      }
      oval(0,-0.6,9,9.2,'#38384a');
      oval(0,0,8.8,8.7,'#1d1c1b');
      oval(0,0.5,7.8,7.8,shade(0,6,12,'#fcdf8d','#90b99a','#425d48'));

      // Dynamic pupil dilation (big when playful/startled/curious, slim when annoyed/bright).
      const pupilW=clamp(4.8+alert*1.4-annoyed*1.3,2.8,6.5);
      const pupilH=clamp(6.5+alert*0.5,5.0,7.2);
      const dx=mix(p.gazeX*2.1,1.65,travel*0.76);
      const dy=mix(p.gazeY*1.85,-0.35+(p.descending?1.5:-1.5)*p.climb,travel*0.76)+2.2*(p.peer??0);
      oval(dx,dy,pupilW,pupilH,'#12171c');
      oval(-2.7,-3.5,2.25,2.35,'#fffffa');
      oval(3,2,1.05,1.05,'#ffffffc7');
      if(shut>.01){
        c.restore();
        c.beginPath();
        c.moveTo(-9.5,0);
        c.bezierCurveTo(-8,upper,8,upper,9.5,0);
        c.lineWidth=1.1+shut;
        c.strokeStyle='#272531';
        c.stroke();
      }
    }
    c.restore();
  }

  function face(p:EnhancedCatPose,turn:number){
    if(speechAnchor){
      // The face transform already includes the climb, head tilt and facing.
      // Undo the 2x canvas resolution and the offset from the paws.
      const {e,f}=c.getTransform();
      speechAnchor.x=e/2-150;
      speechAnchor.y=f/2-190;
    }
    const travel=p.peer!==undefined?p.stance:Math.max(p.walk,p.trot,p.run,p.air,p.climb,p.drink*0.55,p.stretch*0.6,p.pounce*0.65);
    const twitch=Math.pow(Math.max(0,cos(p.time*2.7)),28);
    const earMoodFlat=p.earFlat*0.42+p.dizzy*0.36+p.swipe*0.2;
    const earMoodPerk=p.earAlert*0.14;

    for(const side of [-1,1]){
      c.save();
      c.scale(-side,1);
      const rot=-0.17-0.13*travel+0.24*twitch*side-earMoodFlat+earMoodPerk;
      ear(
        -22+turn*side*(3-6*travel),
        -21+p.pet*4+earMoodFlat*9,
        15-travel*(side+1),
        21-travel-earMoodFlat*3,
        rot
      );
      c.restore();
    }

    if(travel<0.99)head(0,0,35,29);
    if(travel>0.01){
      c.save();
      c.globalAlpha=travel;
      turnedHead(0,0,35,29);
      c.restore();
    }

    c.save();
    const pitch=p.peer??0;
    c.translate(13*turn-3*pitch,8*pitch);
    c.scale(1-Math.abs(turn)*(0.22-0.07*travel),1-.14*pitch);
    for(const side of [-1,1]){
      eyes(side,p,turn,travel);
      oval(7*side+turn*4,13,10,8,shade(5*side,9,14,'#fffef6','#fff9ee','#d8c9c2'));
    }
    c.translate(turn*5,0);

    // Animated mouth: yawn, meow, annoyed hiss/gasp, grooming tongue, or neutral.
    const yawnOpen=p.yawn;
    const meowOpen=p.meow*0.75;
    const gaspOpen=Math.max(p.dizzy>0.4?0.45:0,p.reach>0.55?0.42:0,p.swipe*0.35);
    const jaw=p.jaw??0;
    const mouthOpen=Math.max(yawnOpen,meowOpen,gaspOpen,jaw);

    if(jaw>.04){
      oval(0,18+6*jaw,10,6+5*jaw,'#eee5d8');
      oval(0,16+6*jaw,9.2,4+7*jaw,'#55212a');
      oval(0,17+11*jaw,5.5,2.6,'#da7980');
    }else if(mouthOpen>0.08){
      const mw=3.4+yawnOpen*4.6+meowOpen*1.5;
      const mh=3.6+yawnOpen*6.2+meowOpen*2.6;
      oval(0,17.5+yawnOpen*2.2,mw,mh,'#6d3330');
      // Pink tongue inside yawn or meow.
      if(yawnOpen>0.25||meowOpen>0.3){
        oval(0,20+yawnOpen*3.2,mw*0.62,mh*0.38,'#f2939c');
      }
      // Tiny upper fangs during big yawn or annoyed hiss.
      if(yawnOpen>0.45||p.dizzy>0.6){
        shape('M-3.5 14.5 L-2.4 17.8 L-1.4 14.5Z','#fffcf6');
        shape('M1.4 14.5 L2.4 17.8 L3.5 14.5Z','#fffcf6');
      }
    }
    if(p.caughtBird){
      // Pip's folded back sits just under the muzzle. Use the same head
      // transform as the whiskers so the grip follows breathing and gaze.
      c.save();
      const progress=p.meal?.draw??0;
      c.translate(0,15+5*jaw);
      // Keep the top of the grip inside the jaws. As Tommy draws Pip
      // in, the tail turns down and passes through that same point.
      c.clip(new Path2D('M-62 5 Q-20 5 -8 -1 Q0 -6 8 -1 Q20 5 62 5 V90 H-62Z'));
      c.scale(-1.23,1.09);
      c.translate(-12*progress,-54*progress);
      c.rotate(.05*sin(p.time*4)+.6*progress-(p.meal?.tilt??0)*.6);
      c.drawImage(p.caughtBird,-72,-31,128,128);
      c.restore();
    }
    if(jaw>.05){
      for(const side of [-1,1]){
        c.save();
        c.scale(side,1);
        shape('M4 15 Q6 26 8 16Z','#fffcf3');
        oval(8,13,7,4.7,shade(5,12,10,'#fffef6','#fff9ee','#d8c9c2'));
        c.restore();
      }
    }
    stroke('M0 12V15Q-3 19 -7 16M0 15Q3 19 7 16',1.18,'#714332');
    shape('M-5 9 Q0 7 5 9 Q4 12 0 13.5 Q-4 12 -5 9',shade(-1,8,6,'#ffb49e','#aa5147','#562b22'));

    // This layer appears only after a bite. Place it in front of the
    // lighter cheek fur so the small mark is visible at desktop scale.
    if(p.meal?.blood){
      c.save();
      c.globalAlpha=p.meal.blood;
      c.translate(7,18+3*jaw);
      shape('M-6 -2 Q-1 0 6 -3 Q9 2 4 5 L2 10 Q-2 12 -2 6Z','#9d1832');
      oval(2,5,2.7,3.8,'#d32339');
      const drop=p.meal.drop;
      if(drop>0){
        c.globalAlpha*=Math.min(1,drop*6,(1-drop)*5);
        c.translate(2+3*drop,8+44*drop*drop);
        shape('M0 -7 C-2 -3 -5 0 -4 3 Q0 9 4 3 C5 0 2 -3 0 -7Z','#b51d34');
        oval(-1,1,1.1,1.6,'#ff8b86');
      }
      c.restore();
    }

    // The tip curls back under the muzzle between licks.
    const extension=Math.max(p.lick*Math.max(p.drink,p.groom),p.lipLick??0);
    if(extension>0.01){
      c.save();
      c.translate(0,16);
      c.rotate((p.lipLick??0)*-.86);
      c.scale(1,extension);
      oval(0,1,4,2.4,'#692e32');
      shape('M-3.7 1 Q-4 7 -2 12 C-1 15 4 15 4 11 Q3 6 3.6 1Z','#ed8795');
      stroke('M0 3 Q-0.4 6 0.4 9',0.9,'#ba5265');
      c.restore();
    }

    for(const side of [-1,1]){
      c.save();
      c.scale(side,1);
      const droop=p.sleep*2+p.dizzy*3-p.earAlert*2;
      for(let i=0;i<3;i++){
        oval(9+(i%2)*3,11+i*2,0.65,0.65,'#916249');
        stroke(`M14 ${11+i*2} Q29 ${7+i*4+droop} 43 ${10+i*7+droop*1.3}`,0.78,'#fff8e6e8');
      }
      c.restore();
    }
    c.restore();
  }

  function paw(x:number,y:number,far=false,claws=false){
    c.save();
    c.translate(x,y);
    shape(
      'M-7 -4Q-3 -10 3 -5Q11 -4 8 3C6 6 0 6 -4 5Q-9 5 -7 -4Z',
      shade(0,-4,12,far?'#dedde0':'#fffef9',far?'#b3b4bc':cream,'#868791')
    );
    stroke('M1 5Q2 3 1 2M4 5Q5 3 4 2',0.75,'#807c8580');
    if(claws){
      stroke('M6 2 L11 0 M7 4 L12 3 M5 5 L9 6',1.05,'#fffdf8');
    }
    c.restore();
  }

  function collarAndBell(p:EnhancedCatPose,neckAngle:number){
    c.save();
    // Wrap the ribbon across the neck. Its ends disappear under the cheeks.
    c.rotate(neckAngle);
    const band='M-24 13 C-20 30 12 33 20 16 Q23 29 10 34 C-5 40 -26 33 -24 13Z';
    const satin=c.createLinearGradient(-24,0,20,0);
    satin.addColorStop(0,'#641225');
    satin.addColorStop(.3,'#c31c31');
    satin.addColorStop(.57,'#f4403d');
    satin.addColorStop(.83,'#cf1525');
    satin.addColorStop(1,'#801021');
    stroke('M-22 24 C-14 39 15 41 20 24',3,'#38132048');
    shape(band,satin);
    stroke('M20 16 Q23 29 10 34 C-5 40 -26 33 -24 13',.9,'#690d21');
    stroke('M-17 29 Q-3 38 13 30',.9,'#ff9b7ca8');
    if(p.bellOff){c.restore();return;}

    // Keep the pendant pointing down even when Tommy tilts his head.
    c.translate(8,33);
    const {b,d}=c.getTransform();
    c.rotate(clamp(p.bellSwing,-.65,.65)-Math.atan2(b,d));
    c.scale(.91,.91);
    stroke('M-2 4 Q-3 -3 0 -3 Q3 -3 2 4',2.1,'#794215');
    stroke('M-1.7 3 Q-3 -2 0 -2',1,'#fff1a6');
    c.translate(0,9);
    oval(-1,1,9,9,shade(-1,1,9,'#39211866','#39211800'));
    const rim='M-7.6 0 A7.6 7.6 0 1 1 7.6 0 A7.6 7.6 0 1 1 -7.6 0';
    shape(rim,shade(-2.3,-3.6,11,'#fffde1','#ffdb5a','#ee9a12','#a35009','#f8bd42'));
    stroke(rim,1.15,'#743b14');
    stroke('M-7.5 -1 Q0 1.5 7.5 -1',2.1,'#9b4e0b');
    stroke('M-7.5 -1.6 Q0 .8 7.5 -1.6',1.35,'#ffe37b');
    oval(-3.2,-4.3,2,1.1,'#fffef4',-.48);
    oval(0,3,1.55,1.55,'#54260f');
    stroke('M0 4 V7',1.3,'#54260f');
    c.restore();
  }

  function tail(p:EnhancedCatPose,x:number,y:number){
    const motion=Math.max(p.walk,p.trot,p.run,p.air,p.climb,p.hang,p.stance,p.stretch,p.pounce,p.drink);
    const points:{x:number;y:number;nx:number;ny:number;r:number}[]=[];
    const phase=p.stride*tau;
    const drape=p.tailDrape??0;
    const moodSpeed=2.15+p.tailFlick*6.5;
    const moodAmp=0.54+p.tailFlick*0.65;

    for(let i=0;i<=28;i++){
      const k=i/28;
      const lag=p.time*moodSpeed-3.1*k;
      const trail=phase-3*k;
      const rest=-0.94+1.28*k+moodAmp*k*sin(lag);
      const upright=0.18+1.52*k+0.42*sin(4*k)+(0.14+0.55*k*k)*sin(lag)+0.08*sin(trail);
      const fast=0.05+0.2*sin(trail)+0.46*sin(5*k-1.4)+0.65*k*k*sin(lag);
      const annoyed=-0.65+0.4*k+0.85*k*k*sin(lag*1.3);
      let travel=mix(fast,upright,Math.max(p.tailLift,p.reach*0.9,p.stretch*0.8));
      if(p.mood==='annoyed'||p.dizzy>0.5)travel=mix(travel,annoyed,0.65);
      const bend=mix(travel,0.06+0.42*sin(5*k-0.7)+0.41*k*sin(lag),p.climb);
      const drift=mix(bend,-0.5+1.8*k*k+0.24*sin(lag)+0.22*p.swing,p.hang);
      // The root curves around the haunch, then gravity draws the tail
      // straight down. Only the free end sways and hooks toward the paws.
      let angle=Math.PI+mix(rest,drift,motion);
      if(drape){
        const root=1.23*Math.exp(-9*k);
        const sway=.32*k*sin(p.time*1.65-2.3*k);
        const hook=(1.18+.22*sin(p.time*2.15))*k**5;
        angle=mix(angle,Math.PI/2+root+sway-hook,drape);
      }
      const r=7.8-3.6*k;
      if(i){
        const length=2.74-0.44*p.climb-0.57*p.hang;
        x+=length*cos(angle);
        y=Math.min(-r+70*drape,y+length*sin(angle));
      }
      points.push({x,y,nx:-sin(angle),ny:cos(angle),r});
    }

    const trace=(offset:number,first:number,last:number)=>{
      const sign=first<last?1:-1;
      for(let i=first;i!==last+sign;i+=sign){
        const q=points[i];
        c.lineTo(q.x+q.nx*q.r*offset,q.y+q.ny*q.r*offset);
      }
    };
    function ribbon(low:number,high:number,from:number,to:number,color:string){
      c.beginPath();
      trace(low,from,to);
      trace(high,to,from);
      c.closePath();
      c.fillStyle=color;
      c.fill();
    }
    ribbon(-1,1,0,28,'#535b70');
    ribbon(-0.6,0.97,0,28,'#788398');
    ribbon(0.05,0.85,0,28,'#929cad');
    for(const i of [3,10,16,22]){
      const a=points[i],b=points[i+3];
      c.fillStyle='#2f374c9c';
      c.beginPath();
      c.moveTo(a.x-a.nx*a.r,a.y-a.ny*a.r);
      c.quadraticCurveTo(a.x-3,a.y,a.x+a.nx*a.r,a.y+a.ny*a.r);
      trace(1,i+1,i+3);
      c.quadraticCurveTo(b.x-1,b.y,b.x-b.nx*b.r,b.y-b.ny*b.r);
      trace(-1,i+2,i);
      c.fill();
    }
    const tip=points[28];
    ribbon(-1,1,25,28,'#454e62');
    oval(tip.x,tip.y,tip.r,tip.r,shade(tip.x,tip.y-2,7,'#687186','#303742'));
    for(let i=1;i<28;i++){
      const q=points[i];
      c.strokeStyle=i>24?'#8993aa77':'#d8dde665';
      c.lineWidth=0.6;
      c.beginPath();
      for(let j=0;j<8;j++){
        const d=sin(i*45+j*7)*q.r;
        c.moveTo(q.x+q.nx*d,q.y+q.ny*d);
        c.lineTo(q.x+q.nx*d*1.19+q.ny*4,q.y+q.ny*d*1.19-q.nx*4);
      }
      c.stroke();
    }
  }

  function curlTail(breath:number,sleep:number){
    // Roll the tail up against the haunch, with the tip beside the paws.
    // Keep the underside above the cushion throughout the breathing cycle.
    c.save();
    c.translate(0,-2*sleep);
    const tip=-6+sleep*17;
    const tipY=-7+breath*(1.1-0.9*sleep)-3*sleep;
    const d=`M-39 ${-20-4*sleep} C-57 ${-5-4*sleep} -41 -6 -24 -6 Q-15 -6 ${tip} ${tipY}`;
    const fur=c.createLinearGradient(0,-16-4*sleep,0,0);
    fur.addColorStop(0,'#717c91');
    fur.addColorStop(0.46,'#929cae');
    fur.addColorStop(1,'#444a60');
    stroke(d,12,fur);
    c.save();
    c.lineCap='butt';
    c.setLineDash([5,8]);
    c.lineWidth=11;
    c.strokeStyle='#30364a80';
    c.stroke(new Path2D(d));
    c.restore();
    flank(-36,-18-3*sleep,15,13,0.4);
    for(let i=0;i<56;i++){
      const x=-42+i*(0.68+0.19*sleep),y=-6+5*sin(i*5)-2*sleep*(i/56)**2;
      stroke(`M${x} ${y}l4 ${sin(i*3)}`,0.68,i%3?'#b6bed15e':'#48506896');
    }
    const end=c.createLinearGradient(tip-12,0,tip+6,0);
    end.addColorStop(0,'#5a627900');
    end.addColorStop(1,'#424a60');
    oval(tip-4,tipY,10,5.5,end);
    c.restore();
  }

  function concert(p:EnhancedCatPose,song:NonNullable<EnhancedCatPose['song']>){
    const {rise,mouth,still}=song;
    const t=still?0:Math.max(0,song.time);
    const sway=rise*4*sin(t*3.5);
    const nod=rise*(1.6*sin(t*7)-3*mouth);
    const light=rise*(.65+.35*mouth);
    // The stage grows from the contact shadow as the back paws take the weight.
    c.save();
    c.scale(.6+.4*rise,rise);
    const deck=c.createLinearGradient(-80,0,80,0);
    deck.addColorStop(0,'#16283e');
    deck.addColorStop(.45,'#477697');
    deck.addColorStop(1,'#14253b');
    const rim='M-80 -19L-80 -10C-80 6 80 6 80 -10L80 -19Z';
    shape(rim,deck);
    stroke(rim,1.5,'#192f46');
    oval(0,-19,80,11,'#f6bb60');
    oval(0,-20,79,10,'#22405a');
    oval(0,-20,75,8.5,'#507896');
    oval(1,-18,43,5,'#162a43a8');
    for(let i=-4;i<=4;i++){
      const x=i*17,y=-3.6-i*i*.36;
      oval(x,y,3.6,3,'#17283f');
      oval(x,y,2.4,2.1,'#ffde8e');
      oval(x,y,6,6,shade(x,y,6,'#fffcce','#ffd15c00'));
    }
    c.restore();

    c.save();
    c.translate(0,-17*rise);
    const hip=mix(-21,0,rise)+sway*.24;
    const shoulder=mix(14,0,rise)+sway;
    const chinY=mix(-64,-83,rise)+nod;
    const headX=mix(20,3,rise)+sway;
    const headY=chinY-25;
    tail({...p,stance:1,tailLift:.35+.15*sin(t*3)},hip-11,-22-12*rise);
    for(const side of [-1,1]){
      const ankle=hip+side*14;
      const knee=ankle+side*2;
      legFur(knee,-22,10,21,side*.07);
      haunch(knee,-24-14*rise,16-7*rise,18,-side*.14);
      paw(ankle,-5);
    }
    belly((hip+shoulder)*.5,chinY*.5-10,24,29+7*rise,Math.atan2(shoulder-hip,-chinY-22));
    bib(shoulder,chinY+7,16,18);
    function arm(side:number,x:number,y:number){
      const sx=shoulder+side*16,sy=chinY+5;
      const dx=x-sx,dy=y-sy;
      const len=Math.hypot(dx,dy);
      legFur((x+sx)/2,(sy+y)/2,10,len/2+6,Math.atan2(-dx,dy));
      paw(x,y);
    }
    arm(-1,mix(8,-40+9*sin(t*3.5),rise),mix(-6,-59+14*sin(t*3.5+.5),rise));
    const grip=mix(28,42,rise)+sway*.5;
    const gripY=mix(-8,-69+nod*.65,rise);
    arm(1,grip,gripY);
    c.save();
    c.translate(headX,headY);
    c.scale(.74,.74);
    collarAndBell(p,Math.atan2(headX-shoulder,chinY-headY));
    c.rotate(rise*(-.08+.12*sin(t*3.5+.8)-.11*mouth));
    const singing={...p,turn:.25,gazeX:.4,gazeY:-.3,jaw:mouth,
      blink:Math.max(p.blink,still?0:Math.max(0,sin(t*2.5))**10*rise)};
    face(singing,mix(p.turn,.25,rise));
    c.restore();

    // A chrome microphone pivots in the paw, keeping the grille near the muzzle.
    c.save();
    c.translate(grip,gripY);
    c.rotate(-.59+sway*.022);
    c.scale(.84*rise,.86*rise);
    stroke('M0 14L0 -22',9,'#172e43');
    stroke('M-2 13L-2 -20',1.6,'#96b4c2');
    stroke('M-5 -18H5',4,'#f5bd5c');
    const chrome=c.createLinearGradient(-11,0,11,0);
    chrome.addColorStop(0,'#637d98');
    chrome.addColorStop(.34,'#fffdeb');
    chrome.addColorStop(.77,'#94b2c6');
    chrome.addColorStop(1,'#365271');
    const mic='M-10 -27V-36Q-10 -45 0 -45Q10 -45 10 -36V-27Q10 -20 0 -20Q-10 -20 -10 -27Z';
    shape(mic,chrome);
    stroke(mic,2,'#20364b');
    for(let i=-38;i<=-26;i+=4)stroke('M-7 '+i+'h5m4 0h5',2.1,'#20364b');
    c.restore();
    paw(grip,gripY);
    if(t>0)for(let i=0;i<3;i++){
      const u=(t*.56+i/3)%1;
      c.save();
      c.globalAlpha=light*sin(u*Math.PI);
      c.translate((i===1?-1:1)*(47+21*u+5*sin(u*6)), -80-62*u);
      c.rotate(.28*sin(t+i));
      const color=i===0?'#cc5a70':'#244e72';
      stroke('M0 0V-14L8 -11',2.5,color);
      oval(-3,0,4.6,3.4,color,-.4);
      c.restore();
    }
    c.restore();
  }

  function drawCarried(p:EnhancedCatPose){
    const sway=p.swing*0.58+0.04*sin(p.time*3.4);
    c.save();
    c.translate(0,-84);
    c.rotate(sway);
    c.translate(0,84);
    tail(p,-8,-25);
    for(const side of [-1,1]){
      c.save();
      c.translate(side*12,-27);
      c.rotate(-side*0.18+0.11*sin(p.time*4.5+side)+p.swing*0.28);
      // Keep a continuous ankle under the feathered fur and white sock.
      const shin=c.createLinearGradient(-7,0,8,0);
      shin.addColorStop(0,'#454b61');
      shin.addColorStop(.6,'#828b9f');
      shin.addColorStop(1,'#52596e');
      shape('M-9 -4 Q-8 10 -6 22 Q0 25 6 22 Q7 6 8 -5Z',shin);
      legFur(0,9,10,18);
      paw(0,22);
      c.restore();
    }
    belly(0,-43,24,33);
    for(const side of [-1,1]){
      c.save();
      c.translate(side*17,-59);
      c.rotate(side*0.33+0.09*sin(p.time*3.6+side)+p.swing*0.22);
      oval(0,8,8.3,15,shade(1,4,17,'#bfc6d2','#818ca0','#454f66'));
      legFur(0,8,10,16);
      paw(0,20);
      c.restore();
    }
    c.restore();
    c.save();
    c.translate(0,-88);
    c.scale(0.75,0.75);
    collarAndBell(p,0);
    c.rotate(-sway*0.26);
    face(p,0);
    c.restore();
  }

  // The folded edge rests on the shoulder. Scale from the floor so that the
  // fabric lifts at the ribs while the hem stays in contact with the ground.
  function tuckIn(amount:number,breath:number){
    c.save();
    // Roll the hem from the hind paws over the back, staying opaque
    // while the cuff travels. Keep the bottom edge planted on the floor.
    const roll=sin(Math.PI*amount);
    c.globalAlpha=1-(1-amount)**4;
    c.translate(-52*(1-amount),0);
    c.scale(.22+.78*amount,(1.07-breath*.016)*(.18+.82*amount+.27*roll));
    const quilt='M-71 -6 Q-68 -11 -63 -31 C-58 -54 -39 -59 -15 -54 Q6 -50 19 -52 C13 -35 20 -20 24 -5 Q11 -1 -6 -3 C-28 -7 -43 2 -68 -2 Q-72 -3 -71 -6Z';
    const cotton=c.createLinearGradient(0,-56,3,0);
    cotton.addColorStop(0,'#fffcf6');
    cotton.addColorStop(.31,'#fff4dd');
    cotton.addColorStop(.73,'#f4e7d0');
    cotton.addColorStop(1,'#bea995');
    shape(quilt,cotton);
    stroke(quilt,1,'#72595485');
    c.save();
    c.clip(new Path2D(quilt));
    for(let i=0;i<5;i++){
      c.save();
      c.translate(-58+15*i,0);
      c.rotate(.08-i*.036);
      stroke('M5 -58Q-6 -41 0 -25T-4 2',1.3,'#ca8a7a51');
      stroke('M8 -58Q-3 -41 3 -25T-1 2',.8,'#ca8a7a4a');
      c.restore();
    }
    shape('M-71 -4Q-52 -9 -55 -34Q-51 -16 -34 -15Q-58 -16 -52 1Z','#7b65542b');
    stroke('M-65 -7Q-50 -13 -48 -30',1.6,'#fff9edc9');
    shape('M-18 -54Q-5 -42 -23 -23Q-7 -36 -4 -3L22 0L16 -60Z','#775e5929');
    stroke('M-71 -7Q-50 -5 -30 -8T22 -8',1,'#fffef0');
    c.restore();
    const cuff=c.createLinearGradient(-3,-23,20,-26);
    cuff.addColorStop(0,'#c1aba0');
    cuff.addColorStop(.3,'#fff2d9');
    cuff.addColorStop(.8,'#fffdf4');
    cuff.addColorStop(1,'#e1cbbc');
    const seam='M2 -52 Q-6 -41 2 -21 L6 -3 Q15 1 25 -4 C20 -22 13 -36 20 -50 Q16 -55 2 -52Z';
    shape(seam,cuff);
    stroke(seam,.85,'#91726788');
    stroke('M16 -50 C10 -37 18 -19 21 -5',1.9,'#ba736f');
    stroke('M13 -50 C7 -37 15 -19 18 -5',.8,'#dc9c90');
    c.restore();
  }

  function drawSubtleEffects(p:EnhancedCatPose){
    // Soft landing dust puffs after a high fall.
    if(p.dust>0.04){
      c.save();
      c.globalAlpha=p.dust*0.48;
      c.fillStyle='#dfd7c8';
      for(let i=-1;i<=1;i+=2){
        const r=8+(1-p.dust)*22;
        oval(i*(26+(1-p.dust)*36),-4,r,r*0.42,'#dfd7c8');
        oval(i*(14+(1-p.dust)*24),-11,r*0.65,r*0.32,'#efe7d7');
      }
      c.restore();
    }
    // Delicate swipe arcs when paw-swiping.
    if(p.swipe>0.18){
      c.save();
      c.globalAlpha=p.swipe*0.75;
      stroke('M48 -58 Q68 -48 64 -26',2.2,'#ffffffcc');
      stroke('M54 -63 Q75 -52 70 -29',1.5,'#ffe0a6cc');
      c.restore();
    }
    // Gentle floating Zzz drifting cleanly above Tommy's sleeping head (never over ears).
    if(p.sleep>0.65){
      c.save();
      c.font='700 13px var(--font-site, sans-serif)';
      c.textAlign='center';
      c.scale(p.facing,1);
      for(let i=0;i<3;i++){
        const phase=(p.time*0.42+i/3)%1;
        c.globalAlpha=Math.sin(phase*Math.PI)*(p.sleep-.65)*1.85;
        c.fillStyle=p.darkBackdrop?'#eef3ff':'#2f4a62';
        c.fillText(i===1?'Z':'z',p.facing*(38+phase*18),-62-phase*34);
      }
      c.restore();
    }
    // Subtle purr hearts when being rubbed happily or loving milk.
    if((p.purr>0.3&&p.pet>0.15)||p.drink>0.4){
      c.save();
      const heartAmt=Math.max(p.purr,p.drink*0.7);
      for(let i=0;i<2;i++){
        const phase=(p.time*0.75+i*0.5)%1;
        const hx=10+i*18+sin(phase*6)*4;
        const hy=(p.drink>0.4?-64:-96)-phase*26;
        c.globalAlpha=Math.sin(phase*Math.PI)*heartAmt*0.85;
        c.fillStyle='#ef7c8e';
        c.save();
        c.translate(hx,hy);
        c.scale(0.55+phase*0.2,0.55+phase*0.2);
        shape('M0 4 C-8 -2 -10 -10 -5 -12 C-2 -13 0 -9 0 -9 C0 -9 2 -13 5 -12 C10 -10 8 -2 0 4Z','#ef7c8e');
        c.restore();
      }
      c.restore();
    }
  }

  return (p:EnhancedCatPose,anchor?:{x:number;y:number})=>{
    speechAnchor=anchor;
    // Stretch and pounce cross-fade into one another. Keep their combined
    // stance steady through the handoff, even mid-stride.
    const play=Math.min(1,p.stretch+p.pounce);
    const moveWeight=Math.max(p.walk,p.trot,p.run,Math.min(1,p.air+p.climb+(p.descending?p.stance:0)),p.stance,p.crouch,play,p.drink,p.hang,p.pullUp);
    const phase=p.stride*tau;
    const breath=mix(sin(p.time*2.65),sin(p.time*1.6),p.sleep)*p.breathAmp;
    const sleep=p.lieDown;

    const fold=clamp((sleep-.32)/.68,0,1);
    const tucked=fold*fold*(3-2*fold);
    // Subtle purr vibration. Reset alpha & composite mode every frame so the canvas can never go blank.
    const purrVib=p.purr>0.25&&p.drink<0.1?sin(p.time*48)*0.6*p.purr:0;
    c.setTransform(2,0,0,2,300+purrVib*2,380);
    c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    c.clearRect(-150,-190,300,260);
    c.save();
    if(p.perchAngle)c.rotate(p.perchAngle);
    c.scale(p.facing,1);

    if(p.song){
      concert(p,p.song);
      c.restore();
      return;
    }

    if(p.hang>0.65&&p.pullUp<0.1&&p.fall<0.1&&p.stance<0.1&&p.climb<0.2){
      drawCarried(p);
      c.restore();
      return;
    }

    // On descent the cat faces left and tips nose down. Both turns
    // keep the pads on the right, against the same side of the trunk.
    const direction=p.descending?-1:1;
    const tilt=p.swing*0.3-direction*p.climb*Math.PI/2+p.reach*0.14+p.twist*0.65;
    const incline=p.descending?Math.atan(p.barkSlope??0)*.72:0;
    c.translate(0,-43);
    c.rotate(tilt+incline);
    c.translate(0,43);

    const hipX=-25-3*sleep;
    const hipY=-26-19*moveWeight-3*sleep+breath*0.75;
    const lift=(1-cos(phase*2))*3*Math.max(p.walk,p.trot,p.run);
    const lean=p.catchLean??0;
    const shoulderX=14+16*moveWeight+9*sleep+12*lean;
    const shoulderY=-64+15*moveWeight+38*sleep-lift+breath*1.15+16*lean;
    const torsoX=(hipX+shoulderX)/2;
    const torsoY=(hipY+shoulderY)/2;

    function seatedForeleg(far:boolean){
      const side=far?1:-1;
      const jointX=shoulderX+side*7;
      const jointY=shoulderY;
      const waveAmt=far?p.wave:0;
      const swipeAmt=!far?p.swipe:0;
      const scratchAmt=!far?p.scratch:0;
      const groomAmt=!far?p.groom:0;

      const scratchWave=scratchAmt>0.05?sin(p.time*18)*12*scratchAmt:0;
      const groomLift=groomAmt*(1-0.035*p.lick);

      const x=jointX-12*lean+side*2.6+waveAmt*19+swipeAmt*32+scratchAmt*22+groomLift*11+4+sleep*5;
      const y=-6-(far?3:0)-waveAmt*(32+4*sin(p.time*17))-swipeAmt*34-scratchAmt*(26+scratchWave)-groomLift*39;
      const bend=mix(jointX,x,0.45)-4-7*groomLift;
      const mid=mix(jointY,y,0.52)+15*groomLift;
      const width=10;
      const skin=new Path2D();
      skin.moveTo(jointX-width,jointY);
      skin.bezierCurveTo(jointX-width-2,mid,bend-7,mid,x-7,y);
      skin.quadraticCurveTo(x,y+4,x+4,y-2);
      skin.bezierCurveTo(x,mid+8,bend+10,mid+2,jointX+width,jointY);
      skin.quadraticCurveTo(jointX,jointY-10,jointX-width,jointY);
      skin.closePath();
      c.save();
      c.clip(skin);
      const coatGrad=c.createLinearGradient(0,jointY-6,0,y);
      coatGrad.addColorStop(0,far?'#414859':'#7d869900');
      coatGrad.addColorStop(0.33,far?'#515869':'#8c95a8cb');
      coatGrad.addColorStop(0.71,far?'#676e7e':'#687287');
      coatGrad.addColorStop(0.88,far?'#c2c3ca':'#f3eee6');
      coatGrad.addColorStop(1,far?'#ceccd0':cream);
      c.fillStyle=coatGrad;
      c.fillRect(-90,-106,190,154);
      c.globalAlpha*=far?0.53:1;
      legFur(bend,mid-4,14,Math.max(12,Math.abs(y-jointY)*0.55),Math.atan2(jointX-x,y-jointY));
      c.restore();
      if(!far&&moveWeight<0.2&&sleep<.65){
        c.save();
        c.globalAlpha*=clamp((.65-sleep)/.3,0,1);
        legFur(jointX-2,jointY+12,16,23,-0.12);
        c.restore();
      }
      paw(x,y,far,swipeAmt>0.3||scratchAmt>0.3);
    }

    let headX:number;
    let headY:number;
    let neckX=shoulderX,neckY=shoulderY;

    if(moveWeight>0.14){
      let pose=enhancedStridePose(p.gait,p.stride,p.air*(1-p.climb),moveWeight);
      if(p.crouch>0.02)pose=blendStride(pose,crouchPose(p.crouch),p.crouch);
      if(play>0.02){
        const planted=enhancedLandingPose(moveWeight,0,0);
        const bow=blendStride(stretchPose(),pouncePose(p.push),p.pounce/play);
        pose=blendStride(planted,bow,play);
      }
      // Stop on four planted paws instead of freezing the final running
      // stride as Tommy lowers the head or straightens up after a drink.
      if(p.drink>0.02)pose=blendStride(enhancedLandingPose(moveWeight,0,0),drinkPose(),p.drink);
      if(p.pullUp>0.02)pose=blendStride(pose,hangPose(p.pullUp),p.pullUp);
      if(p.stance>0.02)pose=blendStride(pose,enhancedLandingPose(p.stance,p.reach,p.brace),p.stance);

      if(p.peer!==undefined){
        pose=branchDeparture(p.stance,p.peer,p.brace,p.bound??0);
      }else if(p.bound!==undefined){
        // Push off, gather the paws under the belly, then extend the front
        // pair toward the landing before the back paws follow.
        const t=p.bound,tuck=sin(Math.PI*t);
        const hind=-39-24*(1-t)+39*tuck;
        const front=31+26*t-29*tuck;
        pose.hip=-32+6*tuck;
        pose.shoulder=32-5*tuck;
        pose.rump=-44-11*tuck-8*t;
        pose.chest=-54-6*tuck+12*t;
        for(const foot of [pose.front,pose.farFront,pose.hind,pose.farHind]){
          const fore=foot===pose.front||foot===pose.farFront;
          const far=foot===pose.farFront||foot===pose.farHind;
          foot.x=(fore?front:hind)+(far?6:-3);
          foot.y=-6-17*tuck-(fore?1-t:t)*13-(far?4:0);
          foot.fold=tuck*.8;
          foot.roll=fore?1-t:-t;
        }
      }
      // After rotation, local X is height on the trunk.
      // Fit each paw to its own patch of bark as the spine passes a bend.
      if(p.barkSlope!==undefined){
        for(const foot of [pose.front,pose.farFront,pose.hind,pose.farHind]){
          foot.y+=clamp(foot.x*(p.barkSlope-incline),-9,8)-foot.fold*7;
          // A paw darkens the bark under it, fading as it lifts off.
          if(foot.fold<.6){
            c.save();
            c.translate(foot.x-1,foot.y+4);
            c.scale(1,.65);
            c.globalAlpha=1-foot.fold/.6;
            const shade=c.createRadialGradient(0,0,1,0,0,12);
            shade.addColorStop(0,'#1a0a04b3');
            shade.addColorStop(1,'#1a0a0400');
            c.fillStyle=shade;
            c.fillRect(-12,-12,24,24);
            c.restore();
          }
        }
      }
      tail(p,pose.hip-12,pose.rump+3-8*Math.max(p.walk,p.trot,p.run));
      const {hip,shoulder,rump,chest}=pose;
      neckX=shoulder;
      neckY=chest;
      drawEnhancedStride(c,pose,(far,hind,front)=>{
        if(!far){
          body((hip+shoulder)/2,(rump+chest)/2,54,27,Math.atan2(chest-rump,shoulder-hip));
          flank(hip,rump+2,24,26,-0.28);
          legFur(shoulder-3,chest+10,16,26,-0.2);
        }
        c.globalAlpha=far?0.54:1;
        for(const [foot,origin] of [[hind,hip],[front,shoulder]] as const){
          legFur((foot.x+origin)/2-4,foot.y-16,13,24,Math.atan2(origin-foot.x,30));
        }
        c.globalAlpha=1;
      },play);
      // Bridge the neck to the coat as the nose lowers towards the milk.
      flank(shoulder+5+9*p.drink,chest-7,16+7*p.drink,17,.25);
      bib(shoulder+10+12*p.drink,chest-1+2*p.drink,12,16,.2-.85*p.drink);
      headX=shoulder+5*p.stretch+17*(p.peer??0)+6+7*moveWeight+5*p.climb+p.drink*26;
      const neck=p.peer!==undefined?20*p.peer:8*p.brace+p.crouch*6;
      const upright=chest-25+5*moveWeight+6*p.climb-4*p.walk-5*p.stance+neck+play*2+6*p.stretch;
      // The tongue extends 24 local units below the head at contact.
      headY=mix(upright,-p.milkDepth-27+4*p.lick,p.drink);
    }else{
      // Keep the seated and curled silhouettes stable between strides.
      if(tucked>.01){
        c.save();
        c.globalAlpha=tucked;
        // A compressed pillow under the cheek, with soft raised corners.
        const pillow='M14 -5 Q19 -19 34 -15 Q52 -11 71 -18 Q80 -20 77 -11 L81 -4 Q69 0 39 -1 Q26 0 14 -5Z';
        shape(pillow,shade(59,-15,23,'#fffdf7','#d3e7ee','#8fa7bf'));
        stroke(pillow,.85,'#5f7589a8');
        stroke('M23 -6 Q52 -2 77 -7',1.1,'#fffef5');
        c.restore();
      }
      seatedForeleg(true);
      body(torsoX-2*sleep,torsoY-1.5*sleep,46+3*sleep,21+4*sleep+breath*0.55,Math.atan2(shoulderY-hipY,shoulderX-hipX));
      bib(shoulderX,shoulderY+6-sleep*5,17,22-sleep*8);
      if(p.tailDrape)tail(p,hipX-10,hipY+5);
      haunch(hipX,hipY+2,20,20,-0.35);
      legFur(hipX+6,hipY-4,14,15,-.45);
      if(!p.tailDrape)curlTail(breath,sleep);
      if(tucked<1){
        c.save();
        c.globalAlpha=1-tucked;
        seatedForeleg(false);
        c.restore();
      }
      if(p.blanket>0)tuckIn(p.blanket,breath);
      if(tucked>.01){
        c.save();
        c.globalAlpha=tucked;
        oval(39,-10,18,5,'#49393440');
        paw(36,-9);
        c.restore();
      }
      headX=shoulderX+6*(1-sleep)+9*sleep+7*lean;
      // The head follows the shoulders with a slight delay and lifts first on wake.
      const sittingHead=shoulderY-38*sleep-25-p.pet*3.5-p.yawn*3+9*lean;
      const restingHead=mix(sittingHead,-29+breath*0.32,p.restHead);
      headY=mix(restingHead,-76+6*p.lick,p.groom);
      headX=mix(headX,18,p.groom)+12*tucked;
      headY+=tucked*1.8;
    }

    c.save();
    headX-=4*(p.lookUp??0);
    headY-=5*(p.lookUp??0);
    c.translate(headX,headY);
    const hSize=0.74-0.11*sleep;
    c.scale(hSize,hSize);
    const idleTilt=
      0.08*p.gazeX*(1-moveWeight)*(1-sleep)+
      0.04*moveWeight*sin(phase)+
      0.12*p.pet+(p.meal?.tilt??0)+
      0.12*sleep+.28*tucked+
      direction*.96*p.climb-incline-.32*(p.watchBird??0)-1.02*(p.lookUp??0)+
      0.15*p.dizzy*sin(p.time*19)-
      p.yawn*0.18+play*0.08+.095*p.stretch;
    const headTilt=.59*(p.peer??0)+mix(mix(idleTilt,-0.08+0.1*p.lick,p.groom),0.23+0.04*p.lick,p.drink);
    if(sleep<0.6){
      c.save();
      c.globalAlpha=(1-p.groom)*clamp((.6-sleep)*4,0,1);
      collarAndBell(p,clamp(Math.atan2(headX-neckX,neckY-headY),0,1.2));
      c.restore();
    }
    // Keep the eyes level while the paws follow a tilted shortcut.
    c.rotate(headTilt-(p.perchAngle??0)*p.facing);
    const continuousTurn=mix(clamp(p.turn+.58*(p.watchBird??0),-1,1),1-0.1*p.climb,clamp(moveWeight*0.95,0,1));
    face(p,mix(mix(mix(continuousTurn,0.08,p.groom),0.68,p.drink),.09,tucked));
    c.restore();

    drawSubtleEffects(p);
    c.restore();
  };
}
