// UX recorder: what people do on the 3D page, kept in this browser only (localStorage 'f4fUx'). Nothing is sent anywhere.
// It never starts by itself: every time the page is opened, someone has to press Start in the "Session recordings" window. ?ux=1, for testers, only
// opens that window.
// Never recorded: typed text, file names, mouse movement. ux-report.html reads the recordings, scores them and exports them to a file.
// One session: {id,start,build,design,w,h,touch,controls:[names],ev:[[ms since start,type,target,detail,place in the 3D view],...],track:[[ms, what changed in the view],...],rating,note}
// Stopping saves the session as a JSON file, and offers a link that replays it: the link itself holds the recording, so it needs no server
(()=>{'use strict';
const BUILD='__BUILD__',KEY='f4fUx',MAX=2e6,q=new URLSearchParams(location.search).get('ux');
const get=k=>{try{return localStorage.getItem(k)}catch(_){return null}},put=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(_){return false}},$=i=>document.getElementById(i);
let on=false;
let S=null,t0=0,dirty=false,pill=null,badWas='';
const all=()=>{try{const a=JSON.parse(get(KEY));return Array.isArray(a)?a:[]}catch(_){return[]}};
function save(){if(!dirty||!S||!S.ev.length)return;dirty=false;const a=all().filter(s=>s.id!==S.id);a.push(S);let t=JSON.stringify(a);while(t.length>MAX&&a.length>1){a.shift();t=JSON.stringify(a)}put(KEY,t)}
function add(type,target,detail){if(!on)return null;if(!S)begin();const e=[Math.round(performance.now()-t0),type,target];if(detail!==undefined)e.push(detail);S.ev.push(e);dirty=true;show();return e}
function begin(){t0=performance.now();S={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),start:new Date().toISOString(),build:BUILD,design:($('gearsel')||{}).value||'',w:innerWidth,h:innerHeight,touch:matchMedia('(pointer: coarse)').matches,controls:[],ev:[],track:[]};seen={}}
// ---- names for the things people use
const FIX={vlink2:'Copy link (on the 3D view)',vlink:'Copy link to this view',vtx:'Hide or show the title',pinbp:'Photo pinned to',pos:'Gear position',spd:'Animation speed',gearsel:'Gear geometry',photosel:'Match a photo',cv:'3D view',pvcv:'Part viewer',vresize:'3D view height'},HIT='button,a,select,input,textarea,label,summary,[role=button],canvas,#vresize,circle,.pp-mk,.pp-ov';
const clean=t=>String(t||'').replace(/\s+/g,' ').trim().slice(0,60);
function name(el){const c=el.closest(HIT);if(!c)return null;if(c.id&&FIX[c.id])return FIX[c.id];if(c.classList.contains('plrow'))return'Parts list: '+clean((c.querySelector('b')||c).textContent);if(c.classList.contains('rodlbl'))return'Part label: '+clean(c.textContent);
  if(c.closest('.pp-ov,.pp-mk,#lmov'))return'Match point';if(c.classList.contains('ptrow'))return'Points: '+clean((c.querySelector('.ptn')||c).textContent);
  if(c.matches('input[type=range]')){const l=c.closest('label');return clean(l&&l.querySelector('span').firstChild.textContent)||c.id}
  if(c.matches('label')&&c.control&&c.control!==c)return name(c.control);if(c.matches('select'))return clean(c.getAttribute('aria-label')||c.title||(c.labels&&c.labels[0]||{}).textContent||c.id);const x=clean(c.textContent);return clean(c.getAttribute('aria-label')||(x.length>1?x:c.title)||c.id)||c.tagName.toLowerCase()}
