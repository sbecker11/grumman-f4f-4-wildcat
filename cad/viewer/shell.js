// The page's frame: title, 3D view, panel and gear dropdown. It appears at once and stays up, whether or not a gear geometry is loaded.
// Loading another geometry keeps the current one on screen until the new one is ready, then swaps them between two screen updates.
// startViewer() is called by the page once the 3D library is there; drawGear() (viewer.js) draws one geometry in the frame.
// Dark theme when the system asks for it, and also when Chrome's "auto dark mode" would repaint the page: that flattens the
// selected buttons, so the page switches to its own dark colours and opts out ("only" in color-scheme).
(()=>{const h=document.documentElement,q=matchMedia('(prefers-color-scheme: dark)'),t=document.createElement('div');
 t.style.cssText='display:none;background-color:canvas;color-scheme:light';h.appendChild(t);const forced=getComputedStyle(t).backgroundColor!=='rgb(255, 255, 255)';t.remove();
 const set=()=>h.classList.toggle('dark',q.matches||forced);set();q.addEventListener('change',set)})();
const MARKUP=__MARKUP__,VIEWER_KEY='f4fViewer',FILE_KEY='f4fGeometry';
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);return true}catch(_){return null}};
let gearNow=null,life=null,loadNo=0,stateMem=null,fileGear=null;
const gearFiles=window.GEAR_FILES||[],gearCache={};
function readState(){if(stateMem)return stateMem;try{const s=JSON.parse(store(VIEWER_KEY));return s&&s.version===1?s:null}catch(_){return null}}
function writeState(s){stateMem=s;store(VIEWER_KEY,JSON.stringify(s))}
const el=i=>document.getElementById(i);
function setStatus(t,bad){const s=el('vstatus');s.textContent=t||'';s.hidden=!t;s.classList.toggle('bad',!!bad)}
function setFrame(g){                                        // a fresh frame for geometry g, or an empty one
  const plain=s=>String(s||'').replace(/<[^>]*>/g,'').replace(/[<>&]/g,''),none={title:'F4F landing gear',subtitle:'with fully articulated landing gear',intro:'Pick a gear geometry in the panel to load it.'},d=g||none;
  const t=document.createElement('template');t.innerHTML=MARKUP.replace(/{{(\w+)}}/g,(_,k)=>d.fromFile?plain(d[k]):d[k]);
  const m=t.content.querySelector('main'),old=document.querySelector('main'),y=scrollY,top=old?el('view').getBoundingClientRect().top:null,hadFocus=document.activeElement&&document.activeElement.id==='gearsel';
  if(old)old.replaceWith(m);else document.body.prepend(m);
  const h=+store('f4fViewH');if(h>=300)el('view').style.height=h+'px';
  m.classList.toggle('nomodel',!g);if(!g)for(const e of m.querySelectorAll('.ctl,.pp,#ppbox,#photosel'))e.inert=true;
  document.title=g?g.title+' · F4F gear':'F4F gear';fillGears(g?g.id:'');scrollTo(0,y);if(top!==null)scrollBy(0,el('view').getBoundingClientRect().top-top);   // a longer or shorter summary does not move the 3D view on screen
  if(hadFocus)el('gearsel').focus({preventScroll:true})}
function fillGears(id){const sel=el('gearsel');sel.textContent='';const opt=(v,t,off)=>{const o=document.createElement('option');o.value=v;o.textContent=t;o.disabled=!!off;sel.append(o)};
  if(!id)opt('','Choose a geometry…',true);for(const g of gearFiles)opt(g.id,g.name);if(fileGear)opt('file',(fileGear.name||'Geometry')+' (from '+fileGear.fromFile+')');opt('load','Load a geometry file…');sel.value=id;
  el('gearfile').textContent=!id?'':id==='file'?fileGear.fromFile+', loaded from your computer':'docs/gear-data/'+id+'.js'}
function getGear(id){                                        // the geometry with this id, as a promise
  if(id==='file')return fileGear?Promise.resolve(fileGear):Promise.reject(Error('it is no longer kept in this browser'));
  if(gearCache[id])return Promise.resolve(gearCache[id]);
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='gear-data/'+id+'.js';s.onload=()=>{s.remove();const g=window.GEAR;window.GEAR=undefined;g&&g.id===id?ok(gearCache[id]=g):no(Error('gear-data/'+id+'.js holds no geometry called "'+id+'"'))};
    s.onerror=()=>{s.remove();no(Error('gear-data/'+id+'.js could not be read'))};document.head.append(s)})}
async function loadGear(id){const n=++loadNo,f=gearFiles.find(g=>g.id===id),name=f?f.name:fileGear&&id==='file'?fileGear.name||fileGear.fromFile:id;
  setStatus('Loading '+name+'…');
  try{const g=await getGear(id);await new Promise(r=>setTimeout(r,30));if(n!==loadNo)return;showGear(g)}   // the pause lets the message appear
  catch(e){if(n!==loadNo)return;console.error(e);if(id==='file'&&(!gearNow||gearNow.id!=='file')){fileGear=null;store(FILE_KEY,null)}fillGears(gearNow?gearNow.id:'');setStatus('Could not load '+name+': '+e.message,true)}}
