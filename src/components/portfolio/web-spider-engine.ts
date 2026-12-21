/** A small photo-sprite IK rig and a bounded silk simulation. No DOM pointer interception. */
type V={x:number;y:number};
type RopePoint=V&{px:number;py:number};
type Bead={u:number;r:number;slide:number};
type Rope={points:RopePoint[];a:V;b:V;length:number;phase:number;born:number;fade:number;beads:Bead[]};
type Drop=V&{vx:number;vy:number;r:number;age:number};
type Leg={hip:V;rest:V;a:number;b:number;side:number;group:number;foot:V;from:V;to:V;step:number;duration:number;strip:HTMLCanvasElement;split:number};
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const dist=(a:V,b:V)=>Math.hypot(a.x-b.x,a.y-b.y);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const point=(x:number,y:number):V=>({x,y});
const makeCanvas=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const webLabels='.desk-copy h1,.desk-byline,.bio-copy,.desk-links :is(a,button),.desktop-shortcuts .rooftop,.computer>span,.tray-clock :is(.bar-date,time),.guide-toggle';
const CONTROL='a,button,input,textarea,select,[role="button"],[role="dialog"],[data-slot="dialog-overlay"],[data-no-spider]';

export function createWebSpider(canvas:HTMLCanvasElement,onPounce:()=>void){
  const ctx=canvas.getContext('2d')!;

  const photo=new Image();photo.fetchPriority='low';photo.src='/assets/spider/jumping-spider.webp';
  let W=innerWidth,H=innerHeight,K=.16,dpr=1,raf=0,last=performance.now(),clock=0,loaded=false,disposed=false,active=true;
  let px=W*.7,py=H*.6,fx=px,fy=py,fh=0,inside=false,overControl=false,coarseInput=false,lastMove=0,landed=0,flyAlpha=0;
  let x=Math.max(90,W-627*K-28),y=-900*K,heading=Math.PI/2,vx=0,vy=0,sway=0,quiet=0,sleep=0,jumpHeight=0,landing=0,intro=true,lastAttach=0;
  let lastAnchor:V|null=null;
  let hoveredLabel:Element|null=null;
  let jump:{start:V;end:V;t:number;duration:number;height:number}|null=null;
  let introProgress=0;
  let ropes:Rope[]=[],drops:Drop[]=[],anchors:V[]=[],legs:Leg[]=[],holdTimer:ReturnType<typeof setTimeout>|undefined,lastTap=0;
  const body=makeCanvas(1254,1254),head=makeCanvas(1254,1254),spider=makeCanvas(500,500);
  const listeners:(()=>void)[]=[];
  const listen=(target:EventTarget,name:string,fn:EventListener,options?:AddEventListenerOptions)=>{target.addEventListener(name,fn,options);listeners.push(()=>target.removeEventListener(name,fn,options));};
  const world=(v:V):V=>point(x+(v.x*Math.cos(heading)-v.y*Math.sin(heading))*K,y+(v.x*Math.sin(heading)+v.y*Math.cos(heading))*K);
  const bodyPoint=(v:V)=>point(v.y-600,-(v.x-627));
  const patch=(c:HTMLCanvasElement,ellipses:number[][])=>{const g=c.getContext('2d')!;g.drawImage(photo,0,0,1254,1254);g.globalCompositeOperation='destination-in';g.beginPath();for(const [ex,ey,rx,ry] of ellipses){g.ellipse(ex,ey,rx,ry,0,0,Math.PI*2);}g.fill();g.globalCompositeOperation='source-over';};
  const makeStrip=(path:V[],data:ImageData)=>{
    const a=dist(path[0],path[1]),b=dist(path[1],path[2]),length=Math.ceil(a+b),width=92,strip=makeCanvas(length,width),g=strip.getContext('2d')!;
    const out=g.createImageData(length,width);
    for(let u=0;u<length;u++){
      const first=u<a,p0=path[first?0:1],p1=path[first?1:2],t=first?u/a:(u-a)/b,dx=p1.x-p0.x,dy=p1.y-p0.y,l=Math.hypot(dx,dy);
      for(let v=0;v<width;v++){
        const off=v-width/2,sx=clamp(mix(p0.x,p1.x,t)-dy/l*off,0,1252),sy=clamp(mix(p0.y,p1.y,t)+dx/l*off,0,1252),ix=Math.floor(sx),iy=Math.floor(sy),tx=sx-ix,ty=sy-iy,oi=(v*length+u)*4;
        for(let ch=0;ch<4;ch++)out.data[oi+ch]=mix(mix(data.data[(iy*1254+ix)*4+ch],data.data[(iy*1254+ix+1)*4+ch],tx),mix(data.data[((iy+1)*1254+ix)*4+ch],data.data[((iy+1)*1254+ix+1)*4+ch],tx),ty);
        out.data[oi+3]*=clamp((1-Math.abs(off)/(width/2))/.28);
      }
    }
    g.putImageData(out,0,0);return {strip,split:a/(a+b),a,b};
  };
  photo.onload=()=>{
    if(disposed)return;patch(body,[[628,345,220,205]]);patch(head,[[630,700,174,174],[565,865,68,58],[690,865,68,58]]);
    const source=makeCanvas(1254,1254).getContext('2d',{willReadFrequently:true})!;
    source.drawImage(photo,0,0,1254,1254);
    const pixels=source.getImageData(0,0,1254,1254);
    const paths=[[[470,760],[370,830],[400,1160]],[[460,665],[300,690],[100,955]],[[480,605],[370,580],[55,475]],[[490,560],[360,420],[410,52]]];
    legs=[];
    for(let side=0;side<2;side++)paths.forEach((coords,i)=>{
      const path=coords.map(([xx,yy])=>point(side?1254-xx:xx,yy)),rig=makeStrip(path,pixels),hip=bodyPoint(path[0]),rest=bodyPoint(path[2]);let {a,b}=rig;
      const reach=dist(hip,rest);if(a+b<1.15*reach){const ratio=1.15*reach/(a+b);a*=ratio;b*=ratio;}
      const foot=world(rest);legs.push({hip,rest,a,b,side:side?1:-1,group:(i+side)%2,foot,from:{...foot},to:{...foot},step:1,duration:.15,strip:rig.strip,split:rig.split});
    });
    x=Math.max(90,W-627*K-28);y=-900*K;heading=Math.PI/2;loaded=true;canvas.dataset.ready='true';
  };
  type LetterAnchor={label:Element;position:V;range:Range;inkX:number;inkY:number};
  let letters:LetterAnchor[]=[];
  let pins:{el:HTMLElement;position:V}[]=[];
  let anchorTimer:ReturnType<typeof setTimeout>|undefined;
  function placeLetters(){
    for(const {el,position} of pins){
      const box=el.getBoundingClientRect();
      position.x=box.left+box.width/2;
      position.y=box.top+box.height/2;
    }
    for(const letter of letters){
      const box=letter.range.getBoundingClientRect();
      letter.position.x=box.left+box.width*letter.inkX;
      letter.position.y=box.top+box.height*letter.inkY;
    }
  }
  const resize=()=>{
    W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio,2);canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);canvas.style.width=`${W}px`;canvas.style.height=`${H}px`;
    ropes=[];lastAnchor=null;canvas.dataset.threads='0';
    const t=clamp(W/H<1?clamp(W/480,.78,1.1):H<560?Math.max(.68,H/620):Math.min(W/1440,H/810),.6,1.25);K=W<=760?Math.min(.064,W/6500):t*.088;
    if(!intro){x=clamp(x,90,W-90);y=clamp(y,80,H-80);}
    sampleAnchors();
  };
  function sampleAnchors(){
    // Reuse the points held by existing strands when the clock or theme changes.
    const oldLetters=new Map<Element,V[]>();
    for(const {label,position} of letters){
      if(!oldLetters.has(label))oldLetters.set(label,[]);
      oldLetters.get(label)!.push(position);
    }
    letters=[];
    const ink=makeCanvas(192,192).getContext('2d',{willReadFrequently:true})!;
    // Choose an opaque pixel of the glyph rather than the center of its line box.
    for(const label of document.querySelectorAll(webLabels)){
      const style=getComputedStyle(label);
      if(style.opacity==='0')continue;
      const walker=document.createTreeWalker(label,NodeFilter.SHOW_TEXT);
      for(let node=walker.nextNode();node;node=walker.nextNode()){
        if(node.parentElement?.closest('svg'))continue;
        const raw=node.textContent||'';
        const text=style.textTransform==='uppercase'?raw.toUpperCase():raw;
        let previousX=-Infinity,previousY=-Infinity;
        for(let i=0;i<text.length;i++){
          if(!text[i].trim())continue;
          const range=document.createRange();
          range.setStart(node,i);range.setEnd(node,i+1);
          const box=range.getBoundingClientRect();
          if(!box.width||!box.height||(Math.abs(box.top-previousY)<1&&box.left-previousX<28))continue;
          ink.font=style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
          const metrics=ink.measureText(text[i]);
          const height=Math.min(192,Math.ceil(box.height)),width=Math.min(192,Math.ceil(box.width));
          ink.clearRect(0,0,192,192);
          ink.fillText(text[i],0,(box.height+metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2);
          const pixels=ink.getImageData(0,0,width,height).data;
          let pin=-1,nearest=Infinity;
          for(let j=0;j<width*height;j++){
            if(pixels[j*4+3]<120)continue;
            const distance=Math.abs(j%width-width/2)+Math.abs(Math.floor(j/width)-height*.38);
            if(distance<nearest){nearest=distance;pin=j}
          }
          if(pin<0)continue;
          letters.push({label,range,position:oldLetters.get(label)?.shift()??point(0,0),inkX:(pin%width+.5)/box.width,inkY:(Math.floor(pin/width)+.5)/box.height});
          previousX=box.left;previousY=box.top;
        }
      }
    }
    const oldPins=new Map(pins.map(pin=>[pin.el,pin.position]));
    pins=Array.from(document.querySelectorAll<HTMLElement>('[data-web-anchor]'),el=>({el,position:oldPins.get(el)??point(0,0)}));
    placeLetters();
    anchors=[...letters.map(letter=>letter.position),...pins.map(pin=>pin.position)];
    canvas.dataset.anchors=String(anchors.length);
  }
  const rope=(a:V,b:V)=>{
    if(ropes.some(r=>r.fade===1&&((r.a===a&&r.b===b)||(r.a===b&&r.b===a))))return;
    const length=dist(a,b);if(length<30)return;
    const points=Array.from({length:13},(_,i)=>({x:mix(a.x,b.x,i/12),y:mix(a.y,b.y,i/12),px:mix(a.x,b.x,i/12),py:mix(a.y,b.y,i/12)}));
    ropes.push({points,a,b,length:length/12*1.012,phase:Math.random()*6.28,born:clock,fade:1,beads:Array.from({length:Math.min(8,Math.floor(length/55*(.4+Math.random())))},()=>({u:.1+Math.random()*.8,r:1.6+Math.random()*3.8,slide:0}))});
    const settled=ropes.filter(r=>r.fade===1);
    if(settled.length>3)settled[0].fade=.999;
    canvas.dataset.threads=String(Math.min(settled.length,3));
  };
  const vibrate=(p:V,radius:number,strength:number)=>{ropes.forEach(r=>r.points.forEach(q=>{const d=dist(p,q);if(d<radius){q.px+=(Math.random()-.5)*strength*(1-d/radius);q.py+=(Math.random()-.5)*strength*(1-d/radius);}}));};
  const clear=()=>{for(const r of ropes){r.fade=.99;for(const bead of r.beads){const p=ropeAt(r,bead.u);drops.push({...p,vx:(Math.random()-.5)*50,vy:0,r:bead.r,age:0});}r.beads=[];}vibrate(point(x,y),Math.max(W,H),12);lastAnchor=null;lastAttach=clock;canvas.dataset.threads='0';canvas.dataset.cleared=String(clock);};
  const ropeAt=(r:Rope,u:number)=>{const f=clamp(u)*12,i=Math.min(11,Math.floor(f));return point(mix(r.points[i].x,r.points[i+1].x,f-i),mix(r.points[i].y,r.points[i+1].y,f-i));};
  const pounce=()=>{
    if(intro||jump||!inside||overControl)return;
    const angle=Math.atan2(fy-y,fx-x),mouth=360*K,target=point(fx-Math.cos(angle)*mouth,fy-Math.sin(angle)*mouth),distance=Math.min(360*K,dist(point(x,y),target)),a=Math.atan2(target.y-y,target.x-x);
    heading=angle;jump={start:point(x,y),end:point(clamp(x+Math.cos(a)*distance,10,W-10),clamp(y+Math.sin(a)*distance,10,H-10)),t:0,duration:clamp(distance/1100,.28,.6),height:clamp(distance*.3,22,130)};quiet=0;sleep=0;canvas.dataset.state='jumping';onPounce();
  };
  listen(window,'pointermove',((e:PointerEvent)=>{
    if(e.pointerType==='touch')return;
    hoveredLabel=(e.target as Element).closest(webLabels);
    inside=true;overControl=!!(e.target as Element).closest(CONTROL);px=e.clientX;py=e.clientY;lastMove=clock;
    if(sleep>.6&&!jump){jump={start:point(x,y),end:point(x,y),t:0,duration:.3,height:26};vibrate(point(x,y),90,1.5);}sleep=0;
  }) as EventListener,{passive:true});
  listen(document,'pointerout',((e:PointerEvent)=>{if(!e.relatedTarget)inside=false;}) as EventListener);
  listen(document,'click',((e:MouseEvent)=>{if(coarseInput||(e.target as Element).closest(CONTROL))return;px=e.clientX;py=e.clientY;inside=true;overControl=false;pounce();}) as EventListener);
  listen(document,'keydown',((e:KeyboardEvent)=>{if((e.key==='Delete'||e.key==='Backspace')&&!(e.target as Element).closest('input,textarea,[contenteditable=true]')){e.preventDefault();clear();}}) as EventListener);
  listen(window,'portfolio:clear-web',clear);
  listen(window,'resize',resize,{passive:true});
  listen(window,'animationend',placeLetters);
  const computer=document.querySelector('.computer');
  if(computer)listen(computer,'transitionend',placeLetters);
  listen(window,'scroll',placeLetters,{passive:true});
  const copy=document.querySelector('.desk-copy');
  const background=document.querySelector('.season-background');
  const anchorObserver=new MutationObserver(()=>{
    if(anchorTimer)clearTimeout(anchorTimer);
    anchorTimer=setTimeout(sampleAnchors,260);
  });
  const clockLabel=document.querySelector('.tray-clock');
  if(clockLabel)anchorObserver.observe(clockLabel,{subtree:true,childList:true,characterData:true});
  if(copy)anchorObserver.observe(copy,{subtree:true,childList:true,characterData:true});
  if(background)anchorObserver.observe(background,{attributes:true,attributeFilter:['data-season'],childList:true});
  listen(window,'pointerdown',((e:PointerEvent)=>{
    coarseInput=e.pointerType==='touch';
    if(!coarseInput)return;
    const target=e.target as Element;
    hoveredLabel=target.closest(webLabels);
    overControl=!!target.closest(CONTROL);
    if(overControl&&!hoveredLabel)return;
    inside=true;px=fx=e.clientX;py=fy=e.clientY;lastMove=clock;
    if(overControl)return;
    if(clock-lastTap<.35)pounce();
    lastTap=clock;
    holdTimer=setTimeout(()=>{clear();navigator.vibrate?.(30);},650);
  }) as EventListener,{passive:true});
  const endHold=()=>{if(holdTimer)clearTimeout(holdTimer);};listen(window,'pointerup',endHold);listen(window,'pointercancel',endHold);listen(window,'touchmove',endHold,{passive:true});
  listen(document,'visibilitychange',()=>{active=!document.hidden;last=performance.now();});
  const updateRig=(dt:number)=>{
    const speed=Math.hypot(vx,vy);
    legs.forEach((leg,i)=>{
      const tucked=point(leg.hip.x+(leg.rest.x-leg.hip.x)*(1-sleep*.38),leg.hip.y+(leg.rest.y-leg.hip.y)*(1-sleep*.38)),target=world(tucked);target.x+=vx*.09;target.y+=vy*.09;
      const hip=world(leg.hip),trigger=130*K*(i%4===0?.7:1),distance=dist(leg.foot,target),over=dist(leg.foot,hip)>(leg.a+leg.b)*K*.98;
      if(leg.step>=1&&(distance>trigger*(speed<10?.3:1)||over)&&(!legs.some(other=>other.group!==leg.group&&other.step<1)||over||distance>trigger*1.6)){
        leg.step=0;leg.from={...leg.foot};leg.to=target;leg.duration=clamp(.15-speed/3200,.055,.15);
      }
      if(leg.step<1){leg.step=Math.min(1,leg.step+dt/leg.duration);const t=1-(1-leg.step)**3;leg.foot=point(mix(leg.from.x,leg.to.x,t),mix(leg.from.y,leg.to.y,t));if(leg.step===1)vibrate(leg.foot,30,.6);}
    });
  };
  const updateRopes=(dt:number)=>{
    ropes=ropes.filter(r=>r.fade>0);
    for(const r of ropes){
      if(r.fade<1)r.fade-=dt*.8;
      r.points.forEach((p,i)=>{if(i===0||i===12)return;const dx=(p.x-p.px)*.975,dy=(p.y-p.py)*.975;p.px=p.x;p.py=p.y;p.x+=dx+(Math.sin(clock*.45)*.6+Math.sin(clock*1.3+1.7)*.4)*22*dt*dt;p.y+=dy+110*dt*dt;
        const distance=dist(p,point(fx,fy));if(inside&&distance<36&&distance>0){p.x+=(p.x-fx)/distance*(36-distance)*dt*3;p.y+=(p.y-fy)/distance*(36-distance)*dt*3;}
      });
      for(let pass=0;pass<4;pass++){
        Object.assign(r.points[0],r.a);Object.assign(r.points[12],r.b);
        for(let i=0;i<12;i++){const a=r.points[i],b=r.points[i+1],d=dist(a,b)||1,k=(d-r.length)/d*.5,dx=(b.x-a.x)*k,dy=(b.y-a.y)*k;if(i>0){a.x+=dx;a.y+=dy;}if(i<11){b.x-=dx;b.y-=dy;}}
      }
      r.beads.forEach(bead=>{if(!bead.slide)return;const u=clamp(bead.u),a=ropeAt(r,u),b=ropeAt(r,clamp(u+.01));bead.slide+=(b.y-a.y)*9*dt;bead.slide*=.95;bead.u+=bead.slide*dt/100;if(bead.u<.02||bead.u>.98){drops.push({...a,vx:0,vy:20,r:bead.r,age:0});bead.r=0;}});
    }
    drops=drops.filter(drop=>drop.y<H+20&&drop.age<8);
    drops.forEach(drop=>{drop.age+=dt;drop.vy+=1100*dt;drop.x+=drop.vx*dt;drop.y+=drop.vy*dt;});
  };
  const bead=(g:CanvasRenderingContext2D,p:V,r:number,alpha=1)=>{if(r<=0)return;g.save();g.globalAlpha*=alpha;const grad=g.createRadialGradient(p.x-r*.25,p.y-r*.3,r*.05,p.x,p.y,r);grad.addColorStop(0,'rgba(255,255,255,.9)');grad.addColorStop(.25,'rgba(235,245,255,.12)');grad.addColorStop(.8,'rgba(255,210,150,.3)');grad.addColorStop(1,'rgba(59,46,62,.68)');g.fillStyle=grad;g.beginPath();g.ellipse(p.x,p.y,r,r*.8,0,0,Math.PI*2);g.fill();g.restore();};
  const drawSilk=(g:CanvasRenderingContext2D)=>{

    const silk='rgba(43,75,95,.62)';
    g.save();
    g.lineCap='round';
    for(const strand of ropes){
      g.globalAlpha=clamp(strand.fade);
      g.beginPath();
      strand.points.forEach((p,i)=>{if(i===0)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y)});
      g.strokeStyle=silk;g.lineWidth=1.35;g.stroke();
      for(const drop of strand.beads)bead(g,ropeAt(strand,drop.u),drop.r);
    }
    g.globalAlpha=1;
    const spinner=world(point(-450,0));
    const home=!inside||clock-lastMove>4.8;
    const origin=intro||home?point(x,0):lastAnchor;
    if(origin){
      const length=dist(origin,spinner);
      g.globalAlpha=intro?1:.8;
      g.beginPath();g.moveTo(origin.x,origin.y);
      g.quadraticCurveTo((origin.x+spinner.x)/2,(origin.y+spinner.y)/2+Math.min(16,length*.05),spinner.x,spinner.y);
      g.strokeStyle=silk;g.lineWidth=1.35;g.stroke();
    }
    g.globalAlpha=1;
    drops.forEach(drop=>bead(g,drop,drop.r));
    g.restore();
  };
  const bone=(g:CanvasRenderingContext2D,a:V,b:V,leg:Leg,first:boolean)=>{
    const length=dist(a,b),sx=first?0:leg.strip.width*leg.split,sw=leg.strip.width*(first?leg.split:1-leg.split);g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x));
    // A fur-coloured underlay connects gaps in a photographed leg when the knee bends.
    g.strokeStyle='#604732';g.lineWidth=6*K;g.beginPath();g.moveTo(0,0);g.lineTo(length,0);g.stroke();g.drawImage(leg.strip,sx,0,sw,92,-length*.06,-46*K,length*1.12,92*K);g.restore();
  };
  const drawSpider=()=>{
    const g=spider.getContext('2d')!;g.clearRect(0,0,500,500);g.save();g.translate(250,250);
    for(let i=legs.length-1;i>=0;i--){const leg=legs[i],hip=world(leg.hip),foot=leg.foot,a=leg.a*K,b=leg.b*K,D=clamp(dist(hip,foot),1,a+b-.01),base=Math.atan2(foot.y-hip.y,foot.x-hip.x),angle=Math.acos(clamp((a*a+D*D-b*b)/(2*a*D),-1,1));
      const k1=point(hip.x+Math.cos(base+angle)*a,hip.y+Math.sin(base+angle)*a),k2=point(hip.x+Math.cos(base-angle)*a,hip.y+Math.sin(base-angle)*a),out=point(-Math.sin(heading)*leg.side,Math.cos(heading)*leg.side),dot=(p:V)=>(p.x-hip.x)*out.x+(p.y-hip.y)*out.y,knee=dot(k1)>dot(k2)?k1:k2,lift=Math.sin(leg.step*Math.PI)*26*K;
      knee.x+=out.x*lift;knee.y+=out.y*lift;bone(g,point(hip.x-x,hip.y-y),point(knee.x-x,knee.y-y),leg,true);bone(g,point(knee.x-x,knee.y-y),point(foot.x-x,foot.y-y),leg,false);
    }
    g.save();g.rotate(heading-Math.PI/2);g.scale(K,K);const breath=1+Math.sin(clock*(3.2-1.8*sleep))*(.025+.03*sleep),squash=1-.1*landing;
    g.save();g.translate(0,-52);g.rotate(sway);g.scale(breath*(2-squash),breath*squash);g.drawImage(body,-627,-548);g.restore();g.drawImage(head,-627,-600);
    if(quiet>.05){
      const blink=sleep>.4?1:Math.max(0,1-Math.abs(((clock+1.5)%3.8)-.15)/.1),eyes=[[-30,245,25],[35,245,25],[-82,222,14],[87,222,14],[-105,190,9],[109,190,9]];
      g.globalAlpha=quiet;
      eyes.forEach(([ex,ey,r])=>{g.fillStyle='#171310';g.beginPath();g.ellipse(ex,ey,r,r*(1-.93*blink),0,0,Math.PI*2);g.fill();if(blink<.5){g.fillStyle='#ffffffdd';g.beginPath();g.arc(ex-r*.25,ey-r*.3,r*.25,0,Math.PI*2);g.fill();}});
    }
    g.restore();g.restore();
    ctx.save();ctx.translate(x,y);const scale=1+jumpHeight/260;ctx.scale(scale*(1-sleep*.03),scale*(1-sleep*.03));ctx.shadowColor=`rgba(0,0,0,${.42-Math.min(.24,jumpHeight/500)})`;ctx.shadowBlur=7+.14*jumpHeight;ctx.shadowOffsetX=5+.35*jumpHeight;ctx.shadowOffsetY=9+.6*jumpHeight;ctx.drawImage(spider,-250,-250);ctx.restore();
    if(sleep>.05){for(let i=0;i<3;i++){const c=(clock*.25+i/3)%1;ctx.save();ctx.globalAlpha=Math.sin(Math.PI*c)*sleep;ctx.font=`600 ${12+14*c}px ${getComputedStyle(canvas).fontFamily}`;ctx.fillStyle='#fff';ctx.shadowColor='#0008';ctx.shadowBlur=3;ctx.fillText('z',x+30+c*30,y-25-c*70);ctx.restore();}}
  };
  const drawFly=()=>{
    if(flyAlpha<.01)return;ctx.save();ctx.globalAlpha=flyAlpha;ctx.translate(fx,fy);ctx.rotate(fh+Math.PI/2);const t=clamp(K/.16,.7,1.1);ctx.scale(t,t);ctx.shadowColor='#0005';ctx.shadowBlur=3+9*(1-landed);ctx.shadowOffsetX=3+10*(1-landed);ctx.shadowOffsetY=5+18*(1-landed);
    for(const side of [-1,1])for(let i=0;i<(landed>.9?1:4);i++){ctx.save();ctx.rotate(side*(.25+(1-landed)*Math.sin(clock*34*6.28+i)*.6));ctx.fillStyle=`rgba(227,237,244,${landed>.9?.55:.12})`;ctx.strokeStyle='#68747988';ctx.lineWidth=.5;ctx.beginPath();ctx.ellipse(side*7,7,7,16,side*-.35,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();}
    const grad=ctx.createLinearGradient(-5,0,5,0);grad.addColorStop(0,'#162019');grad.addColorStop(.5,'#6c8172');grad.addColorStop(1,'#15231d');ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,5,5,11,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1b211e';ctx.beginPath();ctx.arc(0,-6,5,0,Math.PI*2);ctx.fill();for(const side of [-1,1]){ctx.fillStyle='#8d4c37';ctx.beginPath();ctx.ellipse(side*3,-8,2.5,3,0,0,Math.PI*2);ctx.fill();for(let i=0;i<3;i++){ctx.strokeStyle='#29332c';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(side*3,i*4-1);ctx.lineTo(side*10,i*5+2);ctx.lineTo(side*12,i*6+6);ctx.stroke();}}
    ctx.restore();
  };
  const frame=(now:number)=>{
    const dt=Math.min(.033,(now-last)/1000);last=now;
    if(active&&loaded&&!document.documentElement.classList.contains('ctf-detail-open')){
      clock+=dt;const still=clock-lastMove;
      landed=clamp(landed+dt*(still>1.2?3:-10));flyAlpha=mix(flyAlpha,inside&&!overControl?1:0,1-Math.exp(-14*dt));
      const old=point(fx,fy),follow=1-Math.exp(-28*dt);
      fx+=((px+Math.sin(clock*23.1)*2.2*(1-landed))-fx)*follow;fy+=((py+Math.sin(clock*29.3+.7)*2.2*(1-landed))-fy)*follow;
      if(dist(old,point(fx,fy))/dt>60)fh=Math.atan2(fy-old.y,fx-old.x);
      const previous=point(x,y),oldHeading=heading;

      if(intro){
        introProgress=clamp(introProgress+dt/1.7);
        const ease=1-(1-introProgress)**3;
        x=W<=760?W*.89:W*.755;
        y=mix(-900*K,W<=760?Math.min(92,H*.14):H*.17,ease);
        if(introProgress===1){intro=false;landing=1;vibrate(point(x,y),140,2);canvas.dataset.state='following';}
      }
      else if(jump){jump.t+=dt;const t=clamp(jump.t/jump.duration),e=t<.5?2*t*t:1-(-2*t+2)**2/2;x=mix(jump.start.x,jump.end.x,e);y=mix(jump.start.y,jump.end.y,e);jumpHeight=Math.sin(t*Math.PI)*jump.height;if(t===1){jump=null;jumpHeight=0;landing=1;vibrate(point(x,y),140,3);canvas.dataset.state='following';}}

      else if(inside&&!overControl&&still<3.5){const distance=Math.hypot(fx-x,fy-y),angle=Math.atan2(fy-y,fx-x),delta=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading));heading+=delta*(1-Math.exp(-8*dt));const speed=Math.min(760,Math.max(0,(distance-560*K)*4)),e=1-Math.exp(-10*dt);vx=mix(vx,Math.cos(angle)*speed,e);vy=mix(vy,Math.sin(angle)*speed,e);x=clamp(x+vx*dt,10,W-10);y=clamp(y+vy*dt,10,H-10);}
      else if(still>=3.5){
        const dx=W*(W<=760?.89:.755)-x,dy=(W<=760?Math.min(92,H*.14):H*.17)-y;
        vx=dx*2.5;vy=dy*2.5;
        x+=vx*dt;y+=vy*dt;
        const turn=(Math.hypot(dx,dy)>18?Math.atan2(dy,dx):Math.PI/2)-heading;
        heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*6);
      }
      else{vx*=Math.exp(-10*dt);vy*=Math.exp(-10*dt);}
      if(jump||intro){vx=(x-previous.x)/Math.max(dt,.001);vy=(y-previous.y)/Math.max(dt,.001);}sway=mix(sway,clamp(-(heading-oldHeading)/Math.max(dt,.001)*.08,-.35,.35),1-Math.exp(-6*dt));landing=Math.max(0,landing-dt*4);
      updateRig(dt);const resting=!intro&&!jump&&Math.hypot(vx,vy)<25&&still>.25&&legs.every(l=>l.step>=1);quiet=clamp(quiet+dt*(resting?3.2:-6));sleep=clamp(sleep+dt*(resting&&still>8?1/1.6:-5));
      const spinner=world(point(-450,0));
      if(!intro&&clock-lastAttach>.45){
        let nearest:V|undefined,best=Infinity;
        // A label can catch silk without making its button a pounce target.
        if(inside&&hoveredLabel&&still<3.5){
          for(const {label,position} of letters){
            if(label!==hoveredLabel)continue;
            const distance=Math.hypot(position.x-px,position.y-py);
            if(distance<best){best=distance;nearest=position}
          }
        }
        if(!nearest)for(const anchor of anchors){
          const fromSilk=dist(anchor,spinner);
          const fromFly=inside&&!overControl?Math.hypot(anchor.x-fx,anchor.y-fy):Infinity;
          const score=Math.min(fromSilk/42,fromFly/32);
          if(score<1&&score<best){best=score;nearest=anchor;}
        }
        if(nearest&&nearest!==lastAnchor){
          if(lastAnchor)rope(lastAnchor,nearest);
          lastAnchor=nearest;lastAttach=clock;vibrate(nearest,60,1.2);
        }
      }
      updateRopes(dt);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
      drawSilk(ctx);drawSpider();if(coarseInput)drawFly();canvas.dataset.state=intro?'arriving':jump?'jumping':sleep>.6?'sleeping':'following';canvas.dataset.x=x.toFixed(1);canvas.dataset.y=y.toFixed(1);
    }
    raf=requestAnimationFrame(frame);
  };
  resize();void document.fonts.ready.then(()=>{if(!disposed)resize()});raf=requestAnimationFrame(frame);
  return()=>{disposed=true;cancelAnimationFrame(raf);if(holdTimer)clearTimeout(holdTimer);if(anchorTimer)clearTimeout(anchorTimer);anchorObserver.disconnect();photo.onload=null;listeners.forEach(fn=>fn());ctx.clearRect(0,0,canvas.width,canvas.height);};
}
