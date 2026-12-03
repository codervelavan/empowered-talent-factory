import { atlas } from './atlas-copy';
import { AtlasWorld } from './atlas-world';
import { i18n } from '../app/i18n';
import { motion } from '../app/motion';
import { quality } from '../app/quality';

type End='text'|'skip'|'path'|'workforce'|'pod';
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const labels=()=>atlas[i18n.lang==='ta'?'ta':'en'];
const tag=<K extends keyof HTMLElementTagNameMap>(name:K,cls:string,p:HTMLElement)=>{
  const e=document.createElement(name);e.className=cls;p.append(e);return e;
};
function btn(name:string,p:HTMLElement,fn:()=>void){
  const e=tag('button',name,p);e.type='button';e.onclick=fn;return e;
}

export class AtlasOpening {
  private root=tag('section','atlas',document.body);
  private view=tag('div','at-view',this.root);
  private hud=tag('header','at-header',this.root);
  private logo=tag('div','at-brand',this.hud);
  private atName=tag('span','at-wordmark',this.hud);
  private tools=tag('div','at-tools',this.hud);
  private text=btn('at-util',this.tools,()=>this.finish('text'));
  private skip=btn('at-util',this.tools,()=>this.finish('skip'));
  private area=tag('article','at-copy',this.root);
  private label=tag('p','at-kicker',this.area);
  private head=tag('h1','at-title',this.area);
  private desc=tag('p','at-desc',this.area);
  private work=tag('section','at-work',this.area);
  private notice=tag('p','at-notice',this.area);
  private pins=[0,1,2,3].map(i=>btn('at-pin',this.root,()=>this.move(i)));
  private footer=tag('div','at-footer',this.root);
  private steps=tag('nav','at-steps',this.footer);
  private stepsBtn=[0,1,2,3].map(i=>btn('at-step',this.steps,()=>this.move(i)));
  private hint=tag('span','at-hint',this.footer);
  private zoom=tag('div','at-zoom',this.footer);
  private out=btn('at-util',this.zoom,()=>this.zoomBy(-.15));
  private inc=btn('at-util',this.zoom,()=>this.zoomBy(.15));
  private live=tag('p','at-sr',this.root);
  private stage:AtlasWorld|null=null;
  private callback:((r:End)=>void)|null=null;
  private saved=new Map<HTMLElement,boolean>();
  private previousFocus:HTMLElement|null=null;
  private step=0;
  private prior=0;
  private began=0;
  private available=0;
  private demand=-1;
  private proof=-1;
  private plan=-1;
  private done=false;
  private want={angle:0,tilt:0,zoom:1};
  private shown={angle:0,tilt:0,zoom:1};
  private drag:{id:number;x:number;y:number;angle:number;tilt:number}|null=null;
  constructor(){
    this.root.id='opening';this.root.tabIndex=-1;this.root.hidden=true;this.head.tabIndex=-1;this.head.id='at-title';this.root.setAttribute('aria-labelledby','at-title');
    const img=document.querySelector('#hdrLogo img');if(img)this.logo.append(img.cloneNode(true));else this.logo.textContent='EmpowerED Careers';
    this.atName.textContent='THE TALENT ATLAS';this.out.textContent='−';this.inc.textContent='+';this.live.setAttribute('role','status');
    this.view.setAttribute('aria-hidden','true');
    this.view.onpointerdown=e=>{
      if(e.button!==0||motion.reduced)return;
      this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,angle:this.want.angle,tilt:this.want.tilt};this.view.setPointerCapture(e.pointerId);
    };
    this.view.onpointermove=e=>{
      if(!this.drag||this.drag.id!==e.pointerId)return;
      this.want.angle=clamp(this.drag.angle-(e.clientX-this.drag.x)*.007,-.95,.95);
      this.want.tilt=clamp(this.drag.tilt+(e.clientY-this.drag.y)*.008,-.75,.95);
    };
    this.view.onpointerup=this.view.onpointercancel=()=>{this.drag=null};
    this.view.addEventListener('wheel',e=>{if(motion.reduced)return;e.preventDefault();this.zoomBy(-Math.sign(e.deltaY)*.082)},{passive:false});
    this.root.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();this.finish('skip');return}
      if(e.target!==this.root&&!this.view.contains(e.target as Node))return;
      if(e.key==='+'||e.key==='=')this.zoomBy(.15);
      if(e.key==='-')this.zoomBy(-.15);
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();this.want.angle=clamp(this.want.angle+(e.key==='ArrowLeft'?-.16:.16),-.95,.95)}
    });
    i18n.on(()=>{if(this.active)this.paint()});
  }
  get active(){return !!this.callback}
  start(cb:(r:End)=>void){
    this.finish('path',false);this.stage=new AtlasWorld();this.callback=cb;
    this.demand=this.proof=this.plan=-1;this.step=this.prior=this.available=0;this.began=0;this.done=false;this.resetView();
    this.previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    this.root.hidden=false;document.documentElement.classList.add('opening');
    for(const n of document.body.children){
      if(!(n instanceof HTMLElement)||n===this.root||['top','c'].includes(n.id))continue;
      this.saved.set(n,n.inert);n.inert=true;
    }
    this.paint();this.root.focus({preventScroll:true});
  }
  private zoomBy(d:number){this.want.zoom=clamp(this.want.zoom+d,.72,1.8)}
  private resetView(){this.drag=null;this.want={angle:0,tilt:0,zoom:1};this.shown={...this.want}}
  private move(i:number,unlock=false){
    if(i<0||i>3||i===this.step||(!unlock&&i>this.available))return;
    this.available=Math.max(this.available,i);this.prior=this.step;this.step=i;this.began=performance.now();
    this.want={angle:0,tilt:0,zoom:1};this.paint();
    this.head.focus({preventScroll:true});this.area.scrollTop=0;
  }
  private action(text:string,fn:()=>void,cls='at-action',label?:string,parent:HTMLElement=this.work){
    const b=btn(cls,parent,fn);
    if(label){tag('span','at-action-name',b).textContent=text;tag('span','at-action-note',b).textContent=label}else b.textContent=text;
    return b;
  }
  private pickDemand(i:number){
    if(this.demand!==i){this.proof=-1;this.plan=-1;this.done=false;this.available=0}
    this.demand=i;this.move(1,true);
  }
  private inspect(i:number){
    if(this.proof!==i){this.plan=-1;this.done=false;this.available=1}
    this.proof=i;
    this.paint();
    this.work.querySelectorAll<HTMLButtonElement>('.at-option')[i]?.focus({preventScroll:true});
  }
  private setPlan(i:number){
    this.plan=i;this.done=true;this.move(3,true);
  }
  private paint(){
    const c=labels();
    this.root.dataset.stage=String(this.step);this.text.textContent=c.text;this.skip.textContent=c.skip;
    this.label.textContent=c.kicker[this.step];this.head.textContent=c.heads[this.step];this.desc.textContent=c.body[this.step];this.notice.textContent=c.example;
    this.hint.textContent=motion.reduced?'':c.orbit;this.out.setAttribute('aria-label',i18n.lang==='ta'?'சிறிதாக்கு':'Zoom out');this.inc.setAttribute('aria-label',i18n.lang==='ta'?'பெரிதாக்கு':'Zoom in');
    this.steps.setAttribute('aria-label',i18n.lang==='ta'?'பயணத்தின் படிகள்':'Journey stages');
    const fact=c.facts[Math.max(0,this.demand)];
    this.stepsBtn.forEach((n,i)=>{
      n.textContent=c.names[i];n.disabled=i>this.available;
      if(i===this.step)n.setAttribute('aria-current','step');else n.removeAttribute('aria-current');
      const pin=this.pins[i];pin.textContent=c.names[i];pin.disabled=i===this.step||i>this.available;pin.tabIndex=-1;pin.setAttribute('aria-hidden','true');
      pin.dataset.state=i===this.step?'here':i<=this.available?'done':'later';
    });
    this.work.replaceChildren();
    if(this.step===0){
      this.work.setAttribute('aria-label',c.choose);
      c.cases.forEach((v,i)=>this.action(v,()=>this.pickDemand(i),'at-action at-choice'));
    }else if(this.step===1){
      this.work.setAttribute('aria-label',c.compare);
      tag('p','at-meta',this.work).textContent=fact.role;
      const row=tag('div','at-row',this.work);
      fact.proof.forEach((v,i)=>this.action(v,()=>this.inspect(i),'at-action at-option',undefined,row).setAttribute('aria-pressed',String(this.proof===i)));
      if(this.proof>=0){
        tag('p','at-inspect',this.work).textContent=fact.details[this.proof];
        if(this.proof===0)this.action(c.review,()=>this.move(2,true),'at-action at-primary');
      }
    }else if(this.step===2){
      this.work.setAttribute('aria-label',c.mode);
      tag('p','at-meta',this.work).textContent=fact.goal;
      c.plans.forEach((p,i)=>this.action(p,()=>this.setPlan(i),'at-action at-mode',c.planNotes[i]));
    }else {
      this.work.setAttribute('aria-label',c.route);
      const dl=tag('dl','at-brief',this.work);
      for(const [k,v] of [[c.mode,c.plans[Math.max(0,this.plan)]],[c.proof,fact.proof[0]],[c.ready,fact.brief]]){
        tag('dt','',dl).textContent=k;tag('dd','',dl).textContent=v;
      }
      this.action(c.talk,()=>this.finish(this.plan===1?'pod':'workforce'),'at-action at-primary');
      this.action(c.restart,()=>{this.available=0;this.demand=this.proof=this.plan=-1;this.done=false;this.move(0)},'at-util at-reset');
    }
    this.live.textContent=c.kicker[this.step];
  }
  frame(now:number,w:number,h:number){
    const reduced=motion.reduced;
    const raw=!this.began||reduced?1:clamp((now-this.began)/1680,0,1);
    const t=raw*raw*(3-2*raw);
    const blend=reduced?1:.10;
    this.shown.angle+=(this.want.angle-this.shown.angle)*blend;this.shown.tilt+=(this.want.tilt-this.shown.tilt)*blend;this.shown.zoom+=(this.want.zoom-this.shown.zoom)*blend;
    const stage=this.stage!;
    stage.frame(this.step,this.prior,t,this.shown,w,h,now,{demand:this.demand,proof:this.proof===0?0:-1,plan:this.plan,done:this.done},reduced||quality.light);
    this.pins.forEach((e,i)=>{const p=stage.project(i,w,h);const show=p.x>w*(w<760?.12:.355)&&p.x<w-56&&p.y>96&&p.y<h*(w<760?.59:.88);
      e.hidden=!show;e.style.transform='translate3d('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px,0) translate(-50%,-100%)'
    });
    return stage;
  }
  finish(end:End,notify=true){
    if(!this.callback)return;
    const cb=this.callback;this.callback=null;this.stage?.dispose();this.stage=null;this.root.hidden=true;
    document.documentElement.classList.remove('opening');this.saved.forEach((v,k)=>{k.inert=v});this.saved.clear();
    this.previousFocus?.focus({preventScroll:true});if(notify)cb(end);
  }
}

/** Same factual model and both scenarios, without a camera or GPU. */
export function mountAtlasSummary(root:HTMLElement){
  const render=()=>{
    const c=labels();root.replaceChildren();
    tag('h2','',root).textContent=i18n.lang==='ta'?'Talent as a Service பயணம்':'The Talent Atlas: from demand to deployment';
    tag('p','',root).textContent=c.body[0];
    const list=tag('ol','at-summary',root);
    c.names.forEach((name,i)=>{
      const li=tag('li','',list);tag('h3','',li).textContent=name;tag('p','',li).textContent=c.body[i];
    });
    c.cases.forEach((label,i)=>{
      const details=tag('details','',root);tag('summary','',details).textContent=label;
      tag('p','',details).textContent=c.facts[i].goal+' · '+c.facts[i].role;
      tag('p','',details).textContent=c.facts[i].details[0];tag('p','',details).textContent=c.facts[i].brief;
    });
    const work=tag('a','',root);work.href='#fWork';work.textContent=c.talk;
  };
  render();i18n.on(render);
}
