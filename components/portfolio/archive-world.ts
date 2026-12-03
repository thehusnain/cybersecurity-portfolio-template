import * as THREE from 'three';

// The camera passes a suspended bronze seal at the certificate gallery, travels
// between the standards beside the CTF shelf, then turns down the workshop aisle.
export function createArchiveWorld(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', {alpha:true, antialias:true, powerPreference:'low-power'});
  if (!context) return;
  const renderer = new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x231513,.043);
  const camera = new THREE.PerspectiveCamera(43,1,.1,75);
  const iron = new THREE.MeshStandardMaterial({color:0x302b29,roughness:.64,metalness:.66});
  const bronze = new THREE.MeshStandardMaterial({color:0xac7146,roughness:.42,metalness:.62});
  const brass = new THREE.MeshStandardMaterial({color:0xf1b47a,roughness:.45,metalness:.38});
  const cloth = new THREE.MeshStandardMaterial({color:0x9f3629,side:THREE.DoubleSide,roughness:.93});
  const seal = new THREE.Group();
  seal.position.set(2.8,2.15,-5);
  scene.add(seal);
  for (const [radius,width,lean] of [[1.7,.045,0],[1.57,.018,.33],[1.33,.037,-.54]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius,width,8,100),bronze);
    ring.rotation.y=lean; seal.add(ring);
  }
  const cube = new THREE.BoxGeometry();
  const dummy = new THREE.Object3D();
  const marks = new THREE.InstancedMesh(cube,brass,60);
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30;
    dummy.position.set(Math.cos(a)*1.63,Math.sin(a)*1.63,.025);
    dummy.rotation.set(0,0,a);
    dummy.scale.set(i%5===0?.13:.06,.014,.018);
    dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix);
  }
  seal.add(marks);
  const positions: number[][] = [];
  const trims: number[][] = [];
  const standards: THREE.Mesh<THREE.PlaneGeometry>[] = [];
  for(let i=0;i<6;i++){
    const z=-i*4;
    for(const side of [-1,1]){
      const x=side*4.7;
      positions.push([x,1.65,z,.14,4.9,.19],[x,-.68,z,.5,.36,.55],
        [x,3.95,z,.86,.095,.16],[x,-.57,z-2,.16,.14,4]);
      trims.push([x,3.75,z,.21,.07,.25],[x,.35,z,.18,.08,.23],[x,-.47,z-2,.045,.025,4]);
      if(i%2===1){
        const flag=new THREE.Mesh(new THREE.PlaneGeometry(.7,1.4,8,12),cloth);
        flag.position.set(x-side*.38,3.23,z);
        standards.push(flag);scene.add(flag);
      }
    }
  }
  function beams(rows:number[][],material:THREE.Material){
    const mesh=new THREE.InstancedMesh(cube,material,rows.length);
    rows.forEach(([x,y,z,w,h,d],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });
    scene.add(mesh);
  }
  beams(positions,iron);beams(trims,brass);
  scene.add(new THREE.HemisphereLight(0xffddaf,0x674b4b,1.9));
  const sun=new THREE.DirectionalLight(0xffc287,2.8);sun.position.set(-4,8,5);scene.add(sun);
  const fire=new THREE.PointLight(0xff7943,32,14);fire.position.set(2,1,-3);scene.add(fire);
  const path=new THREE.CatmullRomCurve3([
    [0,1.7,9],[-1.4,2.1,5],[.85,1.7,.25],[-.85,2,-5],[1.35,2.4,-11],[-.5,1.9,-15],[0,2.2,-19]
  ].map(p=>new THREE.Vector3(...p)));
  const target=new THREE.Vector3();
  let lost=false, previousChapter=NaN;
  const lose=(e:Event)=>{e.preventDefault();lost=true;canvas.style.visibility='hidden';};
  const restore=()=>{lost=false;canvas.style.visibility='';window.dispatchEvent(new Event('resize'));};
  canvas.addEventListener('webglcontextlost',lose);
  canvas.addEventListener('webglcontextrestored',restore);
  function resize(){
    previousChapter=NaN;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio,w<800?1:1.4));
    renderer.setSize(w,h,false);
    camera.aspect=w/Math.max(1,h);camera.fov=w<h?57:43;camera.updateProjectionMatrix();
  }
  function draw(chapter:number){
    if(lost||document.hidden||chapter===previousChapter)return;
    previousChapter=chapter;
    const t=THREE.MathUtils.clamp(chapter/6,0,1);
    path.getPoint(t,camera.position);
    target.set(Math.sin(t*Math.PI*2)*.7,1.55,camera.position.z-7);
    camera.lookAt(target);
    seal.rotation.set(.12+Math.sin(t*3)*.24,chapter*.57,-.24+chapter*.16);
    standards.forEach((flag,i)=>{
      const verts=flag.geometry.attributes.position;
      for(let j=0;j<verts.count;j++){
        const y=verts.getY(j),x=verts.getX(j);
        verts.setZ(j,(.7-y)*.13*Math.sin(x*7+y*3+chapter*3+i));
      }
      verts.needsUpdate=true;flag.geometry.computeVertexNormals();
    });
    renderer.render(scene,camera);
  }
  resize();
  return {draw,resize,dispose(){
    canvas.removeEventListener('webglcontextlost',lose);canvas.removeEventListener('webglcontextrestored',restore);
    scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();if(o instanceof THREE.InstancedMesh)o.dispose();}});
    for(const m of [iron,bronze,brass,cloth])m.dispose();
    renderer.dispose();
  }};
}