const mine=el=>!!(el instanceof Element&&(el.closest('[data-panel=rec],[data-opens=rec]'))),picked=()=>{const t=$('pvtag');return t&&!t.hidden?t.textContent:''};
// ---- presses: a tap, a double tap or a drag. Listens on the window first, so the viewer's own handlers cannot hide anything from it
let dn=null,last=null,burst=[];
addEventListener('pointerdown',e=>{if(play&&e.target instanceof Element&&e.target.closest('#view'))pauseReplay();if(!on||!e.isTrusted||mine(e.target)||!(e.target instanceof Element))return;dn={x:e.clientX,y:e.clientY,t:performance.now(),el:e.target,far:0,sel:picked(),pos:($('pos')||{}).value,mod:e.shiftKey?'shift':e.ctrlKey?'ctrl':e.altKey?'alt':'',id:e.pointerId}},true);
addEventListener('pointermove',e=>{if(dn&&e.pointerId===dn.id)dn.far=Math.max(dn.far,Math.hypot(e.clientX-dn.x,e.clientY-dn.y))},true);
addEventListener('pointercancel',()=>dn=null,true);
addEventListener('pointerup',e=>{const d=dn;dn=null;if(!d||!on||e.pointerId!==d.id||e.button>0)return;if(d.el.closest('.phead')&&!d.el.closest('button'))return;const n=name(d.el),c=d.el.closest(HIT),now=performance.now();
  if(d.far>=5){if(!n||!/^(3D view|Part viewer|3D view height|Match point)$/.test(n))return;let how=d.mod==='shift'?'translate':d.mod==='alt'?'nudge photo':'turn';
    if(n==='3D view'&&!d.mod&&($('play')||{getAttribute(){}}).getAttribute('aria-pressed')!=='true'&&($('pos')||{}).value!==d.pos)how='move gear';spot(add('drag',n,how),d);last=null;return}
  if(c&&c.matches('select,input[type=range]'))return;                       // their change event tells more
  burst=burst.filter(b=>now-b.t<1500&&Math.hypot(b.x-d.x,b.y-d.y)<24&&b.n===n);burst.push({t:now,x:d.x,y:d.y,n});
  if(burst.length===4&&!/^(Undo|Jump to)/.test(n||''))add('rage',n||'page text');
  if(!n){if(String(getSelection()).length)return;const b=d.el.closest('dt,dd,p,h1,h2,span,li,div'),t=b&&b.children.length<4?clean(b.textContent):'';add('dead',t||'empty space');return}
  if(last&&now-last.t<400&&last.n===n&&last.e[1]==='tap'){last.e[1]='dbl';last.miss=false;dirty=true;last=null;return}
  const ev=spot(add('tap',n),d),L=last={t:now,n,e:ev,miss:true};
  const pe=c.hasAttribute('aria-pressed')?'aria-pressed':c.hasAttribute('aria-expanded')?'aria-expanded':'';if(pe)setTimeout(()=>{if(c.isConnected){ev[3]=c.getAttribute(pe)==='true'?(pe==='aria-pressed'?'on':'open'):pe==='aria-pressed'?'off':'closed';dirty=true}},60);
  if(n==='3D view'&&!d.mod&&!d.sel)setTimeout(()=>{if(L.miss&&!picked()){ev[3]='nothing there';dirty=true}},600)},true);
addEventListener('click',e=>{if(on&&e.isTrusted&&e.detail===0&&!mine(e.target)&&e.target.closest){const n=name(e.target);if(n)add('key',n)}},true);   // Enter or Space on a control
addEventListener('change',e=>{if(!on||!e.isTrusted||mine(e.target))return;const c=e.target,n=name(c);if(!n)return;const r=c.type==='range',v=r?+c.value:c.matches('select')?clean((c.selectedOptions[0]||{}).textContent):undefined,p=S&&S.ev[S.ev.length-1];
  if(r&&p&&p[1]==='set'&&p[2]===n&&performance.now()-t0-p[0]<1500){p[3]=v;p[4]=(p[4]||1)+1;dirty=true;return}add('set',n,v)},true);
