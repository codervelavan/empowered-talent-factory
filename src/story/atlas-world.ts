import * as T from 'three';
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const palette={coal:0x132420,rock:0x233e34,mint:0x91cbb1,copper:0xc48a5b,gold:0xf3c476,glass:0x426e62};
const shape=new T.BoxGeometry(1,1,1);
const basic=(color:number)=>new T.MeshBasicMaterial({color});
const material=(color:number,metalness=.34)=>new T.MeshStandardMaterial({color,roughness:.66,metalness});
const positions=[v(-13,.15,3),v(-5,.15,-8),v(7,.15,7),v(16,.15,-8)];
const landmarks=['SIGNAL','EVIDENCE','ASSEMBLY','DEPLOY'];
const hex=(x:number,z:number,r:number)=>Array.from({length:7},(_,i)=>v(x+Math.cos(i*Math.PI/3)*r,0,z+Math.sin(i*Math.PI/3)*r));
function rng(seed:number){return ()=>{seed=(seed*16807)%2147483647;return seed/2147483647}}
export class AtlasWorld {
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(39,1,.23,235);
  private plates:T.Group[]=[];
  private lamps:T.MeshBasicMaterial[]=[];
  private cableMaterials:T.MeshBasicMaterial[]=[];
  private cables:T.CatmullRomCurve3[]=[];
  private traces:T.Mesh<T.SphereGeometry,T.MeshBasicMaterial>[][]=[];
  private fleet:T.Mesh[]=[];
  private terrain=new T.Group();
  private focus=new T.Vector3();
  private look=new T.Vector3();
  private marker=new T.Vector3();
  private origin=new T.Vector3();
  private movement=new T.Vector3();
  private halo:T.Sprite[]=[];
  private scan:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>[]=[];
  private glowMap:T.CanvasTexture;
  constructor(){
    const S=this.scene;
    S.background=new T.Color(0x112728);S.fog=new T.FogExp2(0x112728,.009);
    const tex=document.createElement('canvas');tex.width=tex.height=96;const ctx=tex.getContext('2d')!;
    const grad=ctx.createRadialGradient(48,48,0,48,48,48);
    grad.addColorStop(0,'#ffffffc7');grad.addColorStop(.29,'#ffffff57');grad.addColorStop(.65,'#ffffff14');grad.addColorStop(1,'#ffffff00');
    ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);this.glowMap=new T.CanvasTexture(tex);
    S.add(new T.HemisphereLight(0xc3f7f0,0x706040,2.85));
    const key=new T.DirectionalLight(0xffd4a4,3.25);key.position.set(-27,25,13);S.add(key);
    const edge=new T.DirectionalLight(0x82e6cd,1.72);edge.position.set(16,19,-17);S.add(edge);
    S.add(this.terrain);
    const ground=new T.Mesh(new T.PlaneGeometry(320,320),material(0x263e36,.42));
    ground.rotation.x=-Math.PI/2;ground.position.y=-2.75;S.add(ground);
    const rand=rng(3194);
    const contour=new T.LineBasicMaterial({color:0x72bba1,transparent:true,opacity:.34,depthWrite:false});
    const terrainLine:number[]=[];
    // Lines bend around the four districts. They live in the scene, not in a raster backdrop.
    for(let j=-20;j<=20;j++){
      let prev:T.Vector3|null=null;
      for(let k=-50;k<=50;k++){
        const x=k*1.24,z=j*1.45+Math.sin(x*.13+j*.28)*1.35+Math.sin(x*.05-j*.18)*2.8;
        const p=v(x,-2.71+.011*Math.sin(x+z),z);
        if(prev)terrainLine.push(...prev.toArray(),...p.toArray());prev=p;
      }
    }
    const lines=new T.BufferGeometry();lines.setAttribute('position',new T.Float32BufferAttribute(terrainLine,3));
    this.terrain.add(new T.LineSegments(lines,contour));
    const grid=[material(0x3b5f51),material(0x447060),material(0x2d5045)];
    const stairs=new T.CylinderGeometry(.93,1.18,1.0,6,1,false,Math.PI/6);
    for(let i=0;i<430;i++){
      const x=(rand()-.5)*126,z=(rand()-.52)*91;
      if(positions.some(p=>p.distanceTo(v(x,.15,z))<7.2))continue;
      const tall=Math.pow(rand(),4)*(Math.abs(z)>19?5:2)+.1;
      const m=new T.Mesh(stairs,grid[i%3]);const width=.55+rand()*1.6;
      m.scale.set(width,tall,width);m.position.set(x,-2.62+tall*.22,z);this.terrain.add(m);
    }
    const rail=material(0x527466), tower=material(0x293e36), dark=material(0x122822), nickel=material(0x5d8070), glass=material(0x3c7c72,.62);
    const lit=basic(0xd4c28d), led=basic(0x81c0ae);
    positions.forEach((p,i)=>{
      const g=new T.Group();g.position.copy(p);S.add(g);this.plates.push(g);
      for(let j=0;j<4;j++){
        const m=new T.Mesh(new T.CylinderGeometry(5.22-j*.24,5.50-j*.235,.44,6),grid[j%3]);
        m.position.y=-1.89+j*.42;g.add(m);
      }
      const outline=hex(0,0,4.52);outline.forEach(x=>x.y=-.30);
      g.add(new T.Line(new T.BufferGeometry().setFromPoints(outline),new T.LineBasicMaterial({color:palette.mint,transparent:true,opacity:.6})));
      const orb=basic(0x619381);this.lamps.push(orb);
      const halo=new T.Sprite(new T.SpriteMaterial({map:this.glowMap,color:0xe6b66f,depthWrite:false,blending:T.AdditiveBlending,transparent:true,opacity:.3}));
      halo.position.set(0,i===0?3.35:1.85,0);halo.scale.set(7,7,1);g.add(halo);this.halo.push(halo);
      const sweep=new T.Mesh(new T.RingGeometry(.91,1,80),new T.MeshBasicMaterial({color:0xf3c87c,side:T.DoubleSide,depthWrite:false,transparent:true,opacity:.25,blending:T.AdditiveBlending}));
      sweep.rotation.x=-Math.PI/2;sweep.position.y=-.24;g.add(sweep);this.scan.push(sweep);
      for(let r=0;r<3;r++){
        const rim=hex(0,0,4.73+r*.24);for(const point of rim)point.y=-.69-r*.38;
        g.add(new T.Line(new T.BufferGeometry().setFromPoints(rim),new T.LineBasicMaterial({color:r===0?0x95c1a4:0x587c6d,transparent:true,opacity:r===0?.78:.51})));
      }
      const cradle=new T.Mesh(new T.CylinderGeometry(1.2,1.58,.54,8),rail);cradle.position.y=-.05;g.add(cradle);
      const cap=new T.Mesh(new T.CylinderGeometry(.84,1.12,.27,6),dark);cap.position.y=.32;g.add(cap);
      this.sign(g,landmarks[i],0,.53,2.42);
      for(let j=0;j<13;j++){
        const a=j/13*2*Math.PI+.13+i*.4, r=2.37+rand()*1.38;
        const x=Math.cos(a)*r,z=Math.sin(a)*r, h=.5+rand()*(i===1?4.05:2.42), width=.38+rand()*.43;
        this.box(g,j%4===0?glass:tower,x,h*.5-.16,z,width,h,width);
        this.box(g,nickel,x,h-.12,z,width+.08,.10,width+.08);
        this.box(g,j%3===0?lit:led,x,h*.72,z+width*.502,width*.64,.11,.022);
        for(let k=0;k<(j%4===0?5:2);k++){
          this.box(g,k%3===0?lit:led,x+width*.505,h*(.26+k*.12),z,.011,.046,width*.50);
        }
        if(j%3===0)for(let f=0;f<5;f++)this.box(g,rail,x,h*.3+f*h*.095,z+width*.504,width*.78,.022,.015);
        if(j%5===0)this.box(g,orb,x,h+.12,z,.045,.50,.045);
      }
      if(i===0){
        const pillar=new T.Mesh(new T.CylinderGeometry(.51,.69,2.8,6),rail);pillar.position.y=1.65;g.add(pillar);
        for(let j=0;j<3;j++){
          const rim=new T.Mesh(new T.TorusGeometry(.57+j*.22,.025,5,40),orb);rim.rotation.x=Math.PI/2;rim.position.y=3.16+j*.27;g.add(rim);
        }
        const mote=new T.Mesh(new T.IcosahedronGeometry(.32,0),orb);mote.position.y=3.47;g.add(mote);
      } else if(i===1){
        for(let j=0;j<4;j++){
          this.box(g,glass,0,.75+j*.48,0,1.64-j*.16,.30,1.36-j*.13);
          this.box(g,orb,0,.72+j*.48,.69-j*.065,1.55-j*.16,.035,.022);
        }
      } else if(i===2){
        for(let j=0;j<3;j++){
          const theta=j*2*Math.PI/3;
          const arm=new T.Group();arm.rotation.y=theta;g.add(arm);
          this.box(arm,rail,0,1.44,1.52,.37,2.66,.31);this.box(arm,glass,0,2.66,.78,.43,.35,1.61);
          this.box(arm,orb,0,2.46,.51,.16,.075,1.04);
        }
        const core=new T.Mesh(new T.OctahedronGeometry(.68),orb);core.position.y=1.35;g.add(core);
      }else {
        for(const x of [-1,1])this.box(g,rail,x,1.34,0,.32,2.73,.55);
        this.box(g,nickel,0,2.58,0,2.25,.33,.58);
        this.box(g,orb,0,2.36,.30,1.65,.08,.073);
        const rim=new T.Mesh(new T.TorusGeometry(.65,.029,6,44),orb);rim.position.y=1.53;g.add(rim);
      }
    });
    const bridge=material(0x38534a);
    const beam=new T.SphereGeometry(.095,8,6);
    const pathList=[ [0,1], [1,2], [1,2], [2,3], [2,3] ] as const;
    pathList.forEach(([a,b],index)=>{
      const A=positions[a],B=positions[b];
      const dir=B.clone().sub(A).normalize(), perp=v(-dir.z,0,dir.x);
      const s=index===2||index===4?-.9:.9;
      const path=new T.CatmullRomCurve3([
        A.clone().addScaledVector(dir,1.14).setY(.28),
        A.clone().lerp(B,.31).addScaledVector(perp,s*2.4).setY(.10),
        A.clone().lerp(B,.69).addScaledVector(perp,s*2.4).setY(.10),
        B.clone().addScaledVector(dir,-1.14).setY(.24)
      ]);
      this.cables.push(path);
      const cable=basic(0x335c50);this.cableMaterials.push(cable);
      const pathBase=new T.Mesh(new T.TubeGeometry(path,40,.18,4,false),bridge);pathBase.position.y=-.15;S.add(pathBase);
      const pulse=new T.Mesh(new T.TubeGeometry(path,40,.039,6,false),cable);S.add(pulse);
      this.traces[index]=Array.from({length:7},()=>{const pt=new T.Mesh(beam,basic(palette.gold));pt.visible=false;S.add(pt);return pt});
      for(let i=1;i<=4;i++){const q=path.getPoint(i/5);this.box(S,bridge,q.x,-1.21,q.z,.16,2.48,.16)}
    });
    const p=new Float32Array(300*3);
    for(let i=0;i<p.length;i+=3){p[i]=(rand()-.5)*116;p[i+1]=-1+rand()*24;p[i+2]=(rand()-.5)*94}
    const dust=new T.BufferGeometry();dust.setAttribute('position',new T.BufferAttribute(p,3));
    S.add(new T.Points(dust,new T.PointsMaterial({size:.09,color:0xf1dbac,opacity:.44,transparent:true,depthWrite:false})));
    for(let i=0;i<3;i++){
      const m=new T.Mesh(new T.BoxGeometry(.64,.22,.32),basic(i===0?palette.gold:palette.mint));this.fleet.push(m);S.add(m);
    }
    this.batch(this.terrain);this.batch(S);this.plates.forEach(q=>this.batch(q,shape));
  }
  private box(g:T.Object3D,m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number){
    const o=new T.Mesh(shape,m);o.position.set(x,y,z);o.scale.set(a,b,c);g.add(o);
  }
  private sign(g:T.Group,name:string,x:number,y:number,z:number){
    const c=document.createElement('canvas');c.width=768;c.height=196;
    const p=c.getContext('2d')!;p.fillStyle='#223630';p.fillRect(0,0,768,196);p.strokeStyle='#89ad96';p.lineWidth=3;p.strokeRect(8,8,752,180);
    p.fillStyle='#edc688';p.font='bold 91px monospace';p.textAlign='center';p.textBaseline='middle';p.fillText(name,384,100);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    const o=new T.Mesh(new T.PlaneGeometry(2.35,.60),new T.MeshBasicMaterial({map:t}));o.position.set(x,y,z);g.add(o);
  }
  private batch(g:T.Object3D,only?:T.BufferGeometry){
    const groups=new Map<T.BufferGeometry,Map<T.Material,T.Mesh[]>>();
    for(const o of g.children){
      if(!(o instanceof T.Mesh)||Array.isArray(o.material)||(only&&o.geometry!==only)||this.fleet.includes(o))continue;
      const by=groups.get(o.geometry)??new Map<T.Material,T.Mesh[]>();groups.set(o.geometry,by);
      const list=by.get(o.material)??[];list.push(o);by.set(o.material,list);
    }
    for(const [geo,by] of groups)for(const [m,list] of by){
      if(list.length<4)continue;
      const batch=new T.InstancedMesh(geo,m,list.length);
      list.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);g.remove(o)});batch.computeBoundingSphere();g.add(batch);
    }
  }
  frame(stage:number,prior:number,t:number,input:{angle:number;tilt:number;zoom:number},w:number,h:number,now:number,progress:{demand:number;proof:number;plan:number;done:boolean},reduced:boolean){
    const {angle,tilt,zoom}=input;
    const narrow=w/h<1.03;
    const p=Math.min(1,t), drift=!reduced?Math.sin(p*Math.PI)*6.4:0;
    const view=[v(0,.1,0),positions[1],positions[2],positions[3]];
    this.focus.copy(view[prior]).lerp(view[stage],p);
    this.camera.aspect=w/Math.max(1,h);this.camera.fov=narrow?49:39;this.camera.updateProjectionMatrix();
    const radius=(prior===0?56:33)+((stage===0?56:33)-(prior===0?56:33))*p;
    const spin=angle+(.14+prior*.19)+((.14+stage*.19)-(.14+prior*.19))*p;
    this.origin.copy(this.focus);
    if(!narrow){this.origin.addScaledVector(v(Math.cos(spin),0,-Math.sin(spin)),-radius*(stage===0?.17:.24)/zoom)}
    this.camera.position.copy(this.origin).add(v(Math.sin(spin)*radius/zoom,(narrow?.78:.54)*radius/zoom+tilt*7+drift,Math.cos(spin)*radius/zoom));
    this.look.copy(this.origin);
    if(narrow)this.look.addScaledVector(v(Math.sin(spin),0,Math.cos(spin)),radius*.13);
    this.camera.lookAt(this.look);this.camera.updateMatrixWorld();
    const active=[progress.demand>=0,progress.proof>=0&&progress.plan!==1,progress.proof>=0&&progress.plan===1,progress.done&&progress.plan===0,progress.done&&progress.plan===1];
    this.lamps.forEach((m,i)=>{
      m.color.setHex(i===stage?palette.gold:i<stage?0xa7e4bc:0x76c3ab);
      const h=this.halo[i];h.material.color.setHex(i===stage?0xeebb65:0x8ee6c5);h.material.opacity=i===stage?.51:.19;
      const s=this.scan[i],y=reduced?.58:(now*.00042+i*.19)%1;
      s.visible=i===stage||(stage===3&&i<stage);s.material.opacity=(1-y)*(i===stage?.48:.15);
      s.scale.setScalar(1.55+y*3.35);
    });
    this.cableMaterials.forEach((m,i)=>{
      const warm=i===0||i===1||i===3;m.color.setHex(active[i]?(warm?0xf0bb72:0x9febc0):0x638d79);
      this.traces[i].forEach((dot,j)=>{
        dot.visible=active[i]&&!reduced;
        if(dot.visible)this.cables[i].getPoint((now*.00034+j/7)%1,dot.position);
      });
    });
    const route=progress.plan===1?4:3;
    this.fleet.forEach((m,i)=>{
      m.visible=progress.done;
      if(m.visible){
        const t2=reduced?1:((now*.00021 + i*.11)%1);
        const c=this.cables[route];c.getPoint(t2,m.position);m.position.y+=.21+i*.18;
        c.getTangent(t2,this.movement);m.rotation.y=-Math.atan2(this.movement.z,this.movement.x);
      }
    });
  }
  project(index:number,w:number,h:number){
    this.marker.copy(positions[index]);this.marker.y=3.6;this.marker.project(this.camera);
    return {x:(.5+this.marker.x*.5)*w,y:(.5-this.marker.y*.5)*h};
  }
  dispose(){
    const geometry=new Set<T.BufferGeometry>(),mats=new Set<T.Material>(),textures=new Set<T.Texture>();
    this.scene.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points){
      if(o.geometry!==shape)geometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);
      if(o instanceof T.InstancedMesh)o.dispose();
    }else if(o instanceof T.Sprite)mats.add(o.material)});
    geometry.forEach(q=>q.dispose());mats.forEach(m=>{if('map' in m&&m.map instanceof T.Texture)textures.add(m.map);m.dispose()});textures.forEach(q=>q.dispose());
  }
}
