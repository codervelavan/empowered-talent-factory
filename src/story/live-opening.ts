import * as T from 'three';
import { motion } from '../app/motion';
import { quality } from '../app/quality';
import { i18n } from '../app/i18n';
import type { P3 } from '../bridge';

type End = 'text'|'skip'|'path'|'enter';
type Pose = [P3,P3];
const smooth = (n:number,a:number,b:number) => T.MathUtils.smoothstep(n,a,b);
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const words = {
  en: {
    brand:'EMPOWERED CAREERS', skip:'Skip intro', text:'Text view', project:'ILLUSTRATIVE FACTORY BRIEF  /  01',
    title:['The brief just landed.','Which drawing would you trust?','One brief. Two outcomes.'],
    detail:['A manufacturer needs a quote today. Move the brief into the Talent Factory to see how a team takes it on.','AI can draft the estimate. The POD still has to check its source. Select a drawing on the floor.','The business gets a reviewed estimate. The graduate gets a record of what they contributed and who verified it.'],
    begin:'Run the brief', draft:'A · Superseded drawing', current:'B · Current drawing',
    mismatch:'That revision is out of date. The engineer holds the draft. Try the current drawing.',
    confirmed:'Source verified. The POD can now review the estimate and record the contribution.',
    left:'Reviewed estimate', right:'Verified contribution', enter:'Enter the Talent Factory',
    help:'Drag to steer the view', stamp:'SOURCE CHECK', rail:'PROJECT INTAKE', exit:'DELIVERY',
  },
  ta: {
    brand:'EMPOWERED CAREERS', skip:'தொடக்கத்தைத் தவிர்', text:'உரை வடிவம்', project:'விளக்கத்திற்கான தொழிற்சாலைத் திட்டம்  /  01',
    title:['புதிய கோரிக்கை வந்துள்ளது.','எந்த வரைபடத்தை நம்புவீர்கள்?','ஒரு கோரிக்கை. இரண்டு முடிவுகள்.'],
    detail:['இன்றே ஒரு உற்பத்தி நிறுவனத்துக்கு விலைப்புள்ளி தேவை. குழு அதை எப்படிக் கையாள்கிறது எனப் பாருங்கள்.','AI மதிப்பீட்டை வரையலாம். குழு இன்னும் ஆதாரத்தைச் சரிபார்க்க வேண்டும். ஒரு வரைபடத்தைத் தேர்ந்தெடுங்கள்.','நிறுவனத்துக்குச் சரிபார்க்கப்பட்ட மதிப்பீடு கிடைக்கும். பட்டதாரிக்குத் தனது பங்களிப்பும் அதை யார் சரிபார்த்தார் என்பதற்கான பதிவும் கிடைக்கும்.'],
    begin:'கோரிக்கையை அனுப்பு', draft:'A · பழைய வரைபடம்', current:'B · தற்போதைய வரைபடம்',
    mismatch:'இது பழைய பதிப்பு. பொறியாளர் வரைவை நிறுத்துகிறார். தற்போதைய வரைபடத்தைத் தேர்ந்தெடுங்கள்.',
    confirmed:'ஆதாரம் உறுதியானது. குழு மதிப்பீட்டைச் சரிபார்த்துப் பங்களிப்பைப் பதிவு செய்யலாம்.',
    left:'சரிபார்க்கப்பட்ட மதிப்பீடு', right:'உறுதியான பங்களிப்பு', enter:'Talent Factory-க்குள் செல்ல',
    help:'காட்சியைத் திருப்ப இழுக்கவும்', stamp:'ஆதாரச் சரிபார்ப்பு', rail:'கோரிக்கை', exit:'வழங்கல்',
  },
} as const;
const line = (points:T.Vector3[], color:number, alpha=1) =>
  new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:alpha<1,opacity:alpha}));