let zm=null,ctl=false;for(const t of ['keydown','keyup','pointermove'])addEventListener(t,e=>{ctl=t==='keydown'&&e.key==='Control'||e.ctrlKey},true);   // a pinch arrives as a scroll with Ctrl, though the key is up
addEventListener('wheel',e=>{if(!on||!(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)||!(e.target instanceof Element)||!e.target.closest('canvas,#view'))return;const n=e.target.closest('#pvcv')?'Part viewer':'3D view',now=performance.now(),how=e.altKey||(e.ctrlKey&&!ctl)?'zoom':e.ctrlKey?'turn':'translate';if(!zm||zm.n!==n||zm.how!==how||now-zm.t>800){if(how==='zoom')add('zoom',n);else add('drag',n,how)}zm={n,how,t:now}},{capture:true,passive:true});
addEventListener('keydown',e=>{if(!on||e.repeat||!e.isTrusted||mine(e.target)||(e.target.matches&&e.target.matches('input[type=text],textarea')))return;const k=(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'?(e.shiftKey?'Redo':'Undo'):e.key==='Escape'?'Esc':null;if(k)add('key',k+' (keyboard)')},true);
addEventListener('error',e=>{if(e.message)add('error',clean(e.message))});addEventListener('unhandledrejection',e=>add('error',clean(e.reason&&e.reason.message||e.reason)));
setInterval(()=>{if(!on)return;const v=$('vstatus'),b=v&&!v.hidden&&v.classList.contains('bad')?clean(v.textContent):'';if(b&&b!==badWas)add('error',b);badWas=b;
  if(S&&!S.controls.length&&document.querySelector('.plrow')){S.controls=[...new Set([...document.querySelectorAll('main button,main select,main input[type=range],main a')].filter(x=>!x.closest('[data-panel=rec],[data-opens=rec]')&&!x.closest('[hidden]:not(.panel)')&&!x.classList.contains('plrow')&&!x.classList.contains('rodlbl')).map(name).filter(Boolean)),'Part label','Parts list'];S.design=($('gearsel')||{}).value||S.design;dirty=true}
  save()},2000);
addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
// ---- how the view changes, five times a second and only when something did: enough to replay it. While the gear plays, its position is left out
let seen={};
function spot(e,d){const c=d.el.closest('canvas');if(e&&c){const r=c.getBoundingClientRect();e[3]=e[3]??null;e[4]=[+((d.x-r.left)/r.width).toFixed(3),+((d.y-r.top)/r.height).toFixed(3)]}return e}
function look(){if(!on||!S||!window.f4fView)return;const v=f4fView.read(),d={};if(v.gear==='file')return;for(const k in v){if(k==='pos'&&v.play)continue;const j=JSON.stringify(v[k]);if(seen[k]!==j){seen[k]=j;d[k]=v[k]}}
  if('sel' in d||'solo' in d){d.sel=v.sel;d.leg=v.leg;d.solo=v.solo}if(Object.keys(d).length){S.track.push([Math.round(performance.now()-t0),d]);dirty=true}}
setInterval(look,200);
// ---- a session as a file, and as a link
const two=n=>String(n).padStart(2,'0'),stamp=d=>`${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
function saveFile(s){const t=Date.parse(s.start),entries=s.ev.map(([ms,action,target,detail])=>({time:new Date(t+ms).toISOString(),seconds:+(ms/1000).toFixed(2),action,target,...(detail==null?{}:{detail})}));
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({f4fUx:1,entries,sessions:[s]},null,1)],{type:'application/json'}));a.download=`f4f-session-${stamp(new Date(t))}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
const b64=u=>{let t='';for(let i=0;i<u.length;i+=32768)t+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(t).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},un64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),pipe=async(u,x)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(x)).arrayBuffer());
async function replayLink(s){const {id,start,build,design,w,h,ev,track}=s,local=location.protocol==='file:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  return(local?'https://sbecker11.github.io/grumman-f4f-4-wildcat/cad-animation.html':location.origin+location.pathname)+'#replay='+b64(await pipe(new TextEncoder().encode(JSON.stringify({id,start,build,design,w,h,ev,track})),new CompressionStream('deflate-raw')))}
async function copyText(u){try{await navigator.clipboard.writeText(u);return true}catch(_){const a=document.createElement('textarea');a.value=u;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.remove();return ok}}
let done=null;                                                  // the session that was just stopped
function linkButton(s){const b=mk('button','Copy replay link',async()=>{let t='This browser cannot make the link';try{const u=await replayLink(s);t=await copyText(u)?(u.length>8000?'Copied. It is long: some apps cut it, so send the file instead':'Link copied'):'Could not copy'}catch(e){console.warn(e)}b.textContent=t;setTimeout(()=>b.textContent='Copy replay link',4000)});return b}
// ---- replay: opens from a link with #replay=... Long pauses are cut to one second
let play=null;const CUT=3000;
function mmss(ms){const s=Math.round(ms/1000);return Math.floor(s/60)+':'+two(s%60)}
async function openReplay(own){const m=/^#replay=([\w-]+)$/.exec(location.hash);if(!own&&!m)return;let s=own;try{if(!own)s=JSON.parse(new TextDecoder().decode(await pipe(un64(m[1]),new DecompressionStream('deflate-raw'))));
    const ok=x=>Array.isArray(x)&&Number.isFinite(x[0])&&x[0]>=0&&x[0]<864e5;if(!Array.isArray(s.ev)||!Array.isArray(s.track)||!s.ev.every(e=>ok(e)&&typeof e[1]==='string'&&typeof e[2]==='string')||!s.track.every(e=>ok(e)&&e[1]&&typeof e[1]==='object'))throw Error('not a session')}
  catch(e){f4fPanels.open('rec');bar();pill.append(mk('span',own?'This recording cannot be played.':'This replay link is damaged or was cut short.'),mk('button','Close',endReplay));return}
  if(on)flip(false);if(play)endReplay(true);window.f4fReplaying=true;
  f4fPanels.open('rec');
  const at=[...new Set([0,...s.ev.map(e=>e[0]),...s.track.map(e=>e[0])])].sort((a,b)=>a-b),map=[[0,0]];let T=0;for(let i=1;i<at.length;i++){const g=at[i]-at[i-1];T+=g>CUT&&!moving(s,at[i-1])?1000:g;map.push([at[i],T])}
  play={s,map,len:T+800,t:0,run:false,i:0,e:0,now:{},last:0,before:null,busy:false};replayBar();
  for(let i=0;i<150&&!window.f4fView;i++)await new Promise(r=>setTimeout(r,100));if(!play||!window.f4fView)return;play.before=f4fView.read();const v=document.getElementById('view');if(v)v.scrollIntoView({block:'center'});play.run=true;ended=null;play.last=performance.now();replayBar();list();requestAnimationFrame(step)}
