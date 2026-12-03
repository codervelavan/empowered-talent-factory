import type { P3 } from '../bridge';
import { i18n } from '../app/i18n';
import { motion } from '../app/motion';

export type OpeningEnd = 'text' | 'skip' | 'path' | 'enter';
type Pose = [P3, P3];
type Copy = {
  question: string; intro: string; example: string; draft: string; reviewed: string;
  item: string; unit: string; missing: string; check: string; source: string;
  team: string; outcome: string; business: string; quote: string; person: string;
  record: string; explore: string; text: string; reveal: string;
  brief: string; compare: string; mismatch: string; chapters: string[]; scroll: string;
};
const en: Copy = {
  question: 'The quote is due today. Would you send it?',
  intro: 'A customer is waiting. AI drafted the quote, but one quantity has no source.',
  example: 'Illustrative project',
  draft: 'AI-assisted draft', reviewed: 'Reviewed quote',
  item: 'Installation kits', unit: 'kits', missing: 'Source missing',
  check: 'Check the assumption',
  source: 'Customer brief · Installations schedule: 60 kits + 60 kits',
  team: 'A graduate traces the mismatch to the brief. An engineer corrects it. The project lead signs off on the revision.',
  outcome: 'Real work. Visible capability.',
  business: 'For the business', quote: 'A reviewed quote with the quantity tied to the customer brief.',
  person: 'For the graduate', record: 'An ETAF™ contribution record: what they checked, the source they found, and who reviewed it.',
  explore: 'Explore directly', text: 'Text view', reveal: 'Reveal the factory',
  brief: 'Open the customer brief', compare: 'Which quantity belongs in the quote?',
  mismatch: '80 is the AI draft. The customer requests 60 for each of two sites.',
  chapters: ['The brief','The check','The proof'], scroll: 'Scroll over the scene to pull back',
};
const ta: Copy = {
  question: 'விலைப்புள்ளியை இன்றே அனுப்ப வேண்டும். இதை அனுப்புவீர்களா?',
  intro: 'வாடிக்கையாளர் காத்திருக்கிறார். AI வரைவைத் தயாரித்தது. ஆனால் ஒரு எண்ணிக்கைக்கு ஆதாரம் இல்லை.',
  example: 'விளக்கத்திற்கான மாதிரித் திட்டம்',
  draft: 'AI உதவியுடன் தயாரித்த வரைவு', reviewed: 'சரிபார்க்கப்பட்ட விலைப்புள்ளி',
  item: 'நிறுவல் தொகுப்புகள்', unit: 'தொகுப்புகள்', missing: 'ஆதாரம் இல்லை',
  check: 'எண்ணிக்கையைச் சரிபார்க்கவும்',
  source: 'வாடிக்கையாளர் விவரம் · நிறுவல் அட்டவணை: 60 தொகுப்புகள் + 60 தொகுப்புகள்',
  team: 'பட்டதாரி வாடிக்கையாளர் விவரத்தைப் பார்த்து வேறுபாட்டைக் கண்டறிகிறார். பொறியாளர் அதைத் திருத்துகிறார். திட்டத் தலைவர் திருத்தத்தை அங்கீகரிக்கிறார்.',
  outcome: 'உண்மையான பணி. வெளிப்படும் திறன்.',
  business: 'நிறுவனத்திற்கு', quote: 'வாடிக்கையாளர் விவரத்துடன் எண்ணிக்கை பொருந்தும் சரிபார்க்கப்பட்ட விலைப்புள்ளி.',
  person: 'பட்டதாரிக்கு', record: 'ETAF™ பங்களிப்புப் பதிவு: எதைச் சரிபார்த்தார், எந்த ஆதாரத்தைக் கண்டார், யார் மதிப்பாய்வு செய்தார்.',
  explore: 'நேரடியாக ஆராய', text: 'உரை வடிவம்', reveal: 'தொழிற்சாலையைப் பார்க்க',
  brief: 'வாடிக்கையாளர் விவரத்தைத் திறக்கவும்', compare: 'விலைப்புள்ளியில் எந்த எண்ணிக்கை இருக்க வேண்டும்?',
  mismatch: '80 என்பது AI வரைவில் உள்ள எண்ணிக்கை. இரண்டு இடங்களுக்கும் தலா 60 தொகுப்புகள் தேவை.',
  chapters: ['விவரம்','சரிபார்ப்பு','ஆதாரம்'], scroll: 'பின்னோக்கிப் பார்க்க உருட்டவும்',
};

