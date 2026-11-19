import * as THREE from 'three';
import { quality } from '../app/quality';
export type Size = 'desk' | 'phone' | 'land';
const asset=(name:string)=>`${import.meta.env.BASE_URL}opening/${name}`;
const smooth=THREE.MathUtils.smoothstep;
const windowAt=(p:number,a:number,b:number)=>smooth(p,a,a+.012)*(1-smooth(p,b-.012,b));
function disposeObject(root:THREE.Object3D){
 const mats=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
 root.traverse(o=>{const m=o as THREE.Mesh;m.geometry?.dispose();if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(v=>mats.add(v));});
 mats.forEach(m=>{Object.values(m).forEach(v=>{if(v instanceof THREE.Texture)textures.add(v);});m.dispose();});textures.forEach(t=>t.dispose());
}
/** Every composition and gesture is a pure function of native scroll progress. */
export class OpeningStage {
 readonly scene=new THREE.Scene();
 readonly camera=new THREE.PerspectiveCamera(46,1,.1,110);
 private dead=false;
 private sky=new THREE.Color(0x294a64);
 private backdrop:THREE.CanvasTexture;
 private art=new THREE.Group();
 private hands:THREE.Mesh[]=[];
 private heroes:THREE.Mesh[]=[];
 private request=this.document();
 private passage:THREE.Mesh;
 private wipe=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshBasicMaterial({color:0xfff3d6,transparent:true,opacity:0,depthTest:false,fog:false}));
 private ripple=new THREE.Mesh(new THREE.RingGeometry(.12,.14,48),new THREE.MeshBasicMaterial({color:0x90f5ff,transparent:true,opacity:0,depthTest:false}));
 private track=new THREE.CatmullRomCurve3([[0,0,0],[-.7,.22,-9],[.65,.05,-20],[-.6,.1,-31],[.6,.24,-42],[-.4,.12,-54],[.3,.02,-65],[0,0,-76],[0,0,-86]].map(v=>new THREE.Vector3(...v)));
 constructor(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext('2d')!;const grad=ctx.createRadialGradient(256,250,20,256,250,370);grad.addColorStop(0,'#698793');grad.addColorStop(.55,'#354f66');grad.addColorStop(1,'#162e46');ctx.fillStyle=grad;ctx.fillRect(0,0,512,512);this.backdrop=new THREE.CanvasTexture(canvas);this.backdrop.colorSpace=THREE.SRGBColorSpace;
  this.scene.background=this.backdrop;this.scene.fog=new THREE.FogExp2(this.sky,.025);
  this.scene.add(this.art,this.request,this.camera);this.camera.add(this.ripple,this.wipe);this.wipe.position.z=-1;this.wipe.renderOrder=15;
  const names=['owner','competitor','adoption','graduate','engineer','team'];
  const focus=[.045,.155,.26,.365,.48,.70];
  names.forEach((name,i)=>{
   const point=this.track.getPoint(focus[i]);
   const mesh=this.panel(`hero-${name}.webp`,6.8);mesh.position.set(point.x+(i%2?.6:-.6),point.y-.1,point.z-8.5);mesh.rotation.y=i%2?-.08:.08;
   mesh.userData.hero=i;this.heroes.push(mesh);
  });
  // Supporting scraps live in the periphery, with a clear central sightline.
  for(let j=0;j<36;j++){
   const side=j%2?1:-1,z=-2-j*2.35;
   const mesh=this.panel(`comic-${6+j%6}.webp`,2.1+(j%3)*.7);
   mesh.position.set(side*(4.9+(j%3)*.75),(j%4<2?1:-1)*(1.8+j%3*.5),z);
   mesh.rotation.set((j%3-1)*.12,side*.32,side*(.12+j%3*.09));mesh.userData.peripheral=j%3===0;
  }
  ['grip','tap','release','wave'].forEach(name=>{
   const material=new THREE.MeshBasicMaterial({transparent:true,depthTest:false,fog:false});
   const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),material);mesh.renderOrder=30;mesh.visible=false;this.camera.add(mesh);this.hands.push(mesh);
   new THREE.TextureLoader().load(asset(`ink-${name}.webp`),t=>{if(this.dead){t.dispose();return;}t.colorSpace=THREE.SRGBColorSpace;material.map=t;material.needsUpdate=true;mesh.geometry.dispose();mesh.geometry=new THREE.PlaneGeometry(1,t.image.height/t.image.width);},undefined,()=>{});
  });
  this.corridor();
  this.passage=this.panel("hero-corridor.webp",1);this.art.remove(this.passage);this.camera.add(this.passage);
  const pm=this.passage.material as THREE.MeshBasicMaterial;pm.depthTest=false;pm.fog=false;this.passage.renderOrder=20;this.loadPanel(this.passage);
 }
 private panel(file:string,width:number){
  const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,alphaTest:.08});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,.7),material);mesh.scale.setScalar(width);this.art.add(mesh);
  mesh.userData.file=file;return mesh;
 }
 private loadPanel(mesh:THREE.Mesh){
  if(mesh.userData.loaded||!mesh.userData.file)return;mesh.userData.loaded=true;
  const material=mesh.material as THREE.MeshBasicMaterial;
  new THREE.TextureLoader().load(asset(mesh.userData.file),t=>{if(this.dead){t.dispose();return;}t.colorSpace=THREE.SRGBColorSpace;material.map=t;material.needsUpdate=true;mesh.geometry.dispose();mesh.geometry=new THREE.PlaneGeometry(1,t.image.height/t.image.width);},undefined,()=>{mesh.visible=false;mesh.userData.failed=true;});
 }
 private document(){
  const g=new THREE.Group(),paper=new THREE.Mesh(new THREE.PlaneGeometry(.92,1.23),new THREE.MeshBasicMaterial({color:0xfff9e8,transparent:true}));g.add(paper);
  const ink=new THREE.MeshBasicMaterial({color:0x193f3b,transparent:true});
  for(let i=0;i<5;i++){const line=new THREE.Mesh(new THREE.PlaneGeometry(i===0?.82:.61,i===0?.12:.018),i===0?new THREE.MeshBasicMaterial({color:0x227f80,transparent:true}):ink);line.position.set(0,.48-i*.14,.01);g.add(line);}
  const flange=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.RingGeometry(.10,.2,24)),new THREE.LineBasicMaterial({color:0x193f3b,transparent:true}));flange.position.set(0,-.34,.02);g.add(flange);
  const corner=new THREE.Mesh(new THREE.PlaneGeometry(.1,.1),new THREE.MeshBasicMaterial({color:0xc9a33a,transparent:true}));corner.position.set(.34,.48,.02);g.add(corner);return g;
 }
 private corridor(){
  // Ink-edged architectural frames provide a real perspective passage into the factory.
  for(let i=0;i<5;i++){
   const geo=new THREE.EdgesGeometry(new THREE.BoxGeometry(12,8,.14));
   const frame=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:i%2?0xd9c393:0x293b43,transparent:true,opacity:.7}));
   frame.position.set(0,0,-78-i*3);frame.userData.corridor=true;this.art.add(frame);
  }
 }
 frame(p:number,size:Size){
  const phone=size==='phone';this.camera.aspect=innerWidth/Math.max(1,innerHeight);this.camera.fov=phone?62:46;this.camera.updateProjectionMatrix();
  this.track.getPoint(p,this.camera.position);const ahead=this.track.getPoint(Math.min(1,p+.07));this.camera.lookAt(ahead.x*.8,ahead.y,ahead.z-5);this.camera.updateMatrixWorld(true);
  const reveal=p>=.83;this.scene.background=reveal?null:this.backdrop;
  (this.scene.fog as THREE.FogExp2).density=.025*(1-smooth(p,.77,.9));
  this.passage.visible=!!(this.passage.material as THREE.MeshBasicMaterial).map&&p>.80&&p<.987;this.passage.position.set(0,0,-3);this.passage.scale.setScalar((phone?3.8:5.3)*(1+smooth(p,.90,.98)*.45));(this.passage.material as THREE.MeshBasicMaterial).opacity=windowAt(p,.80,.987);
  (this.wipe.material as THREE.MeshBasicMaterial).opacity=smooth(p,.80,.835)*(1-smooth(p,.845,.88));
  this.art.children.forEach(mesh=>{
   if(this.camera.position.z-mesh.position.z<30)this.loadPanel(mesh as THREE.Mesh);
   mesh.userData.homeX??=mesh.position.x;mesh.position.x=mesh.userData.homeX;
   mesh.visible=!!((mesh as THREE.Mesh).material as THREE.MeshBasicMaterial)?.map&&!mesh.userData.failed&&p<.995&&(!(phone||quality.light)||!mesh.userData.peripheral);
   if(mesh.userData.corridor){mesh.visible=p>.76&&p<.98;return;}
   if(mesh.userData.hero!==undefined){
    if(phone)mesh.position.x*=.3;mesh.scale.setScalar(phone?4.1:6.8);
    const distance=this.camera.position.z-mesh.position.z;
    const side=mesh.userData.hero%2?1:-1;
    mesh.position.x+=side*Math.max(0,6-distance)*1.8;
    (mesh as THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>).material.opacity=smooth(distance,.5,4);
    if(distance<.5)mesh.visible=false;
   }
   else if(phone)mesh.position.x*=.62;
   if(reveal)mesh.position.x*=1+smooth(p,.83,.98)*5;
  });
  const release=smooth(p,.665,.735),touch=windowAt(p,.345,.398);
  const grip=this.camera.localToWorld(new THREE.Vector3(phone?.38:.91,-.26,-2.3));
  const bench=this.heroes[5].position.clone().add(new THREE.Vector3(-.4,-1.4,.12));
  this.request.position.copy(grip).lerp(this.camera.localToWorld(new THREE.Vector3(-.14,-.38,-2.3)),touch).lerp(bench,release);this.request.quaternion.copy(this.camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-.9*release));this.request.scale.setScalar((.37+release*.24)*(1-touch*.6));this.request.visible=p<.8;
  this.request.traverse(o=>{const m=(o as THREE.Mesh).material as THREE.Material|undefined;if(m){m.opacity=1-touch*.25;const c=(m as THREE.MeshBasicMaterial).color;if(c){m.userData.originalColor??=c.clone();c.copy(m.userData.originalColor).lerp(new THREE.Color(0x83f5ff),touch);}}});
  const ranges=[[0,.085],[.34,.40],[.61,.755],[.88,.963]];
  this.hands.forEach((mesh,i)=>{
   const amount=windowAt(p,ranges[i][0]-.012,ranges[i][1]);const mat=mesh.material as THREE.MeshBasicMaterial;mesh.visible=amount>.001&&!!mat.map;mat.opacity=amount;
   mesh.position.set(i===1?(phone?-.22:-.68):i===3?(phone?.32:.76):(phone?.22:.64),-.68,-2.3);mesh.scale.setScalar(phone?1.05:1.25);
   mesh.rotation.z=i===3?Math.sin(smooth(p,.88,.96)*Math.PI*3)*.12:i===1?-.10:-.1;
   if(i===2){mesh.position.x-=release*.15;mesh.position.y-=release*.4;}
  });
  const ripple=this.ripple.material as THREE.MeshBasicMaterial;ripple.opacity=touch*.85;this.ripple.position.set(-.14,-.38,-2.1);this.ripple.scale.setScalar(1+smooth(p,.355,.395)*2.5);
 }
 dispose(){this.dead=true;disposeObject(this.scene);this.backdrop.dispose();this.scene.clear();}
}
