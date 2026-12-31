import type {Point} from './cat-types';

type SquirrelPose=Point&{
  scale:number;direction:number;angle:number;beat:number;reach:number;glide:number;
  cling?:number;behind?:(y:number)=>number;peek?:number;blink?:boolean;stream?:number;
  bound?:number;ground?:number;
};

const {sin,cos,PI}=Math;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;

// Public-domain northern flying squirrel photographs, credited alongside
// the atlas. Trace each part once, so no background follows the joints.
function makeCoat(photo:HTMLImageElement){
  function piece(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
    const part=document.createElement('canvas');
    part.width=w;part.height=h;
    draw(part.getContext('2d')!);
    return part;
  }
  const head=piece(270,190,c=>{
    c.clip(new Path2D('M37 101 Q56 91 45 72 Q31 41 73 44 Q103 29 153 41 Q178 43 199 60 Q225 63 207 81 Q213 101 186 118 Q171 144 142 148 L77 134 Q42 131 37 101Z'));
    c.filter='saturate(.55) brightness(1.14)';
    c.drawImage(photo,0,0);
    c.filter='none';
    c.globalCompositeOperation='soft-light';
    c.fillStyle='#f39169';
    c.fillRect(0,0,270,190);
  });
  const body=piece(240,138,c=>{
    c.clip(new Path2D('M4 79 C-6 23 63 -4 123 11 Q148 18 211 21 Q244 41 231 78 Q218 128 142 130 Q52 136 4 79'));
    c.translate(0,138);c.rotate(-PI/2);
    c.drawImage(photo,106,249,119,127,0,0,138,240);
    const shade=c.createLinearGradient(0,0,138,0);
    shade.addColorStop(0,'#584436');shade.addColorStop(.13,'#fce8c9');
    shade.addColorStop(.27,'#f9e7ca88');shade.addColorStop(.5,'#87451e15');
    shade.addColorStop(.95,'#fff6d955');
    c.fillStyle=shade;c.fillRect(0,0,138,240);
  });
  // Straighten the tail into strips along its central axis. The live
  // animation steers those strips with a delayed bend from hip to tip.
  const tail=piece(288,104,c=>{
    c.setTransform(0,1,1,0,0,0);
    for(let i=0;i<288;i++){
      const u=i/288;
      const centre=110-79*u-8*sin(PI*u);
      const radius=(27+18*sin(PI*u))*(u<.9?1:Math.sqrt((1-u)*10));
      c.drawImage(photo,centre-radius,418+i,2*radius,1,52-radius,i,radius*2,1);
    }
  });
  // Keep the same fur on the shoulders, hindquarters and gliding skin.
  const fur=piece(128,96,c=>c.drawImage(body,44,21,128,96,0,0,128,96));
  return {head,body,tail,fur};
}

