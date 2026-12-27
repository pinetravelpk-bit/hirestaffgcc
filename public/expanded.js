(function(){document.addEventListener('toggle',e=>{if(e.target.matches?.('.mega-dropdown')&&e.target.open)document.querySelectorAll('.mega-dropdown[open]').forEach(n=>{if(n!==e.target)n.open=false})},true);document.addEventListener('click',e=>{if(!e.target.closest('.mega-dropdown'))document.querySelectorAll('.mega-dropdown[open]').forEach(n=>n.open=false)});document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.mega-dropdown[open]').forEach(n=>{n.open=false;n.querySelector('summary').focus()})});document.addEventListener('input',e=>{if(!e.target.matches('[data-directory-search]'))return;const box=e.target.closest('.directory-section'),q=e.target.value.trim().toLowerCase();let count=0;box.querySelectorAll('.directory-card').forEach(n=>{n.hidden=!n.textContent.toLowerCase().includes(q);if(!n.hidden)count++});box.querySelector('[data-directory-empty]').hidden=!!count});document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('[data-calc]'))return;e.preventDefault();const v=Object.fromEntries(new FormData(f));const n=k=>Number(v[k]);let result;switch(f.dataset.calc){case 'salary-calculator':result=n('basic')+n('allowance')-n('deductions');break;case 'recruitment-cost-calculator':result=n('count')*n('rate')+n('other');break;case 'staffing-cost-calculator':result=n('count')*n('rate')*n('months')+n('other');break;case 'currency-salary-converter':result=n('basic')*n('rate');break;case 'overtime-calculator':result=n('rate')*n('hours')*n('multiplier');break;case 'end-of-service-gratuity-calculator':result=n('rate')*n('years')*n('days');break;case 'annual-leave-calculator':result=n('days')*n('months')/12-n('used');break;case 'notice-period-calculator':{const dt=new Date(v.start+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()+n('days'));result=Number.isFinite(dt.getTime())?dt.toISOString().slice(0,10):'Invalid date';break}}f.querySelector('output').textContent='Estimate: '+(typeof result==='number'?(Number.isFinite(result)?result.toLocaleString(undefined,{maximumFractionDigits:2}):'Invalid input'):result);});})();
;document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('[data-brief]'))return;e.preventDefault();const values=[...new FormData(f)].map(([k,v])=>k+': '+v).join('\n\n');const file=new Blob(['HireStaff GCC — local draft\n\n'+values+'\n\nNot submitted. Confirm actual service and employment requirements before use.'],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(file);const link=document.createElement('a');link.href=url;link.download='hirestaff-gcc-draft.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);f.querySelector('output').textContent='Local draft prepared. No information was submitted.';});



/* V6 native slide engine: image artwork + CSS 3D transforms, never media playback. */
;(() => {
  const root=document.querySelector('[data-gcc-slider]');
  if(!root||root.dataset.gccReady)return;
  root.dataset.gccReady='true';
  const track=root.querySelector('.hero-map-track');
  const slides=Array.from(root.querySelectorAll('[data-gcc-slide]'));
  const dots=Array.from(root.querySelectorAll('[data-gcc-index]'));
  const controls=root.querySelector('.hero-map-controls');
  const prev=root.querySelector('[data-gcc-prev]'),next=root.querySelector('[data-gcc-next]'),play=root.querySelector('[data-gcc-play]');
  const status=root.querySelector('.hero-slide-status');
  if(slides.length<2||dots.length!==slides.length||!track||!prev||!next||!play||!controls||!status)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration=4000, count=slides.length;
  let index=0,requested=!motion.matches,hovered=false,visible=true,timer=0,pointer=null;
  const wrap=i=>(i+count)%count;
  function render(manual=false){
    slides.forEach((slide,i)=>{
      const active=i===index;
      slide.dataset.state=active?'active':i===wrap(index-1)?'previous':i===wrap(index+1)?'next':'away';
      slide.setAttribute('aria-hidden',String(!active));
      dots[i].setAttribute('aria-current',String(active));
    });
    root.dataset.current=String(index);
    if(manual)status.textContent=slides[index].dataset.name+', '+(index+1)+' of '+count;
  }
  function updateTimer(){
    clearTimeout(timer);timer=0;
    const running=requested&&!hovered&&visible&&!document.hidden;
    root.dataset.playing=String(running);
    root.dataset.requested=String(requested);
    const label=requested?'Pause automatic slides':'Play automatic slides';
    play.setAttribute('aria-label',label);play.title=label;play.setAttribute('aria-pressed',String(!requested));
    play.querySelector('span').textContent=requested?'Ⅱ':'▶';
    if(running)timer=setTimeout(()=>select(index+1,false),duration);
  }
  function select(i,manual=true){
    const target=wrap(i);
    if(target!==index){
      // Position non-adjacent selections just offstage before the entrance.
      if(target!==wrap(index+1)&&target!==wrap(index-1)){
        slides[target].style.transition='none';
        slides[target].dataset.state=target>index?'next':'previous';
        void slides[target].offsetWidth;
        slides[target].style.transition='';
      }
      index=target;render(manual);
    }
    updateTimer();
  }
  prev.addEventListener('click',()=>select(index-1));
  next.addEventListener('click',()=>select(index+1));
  dots.forEach((dot,i)=>dot.addEventListener('click',()=>select(i)));
  play.addEventListener('click',()=>{requested=!requested;hovered=false;updateTimer();});
  root.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'){e.preventDefault();select(index-1);}
    if(e.key==='ArrowRight'){e.preventDefault();select(index+1);}
    if(e.key==='Home'){e.preventDefault();select(0);}
    if(e.key==='End'){e.preventDefault();select(count-1);}
  });
  track.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;updateTimer();}});
  track.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||motion.matches)return;
    const r=track.getBoundingClientRect();if(!r.width||!r.height)return;
    const x=Math.max(-1,Math.min(1,(e.clientX-r.left)/r.width*2-1));
    const y=Math.max(-1,Math.min(1,(e.clientY-r.top)/r.height*2-1));
    root.style.setProperty('--map-yaw',(x*8).toFixed(2)+'deg');
    root.style.setProperty('--map-pitch',(-y*5).toFixed(2)+'deg');
  });
  track.addEventListener('pointerleave',()=>{hovered=false;root.style.setProperty('--map-yaw','0deg');root.style.setProperty('--map-pitch','0deg');updateTimer();});
  track.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||e.pointerType==='pen'||e.button===0){pointer={id:e.pointerId,x:e.clientX,y:e.clientY};track.setPointerCapture?.(e.pointerId);}
  });
  track.addEventListener('pointerup',e=>{
    if(!pointer||pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=null;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3)select(index+(dx<0?1:-1));
  });
  track.addEventListener('pointercancel',()=>{pointer=null;});
  document.addEventListener('visibilitychange',updateTimer);
  motion.addEventListener?.('change',()=>{if(motion.matches)requested=false;updateTimer();});
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;updateTimer();},{threshold:.08}).observe(root);
  controls.hidden=false;render();updateTimer();
})();
;(function(){var g=document.querySelector('.services .service-grid');if(!g||!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var first=true;var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){if(e.target.classList.contains('svc-wait'))e.target.classList.add('is-in');io.unobserve(e.target)}else if(first){e.target.classList.add('svc-wait')}});first=false},{threshold:.12});g.querySelectorAll('.svc-v8').forEach(function(c){io.observe(c)})})();
;(function(){if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;var els=document.querySelectorAll('.candidates .cand-v8,.aud-v8 .aud-card');if(!els.length)return;var first=true;var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){if(e.target.classList.contains('reveal-wait'))e.target.classList.add('is-in');io.unobserve(e.target)}else if(first){e.target.classList.add('reveal-wait')}});first=false},{threshold:.12});els.forEach(function(c){io.observe(c)})})();
;(function(){
document.documentElement.classList.add('cl-js');
function reveal(){var els=document.querySelectorAll('.cl-reveal:not(.cl-in)');if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('cl-in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('cl-in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.08});els.forEach(function(e){io.observe(e)})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',reveal);else reveal();setTimeout(function(){document.querySelectorAll('.cl-reveal').forEach(function(e){var r=e.getBoundingClientRect();if(r.top<innerHeight)e.classList.add('cl-in')})},1200);
document.addEventListener('submit',function(e){var f=e.target;if(!f.matches||!f.matches('.cl-form'))return;e.preventDefault();
var note=f.querySelector('.cl-form-note'),btn=f.querySelector('[type=submit]');var body=Object.fromEntries(new FormData(f));
body.type=f.dataset.lead==='partner'?'partnership':f.dataset.lead==='candidate'?'job seeker':'staff request';body.page=f.dataset.page||location.pathname;
btn.disabled=true;var say=f.dataset;note.textContent=say.sending||'Sending…';
fetch('/api/lead',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json()}).then(function(r){if(!r.ok)throw new Error(r.error||'');f.reset();note.textContent=say.done||'Thank you. We have received your request and will contact you soon.'}).catch(function(x){note.textContent=say.failed||((x instanceof SyntaxError||x instanceof TypeError||!x.message)?'Sorry, this could not be sent. Please try again in a moment.':x.message)}).finally(function(){btn.disabled=false});
});
})();

// Explainer video: jump to a chapter, also from a ?t= link
(function(){function play(t,go){var v=document.getElementById('explainer');if(!v)return;var set=function(){v.currentTime=t};if(v.readyState>0)set();else{v.addEventListener('loadedmetadata',set,{once:true});if(!go){v.preload='metadata';v.load()}}if(go){var r=v.play();if(r&&r.catch)r.catch(function(){})}}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-video-at]');if(!b)return;play(+b.dataset.videoAt,true);var v=document.getElementById('explainer');if(v&&v.getBoundingClientRect().top<0)v.scrollIntoView({behavior:'smooth',block:'center'})});
var t=/[?&]t=(\d+)/.exec(location.search);if(t){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){play(+t[1],false)});else play(+t[1],false)}})();