function moving(s,t){let p=false;for(const [a,d] of s.track){if(a>t)break;if('play' in d)p=d.play}return p}     // the gear was running on its own: that is no pause
function real(t){const m=play.map;let i=m.length-1;while(i>0&&m[i][1]>t)i--;const a=m[i],b=m[i+1];return b?a[0]+(b[0]-a[0])*Math.min(1,(t-a[1])/(b[1]-a[1]||1)):a[0]+t-a[1]}
async function step(ts){const P=play;if(!P)return;requestAnimationFrame(step);const now=performance.now();if(P.run&&!P.busy)P.t=Math.min(P.len,P.t+now-P.last);P.last=now;if(P.busy||(!P.run&&!P.force))return;P.force=false;
  const t=real(P.t),d={};while(P.i<P.s.track.length&&P.s.track[P.i][0]<=t){Object.assign(d,P.s.track[P.i][1]);P.i++}Object.assign(P.now,d);
  if(d.gear&&d.gear!==f4fView.gear&&(window.GEAR_FILES||[]).some(g=>g.id===d.gear)){P.busy=true;try{await loadGear(d.gear)}catch(_){}P.busy=false;P.last=performance.now();if(play!==P)return;f4fView.set(P.now)}
  const a=P.s.track[P.i-1],b=P.s.track[P.i];if(a&&b&&b[0]-a[0]<450){const f=(t-a[0])/(b[0]-a[0]),mix=(x,y)=>x+(y-x)*f;                // glide between two readings
    if(b[1].cam&&P.now.cam&&!('photo' in b[1])&&b[1].cam.length===10)d.cam=P.now.cam.map((x,i)=>mix(x,b[1].cam[i]));if('pos' in b[1]&&!P.now.play&&P.now.pos!=null)d.pos=mix(P.now.pos,b[1].pos)}
  if(Object.keys(d).length)f4fView.set(d);
  while(P.e<P.s.ev.length&&P.s.ev[P.e][0]<=t){const e=P.s.ev[P.e++];if(!P.quiet)act(e)}P.quiet=false;
  const r=$('uxt');if(r&&document.activeElement!==r||P.run)if(r)r.value=P.t;const c=$('uxc');if(c)c.textContent=mmss(P.t)+' / '+mmss(P.len);if(P.t>=P.len&&P.run){P.run=false;ended=P.s.id;replayBar();list();finished()}}
