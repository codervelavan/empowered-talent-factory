import type * as THREE from 'three';
import type { P3 } from '../bridge';
import { i18n, tr } from '../app/i18n';
import { motion } from '../app/motion';
import { OpeningStage, type Size } from './opening-stage';

export interface OpeningFrame {
  pos: P3; look: P3; guide: P3; walking: boolean; wave: number;
  guideVisible: boolean; youVisible: boolean; build: number; done: boolean; stage: OpeningStage; reveal: boolean;
}
export type OpeningEnd = 'career' | 'workforce' | 'ai' | 'skip' | 'path' | 'enter';
export interface OpeningScene {
  note(state: number): void; select(person: number): void; run(cond: number, revised: boolean): void; reset(): void;
}
interface Beat { cap: string; line: string; eye: string; act?: string; done?: string; note?: string }
/** The narrative source for both the 3D opening and the readable standard page. */
export const BEATS: Beat[] = [
  { eye: '01 / THE OPPORTUNITY', cap: 'The next opportunity won’t wait.', line: 'A new enquiry lands. Drawings to check. Costs to estimate. A delivery date to promise. And a team already at capacity.' },
  { eye: '02 / THE PRESSURE', cap: 'Can you compete on time and price?', line: 'While you search scattered files, an AI-enabled competitor can prepare a response sooner—with less repetitive work.' },
  { eye: '03 / THE ADOPTION GAP', cap: 'Where should AI help? Who can make it work here?', line: 'More tools do not answer the real question: what should change in your business, and who can deliver it?' },
  { eye: '04 / THE GRADUATE', cap: 'How do I get experience before someone gives me a chance?', line: 'You have studied the tools. But employers want industrial experience—and AI keeps changing what the job asks of you.' },
  { eye: '05 / THE ENGINEER', cap: 'I know the work. How do I evolve with AI?', line: 'Your judgment, your industry knowledge, your experience: they matter. You need a practical way to bring AI into the work.' },
  { eye: '06 / THE CONNECTION', cap: 'Real business problems. Expert-led teams.', line: 'Put the enquiry on the shared workbench. An accountable expert leads; an engineer brings industrial judgment; a graduate contributes and learns.', act: 'Bring the team together', done: 'Connected. The expert scopes the work, the engineer checks assumptions, and the graduate prepares the information.' },
  { eye: '07 / THE PROOF', cap: 'Useful work for the business. Proven capability for the people.', line: 'A reviewed estimating workflow. Assumptions checked. Contributions recorded. A business can evaluate the output—and the people behind it.', note: 'An illustrative project, not a claim of measured savings or a job guarantee.' },
  { eye: '08 / YOUR NEXT CHAPTER', cap: 'Build what comes next. Together.', line: 'Step inside EmpowerED. Explore how we develop capability, engineer for real, verify readiness, and deploy with confidence.', act: 'Enter EmpowerED' },
];

