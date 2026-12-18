import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {heroSlider,gccHeroScenes} from '../lib/hero-slider.mjs';
import {home} from '../lib/render.mjs';
const html=heroSlider();
assert.equal(gccHeroScenes.length,7);
assert.equal(new Set(gccHeroScenes.map(x=>x.slug)).size,7);
assert(!/<(?:video|canvas|source)(?:\s|>)/i.test(html));
assert(!/\.(?:mp4|webm)(?:["'?#]|$)/i.test(home()));
assert.equal((html.match(/data-gcc-slide(?:\s|>)/g)||[]).length,7);
assert.equal((html.match(/data-gcc-index=/g)||[]).length,7);
assert.equal((html.match(/data-state="active"/g)||[]).length,1);
for(const scene of gccHeroScenes)assert(existsSync('public/assets/hero-3d-'+scene.slug+'.webp'));
assert(!readdirSync('public/assets').some(x=>/\.(mp4|webm|mov)$/i.test(x)));
const css=readFileSync('public/theme.css','utf8');
assert(css.includes('perspective:')&&css.includes('rotateY(')&&css.includes('@keyframes gcc-camera-glide'));
const logic=readFileSync('public/expanded.js','utf8').split('/* V6 native slide engine:')[1];
assert(logic);assert(!logic.includes('.play()')&&!logic.includes('getImageData'));
class El {
  constructor(){this.dataset={};this.attributes={};this.listeners={};this.style={setProperty(){},transition:''};this.offsetWidth=1;this.hidden=false;this.textContent='';}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f);}
  fire(k,extra={}){for(const f of this.listeners[k]??[])f({preventDefault(){},...extra});}
  querySelector(s){return this.children?.[s]??null;}
  querySelectorAll(s){return this.groups?.[s]??[];}
  getBoundingClientRect(){return{left:0,top:0,width:400,height:200};}
  setPointerCapture(){}
}
function simulate(reduce=false){
  const root=new El,track=new El,prev=new El,next=new El,play=new El,controls=new El,status=new El,span=new El;
  play.children={span};const slides=gccHeroScenes.map(x=>{const s=new El;s.dataset.name=x.name;return s;});const dots=slides.map(()=>new El);
  root.children={'.hero-map-track':track,'.hero-map-controls':controls,'[data-gcc-prev]':prev,'[data-gcc-next]':next,'[data-gcc-play]':play,'.hero-slide-status':status};
  root.groups={'[data-gcc-slide]':slides,'[data-gcc-index]':dots};
  const doc=new El;doc.hidden=false;doc.children={'[data-gcc-slider]':root};
  const motion=new El;motion.matches=reduce;
  let timerId=0;const timers=new Map;
  const context={document:doc,window:{matchMedia:()=>motion},setTimeout:(fn,ms)=>{assert.equal(ms,4000);timers.set(++timerId,fn);return timerId;},clearTimeout:id=>timers.delete(id)};
  runInNewContext(logic.slice(logic.indexOf('*/')+2),context);
  function state(i){assert.equal(root.dataset.current,String(i));assert.equal(slides.filter(s=>s.dataset.state==='active').length,1);assert.equal(slides[i].attributes['aria-hidden'],'false');assert.equal(dots[i].attributes['aria-current'],'true');}
  function tick(){const active=[...timers.values()];timers.clear();assert.equal(active.length,1);active[0]();}
  state(0);assert.equal(controls.hidden,false);
  if(reduce){assert.equal(timers.size,0);play.fire('click');assert.equal(timers.size,1);tick();state(1);return;}
  assert.equal(timers.size,1);tick();state(1);prev.fire('click');state(0);prev.fire('click');state(6);next.fire('click');state(0);
  dots[3].fire('click');state(3);assert.match(status.textContent,/Qatar/);
  root.fire('keydown',{key:'End'});state(6);
  root.fire('keydown',{key:'ArrowRight'});state(0);
  track.fire('pointerdown',{pointerType:'touch',pointerId:1,clientX:300,clientY:120});
  track.fire('pointerup',{pointerType:'touch',pointerId:1,clientX:160,clientY:124});state(1);
  track.fire('pointerenter',{pointerType:'mouse'});assert.equal(timers.size,0);
  track.fire('pointerleave');assert.equal(timers.size,1);
  play.fire('click');assert.equal(timers.size,0);assert.equal(root.dataset.playing,'false');
  play.fire('click');assert.equal(timers.size,1);
  doc.hidden=true;doc.fire('visibilitychange');assert.equal(timers.size,0);
  doc.hidden=false;doc.fire('visibilitychange');assert.equal(timers.size,1);
}
simulate();simulate(true);
console.log('7 WebP slides; no video or canvas player; controller passed autoplay, wrapping, dots, arrows, swipe, keyboard, hover, visibility, pause, and reduced-motion checks.');