// the end of a replay shows in three places: a note over the 3D view, a green bar, and a tick beside the recording in the list
let ended=null;
function finished(){const v=$('view');if(!v)return;for(const x of document.querySelectorAll('.uxend'))x.remove();const n=mk('div','✓ Replay finished'),q=v.getBoundingClientRect(),y0=Math.max(q.top,0),y1=Math.min(q.bottom,innerHeight);n.className='uxend';n.setAttribute('role','status');n.style.left=q.left+q.width/2+'px';n.style.top=(y1>y0?(y0+y1)/2:innerHeight/2)+'px';document.body.append(n);setTimeout(()=>n.remove(),2600)}
const SAY={tap:'clicked',dbl:'double-clicked',drag:'dragged',zoom:'zoomed',set:'set',key:'pressed',dead:'clicked, nothing there',rage:'clicked over and over',error:'error',end:'finished'};
function act(e){const [,k,n,d,p]=e;const c=$('uxa');const say=`${SAY[k]||k}: ${n}${d==null?'':' ('+d+')'}`;if(play)play.say=say;if(c)c.textContent=say;let r=null;
  if(Array.isArray(p)){const v=$(n==='Part viewer'?'pvcv':'cv');if(v){const q=v.getBoundingClientRect();r={x:q.left+q.width*p[0],y:q.top+q.height*p[1]}}}
  else{const el=[...document.querySelectorAll('main button,main select,main input,main a')].find(x=>x.getClientRects().length&&name(x)===n);if(el){const q=el.getBoundingClientRect();r={x:q.left+q.width/2,y:q.top+q.height/2,w:q.width,h:q.height}}}
  if(!r)return;const m=mk('div');m.className='uxmark';m.style.cssText=r.w?`left:${r.x-r.w/2-4}px;top:${r.y-r.h/2-4}px;width:${r.w+8}px;height:${r.h+8}px;border-radius:12px`:`left:${r.x-16}px;top:${r.y-16}px;width:32px;height:32px;border-radius:50%`;document.body.append(m);setTimeout(()=>m.remove(),900)}
function again(end){const P=play;if(!P)return;if(end){seek(0);ended=null}P.run=!P.run;P.last=performance.now();replayBar();list()}
function pauseReplay(){if(play&&play.run){play.run=false;replayBar();list()}}
function seek(t){const P=play;P.t=Math.max(0,Math.min(P.len,t));P.i=0;P.e=0;P.now={};P.say='';P.quiet=true;P.force=true;P.last=performance.now()}
function endReplay(keep){const P=play;play=null;window.f4fReplaying=false;if(pill)pill.classList.remove('end');if(P&&P.before&&window.f4fView)(P.before.gear===f4fView.gear?Promise.resolve():loadGear(P.before.gear)).then(()=>f4fView.set(P.before));if(keep===true)return;setTimeout(list,0);try{history.replaceState(null,'',location.pathname+location.search)}catch(_){}pill.textContent='';if(done)show()}
function bar(){if(!pill){pill=mk('div');pill.id='uxbar';pill.setAttribute('role','region');pill.setAttribute('aria-label','Recording and replay')}dock();pill.textContent=''}
function dock(){const d=$('uxlive');if(pill&&d&&pill.parentNode!==d)d.append(pill)}                 // the window is drawn anew for each gear design
function replayBar(){const P=play;bar();const end=P.t>=P.len;pill.classList.toggle('end',end);const r=mk('input');r.id='uxt';r.type='range';r.min=0;r.max=P.len;r.step=50;r.value=P.t;r.setAttribute('aria-label','Place in the replay');r.addEventListener('input',()=>{const w=P.run,e=pill.classList.contains('end');seek(+r.value);P.run=w&&P.t<P.len;if(e&&P.t<P.len){ended=null;pill.classList.remove('end');pill.querySelector('b').textContent='Replay';list()}});
  const c=mk('span',mmss(P.t)+' / '+mmss(P.len)),a=mk('p',P.say||'');c.id='uxc';a.id='uxa';const when=new Date(P.s.start);pill.append(mk('b',end?'✓ Replay finished':'Replay'),mk('span',isNaN(when)?'':when.toLocaleString([],{dateStyle:'medium',timeStyle:'short'})),mk('button',P.run?'Pause':end?'Replay':'Resume',()=>again(end)),r,c,mk('button','Close',endReplay),a)}