const starts=[0,.10,.21,.31,.42,.54,.64,.77,.89];
const lines=[
  ['Can we quote in time?','சரியான நேரத்தில் விலை சொல்ல முடியுமா?'],
  ['They replied already?','அவர்கள் அதற்குள் பதில் அளித்துவிட்டார்களா?'],
  ['Who can make AI work here?','இங்கே AI-ஐ யார் செயல்படுத்த முடியும்?'],
  ['How do I get real experience?','நடைமுறை அனுபவம் எனக்கு எப்படிக் கிடைக்கும்?'],
  ['How do I bring AI into my work?','என் வேலையில் AI-ஐ எப்படிப் பயன்படுத்துவது?'],
  ['',''],['Let’s check the estimate together.','மதிப்பீட்டை ஒன்றாகச் சரிபார்ப்போம்.'],['',''],['',''],
];
export class Opening {
  private el=document.createElement('div');
  private scroll=document.createElement('div');
  private transcript=document.createElement('ol');
  private bubble=document.createElement('p');
  private hint=document.createElement('p');
  private enter=document.createElement('button');
  private skip=document.createElement('button');
  private stage:OpeningStage|null=null;
  private callback:((end:OpeningEnd)=>void)|null=null;
  private unsubscribe:(()=>void)|null=null;
  private previousFocus:HTMLElement|null=null;
  private previousInert=new Map<HTMLElement,boolean>();
  private reduced=false;
  private progress=0;
  private activeBeat=-1;
  constructor(_addWorld:(object:THREE.Object3D)=>void, private lobby:()=>{cam:[P3,P3];guide:P3}, _scene:()=>OpeningScene|null) {
    this.el.id='opening';this.el.className='comic-opening';this.el.hidden=true;
    const logo=document.createElement('strong');logo.className='comic-logo';logo.textContent='EmpowerED';
    this.scroll.className='comic-scroll';this.scroll.tabIndex=0;this.scroll.setAttribute('role','region');
    this.scroll.append(this.transcript);
    this.bubble.className='comic-bubble';this.bubble.setAttribute('aria-hidden','true');
    this.hint.className='comic-hint';this.skip.className='comic-skip';this.enter.className='comic-enter';
    this.skip.onclick=()=>this.finish('skip');this.enter.onclick=()=>this.finish('enter');
    this.el.append(this.scroll,logo,this.skip,this.bubble,this.hint,this.enter);
    document.body.append(this.el);
    i18n.on(()=>{if(this.active)this.translate();});
  }
  get active(){return this.stage!==null;}
  get beat(){return this.activeBeat;}
  private translate(){
    const tamil=document.documentElement.lang.startsWith('ta');
    this.scroll.setAttribute('aria-label',tamil?'தொடக்கக் கதை':'Opening story');
    this.enter.textContent=tr('Enter EmpowerED')+' ↗';
    this.skip.textContent=tr('Skip opening')+' ↗';
    this.hint.textContent=tamil?'கதையைப் பார்க்க உருட்டவும் ↓':'Scroll to explore ↓';
    this.transcript.replaceChildren(...BEATS.map(b=>{
      const li=document.createElement('li'),h=document.createElement('h2'),p=document.createElement('p');
      h.textContent=tr(b.cap);p.textContent=tr(b.line);li.append(h,p);return li;
    }));
    this.bubble.textContent=lines[Math.max(0,this.activeBeat)][tamil?1:0];
  }
  start(callback:(end:OpeningEnd)=>void, reduce:boolean){
    this.finish('path',false);
    this.callback=callback;this.stage=new OpeningStage();this.el.hidden=false;
    this.progress=0;this.activeBeat=-1;this.reduced=reduce;this.el.classList.toggle('comic-reduced',reduce);
    this.previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
    document.documentElement.classList.add('opening');
    for(const node of Array.from(document.body.children)){
      if(!(node instanceof HTMLElement)||node===this.el||['top','c'].includes(node.id))continue;
      this.previousInert.set(node,node.inert);node.inert=true;
    }
    this.unsubscribe=motion.on(reduced=>{
      this.reduced=reduced;this.el.classList.toggle('comic-reduced',reduced);
      if(!reduced)this.scroll.scrollTop=this.progress*(this.scroll.scrollHeight-this.scroll.clientHeight);
    });
    this.translate();this.scroll.scrollTop=0;this.scroll.focus({preventScroll:true});
  }
  finish(end:OpeningEnd,notify=true){
    if(!this.stage)return;
    this.stage.dispose();this.stage=null;this.el.hidden=true;
    document.documentElement.classList.remove('opening');
    this.unsubscribe?.();this.unsubscribe=null;
    this.previousInert.forEach((inert,node)=>{node.inert=inert;});this.previousInert.clear();
    this.previousFocus?.focus({preventScroll:true});
    const callback=this.callback;this.callback=null;
    if(notify)callback?.(end);
  }
  frame(_now:number,size:Size):OpeningFrame{
    if(!this.reduced)this.progress=this.scroll.scrollTop/Math.max(1,this.scroll.scrollHeight-this.scroll.clientHeight);
    const p=this.reduced?1:Math.min(1,Math.max(0,this.progress));
    const beat=starts.reduce((current,start,i)=>p>=start?i:current,0);
    if(beat!==this.activeBeat){
      this.activeBeat=beat;
      this.bubble.textContent=lines[beat][document.documentElement.lang.startsWith('ta')?1:0];
      this.el.dataset.beat=String(beat);
    }
    this.hint.hidden=p>.04||this.reduced;
    this.enter.hidden=p<.97;
    this.stage!.frame(p,size);
    const lobby=this.lobby();
    const approach=Math.max(0,(1-p)/.17);
    const pos=lobby.cam[0].map((v,i)=>v+(v-lobby.cam[1][i])*approach*.45) as P3;
    return {pos,look:lobby.cam[1],guide:lobby.guide,walking:false,wave:0,guideVisible:false,youVisible:false,build:1,done:false,stage:this.stage!,reveal:p>=.83};
  }
}