class IntakeWorld {
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(47,1,.08,90);
  private plates=new T.Group();
  private doorL=new T.Group();
  private doorR=new T.Group();
  private exitL=new T.Group();
  private exitR=new T.Group();
  private intakeLight=new T.MeshBasicMaterial({color:0xe3bb65});
  private signalA=new T.MeshBasicMaterial({color:0xa58c66});
  private signalB=new T.MeshBasicMaterial({color:0x519b71});
  private delivery=new T.MeshBasicMaterial({color:0x406057});
  private sphere=new T.SphereGeometry(.06,10,6);
  private sparks:T.Mesh[]=[];
  private routes:T.CatmullRomCurve3[]=[];
  private brief=new T.Group();
  private primaryDock=new T.Group();
  private dests=[new T.Group(),new T.Group()];
  private center=new T.Vector3();
  private portalWash=new T.MeshBasicMaterial({color:0xbde69e,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
  private localLamp=new T.PointLight(0xffcb79,17,10,2);
  private camTarget=new T.Vector3();
  private path=new T.CatmullRomCurve3([
    v(2.12,2.52,9.55),v(.95,1.84,4.85),v(.05,1.68,1.5),v(-.12,1.85,-1.5),
    v(0,2.05,-4.15),v(.52,2.16,-7.75),v(0,2.26,-10.42),v(0,2.22,-16.7),
  ],false,'centripetal');
  private look=v(0,1.62,-3);
  private marks=[v(0,1.43,2.28),v(-1.62,1.10,-5.0),v(1.62,1.10,-5.0),v(-1.95,1.25,-12.10),v(1.95,1.25,-12.10)];
  private shared=new T.BoxGeometry(1,1,1);
  private standard=(color:number,roughness=.65,metalness=.25)=>new T.MeshStandardMaterial({color,roughness,metalness});
  constructor(){
    const S=this.scene, shell=this.standard(0x263b35), iron=this.standard(0x172c26,.5), trim=this.standard(0x4e655b),
      floor=this.standard(0x2d3e37,.79,.14), concrete=this.standard(0x617569,.84,.05), gold=this.standard(0x937444,.45,.5);
    const glass=new T.MeshBasicMaterial({color:0x6da689, transparent:true,opacity:.22,depthWrite:false});
    const light=new T.MeshBasicMaterial({color:0xb3d3a7}), warm=new T.MeshBasicMaterial({color:0xf5cc77});
    S.background=new T.Color(0x121e1a);S.fog=new T.FogExp2(0x12251e,.055);
    S.add(new T.HemisphereLight(0xc9ead4,0x4e402f,2.1),new T.AmbientLight(0x769784,.35));
    const key=new T.DirectionalLight(0xffd7a2,2.2);key.position.set(-4,7,7);S.add(key);
    const fill=new T.DirectionalLight(0x81d6ad,1.25);fill.position.set(5,5,-9);S.add(fill);
    this.localLamp.position.set(0,2.93,3.2);S.add(this.localLamp);
    const endLamp=new T.PointLight(0x91f4aa,23,9,2);endLamp.position.set(0,2.7,-14.8);S.add(endLamp);
    this.box(S,floor,0,-.19,-5,17,.38,36);
    this.box(S,iron,0,.007,-5,1.78,.018,35);
    this.box(S,shell,-5.75,2.38,-6.5,.56,4.9,35);
    this.box(S,shell,5.75,2.38,-6.5,.56,4.9,35);
    this.box(S,shell,0,4.95,-6.0,12,.22,35);
    this.box(S,iron,0,2.5,-23.5,12,5,.22);
    for(let z=10;z>=-22;z-=1.6){
      S.add(line([v(-5.45,.014,z),v(5.45,.014,z)],0x738b75,.28));
      for(const x of [-.91,.91])this.box(S,gold,x,.025,z,.045,.018,1.06);
    }
    for(let x=-5.25;x<5.3;x+=1.5)S.add(line([v(x,.015,10),v(x,.015,-23)],0x628571,.26));
    for(let z=9;z>=-22;z-=3.25){
      this.box(S,iron,0,4.64,z,11.5,.36,.27);
      for(const x of [-5.31,5.31]){
        this.box(S,trim,x,2.22,z,.35,4.5,.26);
        this.box(S,iron,x,2.9,z-.9,.2,1.25,1.28);
        this.box(S,glass,x*.977,2.9,z-.9,.055,.83,1.03);
        this.box(S,concrete,x*.97,.21,z-.82,.32,.42,1.55);
        this.box(S,light,x*.96,3.69,z-.88,.06,.055,.92);
        this.box(S,iron,x*.95,1.38,z-.91,.052,.035,1.32);
      }
      this.box(S,light,0,4.427,z,3.15,.034,.065);
    }
    for(const x of [-5.0,5.0]){
      this.box(S,trim,x,4,-6,.08,.095,35);
      this.box(S,iron,x,1.02,-6,.125,.075,35);
    }
    this.gate(this.doorL,this.doorR,2.04,3.3,iron,trim,gold,this.intakeLight);
    this.gate(this.exitL,this.exitR,-14.45,3.05,iron,trim,gold,this.delivery);
    this.placard(S,0,3.91,2.424,2.68,.42,'01   /   INTAKE','#ccb785');
    this.placard(S,0,3.98,-14.066,2.44,.42,'03   /   DELIVERY','#a9ceb0');
    this.placard(S,-3.82,2.70,-3.64,1.29,.48,'02   /   REVIEW','#a9ceb0');
    const wash=this.glowTexture();
    this.portalWash.map=wash;
    const seam=new T.Mesh(new T.PlaneGeometry(5,5.6),this.portalWash);seam.position.set(0,2.45,-14.68);S.add(seam);
    const floorGlow=new T.Mesh(new T.PlaneGeometry(6.0,5.7),new T.MeshBasicMaterial({map:wash,color:0xffc574,transparent:true,opacity:.31,blending:T.AdditiveBlending,depthWrite:false}));
    floorGlow.position.set(0,.021,3.05);floorGlow.rotation.x=-Math.PI/2;S.add(floorGlow);
    for(const side of [-1,1]){
      for(let n=0;n<3;n++){
        const x=side*(3.77+n*.44);
        this.box(S,trim,x,1.5,2.01,.06,2.9,.13);
        this.box(S,iron,x,1.49,-14.41,.069,2.9,.15);
      }
      for(let n=0;n<6;n++){
        const d=this.box(S,n%3===0?gold:trim,side*(1.21+n*.15),.031,3.19,.075,.011,.38);
        d.rotation.y=side*.49;
      }
    }
    S.add(this.plates,this.brief,this.primaryDock,...this.dests);
    const paper=this.standard(0xd4bc8a,.82,.0), caseMat=this.standard(0x59492f,.5,.25);
    this.box(this.brief,caseMat,0,0,0,.54,.10,.76);
    this.box(this.brief,paper,0,.065,-.03,.47,.025,.64);
    for(let i=0;i<6;i++)this.box(this.brief,i===0?gold:trim,-.06,.08,-.25+i*.079,.24-(i%3)*.026,.004,.012);
    this.brief.position.set(0,1.02,2.76);
    this.box(this.primaryDock,iron,0,.39,2.28,.77,.78,.68);
    this.box(this.primaryDock,trim,0,.82,2.28,1.12,.12,.9);
    this.box(this.primaryDock,warm,0,.89,2.58,.82,.024,.04);
    for(let i=0;i<2;i++){
      const x=i?1.62:-1.62, m=i?this.signalB:this.signalA;
      this.box(this.plates,iron,x,.47,-5.25,1.35,.94,1.09);
      this.box(this.plates,trim,x,.99,-5.25,1.59,.14,1.27);
      this.box(this.plates,m,x,.93,-4.60,1.23,.026,.026);
      const board=new T.Group();board.position.set(x,1.20,-5.25);board.rotation.x=.22;S.add(board);
      this.box(board,iron,0,0,0,1.06,.065,.74);
      this.box(board,paper,0,.04,0,.97,.032,.66);
      for(let k=0;k<6;k++)this.box(board,trim,-.23,.058,-.21+k*.071,.33+(k%2)*.10,.004,.013);
      this.box(board,m,.27,.058,-.12,.14,.006,.16);
    }
    for(let i=0;i<2;i++){
      const x=i?1.95:-1.95, z=-12.18, g=this.dests[i];
      this.box(g,iron,x,.49,z,1.58,.98,1.20);this.box(g,trim,x,1.04,z,1.87,.13,1.39);
      this.box(g,this.delivery,x,1.08,z+.7,1.60,.027,.032);
      this.box(g,paper,x,1.15,z,.90,.14,.74);this.box(g,trim,x,1.24,z,.71,.04,.54);
      this.routes.push(new T.CatmullRomCurve3([v(0,.09,-5.13),v(0,.09,-6.55),v(x,.09,-7.92),v(x,.09,-11.30),v(x,1.105,z+.23)]));
      const wire=new T.Mesh(new T.TubeGeometry(this.routes[i],44,.024,5,false),this.delivery);
      S.add(wire);
      for(let j=0;j<5;j++){
        const bead=new T.Mesh(this.sphere,i?light:warm);bead.visible=false;S.add(bead);this.sparks.push(bead);
      }
    }
    const dust=new Float32Array(135*3);
    let seed=41;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
    for(let i=0;i<dust.length;i+=3){dust[i]=(rand()-.5)*9;dust[i+1]=.25+rand()*4.2;dust[i+2]=9-rand()*31}
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(dust,3));
    S.add(new T.Points(geom,new T.PointsMaterial({color:0xd7dca6,size:.027,transparent:true,opacity:.41,depthWrite:false})));
    // Repeated shell and corridor details are static. Batch them by material;
    // independently moving doors, documents and guidance stay in their own groups.
    const batches=new Map<T.Material,T.Mesh[]>();
    for(const o of S.children){
      if(!(o instanceof T.Mesh)||o.geometry!==this.shared||Array.isArray(o.material))continue;
      const list=batches.get(o.material)??[];list.push(o);batches.set(o.material,list);
    }
    for(const [mat,list] of batches){
      if(list.length<3)continue;
      const inst=new T.InstancedMesh(this.shared,mat,list.length);
      list.forEach((o,i)=>{o.updateMatrix();inst.setMatrixAt(i,o.matrix);S.remove(o)});
      inst.computeBoundingSphere();S.add(inst);
    }
  }
  private box(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const m=new T.Mesh(this.shared,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
  }
  private glowTexture(){
    const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d')!;
    const r=g.createRadialGradient(64,64,1,64,64,62);r.addColorStop(0,'#ffffffdc');r.addColorStop(.22,'#ffffff6a');r.addColorStop(.58,'#ffffff28');r.addColorStop(1,'#ffffff00');
    g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);
  }
  private placard(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,label:string,color:string){
    const c=document.createElement('canvas');c.width=768;c.height=128;const g=c.getContext('2d')!;
    g.fillStyle='#172821';g.fillRect(0,0,768,128);g.strokeStyle=color;g.lineWidth=3;g.strokeRect(5,5,758,118);
    g.fillStyle=color;g.fillRect(19,24,4,80);g.fillRect(745,24,4,80);
    g.font='bold 49px monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(label,384,65);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}));m.position.set(x,y,z);parent.add(m);
  }
  private gate(l:T.Group,r:T.Group,z:number,span:number,iron:T.Material,trim:T.Material,gold:T.Material,signal:T.Material){
    const S=this.scene;
    for(const x of [-span/2-.27,span/2+.27]){
      this.box(S,iron,x,2.1,z,.54,4.15,.62);
      this.box(S,trim,x,2.12,z+.33,.22,3.74,.055);
      this.box(S,signal,x,2.05,z+.368,.037,2.84,.024);
    }
    this.box(S,trim,0,4.06,z,span+.64,.63,.72);
    this.box(S,signal,0,4.08,z+.37,span*.71,.065,.042);
    for(const [side,g] of [[-1,l],[1,r]] as const){
      g.position.set(0,0,z);S.add(g);
      this.box(g,iron,side*span*.25,1.94,0,span*.50,3.88,.26);
      for(let k=0;k<9;k++)this.box(g,k%3?trim:gold,side*span*.25,.4+k*.39,.15,span*.42,.028,.032);
      this.box(g,trim,side*.065,1.92,.165,.10,3.7,.036);
    }
  }
  frame(p:number,w:number,h:number,now:number,px:number,py:number,reduced:boolean,wrong:boolean){
    const aspect=w/Math.max(1,h);
    this.camera.aspect=aspect;this.camera.fov=aspect<.8?66:47;this.camera.updateProjectionMatrix();
    this.path.getPoint(Math.min(1,p),this.camera.position);
    const lead=Math.min(1,p+.185);this.path.getPoint(lead,this.camTarget);
    this.look.copy(this.camTarget);
    this.look.x*=.30;
    this.look.y=p<.12?1.92:p<.50?1.66:1.81;
    this.look.z=Math.min(this.camera.position.z-3.8,this.look.z);
    if(aspect<.8&&p<.06)this.camera.position.x-=.60;
    if(!reduced){
      this.camera.position.x+=px*.19;this.camera.position.y+=py*.11;
      this.look.x+=px*1.05;this.look.y+=py*.66;
    }
    this.camera.lookAt(this.look);this.camera.updateMatrixWorld();
    const intake=smooth(p,.025,.225), gate=smooth(p,.735,.915), accepted=smooth(p,.51,.63);
    this.portalWash.opacity=gate*.76;this.localLamp.intensity=16+Math.sin(intake*Math.PI)*14;
    this.doorL.position.x=-intake*1.72;this.doorR.position.x=intake*1.72;
    this.exitL.position.x=-gate*1.62;this.exitR.position.x=gate*1.62;
    if(p<.67){
      const dispatch=smooth(p,.10,.421);
      this.brief.visible=p<.451||accepted>0;
      this.brief.position.set(Math.sin(dispatch*Math.PI)*.095,1.02+Math.sin(dispatch*Math.PI)*.52,2.76-dispatch*7.78);
      if(accepted>0)this.brief.position.set(1.62*(1-accepted),1.29+Math.sin(accepted*Math.PI)*.33,-5.25-2.45*accepted);
      this.brief.rotation.y=-(1-intake)*.28+accepted*.4;
      if(!reduced&&p<.004)this.brief.position.y+=Math.sin(now*.0024)*.042;
    }else this.brief.visible=false;
    this.primaryDock.visible=true;
    this.signalA.color.setHex(wrong?0xfb9a6a:0xab9068);
    this.intakeLight.color.setHex(intake>.5?0x9bdaa1:0xe4b965);
    this.signalB.color.setHex(accepted>.01?0xbdf2a1:0x6ec2a5);
    this.delivery.color.setHex(accepted>.01?0x95d89f:0x406057);
    const limited=reduced||quality.light;
    for(let i=0;i<this.sparks.length;i++){
      const a=this.sparks[i];a.visible=!limited&&accepted>.03;
      if(a.visible)this.routes[Math.floor(i/5)].getPoint((now*.00048+(i%5)*.19)%1,a.position);
    }
  }
  project(i:number,w:number,h:number){
    const q=this.center.copy(this.marks[i]).project(this.camera);
    return {x:(q.x*.5+.5)*w,y:(.5-q.y*.5)*h};
  }
  dispose(){
    const geoms=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();
    this.scene.traverse(o=>{
      if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points){
        geoms.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);
      }
    });
    const textures=new Set<T.Texture>();
    geoms.forEach(g=>g.dispose());mats.forEach(m=>{if('map' in m&&m.map instanceof T.Texture)textures.add(m.map);m.dispose()});
    textures.forEach(t=>t.dispose());
  }
}
const getCopy=()=>words[i18n.lang==='ta'?'ta':'en'];
function node<K extends keyof HTMLElementTagNameMap>(tag:K,cls:string,container:HTMLElement){
  const n=document.createElement(tag);n.className=cls;container.append(n);return n;
}
function button(parent:HTMLElement,cls:string,act:()=>void){
  const b=node('button',cls,parent);b.type='button';b.onclick=act;return b;
}
export class LiveOpening {
  private root=node('section','intake',document.body);
  private upper=node('header','in-upper',this.root);
  private brand=node('div','in-brand',this.upper);
  private nav=node('nav','in-menu',this.upper);
  private text=button(this.nav,'in-minor',()=>this.finish('text'));
  private skip=button(this.nav,'in-minor',()=>this.finish('skip'));
  private view=node('div','in-view',this.root);
  private hud=node('article','in-copy',this.root);
  private label=node('p','in-label',this.hud);
  private title=node('h2','in-title',this.hud);
  private desc=node('p','in-desc',this.hud);
  private status=node('p','in-status',this.hud);
  private controls=node('div','in-actions',this.root);
  private begin=button(this.controls,'in-spot',()=>this.move(1));
  private a=button(this.controls,'in-spot',()=>this.check(false));
  private b=button(this.controls,'in-spot',()=>this.check(true));
  private left=node('span','in-outcome',this.controls);
  private right=node('span','in-outcome',this.controls);
  private enter=button(this.controls,'in-enter',()=>this.move(3));
  private foot=node('div','in-foot',this.root);
  private track=node('div','in-track',this.foot);
  private hint=node('span','in-hint',this.foot);
  private stage:IntakeWorld|null=null;
  private done:((result:End)=>void)|null=null;
  private inert=new Map<HTMLElement,boolean>();
  private previous:HTMLElement|null=null;
  private phase=0;
  private target=0;
  private p=0;
  private from=0;
  private to=0;
  private startAt=0;
  private duration=0;
  private settled=true;
  private wrong=false;
  private px=0;private py=0;private dx=0;private dy=0;
  private drag:{id:number;x:number;y:number;px:number;py:number}|null=null;
  private stops=[0,.478,.71,1];
  constructor(private lobby:()=>{cam:Pose;guide:P3}){
    this.root.id='opening';this.root.hidden=true;this.root.tabIndex=-1;
    this.root.setAttribute('aria-labelledby','intake-title');this.title.id='intake-title';this.title.tabIndex=-1;
    this.status.setAttribute('role','status');this.view.setAttribute('aria-hidden','true');
    const img=document.querySelector('#hdrLogo img');if(img)this.brand.append(img.cloneNode(true));else this.brand.textContent='EmpowerED Careers';
    this.root.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();this.finish('skip');return}
      if(motion.reduced||e.target!==this.root)return;
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();
        this.dx=T.MathUtils.clamp(this.dx+(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)*.35,-1,1);
        this.dy=T.MathUtils.clamp(this.dy+(e.key==='ArrowDown'?-1:e.key==='ArrowUp'?1:0)*.35,-1,1);
      }
    };
    this.view.onpointerdown=e=>{
      if(motion.reduced||e.button!==0)return;
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:this.dx,py:this.dy};this.view.setPointerCapture(e.pointerId);
    };
    this.view.onpointermove=e=>{
      if(motion.reduced)return;
      if(this.drag?.id===e.pointerId){
        this.dx=T.MathUtils.clamp(this.drag.px+(this.drag.x-e.clientX)/135,-1,1);
        this.dy=T.MathUtils.clamp(this.drag.py+(e.clientY-this.drag.y)/110,-1,1);
      }else if(e.pointerType==='mouse'){
        this.dx=(e.clientX/innerWidth-.5)*.53;this.dy=(.5-e.clientY/innerHeight)*.33;
      }
    };
    this.view.onpointerup=this.view.onpointercancel=()=>{this.drag=null};
    i18n.on(()=>{if(this.active)this.paint()});
  }
  get active(){return !!this.done}
  start(cb:(result:End)=>void){
    this.finish('path',false);
    this.stage=new IntakeWorld();this.done=cb;
    this.phase=this.target=this.p=this.px=this.py=this.dx=this.dy=0;this.drag=null;
    this.settled=true;this.wrong=false;this.status.textContent='';
    this.previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
    this.root.hidden=false;document.documentElement.classList.add('opening');
    for(const e of document.body.children){
      if(!(e instanceof HTMLElement)||e===this.root||['top','c'].includes(e.id))continue;
      this.inert.set(e,e.inert);e.inert=true;
    }
    this.paint();this.root.focus({preventScroll:true});
  }
  private check(ok:boolean){
    if(this.phase!==1||!this.settled)return;
    this.wrong=!ok;
    this.status.textContent=ok?getCopy().confirmed:getCopy().mismatch;
    this.root.dataset.wrong=String(this.wrong);
    if(ok)this.move(2);
  }
  private move(phase:number){
    if(!this.settled||this.phase+1!==phase)return;
    this.target=phase;this.from=this.p;this.to=this.stops[phase];this.startAt=performance.now();
    this.duration=[0,2450,1550,2250][phase];this.settled=false;this.dx=this.dy=0;
    this.paint();this.root.focus({preventScroll:true});
  }
  private paint(){
    const c=getCopy(), i=Math.min(this.phase,2);
    this.root.dataset.phase=String(this.phase);this.root.dataset.moving=String(!this.settled);this.root.dataset.wrong=String(this.wrong);
    this.text.textContent=c.text;this.skip.textContent=c.skip;
    this.label.textContent='0'+(i+1)+' / '+[c.rail,c.stamp,c.exit][i]+'  •  '+c.project;
    this.title.textContent=c.title[i];this.desc.textContent=c.detail[i];this.hint.textContent=motion.reduced?'':c.help;
    this.begin.textContent=c.begin;this.a.textContent=c.draft;this.b.textContent=c.current;
    this.left.textContent=c.left;this.right.textContent=c.right;this.enter.textContent=c.enter;
    this.status.hidden=i!==1||!this.status.textContent;
    this.begin.hidden=i!==0||!this.settled;this.a.hidden=this.b.hidden=i!==1||!this.settled;
    this.left.hidden=this.right.hidden=this.enter.hidden=i!==2||!this.settled;
  }
  private position(node:HTMLElement,i:number,w:number,h:number){
    if(node.hidden)return;
    const p=this.stage!.project(i,w,h);
    const narrow=w<=660, choice=i===1||i===2, proof=i===3||i===4;
    const x=narrow&&(choice||proof)?w*(i%2===1?.26:.74):T.MathUtils.clamp(p.x,90,w-90);
    const y=T.MathUtils.clamp(p.y,h*.29,h*.67);
    node.style.setProperty('--x',x.toFixed(1)+'px');node.style.setProperty('--y',y.toFixed(1)+'px');
  }
  frame(now:number,w:number,h:number){
    const reduced=motion.reduced;
    if(!this.settled){
      const t=reduced?1:T.MathUtils.clamp((now-this.startAt)/this.duration,0,1);
      this.p=T.MathUtils.lerp(this.from,this.to,t*t*(3-2*t));
      if(t>=1){this.phase=this.target;this.settled=true;this.paint();if(this.phase<3)this.title.focus({preventScroll:true})}
    }
    this.px=reduced?0:T.MathUtils.lerp(this.px,this.dx,.09);
    this.py=reduced?0:T.MathUtils.lerp(this.py,this.dy,.09);
    const stage=this.stage!;
    stage.frame(this.p,w,h,now,this.px,this.py,reduced,this.wrong);
    [this.begin,this.a,this.b,this.left,this.right].forEach((n,i)=>this.position(n,i,w,h));
    this.track.style.setProperty('--progress',String(this.p));
    // The aperture colour matches the brief dissolve into the existing lobby.
    const e=reduced?0:smooth(this.p,.942,.996);
    this.root.style.setProperty('--aperture',String(e));
    const lobby=this.lobby();
    return {stage,overlay:false,pos:lobby.cam[0],look:lobby.cam[1],guide:lobby.guide,walking:false,wave:0,guideVisible:false,youVisible:false,done:this.phase===3};
  }
  finish(result:End,notify=true){
    if(!this.done)return;
    const cb=this.done;this.done=null;this.stage?.dispose();this.stage=null;this.root.hidden=true;
    document.documentElement.classList.remove('opening');this.inert.forEach((b,e)=>{e.inert=b});this.inert.clear();
    this.previous?.focus({preventScroll:true});if(notify)cb(result);
    if(result==='enter'&&notify&&!motion.reduced){
      const cover=node('div','in-lobby-transition',document.body);cover.setAttribute('aria-hidden','true');
      cover.addEventListener('animationend',()=>cover.remove(),{once:true});setTimeout(()=>cover.remove(),850);
    }
  }
}