addEventListener('hashchange',()=>openReplay());
// ---- the dark strip in the window: says that it records, and asks one question at the end
const css=document.createElement('style');css.textContent='#uxbar:empty{display:none}#uxbar{margin-top:10px;display:flex;flex-wrap:wrap;gap:5px 7px;align-items:center;padding:8px 10px;border-radius:9px;background:#1c1d22;color:#fff;font:12px/1.35 system-ui,sans-serif}#uxbar button,#uxbar a{font:inherit;color:#fff;background:#3a3d46;border:0;border-radius:6px;padding:3px 8px;cursor:pointer;text-decoration:none}#uxbar button:hover,#uxbar a:hover{background:#555a66}#uxbar :focus-visible{outline:2px solid #ffe14d}#uxbar i{width:9px;height:9px;border-radius:50%;background:#ff5a4f}#uxbar p{margin:0;flex-basis:100%}#uxbar textarea{flex-basis:100%;font:inherit;border-radius:6px;border:0;padding:5px 7px;height:46px}#uxbar button[aria-pressed=true]{background:#1f63c6}#uxbar.end{background:#17693d}#uxbar.end button{background:#0f4f2d}.uxend{position:fixed;z-index:70;transform:translate(-50%,-50%);pointer-events:none;padding:14px 24px;border-radius:12px;background:#17693d;color:#fff;font:700 20px/1.2 system-ui,sans-serif;box-shadow:0 4px 24px #0007;animation:uxe 2.6s ease both}@keyframes uxe{0%{opacity:0}8%,75%{opacity:1}100%{opacity:0}}#uxt{flex:1 1 120px;min-width:0;accent-color:#ffe14d}#uxa:empty{display:none}.uxmark{position:fixed;z-index:70;pointer-events:none;border:3px solid #ffe14d;box-shadow:0 0 0 2px #0008;animation:uxm .9s ease-out forwards}@keyframes uxm{to{opacity:0;transform:scale(1.25)}}@media print{#uxbar{display:none}}';document.head.append(css);
const mk=(t,x,f)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(f)e.addEventListener('click',f);return e};
let asking=false;
function show(){if(play)return;if(!pill)bar();
  if(asking)return;const n=pill.querySelector('#uxn');if(on&&n){n.textContent=(S?S.ev.length:0)+' actions';return}pill.textContent='';
  if(on){const c=mk('span','Recording · '),k=mk('b',(S?S.ev.length:0)+' actions');k.id='uxn';c.append(k);pill.append(mk('i'),c,mk('button','Finish',ask))}
  else{if(done)pill.append(mk('span','Session saved as a file'),linkButton(done))}}
