import * as THREE from 'three';
import { quality } from '../app/quality';
import { CHAPTERS } from './novel-copy';

export type Size = 'desk' | 'phone' | 'land';
const smooth = THREE.MathUtils.smoothstep;
const asset = (file:string) => `${import.meta.env.BASE_URL}opening/${file}`;
type Picture = {mesh:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>; ratio:number; state:'idle'|'loading'|'ready'|'failed'};
const positions = [.045,.155,.26,.365,.48,.70,.795,.945];
const shots = [
  {shift:.198, height:.02, tilt:-.012, yaw:-.05, width:.603, insert:'comic-6.webp'},
  {shift:.196, height:.013, tilt:.027, yaw:.10, width:.563, insert:'comic-6.webp'},
  {shift:.206, height:.04, tilt:-.014, yaw:-.06, width:.574, insert:'comic-10.webp'},
  {shift:.212, height:.01, tilt:-.024, yaw:.08, width:.565, insert:'comic-8.webp'},
  {shift:.200, height:.017, tilt:.015, yaw:-.075, width:.57, insert:'comic-6.webp'},
  {shift:.202, height:.054, tilt:-.01, yaw:.034, width:.585, insert:'comic-8.webp'},
  {shift:.207, height:.033, tilt:.009, yaw:0, width:.573, insert:'comic-10.webp'},
  {shift:.198, height:.017, tilt:0, yaw:0, width:.61, insert:''},
];
const V = (x:number,y:number,z:number) => new THREE.Vector3(x,y,z);

