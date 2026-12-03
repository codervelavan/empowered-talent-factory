import { i18n } from '../app/i18n';
import { motion } from '../app/motion';
import type { P3 } from '../bridge';
import { CHAPTERS, NOVEL_UI } from './novel-copy';
import { OpeningStage, type Size } from './opening-stage';

type End = 'enter'|'skip'|'text'|'path';
type Pose = [P3,P3];
const MAX=7.92;
const clamp=(x:number)=>Math.max(0,Math.min(MAX,x));
const ease=(x:number)=>x*x*(3-2*x);
const mix=(a:P3,b:P3,p:number):P3=>[a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p,a[2]+(b[2]-a[2])*p];
const lang=()=>i18n.lang==='ta'?'ta':'en';
function el<K extends keyof HTMLElementTagNameMap>(tag:K, cls='', parent?:HTMLElement){
  const e=document.createElement(tag); if(cls)e.className=cls;parent?.append(e);return e;
}
function button(parent:HTMLElement, cls:string, action:()=>void){
  const b=el('button',cls,parent);b.type='button';b.addEventListener('click',action);return b;
}

/** Optional sound starts only from the Sound button. All nodes are short-lived. */
class PaperSound {
  private ctx:AudioContext|null=null;
  on=false;
  async toggle(){
    if(this.on){this.stop();return}
    try{
      const c=this.ctx??(this.ctx=new AudioContext());
      this.on=true;await c.resume();if(this.on&&this.ctx===c)this.play('paper');
    }catch{this.stop()}
  }
  play(kind:'paper'|'step'|'reveal'){
    const c=this.ctx;
    if(!this.on||!c||c.state!=='running')return;
    const t=c.currentTime, g=c.createGain();g.gain.setValueAtTime(.0001,t);
    if(kind==='paper'){
      const dur=.13,b=c.createBuffer(1,c.sampleRate*dur,c.sampleRate),data=b.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);
      const n=c.createBufferSource(), f=c.createBiquadFilter();n.buffer=b;f.type='bandpass';f.frequency.value=1500;
      g.gain.exponentialRampToValueAtTime(.060,t+.022);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      n.connect(f);f.connect(g);g.connect(c.destination);n.start();
      n.onended=()=>{n.disconnect();f.disconnect();g.disconnect()};return;
    }
    const notes=kind==='reveal'?[110,164.81,220]:[146.83], dur=kind==='reveal'?.85:.15;
    g.gain.exponentialRampToValueAtTime(kind==='reveal'?.026:.033,t+.04);
    g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(c.destination);
    notes.forEach((hz,i)=>{
      const osc=c.createOscillator();osc.type='sine';osc.frequency.value=hz;osc.connect(g);
      osc.start(t+i*.07);osc.stop(t+dur+.025);
      osc.onended=()=>{osc.disconnect();if(i===notes.length-1)g.disconnect()};
    });
  }
  stop(){this.on=false;const old=this.ctx;this.ctx=null;if(old)void old.close().catch(()=>{})}
}

