// UX recorder: what people do on the 3D page, kept in this browser only (localStorage 'f4fUx'). Nothing is sent anywhere.
// On by itself when the page is opened from disk or localhost. On the public site it runs only for a visitor who opens the page with ?ux=1; ?ux=0 stops it.
// Never recorded: typed text, file names, mouse movement. ux-report.html reads the recordings, scores them and exports them to a file.
// One session: {id,start,build,design,w,h,touch,controls:[names],ev:[[ms since start,type,target,detail],...],rating,note}
(()=>{'use strict';
const BUILD='__BUILD__',KEY='f4fUx',ON='f4fUxOn',MAX=2e6,q=new URLSearchParams(location.search).get('ux'),home=location.protocol==='file:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const get=k=>{try{return localStorage.getItem(k)}catch(_){return null}},put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(_){return false}},$=i=>document.getElementById(i);
if(q==='1'||q==='0')put(ON,q);
let on=q==='1'||(q!=='0'&&(get(ON)??(home?'1':'0'))==='1');
if(!on&&!home&&q===null&&get(ON)===null)return;                 // an ordinary visitor: no recording and no button
let S=null,t0=0,dirty=false,pill=null,badWas='';
const all=()=>{try{const a=JSON.parse(get(KEY));return Array.isArray(a)?a:[]}catch(_){return[]}};
function save(){if(!dirty||!S||!S.ev.length)return;dirty=false;const a=all().filter(s=>s.id!==S.id);a.push(S);let t=JSON.stringify(a);while(t.length>MAX&&a.length>1){a.shift();t=JSON.stringify(a)}put(KEY,t)}
function add(type,target,detail){if(!on)return null;if(!S)begin();const e=[Math.round(performance.now()-t0),type,target];if(detail!==undefined)e.push(detail);S.ev.push(e);dirty=true;show();return e}
function begin(){t0=performance.now();S={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),start:new Date().toISOString(),build:BUILD,design:($('gearsel')||{}).value||'',w:innerWidth,h:innerHeight,touch:matchMedia('(pointer: coarse)').matches,controls:[],ev:[]}}
// ---- names for the things people use
const FIX={vlink2:'Copy link (on the 3D view)',vlink:'Copy link to this view',vtx:'Hide or show the title',pinbp:'Photo pinned to',pos:'Gear position',spd:'Animation speed',gearsel:'Gear geometry',photosel:'Match a photo',cv:'3D view',pvcv:'Part viewer',vresize:'3D view height'},HIT='button,a,select,input,textarea,label,summary,[role=button],canvas,#vresize,circle,.pp-mk,.pp-ov';
const clean=t=>String(t||'').replace(/\s+/g,' ').trim().slice(0,60);
function name(el){const c=el.closest(HIT);if(!c)return null;if(c.id&&FIX[c.id])return FIX[c.id];if(c.classList.contains('plrow'))return'Parts list: '+clean((c.querySelector('b')||c).textContent);if(c.classList.contains('rodlbl'))return'Part label: '+clean(c.textContent);
  if(c.closest('.pp-ov,.pp-mk,#lmov'))return'Match point';if(c.classList.contains('ptrow'))return'Points: '+clean((c.querySelector('.ptn')||c).textContent);
  if(c.matches('input[type=range]')){const l=c.closest('label');return clean(l&&l.querySelector('span').firstChild.textContent)||c.id}
  if(c.matches('label')&&c.control&&c.control!==c)return name(c.control);if(c.matches('select'))return clean(c.getAttribute('aria-label')||c.title||(c.labels&&c.labels[0]||{}).textContent||c.id);const x=clean(c.textContent);return clean(c.getAttribute('aria-label')||(x.length>1?x:c.title)||c.id)||c.tagName.toLowerCase()}
const mine=el=>!!(pill&&el instanceof Node&&pill.contains(el)),picked=()=>{const t=$('pvtag');return t&&!t.hidden?t.textContent:''};
// ---- presses: a tap, a double tap or a drag. Listens on the window first, so the viewer's own handlers cannot hide anything from it
let dn=null,last=null,burst=[];
addEventListener('pointerdown',e=>{if(!on||!e.isTrusted||mine(e.target)||!(e.target instanceof Element))return;dn={x:e.clientX,y:e.clientY,t:performance.now(),el:e.target,far:0,sel:picked(),pos:($('pos')||{}).value,mod:e.shiftKey?'shift':e.ctrlKey?'ctrl':e.altKey?'alt':'',id:e.pointerId}},true);
addEventListener('pointermove',e=>{if(dn&&e.pointerId===dn.id)dn.far=Math.max(dn.far,Math.hypot(e.clientX-dn.x,e.clientY-dn.y))},true);
addEventListener('pointercancel',()=>dn=null,true);
addEventListener('pointerup',e=>{const d=dn;dn=null;if(!d||!on||e.pointerId!==d.id||e.button>0)return;const n=name(d.el),c=d.el.closest(HIT),now=performance.now();
  if(d.far>=5){if(!n||!/^(3D view|Part viewer|3D view height|Match point)$/.test(n))return;let how=d.mod==='shift'?'translate':d.mod==='alt'?'nudge photo':'turn';
    if(n==='3D view'&&!d.mod&&($('play')||{getAttribute(){}}).getAttribute('aria-pressed')!=='true'&&($('pos')||{}).value!==d.pos)how='move gear';add('drag',n,how);last=null;return}
  if(c&&c.matches('select,input[type=range]'))return;                       // their change event tells more
  burst=burst.filter(b=>now-b.t<1500&&Math.hypot(b.x-d.x,b.y-d.y)<24&&b.n===n);burst.push({t:now,x:d.x,y:d.y,n});
  if(burst.length===4&&!/^(Undo|Jump to)/.test(n||''))add('rage',n||'page text');
  if(!n){if(String(getSelection()).length)return;const b=d.el.closest('dt,dd,p,h1,h2,span,li,div'),t=b&&b.children.length<4?clean(b.textContent):'';add('dead',t||'empty space');return}
  if(last&&now-last.t<400&&last.n===n&&last.e[1]==='tap'){last.e[1]='dbl';last.miss=false;dirty=true;last=null;return}
  const ev=add('tap',n),L=last={t:now,n,e:ev,miss:true};
  if(c.hasAttribute('aria-pressed'))setTimeout(()=>{if(c.isConnected){ev[3]=c.getAttribute('aria-pressed')==='true'?'on':'off';dirty=true}},60);
  if(n==='3D view'&&!d.mod&&!d.sel)setTimeout(()=>{if(L.miss&&!picked()){ev[3]='nothing there';dirty=true}},600)},true);
addEventListener('click',e=>{if(on&&e.isTrusted&&e.detail===0&&!mine(e.target)&&e.target.closest){const n=name(e.target);if(n)add('key',n)}},true);   // Enter or Space on a control
addEventListener('change',e=>{if(!on||!e.isTrusted||mine(e.target))return;const c=e.target,n=name(c);if(!n)return;const r=c.type==='range',v=r?+c.value:c.matches('select')?clean((c.selectedOptions[0]||{}).textContent):undefined,p=S&&S.ev[S.ev.length-1];
  if(r&&p&&p[1]==='set'&&p[2]===n&&performance.now()-t0-p[0]<1500){p[3]=v;p[4]=(p[4]||1)+1;dirty=true;return}add('set',n,v)},true);
let zm=null;addEventListener('wheel',e=>{if(!on||!(e.target instanceof Element)||!e.target.closest('canvas,#view'))return;const n=e.target.closest('#pvcv')?'Part viewer':'3D view',now=performance.now();if(!zm||zm.n!==n||now-zm.t>800)add('zoom',n);zm={n,t:now}},{capture:true,passive:true});
addEventListener('keydown',e=>{if(!on||e.repeat||!e.isTrusted||mine(e.target)||(e.target.matches&&e.target.matches('input[type=text],textarea')))return;const k=(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'?(e.shiftKey?'Redo':'Undo'):e.key==='Escape'?'Esc':null;if(k)add('key',k+' (keyboard)')},true);
addEventListener('error',e=>{if(e.message)add('error',clean(e.message))});addEventListener('unhandledrejection',e=>add('error',clean(e.reason&&e.reason.message||e.reason)));
setInterval(()=>{if(!on)return;const v=$('vstatus'),b=v&&!v.hidden&&v.classList.contains('bad')?clean(v.textContent):'';if(b&&b!==badWas)add('error',b);badWas=b;
  if(S&&!S.controls.length&&document.querySelector('.plrow')){S.controls=[...new Set([...document.querySelectorAll('main button,main select,main input[type=range],main a')].filter(x=>!x.closest('[hidden]')&&!x.classList.contains('plrow')&&!x.classList.contains('rodlbl')&&x.getClientRects().length).map(name).filter(Boolean)),'Part label','Parts list'];S.design=($('gearsel')||{}).value||S.design;dirty=true}
  save()},2000);
addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
// ---- the small bar at the bottom left: says that it records, and asks one question at the end
const css=document.createElement('style');css.textContent='#uxbar{position:fixed;left:10px;bottom:10px;z-index:50;display:flex;flex-wrap:wrap;gap:5px 7px;align-items:center;max-width:min(430px,calc(100vw - 20px));padding:4px 8px;border-radius:9px;background:#1c1d22;color:#fff;font:12px/1.35 system-ui,sans-serif;box-shadow:0 2px 10px #0005}#uxbar button,#uxbar a{font:inherit;color:#fff;background:#3a3d46;border:0;border-radius:6px;padding:3px 8px;cursor:pointer;text-decoration:none}#uxbar button:hover,#uxbar a:hover{background:#555a66}#uxbar :focus-visible{outline:2px solid #ffe14d}#uxbar i{width:9px;height:9px;border-radius:50%;background:#ff5a4f}#uxbar p{margin:0;flex-basis:100%}#uxbar textarea{flex-basis:100%;font:inherit;border-radius:6px;border:0;padding:5px 7px;height:46px}#uxbar button[aria-pressed=true]{background:#1f63c6}@media print{#uxbar{display:none}}';document.head.append(css);
const mk=(t,x,f)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(f)e.addEventListener('click',f);return e};
let asking=false;
function show(){if(!pill){pill=mk('div');pill.id='uxbar';pill.setAttribute('role','region');pill.setAttribute('aria-label','UX recording');document.body.append(pill)}
  if(asking)return;const n=pill.querySelector('#uxn');if(on&&n){n.textContent=(S?S.ev.length:0)+' actions';return}pill.textContent='';
  if(on){const c=mk('span','Recording on this device · '),k=mk('b',(S?S.ev.length:0)+' actions');k.id='uxn';c.append(k);pill.append(mk('i'),c,mk('button','Finish',ask),mk('button','Stop',()=>flip(false)))}
  else pill.append(mk('button','Record UX',()=>flip(true)),report())}
const report=()=>{const a=mk('a','Report');a.href='ux-report.html';return a};
function flip(v){if(!v)save();on=v;put(ON,v?'1':'0');S=null;asking=false;pill.textContent='';show()}
function ask(){asking=true;pill.textContent='';let r=0;pill.append(mk('p','How easy was this page to use? 1 = very hard, 7 = very easy'));const bs=[1,2,3,4,5,6,7].map(i=>{const b=mk('button',i,()=>{r=i;bs.forEach(x=>x.setAttribute('aria-pressed',x===b))});b.setAttribute('aria-pressed','false');return b});
  const t=mk('textarea');t.placeholder='What got in your way? (optional)';t.setAttribute('aria-label','What got in your way? Optional');t.maxLength=500;
  pill.append(...bs,t,mk('button','Save and see the report',()=>{if(!S)begin();if(r)S.rating=r;if(t.value.trim())S.note=t.value.trim();if(!S.ev.length)S.ev.push([0,'end','rating']);dirty=true;save();S=null;location.href='ux-report.html'}),mk('button','Back',()=>{asking=false;pill.textContent='';show()}));bs[0].focus()}
if(on)begin();show();
})();
