type Context=CanvasRenderingContext2D;
const {cos,sin,PI}=Math;

// Vary the spacing, proportions and curl so the outline has five distinct lobes.
const petals=[
  {turn:0,    width:.98, length:1,    curl:2.1},
  {turn:1.32, width:.88, length:.96,  curl:1.5},
  {turn:2.47, width:1.04,length:1.04, curl:2.6},
  {turn:3.84, width:.95, length:.92,  curl:1.8},
  {turn:5.02, width:1,   length:1,    curl:2.4},
];
const stamens=[[-1,-.9],[.9,-1.4],[1.48,.6],[-.2,.3],[-1.35,.87],[.35,1.66]];

export function paintBlossom(c:Context,spin=0,tilt=0,phase=0){
  const depth=sin(tilt),height=cos(tilt);
  c.save();
  for(const {turn,width,length,curl} of petals){
    const wave=sin(phase+turn*2);
    const angle=spin+turn+.045*wave;
    const x=cos(angle),y=sin(angle);
    // Project the petal's curved rim separately from its base. The two
    // sides lift at different times as the flower rocks in the air.
    const lift=curl+.85*wave,twist=.8*cos(phase+turn);
    function point(across:number,out:number,bend:number):[number,number]{
      const u=across*width,v=out*length;
      return [x*u+y*v,(y*u-x*v)*height-depth*(lift*bend+twist*u*.22)];
    }

    const rim=point(-.6,9.8,1);
    const light=.5+.5*cos(angle-.55)*cos(tilt+.25*wave);
    const pink=c.createLinearGradient(0,0,...rim);
    pink.addColorStop(0,'#9b244b');
    pink.addColorStop(.25,'#c94d75');
    pink.addColorStop(.6,`rgb(249 ${142+40*light} ${167+28*light})`);
    pink.addColorStop(.91,`rgb(255 ${192+38*light} ${205+28*light})`);
    pink.addColorStop(1,'#ffbccd');
    c.fillStyle=pink;
    c.beginPath();
    c.moveTo(0,0);
    c.bezierCurveTo(...point(-2.4,.8,0),...point(-5.2,4.1,.25),...point(-4.4,7.1,.78));
    c.bezierCurveTo(...point(-3.9,9.4,1.2),...point(-1.4,10.7,1.12),...point(.2,9.05,.78));
    c.bezierCurveTo(...point(1,10.4,1.16),...point(3.9,9.7,1.2),...point(4.35,7,.66));
    c.bezierCurveTo(...point(5,4.2,.24),...point(2.1,.5,0),0,0);
    c.fill();

    c.fillStyle=`rgba(255,251,232,${.1+.26*light})`;
    c.beginPath();
    c.moveTo(...point(-.2,1.4,0));
    c.quadraticCurveTo(...point(-4.6,6,.5),...point(-2.6,8.75,1));
    c.quadraticCurveTo(...point(-3.5,6,.6),...point(-.2,1.4,0));
    c.fill();

    c.strokeStyle='#aa365528';
    c.lineWidth=.22;
    c.beginPath();
    c.moveTo(0,0);
    c.quadraticCurveTo(...point(-.6,4,.2),...point(.2,8.4,.7));
    c.moveTo(0,0);
    c.quadraticCurveTo(...point(.8,4,.25),...point(2.65,7,.65));
    c.stroke();
  }

  // A short, clustered centre stays inside the cup even in side view.
  c.translate(0,-depth*1.25);
  c.scale(1,.36+.64*height);
  c.rotate(spin);
  c.fillStyle='#9e2348';
  c.beginPath();c.arc(0,0,1.9,0,2*PI);c.fill();
  for(const [x,y] of stamens){
    c.fillStyle=y>0?'#f6b64d':'#fff0a4';
    c.beginPath();c.arc(x,y,.58,0,2*PI);c.fill();
  }
  c.restore();
}

export function createBlossom(){
  const el=document.createElement('canvas');
  // Match the display density so the browser doesn't skip fine edges
  // when compositing the small, moving canvas at fractional positions.
  const density=Math.min(3,Math.max(1,window.devicePixelRatio));
  el.width=el.height=Math.round(24*density);
  const c=el.getContext('2d');
  c?.setTransform(el.width/24,0,0,el.height/24,el.width/2,el.height/2);
  return {el,draw(spin:number,tilt:number,phase:number){
    if(!c)return;
    c.clearRect(-12,-12,24,24);
    paintBlossom(c,spin,tilt,phase);
  }};
}
