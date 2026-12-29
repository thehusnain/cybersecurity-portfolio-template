// Render the climbing tree or a single flower with ?blossom. Bundle with
// esbuild --bundle --loader:.webp=dataurl and run the bundle in an empty HTML
// body. Click the render to export it. No Three renderer runs on the desktop.
import * as THREE from 'three';
import oak from './oak.webp';

const {sin,cos,PI}=Math;
const V=THREE.Vector3;
const random=()=>THREE.MathUtils.seededRandom();
const between=(a,b)=>a+(b-a)*random();
const color=hex=>new THREE.Color(hex);
const scene=new THREE.Scene();
const flower=new URLSearchParams(location.search).has('blossom');
const crown=410,width=820,depth=310;
const camera=flower
  ?new THREE.OrthographicCamera(-36,36,36,-36,1,1500)
  :new THREE.OrthographicCamera(-width/2,width/2,crown,-depth,1,1500);
camera.position.z=700;
const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
renderer.setSize(flower?216:width*2,flower?216:(crown+depth)*2);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFShadowMap;

const sun=new THREE.DirectionalLight(0xffebe9,2.2);
sun.target.position.set(0,-135,0);
sun.position.copy(sun.target.position).add(new V(-430,540,420));
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-410,right:410,bottom:-470,top:470,near:120,far:1550});
sun.shadow.mapSize.set(2048,4096);
sun.shadow.bias=-.00006;
sun.shadow.normalBias=.27;
sun.shadow.radius=3;
const rim=new THREE.DirectionalLight(0xffddda,1.05);
rim.position.set(3,2,-4);
const softbox=new THREE.DirectionalLight(0xffeef2,1.08);
softbox.position.set(-2,0,6);
scene.add(sun,sun.target,rim,softbox,new THREE.HemisphereLight(0xfffaff,0xffd5df,1.42));

// Batch all the flowers, leaves and twigs into one mesh. Each surface
// is built in its own frame, so the flowers turn outwards from their spur.
const pos=[],rgb=[],idx=[];
function vertex(v,c){pos.push(v.x,v.y,v.z);rgb.push(c.r,c.g,c.b)}
function grid(n,m,point){
  const start=pos.length/3;
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    point(i/n,j/m);
    if(i&&j){
      const d=start+i*(m+1)+j,a=d-m-2;
      idx.push(a,a+1,d,a,d,d-1);
    }
  }
}
function stone(p,s,c){
  grid(2,4,(t,f)=>vertex(new V(s.x*sin(t*PI)*cos(f*2*PI),s.y*cos(t*PI),
    s.z*sin(t*PI)*sin(f*2*PI)).add(p),c));
}
function stem(a,b,r,t,c){
  const axis=b.clone().sub(a).normalize();
  const u=new V(-axis.y,axis.x,0).normalize(),v=new V().crossVectors(axis,u);
  grid(1,5,(k,f)=>{
    const size=r*(1-k)+t*k;
    vertex(a.clone().lerp(b,k).addScaledVector(u,size*cos(f*2*PI)).addScaledVector(v,size*sin(f*2*PI)),c);
  });
}
function leaf(p,angle,size){
  const axis=new V(cos(angle),sin(angle),between(-.6,.6)).normalize();
  const side=new V(-sin(angle),cos(angle),between(-1,1)).normalize();
  const shade=color('#294826').lerp(color('#8aa33f'),random());
  const curl=between(-.25,.22);
  grid(5,2,(t,f)=>{
    const w=f*2-1;
    const taper=sin(t*PI)**.83;
    const q=p.clone().addScaledVector(axis,size*t).addScaledVector(side,size*.225*w*taper*(1+.07*cos(t*18*PI)));
    q.z+=size*(curl*t*t+.085*Math.abs(w)*taper);
    q.y-=size*.22*t*t;
    vertex(q,shade.clone().multiplyScalar((w<0?.76:1)*(.6+t*.6)));
  });
  stem(p,p.clone().addScaledVector(axis,size*.56),.28,.085,color('#b4b953'));
}
function blossom(p,dir,r,tint){
  const u=new V(-dir.y,dir.x,0).normalize(),v=new V().crossVectors(dir,u);
  const rose=tint??color('#ee5489').lerp(color('#fffafa'),between(.06,.99));
  const heart=color('#bf1647'), pollen=color('#ffb437');
  const tilt=between(.14,.49);
  for(let i=0;i<5;i++){
    const a=2*PI*i/5+between(-.07,.07);
    const length=r*between(.89,1.08);
    const roll=between(-.11,.08);
    grid(flower?22:4,flower?20:4,(t,f)=>{
      const w=2*f-1;
      const span=(flower?.51:.453)*sin(t*PI*.83)**.72*w;
      const notch=Math.exp(-w*w*38)*.127;
      const h=t-(.16*w*w+notch)*t*t*t;
      const q=p.clone().addScaledVector(u,length*(cos(a)*h-sin(a)*span))
        .addScaledVector(v,length*(sin(a)*h+cos(a)*span))
        .addScaledVector(dir,length*(t*tilt+.135*sin(PI*t)+.12*t*w*w+roll*t+.08*w*t));
      const c=heart.clone().lerp(rose,Math.min(1,t*1.62)).lerp(color('#fffafa'),.46*t*t);
      vertex(q,c.multiplyScalar(1+.035*cos(w*17)));
    });
  }
  if(r<8.5){
    stone(p.clone().addScaledVector(dir,r*.30),new V(.16,.16,.16).multiplyScalar(r),pollen);
    return;
  }
  for(let i=0;i<(flower?17:7);i++){
    const angle=i*2.4;
    const reach=flower?between(.14,.35):.285;
    const end=p.clone().addScaledVector(dir,r*between(.33,.54))
      .addScaledVector(u,reach*r*cos(angle)).addScaledVector(v,reach*r*sin(angle));
    stem(p,end,r*.021,r*.012,color('#ffe7ba'));
    stone(end,new V(.061,.064,.061).multiplyScalar(r),pollen);
  }
}
function spray(p,angle,size,count){
  const twig=color('#754133');
  for(let i=0;i<1;i++)leaf(p,angle+between(-1.7,1.7),size*between(8,16));
  for(let i=0;i<count+2;i++){
    const bud=i>=count;
    const t=angle+(i%2?1:-1)*between(.13,1.65);
    const len=size*between(6,19);
    const flower=p.clone().add(new V(len*cos(t),len*sin(t),between(1,11)));
    stem(p,flower,.65,.29,twig);
    if(bud){
      stone(flower,new V(2,2.7,2).multiplyScalar(size),color('#d74169'));
    }else{
      const face=new V(cos(t),sin(t),between(.44,3.5)).normalize();
      blossom(flower,face,size*between(10.3,16.2));
    }
  }
}

