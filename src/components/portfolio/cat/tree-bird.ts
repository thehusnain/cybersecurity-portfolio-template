// Pip's plumage uses Alexis Lours' European robin (CC BY 4.0).
// The head, breast, tail and folded wing have separate pivots. In flight
// the two fans of primaries spread from the wrists and fold on recovery.
type Context=CanvasRenderingContext2D;
const {sin,cos,PI}=Math;
const breast='M128 131 Q84 216 66 311 Q63 412 181 516 Q223 534 327 555 Q443 530 480 456 L479 301 Q452 196 362 120 Q225 44 128 131';
const head='M110 189 Q143 122 133 111 Q99 101 88 79 Q105 74 139 83 Q145 51 207 36 Q279 14 384 124 L403 176 Q333 148 301 175 Q249 231 110 189';
const wing='M311 155 Q436 164 481 279 L530 384 Q587 521 598 570 Q558 563 538 502 L479 388 Q395 342 311 155';

function spreadWing(c:Context,beat:number,far:boolean){
  c.save();
  c.translate(334,232);
  c.rotate(-.42+.86*sin(beat)+(far?-.42:0));
  c.scale(far?.8:1,.76+.23*cos(beat));
  const plumage=c.createLinearGradient(0,-74,340,0);
  plumage.addColorStop(0,far?'#494139':'#958675');
  plumage.addColorStop(.45,far?'#382e29':'#706358');
  plumage.addColorStop(1,'#302c2a');
  for(let i=0;i<10;i++){
    c.save();
    c.rotate(-.7+i*(.114+.025*cos(beat))-.3*cos(beat));
    c.scale(1-.007*(i-3)**2,1);
    c.fillStyle=plumage;
    c.fill(new Path2D('M0 -18 Q204 -66 379 -7 Q403 20 228 28 L0 14Z'));
    c.strokeStyle='#efe4ca7a';c.lineWidth=4;
    c.stroke(new Path2D('M169 -7 Q262 -14 365 -7'));
    c.restore();
  }
  c.fillStyle=plumage;
  c.fill(new Path2D('M-63 1 Q-28 -147 132 -113 Q185 -65 179 14 Q89 87 -63 1'));
  c.restore();
}

type RobinPose={flying:boolean;right:boolean;alert:boolean;hop:number;held:boolean;flutter:number;dip:number};
export function paintBird(c:Context,photo:HTMLImageElement,t:number,{flying,right,alert,hop,held,flutter,dip}:RobinPose){
  const beat=t*PI*10;
  // Hold the lid long enough to read at desktop size, even at 15fps.
  const beatTime=t%7.4;
  const close=(at:number)=>Math.min(1,Math.max(0,(.155-Math.abs(beatTime-at))/.085));
  const blink=flying||held?0:Math.max(close(1.26),close(4.48),close(4.94)*.8);
  // Quick feather movements between long, still looks.
  const flick=Math.max(0,cos(t*2.24))**26;
  const look=alert?Math.tanh(4*sin(t*6.1)):-(Math.max(0,cos(t*2.3))**6);
  c.setTransform(2,0,0,2,128,146);
  c.clearRect(-64,-73,128,128);
  if(!photo.naturalWidth)return;
  c.scale(right?-.096:.096,.096);
  c.translate(-277,-590);
  function part(outline:string){
    c.save();c.clip(new Path2D(outline));
    c.drawImage(photo,0,0,600,790);
    c.restore();
  }
  function pivot(x:number,y:number,angle:number){
    c.translate(x,y);c.rotate(angle);c.translate(-x,-y);
  }
  c.lineCap='round';
  if(!flying&&!held){
    if(hop<.02){
      c.fillStyle='#2117106e';
      c.beginPath();c.ellipse(270,594,148,19,0,0,PI*2);c.fill();
    }
    c.strokeStyle='#694838';c.lineWidth=16;
    c.stroke(new Path2D('M212 525 L187 580 M381 525 L353 585'));
    c.lineWidth=10;
    c.stroke(new Path2D('M215 587 Q173 563 148 603 M186 573 L168 604 M383 597 Q339 566 312 607 M356 580 L351 605'));
  }
  c.save();
  c.translate(0,flying?15*sin(beat):4*sin(3.8*t)+7*flick);
  if(flying){
    pivot(280,304,-.93+.08*cos(beat));
    spreadWing(c,beat-.31,true);
  }else if(held){
    pivot(280,240,-.55+.06*sin(5*t)+flutter*.12*sin(beat));
    if(flutter>.18){
      c.save();
      c.translate(334,232);
      c.scale(.86,.32+.54*flutter);
      c.translate(-334,-232);
      spreadWing(c,beat-.25,true);
      c.restore();
    }
  }else{
    pivot(265,530,alert?-.12+.07*look:.045*sin(t*3.2)-.12*hop-.66*dip);
  }
  c.save();
  pivot(417,453,(flying||held?-.02:-.63)+.065*sin(t*3.4)-.34*flick-.16*hop);
  c.fillStyle='#50433b';
  c.fill(new Path2D('M371 421 L474 412 L541 752 Q509 780 476 731Z'));
  c.strokeStyle='#bea991';c.lineWidth=6;
  c.stroke(new Path2D('M446 531 L502 742 M466 535 L532 735'));
  c.restore();
  part(breast);
  if(flying)spreadWing(c,beat,false);
  else{
    c.save();
    pivot(347,205,-.17*flick-.09*hop-flutter*(.67+.62*cos(beat)));
    part(wing);
    c.restore();
  }
  c.save();
  // Small glances towards the cat, with the breast still breathing below.
  pivot(247,140,flying||held?.27+.17*flutter*sin(beat*.5):alert?-.26+.21*look:-.035+.24*look+.04*sin(t*5)-.48*dip);
  part(head);
  // The eye follows the bird's turn, wingbeats and dips toward the branch.
  const eye=c.getTransform().transformPoint({x:235,y:105});
  if(!flying&&!held){
    // The source eye is barely two screen pixels wide. Keep its glint
    // visible until the upper lid travels over it.
    c.save();
    c.translate(235,105);
    c.beginPath();c.ellipse(0,0,24,22,0,0,PI*2);c.clip();
    c.fillStyle='#d89a60';c.fill();
    c.beginPath();
    c.moveTo(-25,0);
    const lid=-33+39*blink;
    c.bezierCurveTo(-19,lid,19,lid,25,0);
    c.bezierCurveTo(19,30-24*blink,-19,30-24*blink,-25,0);
    c.fillStyle='#211b21';c.fill();
    c.lineWidth=6;c.strokeStyle='#39231f';c.stroke();
    if(blink<.66){
      c.fillStyle='#fff9e4';
      c.beginPath();c.arc(7,-7,6*(1-blink),0,PI*2);c.fill();
    }
    c.restore();
  }
  c.restore();
  c.restore();
  return {x:eye.x/2-64,y:eye.y/2-73};
}