export class NovelOpening {
  private root=el('section','ee-novel',document.body);
  private header=el('header','nv-header',this.root);
  private wordmark=el('div','nv-mark',this.header);
  private edition=el('p','nv-edition',this.header);
  private top=el('div','nv-tools',this.header);
  private soundBtn=button(this.top,'nv-minor',()=>{void this.sound.toggle().then(()=>this.paintSound())});
  private textBtn=button(this.top,'nv-minor',()=>this.finish('text'));
  private skipBtn=button(this.top,'nv-minor',()=>this.finish('skip'));
  private art=el('div','nv-art',this.root);
  private poster=el('img','nv-poster',this.art);
  private insert=el('img','nv-insert',this.art);
  private reticle=el('div','nv-reticle',this.art);
  private cue=el('span','nv-cue',this.art);
  private plate=el('div','nv-plate',this.root);
  private plateTarget=el('span','nv-drop-target',this.plate);
  private drawing=button(this.plate,'nv-drawing',()=>this.openDrawing());
  private drawingGlyph=el('span','nv-drawing-glyph',this.drawing);
  private drawingTitle=el('strong','',this.drawing);
  private drawingHint=el('span','nv-drawing-hint',this.drawing);
  private seam=el('div','nv-page-seam',this.root);
  private arrival=el('div','nv-arrival',this.root);
  private arrivalLabel=el('p','',this.arrival);
  private arrivalName=el('strong','',this.arrival);
  private content=el('article','nv-copy',this.root);
  private chapterLabel=el('p','nv-kicker',this.content);
  private head=el('h2','nv-headline',this.content);
  private quote=el('blockquote','nv-quote',this.content);
  private voice=el('span','nv-voice',this.quote);
  private dialogue=el('p','nv-dialogue',this.quote);
  private description=el('p','nv-description',this.content);
  private inScene=el('div','nv-inspection',this.content);
  private inspectBtn=button(this.inScene,'nv-inspect',()=>this.toggleInspect());
  private detail=el('p','nv-detail',this.inScene);
  private exhibit=el('div','nv-exhibit',this.inScene);
  private finishActions=el('div','nv-finale',this.content);
  private enter=button(this.finishActions,'nv-enter',()=>this.entry());
  private replay=button(this.finishActions,'nv-minor',()=>this.jump(0,true));
  private foot=el('div','nv-foot',this.root);
  private nav=el('nav','nv-chapters',this.foot);
  private markers=CHAPTERS.en.map((_,i)=>button(this.nav,'nv-chapter',()=>this.jump(i,true)));
  private controls=el('div','nv-controls',this.foot);
  private prev=button(this.controls,'nv-step',()=>this.jump(Math.max(0,this.index-1),true));
  private scrub=el('input','nv-scrub',this.controls);
  private next=button(this.controls,'nv-step',()=>this.advance());
  private help=el('p','nv-help',this.foot);
  private announcer=el('p','nv-sr',this.root);
  private sound=new PaperSound();
  private stage:OpeningStage|null=null;
  private callback:((result:End)=>void)|null=null;
  private events:AbortController|null=null;
  private p=0;
  private target=0;
  private index=-1;
  private inspect=false;
  private focusChapter=false;
  private prevFocus:HTMLElement|null=null;
  private inert=new Map<HTMLElement,boolean>();
  private pointerAt:number|null=null;
  private pointerTravel=0;
  private drawingGrab:{x:number;y:number;id:number}|null=null;
  private drawingDragged=false;
  private lockNote=false;
  private entering=false;
  private parallax=0;
  private last=0;
  constructor(private lobby:()=>{cam:Pose;guide:P3}){
    this.root.id='opening';this.root.hidden=true;this.root.tabIndex=-1;
    this.root.setAttribute('aria-labelledby','nv-headline');this.head.id='nv-headline';this.head.tabIndex=-1;
    this.detail.id='nv-detail';this.inspectBtn.setAttribute('aria-controls',this.detail.id);
    const img=document.querySelector('#hdrLogo img');if(img)this.wordmark.append(img.cloneNode(true));
    else this.wordmark.textContent='EmpowerED Careers';
    this.insert.alt='';this.insert.hidden=true;this.insert.decoding='async';
    this.poster.alt='';this.art.setAttribute('aria-hidden','true');
    this.scrub.type='range';this.scrub.min='0';this.scrub.max=String(MAX);this.scrub.step='.01';
    this.plateTarget.setAttribute('aria-hidden','true');this.drawingGlyph.setAttribute('aria-hidden','true');
    this.arrival.setAttribute('aria-hidden','true');this.seam.setAttribute('aria-hidden','true');
    this.drawing.draggable=false;
    this.drawing.addEventListener('pointerdown',this.grabDrawing);
    this.drawing.addEventListener('pointermove',this.moveDrawing);
    this.drawing.addEventListener('pointerup',this.releaseDrawing);
    this.drawing.addEventListener('pointercancel',this.resetDrawing);
    this.announcer.setAttribute('role','status');this.announcer.setAttribute('aria-atomic','true');
    this.scrub.addEventListener('input',()=>this.setTarget(+this.scrub.value));
    i18n.on(()=>{if(this.active)this.paint(true)});
  }
  get active(){return this.callback!==null}
  start(callback:(result:End)=>void){
    this.finish('path',false);
    this.callback=callback;this.stage=new OpeningStage();this.events=new AbortController();
    this.p=this.target=0;this.entering=false;this.last=0;this.index=-1;this.inspect=false;this.lockNote=false;this.pointerAt=null;this.focusChapter=false;this.resetDrawing();
    this.prevFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    this.root.hidden=false;this.root.dataset.camera='loading';this.root.dataset.reveal='false';
    document.documentElement.classList.add('opening');
    for(const e of document.body.children){
      if(!(e instanceof HTMLElement)||e===this.root||['top','c'].includes(e.id))continue;
      this.inert.set(e,e.inert);e.inert=true;
    }
    const sig=this.events.signal;
    this.root.addEventListener('wheel',this.onWheel,{signal:sig,passive:false});
    this.root.addEventListener('keydown',this.onKey,{signal:sig});
    this.art.addEventListener('pointerdown',this.onPointer,{signal:sig});
    this.art.addEventListener('pointermove',this.onDrag,{signal:sig});
    this.art.addEventListener('pointerup',this.onPointerEnd,{signal:sig});
    this.art.addEventListener('pointercancel',()=>{this.pointerAt=null;this.pointerTravel=0;this.parallax=0},{signal:sig});
    this.paint(true);this.root.focus({preventScroll:true});
  }
  private onWheel=(e:WheelEvent)=>{
    if((e.target as Element).closest('.nv-copy')&&this.content.scrollHeight>this.content.clientHeight+3)return;
    e.preventDefault();
    this.setTarget(this.target+(e.deltaY||e.deltaX)*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)/410);
  };
  private onPointer=(e:PointerEvent)=>{
    if(e.button!==0)return;
    this.pointerAt=e.clientY;this.pointerTravel=0;this.art.setPointerCapture(e.pointerId);
  };
  private onDrag=(e:PointerEvent)=>{
    if(this.pointerAt!==null){
      this.pointerTravel+=Math.abs(this.pointerAt-e.clientY);
      this.setTarget(this.target+(this.pointerAt-e.clientY)/175);
      this.pointerAt=e.clientY;
    }else if(e.pointerType==='mouse')this.parallax=(e.clientX/Math.max(1,innerWidth)-.5)*2;
  };
  private onPointerEnd=()=>{const tapped=this.pointerAt!==null&&this.pointerTravel<6;this.pointerAt=null;this.parallax=0;if(tapped&&this.index>=0&&Math.abs(this.target-this.p)<.12)this.toggleInspect()};
  private openDrawing(){
    if(this.drawingDragged)return;
    if(this.inspect){this.closeDrawing();return}
    this.lockNote=true;
    this.toggleInspect();
  }
  private closeDrawing(){
    this.lockNote=false;
    if(this.inspect)this.toggleInspect();
  }
  private grabDrawing=(e:PointerEvent)=>{
    if(e.button!==0||this.index!==0||this.inspect)return;
    this.drawingGrab={x:e.clientX,y:e.clientY,id:e.pointerId};
    this.drawingDragged=false;this.drawing.setPointerCapture(e.pointerId);
  };
  private moveDrawing=(e:PointerEvent)=>{
    if(this.drawingGrab?.id!==e.pointerId)return;
    const dx=e.clientX-this.drawingGrab.x,dy=e.clientY-this.drawingGrab.y;
    const x=Math.max(-140,Math.min(160,dx)), y=Math.max(-95,Math.min(125,dy));
    this.drawingDragged=this.drawingDragged||Math.hypot(dx,dy)>10;
    this.plate.dataset.dragging=String(this.drawingDragged);
    this.drawing.style.setProperty('--nv-pull-x',x+'px');
    this.drawing.style.setProperty('--nv-pull-y',y+'px');
    this.plate.style.setProperty('--nv-pull',String(Math.min(1,Math.hypot(dx,dy)/72)));
  };
  private releaseDrawing=(e:PointerEvent)=>{
    if(this.drawingGrab?.id!==e.pointerId)return;
    const distance=Math.hypot(e.clientX-this.drawingGrab.x,e.clientY-this.drawingGrab.y);
    this.resetDrawing();
    if(distance>=48){
      this.lockNote=true;this.toggleInspect();
      // Ignore the synthetic click that follows a completed pointer drag.
      this.drawingDragged=true;queueMicrotask(()=>{setTimeout(()=>{this.drawingDragged=false},0)});
    }
  };
  private resetDrawing=()=>{
    this.drawingGrab=null;this.drawingDragged=false;
    this.plate.dataset.dragging='false';this.plate.style.setProperty('--nv-pull','0');
    this.drawing.style.removeProperty('--nv-pull-x');this.drawing.style.removeProperty('--nv-pull-y');
  };
  private onKey=(e:KeyboardEvent)=>{
    if(e.altKey||e.ctrlKey||e.metaKey||(e.target as Element).closest('input'))return;
    if(['ArrowRight','PageDown','ArrowDown'].includes(e.key)){e.preventDefault();this.advance();return}
    if(['ArrowLeft','PageUp','ArrowUp'].includes(e.key)){e.preventDefault();this.jump(Math.max(0,this.index-1),true);return}
    if(e.key==='Home'||e.key==='End'){e.preventDefault();this.jump(e.key==='Home'?0:7,true);return}
    if(e.key==='Escape'&&this.inspect){e.preventDefault();this.toggleInspect();this.inspectBtn.focus()}
  };
  private setTarget(x:number){if(this.entering)return;this.target=clamp(x);this.focusChapter=false}
  private jump(i:number,focus=false){this.entering=false;this.target=i;this.focusChapter=focus;if(i===this.index&&focus)this.head.focus({preventScroll:true})}
  private entry(){if(motion.reduced||this.p>=MAX-.001){this.finish('enter');return}this.entering=true;this.target=MAX;this.focusChapter=false;this.sound.play('reveal')}
  private advance(){
    if(this.index<7){this.jump(this.index+1,true);return}
    this.target=MAX;this.focusChapter=false;this.enter.focus({preventScroll:true});
  }
  private toggleInspect(){
    this.inspect=!this.inspect;if(!this.inspect)this.lockNote=false;this.paintDetail();this.sound.play('paper');
    if(this.inspect)requestAnimationFrame(()=>{if(this.active&&this.inspect)this.detail.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})});
  }
  private paintDetail(){
    const l=lang(),b=CHAPTERS[l][Math.max(0,this.index)];
    const pairs = this.index===6
      ? l==='ta' ? [['நிறுவனத்திற்கு','சரிபார்க்கப்பட்ட மதிப்பீட்டுப் பணிமுறை'],['பங்களிப்பாளருக்கு','ETAF™ தயார்நிலைக்கான பணிப் பதிவு']] : [['For the business','Reviewed estimating workflow'],['For the contributor','Work evidence for ETAF™ readiness']]
      : this.index===1
      ? l==='ta' ? [['கையால்','கோப்புகள் → பதிப்பு → வரைவு'],['AI உதவியுடன்','ஆதாரம் → வரைவு → மனித மதிப்பாய்வு']] : [['Manual','Find files → reconcile versions → draft'],['AI-assisted','Current source → draft → human review']]
      : null;
    this.exhibit.replaceChildren();
    this.exhibit.hidden=!this.inspect||!pairs;
    if(this.inspect&&pairs)for(const [label,value] of pairs){
      const card=el('div','nv-artifact',this.exhibit);
      el('strong','',card).textContent=label;
      el('span','',card).textContent=value;
    }
    this.detail.hidden=!this.inspect;this.detail.textContent=b.detail;
    this.inspectBtn.textContent=this.inspect?NOVEL_UI[l].close:b.action;
    this.inspectBtn.setAttribute('aria-expanded',String(this.inspect));this.root.dataset.inspect=String(this.inspect);
    this.drawing.setAttribute('aria-expanded',String(this.inspect));this.drawing.setAttribute('aria-controls',this.detail.id);
    this.drawingTitle.textContent=this.index===0?(l==='ta'?'வாடிக்கையாளர் கோரிக்கை':'The enquiry'):b.action;
    this.drawingHint.textContent=this.index===0?(this.inspect?(l==='ta'?'கோரிக்கை திறக்கப்பட்டது':'Brief opened'):(l==='ta'?'இழுக்கவும் அல்லது தொடவும்':'Drag or tap to open')):(l==='ta'?'படத்தில் ஆராய':'Inspect the scene');
    this.plateTarget.textContent=l==='ta'?'பணிமேடை':'Workbench';
    this.drawing.setAttribute('aria-label',this.index===0?(l==='ta'?'கோரிக்கையை இழுத்து அல்லது தொட்டுத் திற':'Open the enquiry: drag or tap'):(l==='ta'?'படத்தில் ஆராய: ':'Inspect artwork: ')+b.action);
    const insert=this.index===2?'novel-reference-tablet.jpg':this.index===5?'novel-reference-overhead.jpg':null;
    this.insert.hidden=!this.inspect||!insert;
    if(insert&&this.inspect)this.insert.src=import.meta.env.BASE_URL+'opening/'+insert;
    else this.insert.removeAttribute('src');
  }
  private paintSound(){
    const ui=NOVEL_UI[lang()];this.soundBtn.textContent=this.sound.on?ui.soundOn:ui.soundOff;
    this.soundBtn.setAttribute('aria-pressed',String(this.sound.on));
  }
  private paint(force=false){
    const i=Math.min(7,Math.floor(this.p+.5));
    if(i===this.index&&!force)return;
    const old=this.index,l=lang(),ui=NOVEL_UI[l],c=CHAPTERS[l][i];
    if(i!==old){this.inspect=false;this.lockNote=false;this.resetDrawing();this.content.scrollTop=0}
    this.index=i;this.root.dataset.chapter=String(i);
    this.edition.textContent=ui.edition;
    this.arrivalLabel.textContent=l==='ta'?'பணிமேடைக்கு அப்பால்':'Beyond the workbench';
    this.arrivalName.textContent=l==='ta'?'AI Talent Factory':'The AI Talent Factory';this.textBtn.textContent=ui.text;this.skipBtn.textContent=ui.skip;
    this.chapterLabel.textContent=String(i+1).padStart(2,'0')+' / '+c.title;
    this.head.textContent=c.head;
    this.voice.textContent=c.voice;this.dialogue.textContent='“'+c.dialogue+'”';
    this.description.textContent=c.paragraph;this.cue.textContent=c.cue;this.reticle.textContent=c.visual;
    this.poster.src=import.meta.env.BASE_URL+'opening/'+c.art;
    this.announcer.textContent=ui.chapter+' '+(i+1)+' / 8: '+c.title;
    this.nav.setAttribute('aria-label',ui.chapters);this.scrub.setAttribute('aria-label',ui.scrub);
    this.prev.textContent='← '+ui.prev;this.prev.disabled=i===0;
    this.next.textContent=i===7?(this.target>=7.85?ui.enter:'↓ '+ui.next):ui.next+' →';
    this.next.hidden=i===7;
    this.help.textContent=ui.help;
    this.enter.textContent=ui.enter+' →';this.replay.textContent=ui.restart;
    this.finishActions.hidden=i!==7;
    this.markers.forEach((b,j)=>{
      const scene=CHAPTERS[l][j];b.textContent=String(j+1).padStart(2,'0');
      b.title=scene.title;b.setAttribute('aria-label',ui.chapter+' '+(j+1)+': '+scene.title);
      if(j===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
    });
    this.paintSound();this.paintDetail();
    this.plate.hidden=i===7;
    if(i!==old&&old>=0)this.sound.play(i===7?'reveal':'step');
    if(this.focusChapter&&Math.round(this.target)===i){this.focusChapter=false;this.head.focus({preventScroll:true})}
  }
  frame(now:number,w:number,h:number){
    const dt=this.last?Math.min(60,Math.max(0,now-this.last)):16;this.last=now;
    const reduced=motion.reduced;
    this.p=reduced?this.target:this.p+(this.target-this.p)*(1-Math.exp(-dt/108));
    if(Math.abs(this.p-this.target)<.005)this.p=this.target;
    this.paint();
    const progress=(this.p/MAX).toFixed(4);
    const brush=motion.reduced?0:Math.max(0,1-Math.abs((this.p%1)-.5)*5.8);
    this.root.style.setProperty('--nv-seam',brush.toFixed(3));
    this.root.style.setProperty('--nv-seam-travel',String(Math.round((this.p%1)*105))+'%');
    this.root.dataset.docket=String(this.lockNote&&this.inspect);
    this.root.style.setProperty('--nv-progress',progress);
    if(document.activeElement!==this.scrub)this.scrub.value=String(this.p);
    this.scrub.setAttribute('aria-valuetext',NOVEL_UI[lang()].chapter+' '+(this.index+1)+' / 8');
    const stage=this.stage!;
    const size:Size=w<=760&&h>w?'phone':h<=505?'land':'desk';
    const f=stage.frame(this.p,size,{w,h},now,reduced,this.inspect,this.parallax);
    this.root.dataset.camera=stage.ready(this.index)?'ready':'loading';
    this.root.dataset.reveal=f.reveal>.01?'true':'false';
    this.root.style.setProperty('--nv-reveal',String(f.reveal));
    this.root.style.setProperty('--nv-arrival',String(Math.max(0,1-Math.abs(f.reveal-.68)*3.1)));
    const l=this.lobby(),e=ease(f.reveal),start:P3=[0.6,3.35,24.5],look:P3=[0,4.25,5];
    return {stage,overlay:f.reveal>.001,pos:reduced?l.cam[0]:mix(start,l.cam[0],e),look:reduced?l.cam[1]:mix(look,l.cam[1],e),guide:l.guide,walking:false,wave:0,guideVisible:false,youVisible:false,done:this.entering&&this.p>=MAX-.001};
  }
  finish(result:End,notify=true){
    if(!this.callback)return;
    const callback=this.callback;this.callback=null;
    this.events?.abort();this.events=null;this.stage?.dispose();this.stage=null;this.sound.stop();
    this.root.hidden=true;this.poster.removeAttribute('src');document.documentElement.classList.remove('opening');
    this.inert.forEach((v,e)=>{e.inert=v});this.inert.clear();
    this.prevFocus?.focus({preventScroll:true});
    if(notify)callback(result);
  }
}

/** Keep the complete narrative readable independently of WebGL and motion. */
export function mountNovelTranscript(root:HTMLElement){
  function paint(){
    const l=lang();
    const list=el('ol','nv-transcript');
    CHAPTERS[l].forEach((c,i)=>{
      const item=el('li','nv-transcript-chapter',list);
      const pic=el('img','',item);pic.src=import.meta.env.BASE_URL+'opening/'+c.art;pic.alt='';pic.loading='lazy';pic.decoding='async';
      el('h3','',item).textContent=(i+1)+' · '+c.title;
      el('p','',item).textContent=c.head;
      el('blockquote','',item).textContent=c.voice+': “'+c.dialogue+'”';
      el('p','',item).textContent=c.paragraph;
      const disclosure=el('details','',item);el('summary','',disclosure).textContent=c.action;
      el('p','',disclosure).textContent=c.detail;
    });
    root.replaceChildren(list);
  }
  paint();i18n.on(paint);
}