// A tapered sweep with irregular flute depth and cylindrical texture
// coordinates along the grain. The long section follows the climbing rail.
function limb(controls,material,scale){
  const path=new THREE.CatmullRomCurve3(controls.map(([x,y,z])=>new V(x,y,z)));
  const rings=Math.ceil(path.getLength()/1.6),sides=24;
  const geo=new THREE.BufferGeometry();
  const pts=[],tex=[],faces=[],colors=[];
  const phase=random()*6;
  let distance=0,last;
  for(let i=0;i<=rings;i++){
    const t=i/rings,p=path.getPoint(t),axis=path.getTangent(t);
    distance+=last?p.distanceTo(last):0;
    last=p;
    const seg=t*(controls.length-1),k=Math.min(Math.floor(seg),controls.length-2);
    const radius=THREE.MathUtils.lerp(controls[k][3],controls[k+1][3],seg-k);
    const side=new V(axis.y,-axis.x,0).normalize();
    const front=new V().crossVectors(side,axis).normalize();
    for(let j=0;j<=sides;j++){
      const f=j/sides,a=2*PI*f;
      const ridge=sin(a*8+distance*.028)+.45*sin(a*15-distance*.055)+.37*sin(distance*.3+a*23);
      const fold=0.081*sin(4*a-distance*.037)+.054*cos(3*a+distance*.08);
      const r=radius*(1+fold)+Math.min(radius*.085,3)*ridge;
      const q=p.clone().addScaledVector(side,r*cos(a)).addScaledVector(front,r*sin(a));
      pts.push(q.x,q.y,q.z);
      // Darken the sheltered side and let sunlight through in patches.
      const dappling=sin(.026*distance+3*cos(a))+sin(distance*.054+phase+5*cos(a));
      const light=1+.38*cos(a)+.2*dappling;
      const shade=light*(1+ridge*.097)*(.57+.43*Math.abs(sin(a)));
      colors.push(shade*1.08,shade,shade*.95);
      tex.push(f+.018*sin(a*4+distance/42),distance/scale);
      if(i&&j){
        const d=i*(sides+1)+j,b=d-sides-2;
        faces.push(b,d,b+1,b,d-1,d);
      }
    }
  }
  for(const [name,data,n] of [['position',pts,3],['uv',tex,2],['color',colors,3]]){
    geo.setAttribute(name,new THREE.Float32BufferAttribute(data,n));
  }
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);
  mesh.castShadow=mesh.receiveShadow=true;
  scene.add(mesh);
}