/** One accessible demo, reused in the 3D opening and standard page. */
export class QuoteDemo {
  readonly el = document.createElement('section');
  private stage: 0|1|2 = 0;
  private mismatch = false;
  get phase() { return this.stage; }
  private currentHeading?: HTMLElement;
  constructor(private opts: {change?(stage: number): void; reveal?(): void} = {}) {
    this.el.className = 'wb-demo';
    this.render();
  }
  reset() { this.stage = 0; this.mismatch = false; this.render(); }
  openBrief() {
    if (this.stage !== 0) return;
    this.stage = 1;
    this.opts.change?.(1);
    this.render();
    this.currentHeading?.focus();
  }
  render() {
    const c = i18n.lang === 'ta' ? ta : en;
    const hadFocus = this.el.contains(document.activeElement);
    this.el.replaceChildren();
    this.el.dataset.phase = String(this.stage);
    const checked = this.stage === 2;
    const progress = this.add('ol', '', 'wb-chapters');
    c.chapters.forEach((label, i) => {
      const item = this.add('li', label, '', progress);
      if (i === this.stage) item.setAttribute('aria-current','step');
    });
    const label = this.add('p', c.example, 'wb-example');
    const heading = this.add('h2', checked ? c.outcome : this.stage === 1 ? c.compare : c.question);
    this.currentHeading = heading;
    heading.tabIndex = -1;
    if (this.stage === 0) this.add('p', c.intro, 'wb-intro');
    const sheet = this.add('div', '', 'wb-sheet');
    this.add('p', checked ? c.reviewed : c.draft, 'wb-status', sheet);
    const row = this.add('p', '', 'wb-row', sheet);
    this.add('span', c.item, '', row);
    if (checked) {
      this.add('del', '80', 'wb-old', row);
      this.add('strong', '120 ' + c.unit, '', row);
    } else {
      this.add('strong', '80 ' + c.unit, '', row);
      this.add('span', c.missing, 'wb-flag', sheet);
    }
    if (this.stage === 0) {
      this.button(c.brief, () => this.openBrief());
    } else if (this.stage === 1) {
      this.add('p', c.source, 'wb-source');
      const choices = this.add('div', '', 'wb-choices');
      const hint = this.add('p', '', 'wb-feedback');
      hint.setAttribute('role','status');
      if (this.mismatch) hint.textContent = c.mismatch;
      this.button('80 ' + c.unit, () => { this.mismatch = true; hint.textContent = c.mismatch; }, choices, 'wb-choice');
      this.button('120 ' + c.unit, () => {
        this.stage = 2;
        this.opts.change?.(2);
        this.render();
        this.currentHeading?.focus();
      }, choices, 'wb-choice');
    } else {
      this.add('p', c.source, 'wb-source');
      this.add('p', c.team, 'wb-team');
      const results = this.add('div', '', 'wb-results');
      for (const [title, description] of [[c.business, c.quote], [c.person, c.record]]) {
        const card = this.add('div', '', '', results);
        this.add('h3', title, '', card);
        this.add('p', description, '', card);
      }
      if (this.opts.reveal) {
        this.button(c.reveal, this.opts.reveal);
        this.add('p', c.scroll, 'wb-scrollhint');
      }
    }
    if (hadFocus) heading.focus({preventScroll:true});
    label.lang = i18n.lang;
  }
  private add<K extends keyof HTMLElementTagNameMap>(tag: K, text: string, cls = '', parent = this.el as HTMLElement) {
    const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; parent.append(e); return e;
  }
  private button(text: string, action: () => void, parent = this.el as HTMLElement, cls = 'wb-main') {
    const b = this.add('button', text, cls, parent); b.type = 'button'; b.addEventListener('click', action);
  }
}