let cache:ReturnType<typeof makeCoat>|undefined;
export function createSquirrelPainter(canvas:HTMLCanvasElement){
  const c=canvas.getContext('2d')!;
  if(!cache){
    const photo=new Image();
    photo.onload=()=>{cache??=makeCoat(photo);};
    photo.src='/assets/desktop/mochi/flying-squirrel.webp';
  }

  function oval(x:number,y:number,w:number,h:number,color:string,angle=0){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,2*PI);c.fillStyle=color;c.fill();
  }
  function line(x:number,y:number,u:number,v:number,color:string,weight:number){
    c.lineCap='round';c.strokeStyle=color;c.lineWidth=weight;
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  function paw(x:number,y:number,dir:number,far=false){
    oval(x,y,3,1.27,far?'#473326':'#96755d');
    for(let i=-1;i<=1;i++){
      line(x,y,x+dir*(4.5-Math.abs(i)),y+i*1.5,far?'#38281f':'#593525',.88);
      if(!far)line(x,y-.52,x+dir*3,y+i*1.35-.55,'#e3b291',.55);
    }
  }
  function face(x:number,y:number,tilt:number,blink=false){
    c.save();
    c.translate(x,y);c.rotate(tilt);
    if(cache)c.drawImage(cache.head,-19.6,-14.2,42,29.6);
    else{
      oval(-3,0,12,8,'#907458');oval(7,1,6.4,4.3,'#ded1b9');
      oval(-8,-6,4,3.1,'#593a25');
    }
    oval(-7,-6.6,3.8,4.2,'#734427',-.57);
    oval(-6.7,-6,2.8,3.3,'#dfa579',-.57);
    oval(-6.1,-5.3,2.2,2.6,'#683820',-.57);
    if(blink){
      oval(4.6,-2.5,3.72,3.3,'#947457');
      line(2,-2,7,-2.2,'#39251f',.86);
    }else{
      oval(4.6,-2.45,2.65,2.55,'#120f0d');
      oval(5.5,-3.3,.91,.77,'#fff6e5');
    }
    oval(13,-3,1.28,.89,'#5c372f',-.24);
    for(let i=-1;i<=1;i++)line(10,1,17-i,1+3*i,'#5137299c',.32);
    c.restore();
  }
  function tail(hip:number,baseY:number,beat:number,reach:number,glide:number,cling:number,stream:number){
    const length=49+4*glide;
    const arch=(1-stream)*(1-glide)*(1-cling)*(1-.56*reach);
    let x=hip,y=baseY;
    for(let i=0;i<24;i++){
      const f=i/24;
      const pitch=arch*(.27+sin(PI*f)*1.12-f*.4)+.32*sin(beat-f*3.8)*(1-.52*stream)-.08*glide;
      const radius=6.8+4.6*sin(PI*f)-2*glide;
      c.save();c.translate(x,y);c.rotate(pitch);c.scale(-1,1);
      if(cache)c.drawImage(cache.tail,i*12,0,12,104,-.6,-radius,length/24+1.2,2*radius);
      else oval(1,0,1.8,4+2*sin(f*PI),'#684938');
      c.restore();
      x-=cos(pitch)*length/24;y-=sin(pitch)*length/24;
    }
  }

  // Taper the coat into the wrist rather than ending the fur at a joint.
  function limb(from:Point,to:Point,r:number,tip:number,far:boolean){
    c.save();
    const length=Math.hypot(to.y-from.y,to.x-from.x);
    c.translate(from.x,from.y);
    c.rotate(Math.atan2(to.y-from.y,to.x-from.x));
    c.beginPath();c.arc(0,0,r,PI/2,PI*1.5);
    c.lineTo(length,-tip);c.arc(length,0,tip,-PI/2,PI/2);c.closePath();
    c.fillStyle=far?'#5c402f':'#ab7953';c.fill();
    if(cache){
      c.clip();
      c.globalAlpha=far?.32:.83;
      c.drawImage(cache.fur,-r,-r,length+r+tip,r*2);
    }
    c.restore();
  }

  // The patagium is continuous with the flank. Bow its trailing edge
  // between the wrist and ankle and vary the visible underside in a bank.
  function membrane(ankle:Point,wrist:Point,far:boolean,open:number){
    const side=far?-1:1;
    const edge=(ankle.y+wrist.y)/2;
    const skin=c.createLinearGradient(0,-15,0,edge+side);
    skin.addColorStop(0,far?'#64452e':'#c79b6f');
    skin.addColorStop(.55,far?'#886043':'#e4bd91');
    skin.addColorStop(1,far?'#bf906c':'#fff1d1');
    c.save();
    c.globalAlpha=Math.min(1,open*2.5);
    c.beginPath();
    c.moveTo(ankle.x,ankle.y);
    c.quadraticCurveTo(-21,ankle.y-side*6,-16,-16);
    c.lineTo(17,-16);
    c.quadraticCurveTo(22,wrist.y-side*7,wrist.x,wrist.y);
    c.bezierCurveTo(17,edge-side*8*open,-12,edge-side*6*open,ankle.x,ankle.y);
    c.fillStyle=skin;c.fill();
    c.clip();
    if(cache){
      c.globalAlpha*=.38;
      c.drawImage(cache.fur,-32,-41,64,52);
    }
    for(let i=-2;i<=2;i++)line(i*5,-15,i*9,edge,far?'#49251155':'#ffefd656',.8);
    c.restore();
  }

  return function paint(p:SquirrelPose){
    const {beat,reach,glide,peek,cling=0}=p;
    canvas.hidden=false;
    canvas.style.transform='translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-50%) scale('+p.scale+')';
    c.setTransform(2,0,0,2,160,160);
    c.clearRect(-80,-80,160,160);
    const swing=sin(beat);
    c.save();
    if(p.behind){
      // Mask the far side of the tree along the same contour the feet use.
      c.beginPath();c.moveTo(-80,-80);
      for(let y=-80;y<=80;y+=4){
        c.lineTo((p.behind(p.y+y*p.scale)-p.x)/p.scale,y);
      }
      c.lineTo(-80,80);c.closePath();c.clip();
    }
    if(peek){
      c.scale(-1,1);
      c.translate(28*peek-17,0);
      if(cache)c.drawImage(cache.body,-28,0,27,18);
      face(0,-2+swing*.6,.43+.07*sin(beat*.7),p.blink);
      paw(-9,12,1);paw(-10,-14,1);
      c.restore();return;
    }
    if(p.ground!==undefined){
      const gap=(p.ground-p.y)/p.scale;
      oval(-1,gap,23+gap*.21,2.2+gap*.028,`rgba(54,35,28,${.23/(1+gap*.08)})`);
    }
    c.scale(p.direction,1);c.rotate(p.angle);
    const bound=p.bound??0;
    const gather=bound*(1-reach);
    const hip={x:-11-6*reach+3*gather,y:-14-5*gather};
    const shoulder={x:11+3*reach,y:-14+1.8*gather};
    const bank=4.6*sin(beat-1.4);
    tail(hip.x,hip.y,beat,reach,glide,cling,p.stream??0);
    function legs(far:boolean){
      const side=far?-1:1;
      // On bark use opposing paws. On the ground both hind feet push
      // together and sweep under the belly as the forefeet take the load.
      function foot(hind:boolean){
        const dir=hind?-1:1,root=hind?hip:shoulder;
        const phase=beat+(hind?PI:0)+(far?PI:0);
        const step=beat+(far?-.28:.12)+(hind?.28:-.28);
        const extend=sin(step);
        const swingUp=Math.max(0,dir*cos(step));
        const stepX=root.x+dir*(2+6*reach)+reach*(hind?11:8)*cos(phase);
        const runX=root.x+dir*(3+(hind?13:16)*extend)-4*cos(step);
        const x=mix(stepX,runX,bound);
        const lift=mix(Math.max(0,sin(phase))*(5+2*cling),swingUp*6+reach*3,bound);
        const y=-1.25-lift-(far?1:0)-Math.sin(p.angle)*x*bound;
        const spread=(far?15:21)+side*bank;
        return {
          x:mix(x,dir*(hind?26:29)+side*2,glide),
          y:mix(y,-14+side*(spread+(hind?-2:2)),glide),
        };
      }
      const ankle=foot(true),wrist=foot(false);
      if(glide>0)membrane(ankle,wrist,far,glide);
      const knee={
        x:mix(hip.x+6+3*gather,ankle.x+8,glide),
        y:mix(hip.y+5,ankle.y-side*5,glide),
      };
      const elbow={
        x:mix(shoulder.x-4+reach*(4+6*bound),wrist.x-8,glide),
        y:mix(shoulder.y+5+2*bound,wrist.y-side*6,glide),
      };
      limb(hip,knee,7-3*glide,4.5-2*glide,far);
      limb(knee,ankle,2.9,1.23,far);
      limb(shoulder,elbow,4.1,2.7,far);
      limb(elbow,wrist,2.5,1.28,far);
      paw(ankle.x,ankle.y,glide>.45||reach>.72?-1:1,far);
      paw(wrist.x,wrist.y,1,far);
    }
    legs(true);
    // Round the back as the hind feet come forward. Keep the head level
    // through the recoil and tuck the legs in against the body on landing.
    const w=40+10*reach-5*gather;
    c.save();
    c.translate(0,-15-2*gather);
    c.rotate(.18*gather);
    if(cache)c.drawImage(cache.body,-w/2,-12-3*gather,w,24+4*gather-4*reach);
    else oval(0,0,w/2,10,'#997555');
    c.restore();
    legs(false);
    const headY=-19+3*reach+.5*swing*(1-glide)-bound*2;
    face(14+9*reach,headY,.15+.08*swing-.21*glide-.6*p.angle*bound);
    c.restore();
  };
}