function tree(bark){
  // Fan out the crown as the limbs rise. Move branch centres and the spurs
  // anchored to them together, keeping the bark, petals and lower perch intact.
  const spread=(x,y)=>{
    if(y>=340&&x<-110)return x-68*THREE.MathUtils.smoothstep(-x,110,197);
    return x<0?x*(1+.23*THREE.MathUtils.smoothstep(350-y,0,110)):x;
  };
  const level=y=>crown-y-31*THREE.MathUtils.smoothstep(170-y,0,78);
  const fork=(z,pts)=>limb(pts.map(([x,y,r],i)=>[spread(x,y),level(y),z+3*sin(i*1.67),r]),bark,118);
  fork(0,[[-32,777,34],[-32,707,30],[-34,653,28],[-26,613,27],[-13,573,26],
    [-11,541,24],[-17,497,22],[-36,450,21],[-51,419,18],[-53,380,14],
    [-39,345,9],[-16,293,7],[-20,261,5],[5,211,4],[3,169,2],[-11,119,.4]]);
  fork(10,[[-18,531,8],[-31,487,7],[-38,452,5],[-52,425,3],[-56,404,.3]]);
  // The middle of this arm stays bare for the robins and Tommy.
  fork(4,[[-23,473,14],[-45,448,17],[-73,430,14],[-103,421,12],[-151,419,10],
    [-196,416,7],[-222,406,4],[-254,389,2],[-290,375,.2]]);
  fork(7,[[-143,416,4],[-207,422,3],[-244,437,1.8],[-281,433,.25]]);
  fork(-3,[[-209,412,4],[-232,393,3],[-238,359,1.8],[-255,344,.3]]);
  fork(8,[[-52,407,5],[-62,388,3.6],[-79,376,2.8],[-104,370,1.8],[-110,356,.35]]);
  fork(-3,[[-51,383,10],[-86,347,8.7],[-137,313,7.2],[-167,279,5],
    [-219,256,3.7],[-259,263,2],[-284,246,.3]]);
  fork(-6,[[-136,313,5],[-180,308,4],[-216,288,2.5],[-259,302,1.6],[-287,294,.2]]);
  fork(-4,[[-218,258,3],[-239,223,1.7],[-272,204,.3]]);
  fork(7,[[-51,395,10],[-49,344,9],[-68,296,8],[-86,267,7],[-131,222,5],
    [-172,213,3.5],[-209,181,2],[-247,174,.3]]);
  fork(6,[[-128,226,5],[-130,190,4],[-148,162,2],[-156,119,.3]]);
  fork(-10,[[-48,347,7],[-5,319,7],[7,271,5],[37,222,3],[72,207,.3]]);
  fork(0,[[-67,299,6],[-106,283,5],[-143,250,3],[-193,242,1.8],[-219,230,.3]]);
  fork(1,[[-25,315,6],[-21,255,6],[-47,219,5],[-68,158,4],[-67,110,2],[-89,64,.7],[-86,30,.1]]);
  fork(2,[[-47,222,4],[-97,172,3],[-109,127,1.9],[-124,92,.2]]);
  fork(2,[[-65,158,3],[-30,121,2],[-22,71,1],[-34,35,.2]]);
  fork(-2,[[-12,550,14],[12,510,12],[36,478,10],[66,454,8],[120,443,6],
    [159,412,5],[211,408,4],[267,376,2],[294,351,.3]]);
  fork(0,[[-12,505,9],[7,461,8],[11,411,6],[52,354,4],[97,319,3],[116,268,.5]]);
  fork(-5,[[-23,475,11],[-11,415,9],[7,370,8],[56,335,7],[92,284,6],[120,237,4],
    [168,212,3],[224,162,.4]]);
  fork(-2,[[-53,404,10],[-23,384,9],[34,381,7],[98,361,5],[147,320,4],[211,301,1.8],[237,277,.3]]);
  fork(1,[[1,209,4],[35,167,3],[59,125,2],[112,85,.2]]);
  fork(3,[[55,456,6],[117,471,4],[150,494,2],[197,491,.3]]);
  fork(2,[[5,360,5],[17,279,4],[55,250,2],[89,194,.3]]);
  fork(-4,[[-15,289,6],[-69,251,5],[-90,208,3],[-128,180,2],[-138,129,.3]]);
  // Start inside the rising leader so this fork has a continuous collar.
  fork(5,[[-55,372,7.8],[-79,349,6],[-98,326,5],[-127,308,4],
    [-160,258,3],[-166,211,1.6],[-198,155,.2]]);

  // Fine branching occurs beyond the heavy limbs. The flowers grow on
  // short spurs along the wood, leaving the ends as slender budding twigs.
  function twig(p,angle,len,depth,full){
    const a=angle+between(-.23,.23);
    const end=p.clone().add(new V(len*cos(a),len*sin(a),between(-6,6)));
    const mid=p.clone().lerp(end,.51).add(new V(between(-4,4),between(-4,4),between(-2,2)));
    const w=[.75,1.45,2.28,3.2][depth];
    stem(p,mid,w,w*.72,color('#351c29'));
    stem(mid,end,w*.79,w*.36,color('#572a32'));
    if(depth){
      twig(end,a+between(-.42,.42),len*.72,depth-1,full);
      twig(mid,a+(random()>.5?1:-1)*between(.46,1.12),len*.76,depth-1,full);
    }
    for(const at of [p.clone().lerp(mid,.61),mid,end]){
      const t=a+between(-2.1,2.1);
      if(random()<(depth?.88:.57)*full){
        spray(at,t,between(.34,.69)*(depth?1:.84),Math.floor(between(2,5)));
      }else{
        const tip=at.clone().add(new V(6*cos(t),6*sin(t),4));
        stem(at,tip,.55,.27,color('#652235'));
        stone(tip,new V(1.42,1.7,1.46),color('#c93d77'));
      }
    }
  }
  for(const [x,y,a,l,f] of [
    [-211,410,1.98,25,.59],[-227,405,2.85,31,.55],[-236,432,3.35,25,.48],
    [-225,430,4.32,19,.44],[-259,389,2.43,19,.51],[-236,366,2.18,24,.72],
    [-227,293,2.98,29,.74],[-210,291,1.97,35,.79],[-184,301,2.38,30,.97],
    [-151,296,2.67,34,.96],[-135,312,1.16,31,.83],[-108,333,1.76,26,.91],
    [-66,339,2.17,27,.77],[-69,295,2.4,32,.88],[-169,275,1.75,31,1],
    [-216,255,2.41,41,.8],[-232,237,1.55,28,.8],[-180,217,2.62,32,.84],
    [-155,219,1.83,38,.98],[-136,249,2.41,30,.82],[-90,264,1.56,40,.96],
    [-62,246,.84,41,1],[-32,274,1.36,22,.91],[-56,361,.41,30,.71],
    [-38,344,1.59,38,.8],[-15,292,.43,35,.8],[-209,180,2.44,32,.56],
    [-160,194,2.42,41,.92],[-134,181,1.7,33,.88],[-141,153,1.11,34,.84],
    [-105,160,1.72,39,.66],[-95,168,.77,32,.94],[-127,198,2.51,32,.92],
    [-75,183,2.19,28,.95],[-67,170,1.26,42,1],[-61,144,1.92,42,.78],
    [-67,113,1.38,32,.47],[-31,125,1.11,36,.93],[-24,87,2.41,20,.6],
    [-45,219,1.78,34,1],[-14,239,.9,38,.89],[2,180,1.3,44,.84],
    [13,448,.64,38,.67],[80,451,.86,34,.66],[139,424,.62,31,.72],
    [111,449,-.43,36,.58],[178,411,.67,39,.78],[218,403,.38,37,.52],
    [37,376,.49,36,.9],[93,362,.26,42,.7],[143,322,.55,37,.71],
    [202,305,1.12,28,.63],[64,330,1.58,42,.86],[104,293,.62,32,.82],
    [122,228,1.2,39,.86],[170,209,1.22,24,.62],[58,251,.66,34,.9],
    [24,270,1.2,39,.97],[35,170,1.09,31,.9],[55,131,1.19,27,.55],
    [-32,384,1.09,28,.7],[9,367,.84,35,.88],[3,311,1.06,32,.76],
    [17,497,.29,24,.39],[-15,509,2.82,28,.32],[-34,459,2.81,28,.4]
  ])twig(new V(spread(x,y),level(y),between(-12,15)),a,l,2,f);
  // A few larger, front-facing sprays give the blossom its five-petal
  // silhouette at desktop resolution.
  for(const [x,y] of [[-47,264],[-134,243],[-182,268],[-106,159],[-50,184],
    [-153,205],[-89,305],[-106,325],[-206,287],[-211,408],[-28,329],[-67,135],
    [0,148],[40,182],[79,281],[145,308],[110,448],[189,406]]){
    spray(new V(spread(x,y),level(y),23),between(1,3),.78,5);
  }
  // Secondary limbs emerging from the two main forks. Leave windows
  // between the sprays so the silhouette still reads at desktop size.
  fork(-6,[[-171,213,3.6],[-187,183,3],[-195,149,2.1],[-220,130,1.4],[-226,104,.35]]);
  fork(2,[[-106,283,4.8],[-132,254,4],[-163,226,2.8],[-171,176,1.5],[-182,131,.3]]);
  fork(0,[[-219,256,3.4],[-243,244,2.6],[-259,215,1.7],[-285,202,.3]]);
  fork(3,[[-135,312,5.2],[-175,296,3.7],[-204,268,2.9],[-231,271,1.5],[-258,284,.2]]);
  fork(-3,[[-96,173,3.2],[-119,148,2.5],[-159,136,1.8],[-177,104,.35]]);
  for(const [x,y,a,l] of [
    [-196,151,2.37,34],[-218,132,2.43,24],[-171,177,1.75,34],
    [-191,192,2.55,33],[-156,224,2.95,31],[-165,140,1.72,25],
    [-240,243,2.53,32],[-263,217,1.85,36],[-285,202,2.77,18],
    [-215,268,2.36,27],[-229,273,3.11,32],[-176,296,2.16,28],
    [-135,253,2.18,27],[-113,153,1.41,35],[-135,143,2.48,28],
    [-147,165,1.81,44],[-67,155,2.91,27],[-6,218,1.76,26],
  ])twig(new V(spread(x,y),level(y),between(-10,12)),a,l,2,.94);
  for(const [x,y] of [[-253,247],[-181,208],[-199,163],[-131,129],[-102,188],[-171,274],[-210,268]]){
    spray(new V(spread(x,y),level(y),26),between(1,3),.83,5);
  }

  // Support the small sprays in the gaps that open up between the leaders.
  fork(6,[[-48,265,3.1],[-62,253,2.7],[-62,246,2.1],[-54,232,.6]]);
  fork(7,[[-86,267,2.9],[-94,249,1.9],[-90,234,1.3],[-86,215,.3]]);
  fork(2,[[-112,242,3.5],[-113,224,2.3],[-125,201,1.6],[-127,195,.3]]);
  fork(4,[[-230,177,2.1],[-220,169,1.4],[-207,156,.4]]);
  for(const [x,y,a] of [[-60,251,2.13],[-107,224,1.41],[-230,177,2.18],[-254,264,2.74],[-135,185,2.12]]){
    twig(new V(spread(x,y),level(y),15),a,20,1,.85);
  }
  // Short flowering spurs frame the fork without covering the landing area.
  const spur=(x,y)=>new V(x,crown-y,18);
  twig(spur(-78,376),2.02,19,1,.83);
  twig(spur(-102,370),2.7,17,1,.8);
  spray(spur(-82,375),.94,.77,5);
  spray(spur(-110,367),2.42,.58,4);
  twig(spur(-276,408),1.34,17,1,.72);
  spray(spur(-278,401),1.48,.64,4);
  twig(spur(-84,434),3.76,15,1,.64);
  spray(spur(-91,436),4.2,.52,3);
  stem(spur(-60,390),spur(-83,377),2.8,2.1,color('#49272b'));
  stem(spur(-83,377),spur(-115,368),2.1,.8,color('#4d2829'));
  twig(spur(-94,374),1.74,19,1,.93);
  spray(spur(-99,369),1.75,.74,6);
  spray(spur(-72,365),.86,.66,5);
  twig(spur(-217,302),3.97,15,1,.62);
  spray(spur(-222,307),4.05,.66,4);
}

function addBlossoms(){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.castShadow=mesh.receiveShadow=true;
  scene.add(mesh);
}

new THREE.TextureLoader().load(oak,map=>{
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  const bump=map.clone();
  bump.colorSpace=THREE.NoColorSpace;
  bump.needsUpdate=true;
  THREE.MathUtils.seededRandom(49111);
  if(flower){
    blossom(new V(),new V(.12,.24,1).normalize(),32,color('#fa86a6'));
  }else tree(new THREE.MeshStandardMaterial({map,bumpMap:bump,bumpScale:5.1,roughness:1,
    vertexColors:true,color:0x956862,side:THREE.DoubleSide}));
  addBlossoms();
  renderer.render(scene,camera);
  const canvas=renderer.domElement;
  document.body.append(canvas);
  canvas.onclick=()=>{
    const a=document.createElement('a');
    a.download=flower?'cherry-blossom.webp':'robin-cherry-linked.webp';
    a.href=canvas.toDataURL('image/webp',.89);
    a.click();
  };
});