export class Opening {
  private el = document.createElement('div');
  private nav = document.createElement('nav');
  private name = document.createElement('p');
  private skip = document.createElement('button');
  private text = document.createElement('button');
  private demo: QuoteDemo;
  private callback: ((end: OpeningEnd) => void) | null = null;
  private revealAt: number | null = null;
  private marker = document.createElement('button');
  private gesture = document.createElement('div');
  private finishButton = document.createElement('button');
  private cutAt = -1;
  private cutFrom = 0;
  private focus = 0;
  private scrub = 0;
  private easedScrub = 0;
  private autoFrom = 0;
  private finger: number | null = null;
  private previousFocus: HTMLElement | null = null;
  private previousInert = new Map<HTMLElement, boolean>();
  constructor(private lobby: () => { cam: Pose; guide: P3 }, private note: (state: number) => void) {
    this.el.id = 'opening';
    this.el.className = 'workbench-opening';
    this.el.hidden = true;
    this.el.tabIndex = -1;
    this.name.className = 'wb-brand';
    const brandImage = document.querySelector('#hdrLogo img');
    if (brandImage) this.name.append(brandImage.cloneNode(true));
    else this.name.textContent = 'EmpowerED Careers';
    this.nav.className = 'wb-nav';
    this.skip.type = this.text.type = 'button';
    this.skip.onclick = () => this.finish('skip');
    this.text.onclick = () => this.finish('text');
    this.finishButton.type = 'button';
    this.finishButton.hidden = true;
    this.finishButton.className = 'wb-finish';
    this.finishButton.onclick = () => this.reveal();
    this.nav.append(this.skip, this.text, this.finishButton);
    this.gesture.className = 'wb-gesture';
    this.gesture.setAttribute('aria-hidden','true');
    this.marker.type = 'button';
    this.marker.className = 'wb-hotspot';
    this.marker.hidden = true;
    this.marker.onclick = () => this.demo.openBrief();
    this.demo = new QuoteDemo({
      change: state => {
        this.note(state);
        this.cutAt = performance.now();
        this.cutFrom = this.focus;
        this.marker.hidden = true;
        this.scrub = 0; this.easedScrub = 0;
      },
      reveal: () => this.reveal(),
    });
    this.el.addEventListener('wheel', e => {
      if (this.demo.phase !== 2 || this.revealAt !== null || this.demo.el.contains(e.target as Node)) return;
      this.moveReveal(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1) / 420);
    }, {passive:true});
    this.el.addEventListener('touchstart', e => {
      this.finger = e.target === this.gesture ? e.touches[0]?.clientY ?? null : null;
    }, {passive:true});
    this.el.addEventListener('touchmove', e => {
      if (this.finger === null || this.demo.phase !== 2 || this.revealAt !== null) return;
      const y = e.touches[0]?.clientY ?? this.finger;
      this.moveReveal((this.finger-y) / 260);
      this.finger = y;
    }, {passive:true});
    this.el.addEventListener('touchend', () => { this.finger = null; }, {passive:true});
    this.el.addEventListener('touchcancel', () => { this.finger = null; }, {passive:true});
    this.el.append(this.gesture, this.name, this.marker, this.nav, this.demo.el);
    document.body.append(this.el);
    i18n.on(() => { if (this.active) this.translate(); });
  }
  get active() { return this.callback !== null; }
  private translate() {
    const c = i18n.lang === 'ta' ? ta : en;
    this.skip.textContent = c.explore;
    this.text.textContent = c.text;
    this.finishButton.textContent = c.reveal;
    this.marker.setAttribute('aria-label', c.brief);
    this.marker.textContent = c.brief;
    this.demo.render();
  }
  start(callback: (end: OpeningEnd) => void) {
    this.finish('path', false);
    this.callback = callback;
    this.revealAt = null;
    this.cutAt = -1; this.cutFrom = 0; this.focus = 0; this.scrub = 0; this.easedScrub = 0; this.autoFrom = 0; this.finger = null;
    this.el.style.removeProperty('--wb-scrub');
    this.marker.hidden = true;
    this.finishButton.hidden = true;
    this.note(0);
    this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.el.hidden = false;
    this.el.classList.remove('is-revealing');
    this.demo.el.inert = false;
    document.documentElement.classList.add('opening');
    for (const node of document.body.children) {
      if (!(node instanceof HTMLElement) || node === this.el || ['top','c'].includes(node.id)) continue;
      this.previousInert.set(node, node.inert); node.inert = true;
    }
    this.demo.reset(); this.translate(); this.el.scrollTop = 0; this.el.focus({preventScroll:true});
  }
  private moveReveal(delta: number) {
    if (!this.active || this.revealAt !== null) return;
    if (motion.reduced) { if (delta > .04) this.finish('enter'); return; }
    this.scrub = Math.max(0, Math.min(1, this.scrub + delta));
  }
  private reveal() {
    if (!this.active || this.revealAt !== null) return;
    if (motion.reduced) { this.finish('enter'); return; }
    this.autoFrom = this.easedScrub;
    this.revealAt = performance.now();
    this.el.classList.add('is-revealing');
    this.demo.el.inert = true;
    this.nav.querySelector('button')?.focus({preventScroll:true});
  }
  finish(end: OpeningEnd, notify = true) {
    if (!this.callback) return;
    const callback = this.callback;
    this.callback = null;
    this.revealAt = null;
    this.el.hidden = true;
    document.documentElement.classList.remove('opening');
    this.previousInert.forEach((inert,node) => { node.inert = inert; });
    this.previousInert.clear();
    this.previousFocus?.focus({preventScroll:true});
    if (notify) callback(end);
  }
  anchor(p: {x:number;y:number;vis:boolean}) {
    const show = this.active && this.demo.phase === 0 && this.revealAt === null &&
      p.vis && p.y > 80 && p.y < innerHeight - 80 &&
      (innerWidth > 760 ? p.x < innerWidth * .49 && p.x > 80 : p.y < innerHeight * .42 && p.x > 62 && p.x < innerWidth - 62);
    this.marker.hidden = !show;
    if (show) this.marker.style.transform = `translate3d(${Math.round(p.x)}px,${Math.round(p.y)}px,0) translate(-50%, -100%)`;
  }
  frame(now: number, narrow: boolean) {
    const lobby = this.lobby();
    this.easedScrub += (this.scrub - this.easedScrub) * .19;
    if (Math.abs(this.easedScrub - this.scrub) < .004) this.easedScrub = this.scrub;
    const time = this.revealAt === null ? 0 : Math.min(1,(now-this.revealAt)/Math.max(380,1500*(1-this.autoFrom)));
    const progress = this.revealAt === null ? this.easedScrub : motion.reduced ? 1 : this.autoFrom + time*(1-this.autoFrom);
    this.el.style.setProperty('--wb-scrub', (Math.min(1,progress*1.3)).toFixed(3));
    this.finishButton.hidden = progress < .35 || this.revealAt !== null;
    const ease = progress * progress * (3 - 2 * progress);
    // The bench already exists beside the entrance; both poses use the same live scene.
    const start: Pose = narrow ? [[-4.1,3.6,19.1],[-6.25,.25,12]] : [[-5.1,2.8,17.2],[-4.6,1.05,12]];
    const close: Pose = narrow ? [[-4.65,3.35,18.5],[-6.2,.18,12]] : [[-5.65,3.65,16.25],[-4.45,.85,11.6]];
    const f = this.cutAt < 0 ? 1 : Math.max(0,Math.min(1,(now-this.cutAt)/750));
    const cue = this.demo.phase === 1 ? 1 : this.demo.phase === 2 ? .72 : 0;
    if (this.revealAt === null && this.scrub === 0) this.focus = motion.reduced ? 0 : this.cutFrom + (cue-this.cutFrom)*f*f*(3-2*f);
    const blend = (a: P3, b: P3, t: number): P3 => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
    const pos = blend(blend(start[0],close[0],this.focus),lobby.cam[0],ease);
    pos[1] += Math.sin(Math.PI*ease) * 3.4;
    return {pos, look: blend(blend(start[1],close[1],this.focus),lobby.cam[1],ease), guide: lobby.guide,
      walking:false, wave:0, guideVisible:false, youVisible:false, done:progress >= 1};
  }
}