function showGear(g){                                        // all in one go, so the screen goes straight from the old model to the new one
  if(!window.THREE||!THREE.OrbitControls)throw Error('the 3D library is missing. Check the internet connection, then reload the page');
  const was=gearNow,draw=x=>{setFrame(x);life={dead:false,ends:[]};drawGear(x,life);gearNow=x};
  endGear();
  try{draw(g)}catch(e){endGear();gearNow=null;if(was)draw(was);else setFrame(null);throw Error('this viewer cannot draw it ('+e.message+')')}
  try{const u=new URL(location.href);if(u.searchParams.get('gear')!==g.id){u.searchParams.set('gear',g.id);history.replaceState(null,'',u.href)}}catch(_){}}
function endGear(){if(!life)return;const l=life;life=null;l.dead=true;for(const f of l.ends)try{f()}catch(e){console.error(e)}}
document.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='gearsel'){if(t.value==='load'){t.value=gearNow?gearNow.id:'';el('gearload').value='';el('gearload').click()}else loadGear(t.value)}
  if(t.id==='gearload'&&t.files[0]){const f=t.files[0];
    try{const s=await f.text(),g=JSON.parse(s.slice(s.indexOf('{',Math.max(0,s.indexOf('GEAR=')))).trim().replace(/;$/,''));   // read as data, never run as a script
      for(const k of ['bodies','fixed','poses','wheel','fus','labels','ground_k'])if(!g.data||!g.data[k])throw Error('it has no "'+k+'"');if(!g.landmarks)throw Error('it has no "landmarks"');
      g.fromFile=f.name;g.id='file';const old=fileGear;fileGear=g;await loadGear('file');
      if(gearNow===g){if(!store(FILE_KEY,JSON.stringify(g)))store(FILE_KEY,null)}else{fileGear=old&&old!==g?old:null;const m=el('vstatus').textContent;fillGears(gearNow?gearNow.id:'');setStatus(m,true)}}
    catch(x){setStatus('Could not load '+f.name+': '+(x instanceof SyntaxError?'it is not a gear geometry file':x.message),true)}}});
const LINK_KEYS=['pos','play','speed','sel','leg','photo','view','cam','fit','orbit','home','show','hide','focus'];
function linkState(p){                                       // the state that a "Copy link to this view" address asks for, or null. What it leaves out stays as it is here
  if(!LINK_KEYS.some(k=>p.has(k)))return null;const old=readState()||{},num=(k,n)=>{const a=(p.get(k)||'').split(',').map(Number);return p.get(k)&&a.length===n&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<1e5)?a:null},one=(k,d)=>{const a=num(k,1);return a?a[0]:d};
  const s={version:1,gear:p.get('gear')||old.gear,gearPosition:one('pos',old.gearPosition||0),playing:p.has('play')?p.get('play')==='1':!p.has('pos')&&!!old.playing,speed:one('speed',old.speed||1),selected:p.get('sel'),selectedLeg:p.get('leg'),photo:p.get('photo'),camera:null,buttons:{},extra:{}};if(p.get('focus')==='1')s.extra.focus=true;   // focus=1: go close up on the selected part
  const v=['front','side','iso','top'].includes(p.get('view'))?p.get('view'):null,c=num('cam',10),h=num('home',5);
  if(c&&c[9]>0&&Math.hypot(c[0]-c[3],c[1]-c[4],c[2]-c[5])>.01&&Math.hypot(c[6],c[7],c[8])>.01)s.camera={view:v,position:c.slice(0,3),target:c.slice(3,6),up:c.slice(6,9),zoom:c[9],fit:p.get('fit')==='1',orbitPart:p.get('orbit')==='1',home:h&&h[0]>0?{zoom:h[0],target:h.slice(1,4),fit:!!h[4]}:null};
  else if(v)s.camera={view:v};else if(!s.photo)s.camera=old.camera||null;
  for(const [k,on] of [['show',true],['hide',false]])for(const b of (p.get(k)||'').split(',').filter(b=>b&&b!=='focus'))s.buttons[b]=s.extra[b]=on;return s}
function startViewer(){{const u=new URL(location.href),s=linkState(u.searchParams);if(s){writeState(s);for(const k of LINK_KEYS)u.searchParams.delete(k);try{history.replaceState(null,'',u.href)}catch(_){}}}   // taken over once, so a reload keeps what was changed since
  let want=new URLSearchParams(location.search).get('gear')||(readState()||{}).gear;
  if(want==='cutaway-knee')want='standard';   // its name until Dec 27: old links and saved views
  if(want!=='file'&&!gearFiles.some(g=>g.id===want))want=gearFiles.length?gearFiles[0].id:'';
  if(want)loadGear(want);else setStatus('No gear geometry files were found in docs/gear-data.',true)}
try{fileGear=JSON.parse(store(FILE_KEY))}catch(_){}
setFrame(null);setStatus('Loading…');