export class OpeningStage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(46,1,.1,115);
  // The original centreline is kept. Chapter stops recomposed for the editorial panel.
  private track = new THREE.CatmullRomCurve3([V(0,0,0),V(-.7,.22,-9),V(.65,.05,-20),V(-.6,.1,-31),V(.6,.24,-42),V(-.4,.12,-54),V(.3,.02,-65),V(0,0,-76),V(0,0,-86)]);
  private anchors = positions.map(p => this.track.getPoint(p));
  private pictures:Picture[] = [];
  private loader = new THREE.TextureLoader();
  private hand=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,opacity:0}));
  private handMaps=new Map<string,THREE.Texture>();
  private loadingHands=new Set<string>();
  private lastHand:string|null=null;
  private scrapbook=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false}));
  private photoBack=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:'#876c3d',transparent:true,depthWrite:false,depthTest:false}));
  private scrapMaps=new Map<string,THREE.Texture>();
  private loadingScraps=new Set<string>();
  private backdrop=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,transparent:true,
    uniforms:{uTint:{value:new THREE.Color('#12241b')},uAmount:{value:1},uTurn:{value:0},uAspect:{value:1}},
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
    fragmentShader:`varying vec2 vUv;
      uniform vec3 uTint; uniform float uAmount; uniform float uTurn; uniform float uAspect;
      float paper(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        vec2 uv=vUv;
        vec2 d=vec2((uv.x-.70)*max(1.,uAspect*.65),(uv.y-.56)*1.25);
        float halo=pow(max(0.,1.-length(d)*1.2),3.);
        float ink=paper(floor(uv*vec2(790.,510.)))-.5;
        float grain=sin(uv.y*1100.)*.002+ink*.006;
        float rule=(1.-smoothstep(0.,.017,abs(uv.x-.38-uTurn*.15+(uv.y-.5)*.02)))*.012;
        vec3 lit=uTint*(.68+halo*.70)+vec3(.24,.19,.095)*halo*.34+vec3(grain+rule);
        gl_FragColor=vec4(max(lit,0.),uAmount);
        #include <colorspace_fragment>
      }`,
  }));
  private handSince=0;
  private dead = false;
  private background = new THREE.Color('#101c18');
  private shade = new THREE.Color();
  private perspective = new THREE.Vector3();
  private points = new THREE.Group();
  private worldArt = new THREE.Group();
  private veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:'#10231c',transparent:true,depthTest:false,depthWrite:false,opacity:0}));
  private ink = new THREE.LineBasicMaterial({color:'#d5bd83',transparent:true,opacity:.30,depthWrite:false});
  private trail = new THREE.LineBasicMaterial({color:'#c4a062',transparent:true,opacity:0,depthWrite:false});
  private indicator = new THREE.Mesh(new THREE.PlaneGeometry(.38,.53),new THREE.MeshBasicMaterial({color:'#eadbbb',transparent:true,depthWrite:false,opacity:0}));
  private pulse = new THREE.Mesh(new THREE.RingGeometry(.22,.24,44),new THREE.MeshBasicMaterial({color:'#d5bd83',transparent:true,opacity:0,depthWrite:false}));
  private part = new THREE.Vector3();
  private tints = ['#17221b','#18231e','#15231f','#20211b','#1c231e','#172820','#10281e','#10231c'].map(x=>new THREE.Color(x));
  constructor(){
    this.scene.add(this.worldArt,this.points,this.camera);
    this.scene.background = this.background;
    for(let i=0;i<8;i++){
      const mat = new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:0});
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat);
      mesh.renderOrder=4+i; mesh.visible=false;
      this.worldArt.add(mesh);
      this.pictures.push({mesh,ratio:1.5,state:'idle'});
      // Fine engraved witness lines remain in the scene at parallax depth.
      const a=this.anchors[i], grid=new THREE.BufferGeometry().setFromPoints([
        V(-6,2,0),V(-6,2.5,0),V(-6,2.5,0),V(-4.8,2.5,0),
        V(6,-2,0),V(6,-2.5,0),V(6,-2.5,0),V(4.8,-2.5,0)
      ]);
      const mark=new THREE.LineSegments(grid,this.ink);
      mark.position.copy(a).add(V(0,0,-9));this.points.add(mark);
    }
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(-2,-.8,-5),V(-1.05,-.8,-5),V(-.8,-1.05,-5),V(.35,-1.05,-5),V(.58,-.82,-5),V(1.8,-.82,-5)]),this.trail);
    this.veil.position.z=-.11;this.veil.renderOrder=-20;this.veil.frustumCulled=false;
    this.hand.renderOrder=23;this.hand.visible=false;
    this.backdrop.renderOrder=-30;this.backdrop.frustumCulled=false;
    this.photoBack.renderOrder=17;this.scrapbook.renderOrder=18;
    this.camera.add(this.backdrop,line,this.indicator,this.pulse,this.veil,this.hand,this.photoBack,this.scrapbook);
    this.indicator.renderOrder=20;this.pulse.renderOrder=21;line.renderOrder=22;
    this.ensure(0);
  }
  private ensure(i:number) {
    const pic=this.pictures[i];
    if(!pic||pic.state!=='idle')return;
    pic.state='loading';
    this.loader.load(asset(CHAPTERS.en[i].art),t=>{
      if(this.dead){t.dispose();return}
      t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=quality.light?1:4;
      pic.ratio=t.image.width/t.image.height;pic.mesh.material.map=t;
      pic.mesh.material.needsUpdate=true;pic.state='ready';
    },undefined,()=>{pic.state='failed'});
  }
  private poseHand(file:string|null,phone:boolean,w:number,h:number,now:number,reduced:boolean,opacity:number){
    if(file!==this.lastHand){this.lastHand=file;this.handSince=now}
    if(file&&!this.handMaps.has(file)&&!this.loadingHands.has(file)){
      this.loadingHands.add(file);
      this.loader.load(asset(file),t=>{
        if(this.dead){t.dispose();return}
        t.colorSpace=THREE.SRGBColorSpace;this.handMaps.set(file,t);
      },undefined,()=>{});
    }
    const map=file?this.handMaps.get(file):undefined;
    this.hand.visible=!!map&&opacity>.01;
    if(!map)return;
    if(this.hand.material.map!==map){this.hand.material.map=map;this.hand.material.needsUpdate=true}
    const t=reduced?1:smooth(now-this.handSince,0,550), dis=(1-t)*.55;
    const size=phone?Math.min(w*.12,h*.10):Math.min(w*.18,h*.21);
    this.hand.scale.set(size,size*map.image.height/map.image.width,1);
    this.hand.position.set(w*(phone?.32:.43)+dis,h*(phone?.05:-.21)-dis*.5,-3.7);
    this.hand.rotation.z=reduced?-.14:-.23+t*.12+(file==='ink-wave.webp'?Math.sin(t*Math.PI*3)*.15:0);
    this.hand.material.opacity=opacity*t;
  }
  private poseScrap(file:string,phone:boolean,w:number,h:number,index:number,inspect:boolean,frac:number){
    const visible=!!file&&!phone&&!quality.light&&(inspect||index===1||index===6);
    if(visible&&!this.scrapMaps.has(file)&&!this.loadingScraps.has(file)){
      this.loadingScraps.add(file);
      this.loader.load(asset(file),t=>{
        if(this.dead){t.dispose();return}
        t.colorSpace=THREE.SRGBColorSpace;this.scrapMaps.set(file,t);
      },undefined,()=>{});
    }
    const art=this.scrapMaps.get(file);
    this.scrapbook.visible=this.photoBack.visible=visible&&!!art;
    if(!visible||!art)return;
    const layer=4.9/7.4;
    const width=Math.min(w*.131,h*.22)*(inspect?1:.78);
    const height=width*art.image.height/art.image.width;
    const x=w*layer*(index===1?.43:.142);
    const y=h*layer*(index===1?.20:-.30);
    const reach=inspect?1:0;
    this.scrapbook.position.set(x,y,-4.9);
    this.scrapbook.scale.set(width,height,1);
    this.scrapbook.rotation.z=index===1?.13:-.18+frac*.2;
    this.scrapbook.material.opacity=inspect?.89:.48;
    if(this.scrapbook.material.map!==art){this.scrapbook.material.map=art;this.scrapbook.material.needsUpdate=true}
    this.photoBack.position.copy(this.scrapbook.position).add(V(.045,-.055,-.045));
    this.photoBack.scale.set(width*.94,height*.91,1);this.photoBack.rotation.z=this.scrapbook.rotation.z-.07;
    this.photoBack.material.opacity=.11+reach*.16;
  }
  ready(i:number){return this.pictures[i]?.state==='ready'}
  frame(value:number,size:Size,viewport:{w:number;h:number},now:number,reduced:boolean,inspect:boolean,parallax:number){
    const p=Math.max(0,Math.min(7.92,value)), i=Math.min(7,Math.floor(p+.5)), f=Math.min(7,Math.floor(p)), n=Math.min(7,f+1);
    this.ensure(i);this.ensure(n);
    if(!quality.light)this.ensure(Math.min(7,i+1));
    const k=smooth(p-f,0,1), travel=positions[f]+(positions[n]-positions[f])*k;
    const phone=size==='phone', land=size==='land', aspect=viewport.w/Math.max(1,viewport.h);
    this.camera.aspect=aspect;this.camera.fov=phone?55:46;this.camera.updateProjectionMatrix();
    this.track.getPoint(travel,this.camera.position);
    const local=p-i;
    this.camera.position.x+=reduced?0:parallax*.12;
    this.camera.position.y+=reduced?0:Math.sin(Math.PI*local)*.15;
    this.camera.position.z+=reduced?0:Math.sin(Math.PI*Math.abs(local))*(i%2?.18:.36);
    this.perspective.copy(this.camera.position);this.perspective.z-=12;
    this.perspective.x+=reduced?0:parallax*.13;
    this.camera.lookAt(this.perspective);
    const reveal=smooth(p,7.12,7.84);
    this.background.copy(this.tints[f]).lerp(this.tints[n],k);
    this.scene.background=reveal>.001?null:this.background;
    this.veil.visible=false;
    const optical=this.backdrop.material.uniforms;
    optical.uAmount.value=1-reveal;
    optical.uTint.value.copy(this.background);
    optical.uTurn.value=reduced?0:p-i;
    optical.uAspect.value=aspect;
    const depth=7.4;
    const h=2*Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2))*depth,w=h*aspect;
    this.pictures.forEach((pic,j)=>{
      const isA=j===f, isB=j===n;
      const blend=f===n?(isA?1:0):isA?1-k:isB?k:0;
      pic.mesh.visible=pic.state==='ready'&&blend>.006&&reveal<.999;
      if(!pic.mesh.visible)return;
      const shot=shots[j];
      const width=Math.min(w*(phone?.94:land?.57:shot.width),h*(phone?.52:land?.82:.83)*pic.ratio);
      const a=this.anchors[j];
      // Keep the printed artwork clear of the copy column at each chapter stop.
      const portal=j===7?smooth(reveal,.04,.84):0;
      this.part.set(w*(phone?0:shot.shift)*(1-portal),h*(phone?.17:shot.height)*(1-portal),-depth);
      pic.mesh.position.copy(a).add(this.part);
      const nudge=inspect&&i===j&&!reduced?.045:0;
      pic.mesh.scale.set(width*(1+nudge+portal*2.1),width/pic.ratio*(1+nudge+portal*2.1),1);
      pic.mesh.rotation.z=phone?0:shot.tilt+(reduced?0:local*.021);
      pic.mesh.rotation.y=phone?0:shot.yaw+(reduced?0:parallax*.045+local*.11);
      pic.mesh.material.color.set(j===7?'#fff6dd':j===6?'#f9ffef':'#fffaf0');
      pic.mesh.material.opacity=blend*(j===7?(1-smooth(reveal,.30,.96)):1-reveal);
    });
    const active = i<7&&reveal<.01;
    const wave = reduced?0:Math.sin(now*.003);
    this.indicator.visible=active&&(i===0||i===1||i===5||i===6);
    this.indicator.position.set(phone?.40:1.42,phone?.35:-.83,-4.55);
    this.indicator.rotation.z=-.18+(reduced?0:local*.3+wave*.025);
    this.indicator.material.color.copy(this.shade.set(i===6?'#f1deb1':'#dbc291'));
    this.indicator.material.opacity=inspect?.68:.12;
    this.trail.opacity=active&&i>=1&&i<=5?(inspect?.66:.18):0;
    this.pulse.visible=active&&(i===0||i===2||i===4||i===6);
    this.pulse.position.set(phone?.42:1.41,phone?.4:-.71,-4.25);
    this.pulse.scale.setScalar(1+(reduced?0:wave*.12)+(inspect?.35:0));
    this.pulse.material.opacity=inspect?.72:.30;
    this.poseScrap(active?shots[i].insert:'',phone,w,h,i,inspect,local);
    const hand=i===0?'ink-grip.webp':i===2&&inspect?'ink-tap.webp':i===5?'ink-release.webp':i===7?'ink-wave.webp':null;
    this.poseHand(hand,phone,w,h,now,reduced,(i===0&&!inspect?.47:.90)*(1-reveal));
    this.points.visible=!phone&&!quality.light&&reveal<.01;
    return {reveal};
  }
  dispose(){
    this.dead=true;
    const materials=new Set<THREE.Material>(), textures=new Set<THREE.Texture>();
    this.scene.traverse(o=>{
      const a=o as THREE.Mesh;a.geometry?.dispose();
      if(a.material)(Array.isArray(a.material)?a.material:[a.material]).forEach(m=>materials.add(m));
    });
    materials.forEach(m=>{const t=(m as THREE.MeshBasicMaterial).map;if(t)textures.add(t);m.dispose()});
    this.handMaps.forEach(t=>textures.add(t));this.scrapMaps.forEach(t=>textures.add(t));textures.forEach(t=>t.dispose());this.scene.clear();
  }
}