function keep(){look();if(S&&S.ev.length){S.len=Math.round(performance.now()-t0);dirty=true}save();if(S&&S.ev.length){done=S;saveFile(S);when=`Recorded ${dt(S.start)} · ${mmss(S.len)} long · ${S.ev.length} action${S.ev.length===1?'':'s'}`}else when='Nothing was recorded'}
function flip(v){if(v){done=null;if(play)endReplay(true)}else keep();on=v;S=null;asking=false;if(v){begin();when='Recording since '+dt(S.start)}if(pill)pill.textContent='';show();panel();list()}
// the button in the page's panel, which the viewer draws anew for each gear design
function panel(){if(!$('uxrec'))return;dock();for(const b of document.querySelectorAll('[data-opens=rec]'))b.classList.toggle('live',on);$('uxstart').setAttribute('aria-pressed',on);$('uxstop').disabled=!on;const p=$('uxwhen');if(p.textContent!==when)p.textContent=when;if(!$('uxbox').firstChild||listOn!==on)list()}
// ---- the recordings kept in this browser: shown or hidden, and the chosen one played or deleted
let open=false,chosen=null,listOn=null;
const length=s=>s.len>0?s.len:Math.max(0,...s.ev.map(e=>e[0]),...(s.track||[]).map(e=>e[0]));
function list(focus){const box=$('uxbox');if(!box)return;listOn=on;const L=all().filter(s=>!(S&&s.id===S.id)&&Array.isArray(s.ev)&&!isNaN(Date.parse(s.start))).sort((a,b)=>a.start<b.start?1:-1),c=L.find(s=>s.id===chosen)||null,y=box.querySelector('ul')?box.querySelector('ul').scrollTop:0;box.textContent='';if(!c)chosen=null;
  const t=mk('button',`${open?'Hide':'Show'} session recordings (${L.length})`,()=>{open=!open;list('t')}),d=mk('div');t.setAttribute('aria-expanded',open);t.setAttribute('aria-controls','uxrecs');d.id='uxrecs';d.hidden=!open;box.append(t,d);
  if(!L.length)d.append(mk('p','No recordings in this browser yet.'));
  else{const u=mk('ul');for(const s of L){const b=mk('button',null,()=>{chosen=chosen===s.id?null:s.id;list('c'+s.id)}),li=mk('li');b.setAttribute('aria-pressed',s.id===chosen);b.append(mk('span',new Date(s.start).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'})),mk('span',play&&play.s.id===s.id&&play.t<play.len?(play.run?'▶ Replaying':'❚❚ Paused'):ended===s.id?'✓ Finished':`${mmss(length(s))} · ${s.ev.length} action${s.ev.length===1?'':'s'}`));if(ended===s.id)b.classList.add('done');b.dataset.id='c'+s.id;li.append(b);u.append(li)}
    const can=!!(c&&c.track&&c.track.length),mineNow=!!(play&&c&&play.s.id===c.id),p=mk('button',mineNow&&play.run?'Pause':mineNow&&play.t<play.len?'Resume':'Replay',()=>mineNow?again(play.t>=play.len):openReplay(c)),x=mk('button','Delete',()=>{if(x.dataset.sure){put(KEY,JSON.stringify(all().filter(s=>s.id!==c.id)));if(done&&done.id===c.id){done=null;if(pill&&!play&&!on)show()}chosen=null;when='';list('t');return}x.dataset.sure=1;x.textContent='Delete for good?';setTimeout(()=>{delete x.dataset.sure;x.textContent='Delete'},4000)}),w=mk('div');w.className='uxdo';
    p.disabled=!can||on;p.title=!c?'Choose a recording first':on?'Stop recording first':can?'':'Recorded before replays existed, so it cannot be played';x.disabled=!c;x.title=c?'':'Choose a recording first';w.append(p,x);d.append(u,w);u.scrollTop=y}
  const f=focus==='t'?t:focus?[...box.querySelectorAll('li button')].find(b=>b.dataset.id===focus):null;if(f)f.focus({preventScroll:true})}
addEventListener('storage',e=>{if(e.key===KEY)list()});
let when='';                                                     // the line under Start and Stop: when this session was recorded
const dt=t=>new Date(t).toLocaleString([],{dateStyle:'medium',timeStyle:'medium'});
setInterval(panel,400);document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#uxstart,#uxstop');if(b&&(b.id==='uxstart')!==on)flip(!on)});
function ask(){asking=true;pill.textContent='';let r=0;pill.append(mk('p','How easy was this page to use? 1 = very hard, 7 = very easy'));const bs=[1,2,3,4,5,6,7].map(i=>{const b=mk('button',i,()=>{r=i;bs.forEach(x=>x.setAttribute('aria-pressed',x===b))});b.setAttribute('aria-pressed','false');return b});
  const t=mk('textarea');t.placeholder='What got in your way? (optional)';t.setAttribute('aria-label','What got in your way? Optional');t.maxLength=500;
  pill.append(...bs,t,mk('button','Save and see the report',()=>{if(!S)begin();if(r)S.rating=r;if(t.value.trim())S.note=t.value.trim();if(!S.ev.length)S.ev.push([0,'end','rating']);dirty=true;keep();S=null;on=false;setTimeout(()=>location.href='ux-report.html',600)}),mk('button','Back',()=>{asking=false;pill.textContent='';show()}));bs[0].focus()}
{const go=()=>{if(q==='1')f4fPanels.open('rec');openReplay()};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go()}   // once the viewer's own scripts have run
})();
