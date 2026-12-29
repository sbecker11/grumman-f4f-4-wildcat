// Draws one gear geometry (GEAR, from docs/gear-data/) in the page's frame, the same way for every design. See shell.js for the frame.
// Edit here, in cad/viewer/, then run cad/build_animation.py to write docs/gear-viewer.js and docs/gear-viewer.css.
function drawGear(GEAR,life){
// everything this drawing starts outside its own elements ends with it, when another geometry takes its place (life.ends)
const abort=new AbortController(),until=o=>Object.assign({},typeof o==='object'?o:{capture:!!o},{signal:abort.signal});life.ends.push(()=>abort.abort());
const addEventListener=(t,f,o)=>window.addEventListener(t,f,until(o)),onDocument=(t,f,o)=>document.addEventListener(t,f,until(o));
const requestAnimationFrame=f=>window.requestAnimationFrame(t=>{if(!life.dead)f(t)});
const D=GEAR.data, LANDMARKS=GEAR.landmarks;   // the loaded geometry file (docs/gear-data/*.js); everything else here is the same for every design
const $=i=>document.getElementById(i);
const nice=s=>partName(s);
const nice0=s=>{const [side,n]=s.split('.');const L={R:'right ',L:'left ',F:'',S:''}[side];return L+(D.labels[n]||n.replace(/_/g,' '))};
const dec=(b,T)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)};
// cad world (x right, y aft, z up) -> three (x, z, y)
const S=new THREE.Matrix4().set(1,0,0,0, 0,0,1,0, 0,1,0,0, 0,0,0,1);
const TILT=(()=>{const a=(D.tilt||0)*Math.PI/180,z=D.tilt_zc||0;   // raked swing plane: lean about the centre line (cad x axis through z = ZC), bottom forward
  return new THREE.Matrix4().makeTranslation(0,-(D.gear_aft||0),z).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(0,0,-z))})();
const SHIFT=new THREE.Matrix4().makeTranslation(0,-(D.gear_aft||0),0);   // the backplane moves aft with the gear (no lean)
const KEYS=()=>({posG:0,posA:D.NL,posF:D.N});   // slider diamonds (yellow): on ground (fully loaded), touchdown / liftoff, in flight (gear fully retracted)
const MX=new THREE.Matrix4().makeScale(-1,1,1);
const renderer=new THREE.WebGLRenderer({canvas:$('cv'),antialias:true,alpha:true});
renderer.setClearColor(0x0b3a6f,0);   // blueprint: the canvas is transparent; the blue grid paper (CSS on #view) lies behind both the photo and the model
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new THREE.Scene();
const ocam=new THREE.OrthographicCamera(-1,1,1,-1,-500,500);let cam=ocam;   // orthographic for the standard views; photo views switch to a perspective camera
const FIT_W=46, FIT_H=48, CY=-42;   // half-extents of the assembly to keep in view, and its centre height
const ctl=new THREE.OrbitControls(cam,renderer.domElement);ctl.enableDamping=true;ctl.target.set(0,CY,0);
// Scrolling over a 3D view moves the page, unless a key is held: Ctrl orbits, Option (Alt) zooms, Cmd (Shift, away from a Mac) translates. A pinch zooms: browsers send it as
// a scroll with Ctrl, so keyCtrl keeps track of the real key. With a photo showing, Option + scroll sizes the photo instead (initBgEvents)
const MAC=/Mac|iPhone|iPad/.test(navigator.platform),FARTHEST=[450,400];   // FARTHEST: the most the view may take in, in mm across and up: the 361 mm wing span and some room
$('scrollkeys').textContent=MAC?'scroll with Ctrl to orbit, Option to zoom, Cmd to translate':'scroll with Ctrl to orbit, Alt to zoom, Shift to translate';
let keyCtrl=false;for(const t of ['keydown','keyup','pointermove','pointerdown']){const f=e=>{keyCtrl=t==='keydown'&&e.key==='Control'||e.ctrlKey};addEventListener(t,f,{capture:true});life.ends.push(()=>removeEventListener(t,f,{capture:true}))}
let tipT=0;function scrollTip(){const t=$('zoomtip'),k=$('scrollkeys').textContent;t.textContent=k[0].toUpperCase()+k.slice(1);t.classList.add('on');clearTimeout(tipT);tipT=setTimeout(()=>t.classList.remove('on'),1600)}
const scrollEnd=new Map();   // a run of scroll events counts as one drag: it starts with the first and ends when they stop
function scrollView(e,c,el){const how=e.altKey||(e.ctrlKey&&!keyCtrl)?'zoom':e.ctrlKey?'orbit':e.metaKey||(!MAC&&e.shiftKey)?'move':null;if(how==='zoom')return true;   // the orbit controls do the zooming
 e.stopPropagation();if(!how)return false;e.preventDefault();if(!c.enabled)return true;
 const u=e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1,dx=e.deltaX*u,dy=e.deltaY*u,cm=c.object,h=el.clientHeight,off=cm.position.clone().sub(c.target);
 if(scrollEnd.has(c))clearTimeout(scrollEnd.get(c));else c.dispatchEvent({type:'start'});
 if(how==='orbit'){const s=new THREE.Spherical().setFromVector3(off),k=.5*2*Math.PI/h;s.theta+=dx*k;s.phi=Math.max(.001,Math.min(Math.PI-.001,s.phi+dy*k));cm.position.copy(c.target).add(off.setFromSpherical(s))}   // the model turns the way the page would scroll
 else{const mm=cm.isOrthographicCamera?(cm.top-cm.bottom)/cm.zoom/h:2*off.length()*Math.tan(cm.fov*Math.PI/360)/cm.zoom/h,v=new THREE.Vector3().setFromMatrixColumn(cm.matrix,0).multiplyScalar(dx*mm).addScaledVector(new THREE.Vector3().setFromMatrixColumn(cm.matrix,1),-dy*mm);cm.position.add(v);c.target.add(v)}
 c.update();scrollEnd.set(c,setTimeout(()=>{scrollEnd.delete(c);if(!life.dead)c.dispatchEvent({type:'end'})},200));return true}
scene.add(new THREE.HemisphereLight(0xffffff,0x707880,0.75));
const sun=new THREE.DirectionalLight(0xffffff,0.75);sun.position.set(30,60,80);scene.add(sun);
const sun2=new THREE.DirectionalLight(0xffffff,0.35);sun2.position.set(-40,-20,-60);scene.add(sun2);
// Blueprint style: translucent blue fills, white or cyan line work on every edge (EDGE), the crank in magenta
const COLORS={oleo:0xe6f2ff,oleorod:0xffffff,crank:0xff4fd8,white:0xdcecff,fuselage:0x6aa8ff,well:0x6aa8ff,chrome:0xcfe6ff,part:0x2f78d0,metal:0x9cc8ff,wheel:0x0f3360,plate:0x7fb2ff,fairing:0x4a90e8,styrene:0xffffff,brass:0xe3b341,lock:0xff4b3a,hinge:0x2ee6a8};
const OLEO={oleo_tube:'oleo',oleo_piston:'oleorod',pin_H:'hinge'};   // and hinge pin H its own colour;   // the oleo strut gets its own bright chrome look
const EDGE={oleo:0x00e5ff,oleorod:0x3d4a57,crank:0xffd1f6,fuselage:0x8fd0ff,well:0x8fd0ff,plate:0x8fd0ff,fairing:0xbfe3ff};   // others: white
const FILL_OPACITY={oleo:0.95,oleorod:1,part:0.55,crank:0.75,metal:0.7,chrome:0.6,white:0.5,wheel:0.85,fuselage:0.07,well:0.14,plate:0.14,fairing:0.3,styrene:0.88,brass:0.95,lock:1,hinge:1};
const mats={};
// polished chrome for the oleo piston: a painted reflection (bright sky, dark horizon, light ground) looked up by the way the surface faces the viewer
function chromeMat(){const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),im=x.createImageData(n,n),
  K=[[-1,40,48,58],[-.82,120,132,146],[-.62,236,241,246],[-.40,255,255,255],[-.22,196,206,216],[-.08,92,104,118],[.02,34,40,50],[.12,58,66,78],[.30,150,160,172],[.52,232,237,242],[.68,255,255,255],[.84,140,150,162],[1,44,52,62]];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=(i+.5)/n*2-1,v=1-(j+.5)/n*2,t=Math.max(-1,Math.min(1,u*.96+v*.45));let k=1;while(k<K.length-1&&K[k][0]<t)k++;
    const a=K[k-1],b=K[k],f=(t-a[0])/(b[0]-a[0]),q=4*(j*n+i);for(let e=0;e<3;e++)im.data[q+e]=a[e+1]+(b[e+1]-a[e+1])*f;im.data[q+3]=255}
  x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);return new THREE.MeshMatcapMaterial({matcap:t,side:THREE.DoubleSide})}
function mat(kind){if(!mats[kind]){if(kind==='oleorod')return mats[kind]=chromeMat();const m=new THREE.MeshLambertMaterial({color:COLORS[kind],side:THREE.DoubleSide,transparent:true,opacity:FILL_OPACITY[kind]??0.55,depthWrite:!['fuselage','well','plate','fairing'].includes(kind)});if(kind==='oleo')m.emissive=new THREE.Color(0x3a6a9a);mats[kind]=m}return mats[kind]}
const HL=new THREE.MeshLambertMaterial({color:0xffa31a,side:THREE.DoubleSide,emissive:0x663300});   // closest pair: amber on the blueprint
function geo(p){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(dec(p.v,Float32Array),3));g.setIndex(new THREE.BufferAttribute(dec(p.t,Uint32Array),1));g.computeVertexNormals();return g}
const byName={}; const bodies=[]; const plates=[];
// tire: rounded profile revolved about the axle, cross-hatched tread
const hatch=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#0f3360';x.fillRect(0,0,64,64);
  x.strokeStyle='#5f9be0';x.lineWidth=5;for(const d of [1,-1]){x.beginPath();for(let i=-64;i<=128;i+=32){x.moveTo(i,d>0?0:64);x.lineTo(i+64,d>0?64:0)}x.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(56,4);t.anisotropy=4;return t})();
const tireMat=new THREE.MeshLambertMaterial({map:hatch,side:THREE.DoubleSide});
const OUTLINE=new THREE.MeshBasicMaterial({color:0xffb000,side:THREE.BackSide});
const tireGeo=new THREE.LatheGeometry(D.wheel.profile.map(p=>new THREE.Vector2(p[0],p[1])),96);
const hubGeo=new THREE.CylinderGeometry(D.wheel.rim+0.05,D.wheel.rim+0.05,D.wheel.hub[1]-D.wheel.hub[0],48);hubGeo.translate(0,(D.wheel.hub[0]+D.wheel.hub[1])/2,0);
const hubMat=new THREE.MeshLambertMaterial({color:0xdcecff,side:THREE.DoubleSide,transparent:true,opacity:.6});   // wheel rim
function axisFrame(c,d){const X=new THREE.Vector3(0,1,0),Y=new THREE.Vector3(...d).normalize(),Z=new THREE.Vector3().crossVectors(X,Y);
  return new THREE.Matrix4().makeBasis(X,Y,Z).setPosition(c[0],c[1],c[2])}
const WLOC=axisFrame(D.wheel.c,D.wheel.d);
const tubeAdj=new THREE.Matrix4();
for(const side of ['R','L']){
  for(const [b,parts] of Object.entries(D.bodies)){
    for(const p of parts){const k=OLEO[p.name]||p.kind,m=new THREE.Mesh(geo(p),mat(k));m.matrixAutoUpdate=false;m.userData={side,body:b,base:mat(k),tube:p.name==='oleo_tube'};scene.add(m);bodies.push(m);byName[side+'.'+p.name]=m}
  }
  const t=new THREE.Mesh(tireGeo,tireMat);t.matrixAutoUpdate=false;t.userData={side,body:'bracket',base:tireMat,local:WLOC};scene.add(t);bodies.push(t);byName[side+'.wheel']=t;
  {const y0=Math.max(...D.wheel.profile.map(p=>p[1]))/2, o=new THREE.Mesh(tireGeo,OUTLINE);   // hover outline: a slightly larger back-face shell
   o.matrixAutoUpdate=false;o.matrix.makeTranslation(0,y0,0).multiply(new THREE.Matrix4().makeScale(1.07,1.16,1.07)).multiply(new THREE.Matrix4().makeTranslation(0,-y0,0));
   o.visible=false;o.renderOrder=2;o.raycast=()=>{};t.add(o);t.userData.outline=o}
  const h=new THREE.Mesh(hubGeo,hubMat);h.matrixAutoUpdate=false;h.userData={side,body:'bracket',base:hubMat,local:WLOC,key:side+'.rim',kind:'white'};scene.add(h);bodies.push(h);byName[side+'.rim']=h;
}
// parts shared by both legs that move with the gear, such as a keel slider and its drive: one set, not mirrored
for(const [b,parts] of Object.entries(D.shared||{}))for(const p of parts){const m=new THREE.Mesh(geo(p),mat(p.kind));m.matrixAutoUpdate=false;m.userData={side:'F',body:b,base:mat(p.kind)};scene.add(m);bodies.push(m);byName['S.'+p.name]=m}
// tail wheel, shown with its own button (off by default): 0.300 in diameter, the main wheel's tire and rim scaled down, at the axle traced from the kit's tail-wheel contour (it does not retract)
const tailParts=[];
{const tw=LANDMARKS.landmarks.find(l=>l.id==='tw_axle');
 if(tw){const R0=Math.max(...D.wheel.profile.map(p=>p[0])),y0=Math.max(...D.wheel.profile.map(p=>p[1]))/2,k=0.300*25.4/2/R0;
  const M=new THREE.Matrix4().makeTranslation(...tw.world).multiply(new THREE.Matrix4().makeRotationZ(Math.PI/2)).multiply(new THREE.Matrix4().makeScale(k,k,k)).multiply(new THREE.Matrix4().makeTranslation(0,-y0,0));   // lathe axis (y) turned to the airplane's lateral axis (x)
  for(const [g,m,key] of [[tireGeo,tireMat,'tail.wheel'],[hubGeo,hubMat,'tail.rim']]){const x=new THREE.Mesh(g,m);x.matrixAutoUpdate=false;x.matrix.copy(M);x.userData={tail:true,key,base:m};x.name=key;x.visible=false;scene.add(x);tailParts.push(x)}}}
// ground: where the fully loaded tires touch
const gz=D.ground_z;
const ground=new THREE.GridHelper(120,24,0xffffff,0xa8d0ff);ground.material.transparent=true;ground.material.opacity=.35;ground.position.set(0,gz,0);ground.raycast=()=>{};scene.add(ground);   // ground: a white grid
// Outline traced from the head-on photo of a parked F4F-3 (US Navy NH 97483), wings left out.
// Belly-relative model mm (x outboard, z up), measured on the 3840 px original at 0.1034 mm/px; both sides mirrored.
const PHOTO=(()=>{const BW=D.fus.ZC-D.fus.R, ZB=0;   // placed in the plane of the backplane below
  const segs=[], add=(pts,mirror=true)=>{for(const s of mirror?[1,-1]:[1])for(let i=0;i+1<pts.length;i++){segs.push(s*pts[i][0],pts[i][1]+BW,ZB,s*pts[i+1][0],pts[i+1][1]+BW,ZB)}};
  const arc=(cx,cz,r,a0,a1,n=48)=>Array.from({length:n+1},(_,i)=>{const a=(a0+(a1-a0)*i/n)*Math.PI/180;return[cx+r*Math.cos(a),cz+r*Math.sin(a)]});
  const tube=(p,q,w)=>{const dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz),nx=-dz/L*w/2,nz=dx/L*w/2;add([[p[0]+nx,p[1]+nz],[q[0]+nx,q[1]+nz]]);add([[p[0]-nx,p[1]-nz],[q[0]-nx,q[1]-nz]])};
  add(arc(0,D.fus.R,25.2,-90,90),false);add(arc(0,D.fus.R,25.2,90,270),false);   // engine cowling (25.2 mm radius on the photo), centred on the round fuselage / backplane
  add(arc(0,-0.8,4.4,0,360),false);                                        // belly fairing at the keel
  tube([20.8,10.5],[23.2,-2.9],1.6);                                       // oleo, from under the wing root to J1
  tube([11.0,0.5],[23.2,-2.9],1.0); tube([11.7,-0.7],[28.2,-9.1],1.0);     // upper tube pair: belly to J1 and to J2
  tube([23.2,-2.9],[28.2,-9.1],1.0);                                       // J1-J2 link
  tube([28.2,-9.1],[29.1,-15.1],1.4); tube([29.1,-15.1],[29.1,-24.0],1.4); // knuckle down to the axle
  tube([7.4,-6.9],[29.1,-15.1],1.2);                                       // lower strut, keel to J3
  add([[3.5,-3.4],[13.2,-6.9],[10.5,-17.8],[3.5,-3.4]]);                   // lightened gusset plate at the keel
  const tx0=30.4,tx1=37.0,tz0=-30.6,tz1=-12.1,rr=2.2;                     // tire, front view
  add([...arc(tx1-rr,tz1-rr,rr,0,90,8),...arc(tx0+rr,tz1-rr,rr,90,180,8),...arc(tx0+rr,tz0+rr,rr,180,270,8),...arc(tx1-rr,tz0+rr,rr,270,360,8),[tx1,tz1-rr]]);
  add([[-60,tz0],[60,tz0]],false);                                         // ground under the tires
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(segs,3));
  const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xff9f43,transparent:true,opacity:.95}));
  scene.add(m);return m})();
const gline=new THREE.Mesh(new THREE.BoxGeometry(90,0.18,0.18),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true}));gline.position.set(0,gz,0);scene.add(gline);
// round fuselage and wheel wells (fixed meshes from cad/fus_mesh.py)
const wells=[];
// (filled in after the fixed meshes are created below)
$('wellnote').textContent=`Geometry fitted to the real airplane at rest (strut directions from US Navy photo NH 97483, track narrowed to match the F4F-4 photos): track ${(D.fus.track/25.4*32).toFixed(0)} in and belly ${(D.fus.belly/25.4*32).toFixed(0)} in off the ground, full scale. Oval fuselage, ${(2*D.fus.RX/25.4).toFixed(3)} in wide by ${(2*D.fus.RZ/25.4).toFixed(3)} in deep (${(2*D.fus.RX/25.4*32).toFixed(1)} × ${(2*D.fus.RZ/25.4*32).toFixed(1)} in full scale), centred on the centre line. Each wheel well is a ${(2*D.fus.RW/25.4).toFixed(3)} in cutout from ${(-D.fus.well[0]).toFixed(0)}° above to ${D.fus.well[1].toFixed(0)}° below horizontal, with 1/32 in around the tire; the stowed wheel stands ${Math.abs(D.fus.tilt).toFixed(1)}° from vertical. Below each well a ${(D.fus.slot[2]/25.4).toFixed(3)} in wide slot runs down to ${D.fus.slot[1]}° below horizontal for the struts.`;
const locks=[];   // removable lock pins: shown only where they go in, gear down and gear up
const slides=[];   // the toothed slider between the shaft gears: it goes up and down with the cranks
const spins=[];   // the two shaft gears: they turn with the cranks, in opposite directions, and keep both legs together
if(!D.fixed.c36&&window.KIT_C36){D.fixed.c36=window.KIT_C36;(GEAR.parts=GEAR.parts||{}).c36={material:'Part from the Trumpeter kit',note:'Not in this design\'s own geometry: shown because it is on the kit. Turn on Keel to see it'}}   // the belly fairing belongs to the kit, whatever the gear
if(D.fixed.c36&&D.labels&&!D.labels.c36)D.labels.c36='belly fairing (kit part C36)';
for(const [n,p] of Object.entries(D.fixed)){
  const sides=p.leg?['R','L']:['F'];
  for(const side of sides){const m=new THREE.Mesh(geo(p),mat(p.kind));m.matrixAutoUpdate=false;
    const M=new THREE.Matrix4().copy(S);if(side==='L')M.multiply(MX);if(p.leg||/^(keel|shaft|truss)/.test(n))M.multiply(TILT);else if(/^plate/.test(n))M.multiply(SHIFT);m.matrix.copy(M);m.userData={base:mat(p.kind)};if(p.spin){m.userData.spin=p.spin;spins.push(m)}if(p.slide){m.userData.slide=p.slide;slides.push(m)}if(p.vis){m.userData.vis=p.vis;locks.push(m)}scene.add(m);byName[side+'.'+n]=m;if(p.kind==='plate')plates.push(m)}
}
for(const n of ['fuselage','well_R','well_L']){const m=byName['F.'+n];if(m)wells.push(m)}   // fuselage shell and wells, for the Fuselage button
const keelParts=Object.keys(byName).filter(n=>/^(F\.(keel_|truss|c36)|S\.(slider_|pin_S|pin_Gb))/.test(n)).map(n=>byName[n]),   // for the Keel button: the web, V-frame, slider plates and belly fairing
 shaftParts=Object.keys(byName).filter(n=>/^F\.(shaft_|gear|drum|plate_shaft|plate_lock)/.test(n)).map(n=>byName[n]);   // for the Shafts and gears button
{const bh=byName['F.plate_aft'];if(bh){bh.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(bh);PHOTO.position.z=bb.max.z+0.02}}   // photo outline lies on the front face of the round bulkhead, behind the wheel wells
// photo of the kit's own backplate (cad/plate_photo.py) laid on the backplane's front face at its measured size, with a green ring where each sheave shaft passes through
const plateArt=new THREE.Group();plateArt.name='kit_plate_photo';
{const bh=byName['F.plate_aft'];if(bh){const bb=new THREE.Box3().setFromObject(bh),zf=bb.max.z+0.04,{x,z,src}=PLATE_PHOTO,tx=new THREE.Texture(),im=new Image();
  im.onload=()=>{tx.image=im;tx.anisotropy=8;tx.generateMipmaps=false;tx.minFilter=THREE.LinearFilter;tx.needsUpdate=true;q.visible=true;
    const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#8f8e88';g.fillRect(0,0,c.width,c.height);   // seen from behind: the same outline in flat grey
    const bt=new THREE.CanvasTexture(c);bt.generateMipmaps=false;bt.minFilter=THREE.LinearFilter;const k=new THREE.Mesh(q.geometry,new THREE.MeshBasicMaterial({map:bt,alphaTest:0.5,side:THREE.BackSide}));k.raycast=()=>{};q.add(k)};
  const q=new THREE.Mesh(new THREE.PlaneGeometry(x[1]-x[0],z[1]-z[0]),new THREE.MeshBasicMaterial({map:tx,alphaTest:0.5,side:THREE.FrontSide}));q.visible=false;
  q.position.set((x[0]+x[1])/2,bb.min.y+(z[0]+z[1])/2,zf);q.raycast=()=>{};plateArt.add(q);im.src=src;
  for(const n in byName)if(/^F\.shaft_A_/.test(n)){const m=byName[n];m.geometry.computeBoundingBox();const b=m.geometry.boundingBox,c=b.getCenter(new THREE.Vector3()),
    p=new THREE.Vector3(c.x,b.min.y,c.z).applyMatrix4(m.matrix),d=new THREE.Vector3(c.x,b.max.y,c.z).applyMatrix4(m.matrix).sub(p);p.addScaledVector(d,(zf-p.z)/d.z);
    const r=new THREE.Mesh(new THREE.RingGeometry(1.0,1.45,40),new THREE.MeshBasicMaterial({color:0x2ee65a,side:THREE.DoubleSide}));r.position.set(p.x,p.y,zf+0.03);r.raycast=()=>{};plateArt.add(r)}
  scene.add(plateArt)}}
const axisGrp=new THREE.Group();axisGrp.name='centre_line';axisGrp.visible=false;scene.add(axisGrp);   // its own button, off by default
// centre line: through the round backplane's centre, along the airplane's centre line, front and back (an arrowhead marks the front)
{const bh=byName['F.plate_aft'];if(bh){bh.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(bh);
  const z0=(bb.min.z+bb.max.z)/2,C=new THREE.Vector3(0,D.fus.ZC,z0),GA=D.gear_aft||0,LF=79.1+GA,LB=265.18-79.1-GA,col=0x00e5ff;window.BPC=C.clone();   // from the propeller hub tip (front-most point) to where the kit's side profile crosses the centre line at the tail, 265.18 mm aft of the hub tip
  const ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([C.clone().add(new THREE.Vector3(0,0,-LB)),C.clone().add(new THREE.Vector3(0,0,LF))]),new THREE.LineBasicMaterial({color:col}));
  const tip=new THREE.Mesh(new THREE.ConeGeometry(1.4,5,16),new THREE.MeshBasicMaterial({color:col}));tip.rotation.x=Math.PI/2;tip.position.copy(C).add(new THREE.Vector3(0,0,LF-2.5));
  const dot=new THREE.Mesh(new THREE.SphereGeometry(0.9,16,12),new THREE.MeshBasicMaterial({color:col}));dot.position.copy(C);
  axisGrp.add(ln,tip,dot)}}
// thick line along the top half of the round backplane's rim, on its front face, to check it against the photos
{const bh=byName['F.plate_aft'];if(bh){bh.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(bh);
  const cx=(bb.min.x+bb.max.x)/2,cy=(bb.min.y+bb.max.y)/2,rx=(bb.max.x-bb.min.x)/2,ry=(bb.max.y-bb.min.y)/2,zf=bb.max.z+0.05,pts=[];
  for(let i=0;i<=64;i++){const a=Math.PI*i/64;pts.push(new THREE.Vector3(cx+rx*Math.cos(a),cy+ry*Math.sin(a),zf))}
  const rim=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),128,0.5,10,false),new THREE.MeshBasicMaterial({color:0xffe14d}));
  rim.name='plate_rim_top';scene.add(rim)}}
// the kit's side and top views (Trumpeter sheet, page 20), traced as thick green outlines: hub tip on the centre line,
// scaled to the 28 ft 9 in overall length; the side view stands in the plane of symmetry, the top view lies at the centre line's height
const KIT=KIT_DATA, kitGrp=new THREE.Group(), sideGrp=new THREE.Group(), gearGrp=new THREE.Group(); kitGrp.name='kit_outline'; sideGrp.name='kit_side'; gearGrp.name='kit_gear';
{const bh=byName['F.plate_aft'];if(bh){bh.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(bh),zt=(bb.min.z+bb.max.z)/2+79.1+(D.gear_aft||0),yc=D.fus.ZC;
  const mat=new THREE.MeshBasicMaterial({color:0xffe14d});
  const tube=(pts,r=0.5)=>{const cp=new THREE.CurvePath();for(let i=1;i<pts.length;i++)cp.add(new THREE.LineCurve3(pts[i-1],pts[i]));return new THREE.Mesh(new THREE.TubeGeometry(cp,Math.max(8,(pts.length-1)*2),r,6,false),mat)};
  for(const pl of KIT.side)sideGrp.add(tube(pl.map(([a,u])=>new THREE.Vector3(0,yc+u,zt-a))));kitGrp.add(sideGrp);   // side-view profile, its own toggle
  for(const pl of KIT.gear||[])(Math.min(...pl.map(p=>p[0]))>150?sideGrp:gearGrp).add(tube(pl.map(([a,u])=>new THREE.Vector3(0,yc+u,zt-a))));
  gearGrp.visible=false;kitGrp.add(gearGrp);   // main gear outline: its own toggle, off by default, saved per photo view; the tail wheel stays with the kit outline
  for(const pl of KIT.top)kitGrp.add(tube(pl.map(([a,l])=>new THREE.Vector3(l,yc,zt-a))));
  for(const pl of KIT.top3||[])kitGrp.add(tube(pl.map(([a,u,l])=>new THREE.Vector3(l,yc+u,zt-a))));   // top view; its tail raised to the stabilizer's height from the side view
  for(const pl of KIT.thin3||[])kitGrp.add(tube(pl.map(([a,u,l])=>new THREE.Vector3(l,yc+u,zt-a)),0.18));   // control surfaces: rudder, elevators, ailerons
  for(const pl of KIT.lines3||[])kitGrp.add(tube(pl.map(([a,u,l])=>new THREE.Vector3(l,yc+u,zt-a)),0.3));   // canopy sill, bows, rails and the three-blade propeller
  scene.add(kitGrp)}}
// a wheel-well rim (points x, fore-aft, height) without its lower part, where it opens into the slot that the lower struts pass through
function rimCut(pl){const F=D.fus;if(!F.slot)return pl;const [s0,s1,sy]=F.slot,t=(D.tilt||0)*Math.PI/180,ct=Math.cos(t),sn=Math.sin(t),zc=D.tilt_zc||F.ZC,aft=D.gear_aft||0,RIM=0.45;   // RIM: the drawn rim's own half-thickness, so its cut ends stay clear too
  const open=([x,y,z])=>{const v=y+aft,h=z-zc,Y=v*ct+h*sn,Z=zc-v*sn+h*ct,a=Math.atan2(F.ZC-Z,Math.abs(x))*180/Math.PI;return a>s0&&a<s1+1&&Math.abs(Y)<sy+RIM};
  const q=pl.slice(),a0=q[0],a1=q[q.length-1];if(Math.hypot(a0[0]-a1[0],a0[1]-a1[1],a0[2]-a1[2])<.01)q.pop();const n=q.length,i0=q.findIndex((p,i)=>open(p)&&!open(q[(i+1)%n]));if(i0<0)return pl;
  const edge=(a,b)=>{let lo=0,hi=1,m;const at=u=>a.map((v,i)=>v+(b[i]-v)*u);for(let i=0;i<20;i++){m=(lo+hi)/2;if(open(at(m)))lo=m;else hi=m}return at(hi)},out=[edge(q[i0],q[(i0+1)%n])];   // from an open point a to a closed one b
  let j=1;for(;j<n&&!open(q[(i0+j)%n]);j++)out.push(q[(i0+j)%n]);out.push(edge(q[(i0+j)%n],q[(i0+j-1)%n]));return out}
// the wheel-well openings' edges on the fuselage skin, as thick green lines (hidden with the fuselage)
{const mat=new THREE.MeshBasicMaterial({color:0xffe14d});
  for(const pl of (D.fus.well_edges||[])){const pts=rimCut(pl).map(([x,y,z])=>new THREE.Vector3(x,z,y)),cp=new THREE.CurvePath();
    for(let i=1;i<pts.length;i++)cp.add(new THREE.LineCurve3(pts[i-1],pts[i]));
    const m=new THREE.Mesh(new THREE.TubeGeometry(cp,(pts.length-1)*2,0.4,6,false),mat);m.userData.wellEdge=true;scene.add(m);wells.push(m)}}
// Blueprint line work: draw every sharp edge (over 28 deg) of each part, fuselage and well as lines on top of its fill
{const kindOf=m=>Object.keys(mats).find(k=>mats[k]===m.material);
  const lineMats={};const lm=c=>lineMats[c]||(lineMats[c]=new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.95}));
  scene.traverse(o=>{if(!o.isMesh||o===ground||!o.material||!(o.material.isMeshLambertMaterial))return;
    const k=kindOf(o),c=EDGE[k]??0xffffff,e=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,28),lm(c));e.raycast=()=>{};o.add(e)})}
function bodyMatrix(o,ang,side){
  const c=Math.cos(ang),s=Math.sin(ang);
  const M=new THREE.Matrix4().set(c,0,-s,o[0], 0,1,0,0, s,0,c,o[1], 0,0,0,1); // R_y(-ang) then translate, cad coords
  const W=new THREE.Matrix4().copy(S); if(side==='L')W.multiply(MX); W.multiply(TILT).multiply(M); return W;  // cad verts -> body pose -> raked plane -> three axes
}
const FULL_MS=2000;   // gear up to fully loaded on the ground, at 100% (maximum) speed
let st={stance:false,tail:false,axis:false,kitplate:true,photo:false,well:false,speed:1,k:0,play:!matchMedia('(prefers-reduced-motion: reduce)').matches,hl:false,plates:false,keel:false,orbitPart:false,view:'front'};
const anyInter=D.sweep.some(r=>r.inter.length);
const BOD={crank_aft:'crank',crank_fore:'crank',oleo_cap:'oleo',oleo_foot:'oleo',oleo_tube:'oleo',bracket:'bracket',wheel:'bracket',y4_aft:'yoke4',y4_fore:'yoke4',y3_aft:'yoke3',y3_fore:'yoke3'};
const ADJ=new Set(['crank|oleo','bracket|oleo','bracket|yoke4','oleo|yoke4','bracket|yoke3']);
function sharesPin(a,b){const [sa,na]=a.split('.'),[sb,nb]=b.split('.');
  if(sa==='F'||sb==='F'){const o=BOD[sa==='F'?nb:na];return ['crank','yoke4','yoke3'].includes(o)}
  if(sa!==sb)return false;return ADJ.has([BOD[na],BOD[nb]].sort().join('|'))}
const PHOTOS=[   // camera matched by eye to each photo: az = degrees from the nose toward the airplane's left (+x), el = degrees above, ft = full-scale distance
 {n:'tvd.im wildcat_5: museum F4F, front left, close',u:'https://tvd.im/uploads/posts/2020/04/grumman-f4f-wildcat_5.jpg',az:40,el:8,ft:14,w:[0.575,0.872,0.152]},
 {n:'iModeler front-best: model, head-on, low',u:'https://imodeler.com/uploads/2012/12/front-best.jpg',az:12,el:2,ft:18,w:[0.723,0.702,0.125]},
 {n:'iModeler right-full-view: model, right side',u:'https://imodeler.com/uploads/2012/12/right-full-view.jpg',az:-85,el:3,ft:45,w:[0.759,0.689,0.072]},
 {n:'iModeler right-rear: model, rear right',u:'https://imodeler.com/uploads/2012/12/right-rear.jpg',az:-140,el:3,ft:60,w:[0.576,0.693,0.047]},
 {n:'Airfield Models 16866',u:'https://www.airfieldmodels.com/gallery_of_models/display/tamiya_f4f_4_wildcat/images/wallpaper/16866.jpg',az:45,el:10,ft:25,w:[0.579,0.884,0.136]},
 {n:'Jake Peterson AVOSHSC3526: parked, front left, low',u:'https://www.jakepeterson.org/wp-content/uploads/2015/03/AVOSHSC3526.jpg',az:35,el:3,ft:30,w:[0.583,0.897,0.132]},
 {n:'Jake Peterson AVRARUD2132: in flight, gear down, front right',u:'https://www.jakepeterson.org/wp-content/uploads/2015/03/AVRARUD2132.jpg',az:-35,el:5,ft:60,fly:true,w:[0.417,0.752,0.052]},
 {n:'Flying Plastic f4f-4_1: model, left side',u:'https://flyingplastic.net/photos/f4f-4_1.jpg',az:80,el:5,ft:40,w:[0.233,0.810,0.070]},
 {n:'Flying Plastic f4f-4_4: model, front left',u:'https://flyingplastic.net/photos/f4f-4_4.jpg',az:30,el:8,ft:30,w:[0.545,0.869,0.083]},
 {n:'Flying Plastic f4f-4_5: model, left side',u:'https://flyingplastic.net/photos/f4f-4_5.jpg',az:88,el:3,ft:45,w:[0.254,0.788,0.063]}];
const pcam=new THREE.PerspectiveCamera(30,1,1,5000);
// ---- photo behind the model: the photo's near wheel (or, for the gear-up photo, the fuselage) is scaled and placed onto the model's
let curPhoto=-1, bgOn=false, modelOn=true, pinOn=false; const bg=$('bgimg');   // pinOn: per photo, saved with its view
function pinShow(){const sv=curPhoto>=0&&VIEWS[PHOTOS[curPhoto].u];$('pinbp').textContent=sv&&sv.sim?'Photo placed by matched points':pinOn?'Photo pinned to backplane':'Photo pinned to wheel'}   // the label names the current mode
// ---- per-photo views: built-in estimates < docs/photo-views.js (loaded by a <script> tag, so it works from a local file) < unsaved edits in this browser
const VIEWS=(()=>{let l={};try{l=JSON.parse(localStorage.getItem('f4f-photo-views')||'{}')}catch(_){}return Object.assign(JSON.parse(JSON.stringify(window.PHOTO_VIEWS||{})),l)})();
function camOf(i){const p=PHOTOS[i],o=VIEWS[p.u]||{};return {az:o.az??p.az,el:o.el??p.el,ft:o.ft??p.ft,roll:o.roll??p.roll??0,pitch:o.pitch??p.pitch??0}}
function setRoll(deg,pitch=0){const C=new THREE.Vector3(0,D.fus.ZC,0);   // turn the whole model about the round fuselage's centre: roll about the centre line (z), then pitch it nose up (about x)
  scene.rotation.set(-pitch*Math.PI/180,0,deg*Math.PI/180,'XYZ');scene.position.copy(C).sub(C.clone().applyEuler(scene.rotation));scene.updateMatrixWorld(true)}
function nudgeOf(i){const o=VIEWS[PHOTOS[i].u];return o&&o.nudge?o.nudge:{dx:0,dy:0,k:1}}   // dx, dy as fractions of the photo's shown width
// undo / redo (Cmd+Z, Shift+Cmd+Z) for each photo's view: camera, photo placement and match points. Every editView call first saves the view as it was;
// quick runs of edits (a slider drag, Alt-drag) count as one step.
const UNDO={},REDO={},SAVED={};let undoAt=0,undoU='';   // SAVED[u]: undo depth at the last save
function snapView(u){return VIEWS[u]?JSON.stringify(VIEWS[u]):null}
function editView(i,fn){const p=PHOTOS[i],now=performance.now();
  if(!(p.u===undoU&&now-undoAt<500)){(UNDO[p.u]=UNDO[p.u]||[]).push(snapView(p.u));if(UNDO[p.u].length>100)UNDO[p.u].shift();REDO[p.u]=[]}
  undoU=p.u;undoAt=now;
  const v=VIEWS[p.u]||(VIEWS[p.u]={photo:p.n,...camOf(i),nudge:{...nudgeOf(i)}});fn(v);persist();if(autoOn&&!autoBusy)schedAuto(i)}
function updUndoUI(){const u=curPhoto>=0?PHOTOS[curPhoto].u:null,n=u?(UNDO[u]||[]).length:0;
  const same=!u||JSON.stringify(VIEWS[u]||null)===JSON.stringify(FILE[u]||null),m=same?0:Math.max(1,Math.abs(n-(SAVED[u]||0)));
  const bu=$('pc_undo'),bs=$('pc_save'),tu=n?`Undo (${n})`:'Undo',ts=m?`Save view (${m})`:'Save view';
  if(bu.textContent!==tu)bu.textContent=tu;if(bu.disabled!==!n)bu.disabled=!n;if(bs.textContent!==ts)bs.textContent=ts}
function undoView(redo){if(curPhoto<0){status('Undo works on a photo view: pick a photo first.');return}
  const u=PHOTOS[curPhoto].u,from=redo?REDO:UNDO,to=redo?UNDO:REDO,st_=from[u]||[];
  if(!st_.length){status(redo?'Nothing to redo.':'Nothing to undo.');return}
  (to[u]=to[u]||[]).push(snapView(u));const s=st_.pop();if(s===null)delete VIEWS[u];else VIEWS[u]=JSON.parse(s);undoAt=0;
  persist();const z=photoZ,pan=photoPan.slice();setPhotoView(curPhoto);
  status((redo?'Redid':'Undid')+` the last change · ${st_.length} more to ${redo?'redo':'undo'}.`)}
addEventListener('keydown',e=>{if(!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='z')return;const tg=e.target;if(tg&&(tg.tagName==='TEXTAREA'||(tg.tagName==='INPUT'&&tg.type==='text')))return;
  e.preventDefault();undoView(e.shiftKey)});
const FILE=JSON.parse(JSON.stringify(window.PHOTO_VIEWS||{}));   // what docs/photo-views.js holds (updated one view at a time by "Save view")
function persist(){try{localStorage.setItem('f4f-photo-views',JSON.stringify(VIEWS))}catch(_){}viewStatus()}
function dirty(i){const u=PHOTOS[i].u;return JSON.stringify(VIEWS[u]??null)!==JSON.stringify(FILE[u]??null)}
function viewStatus(i=curPhoto){if(i<0)return;status(dirty(i)?'This view has unsaved changes.':(FILE[PHOTOS[i].u]?'This view is saved in photo-views.js.':'This view uses the starting estimate.'))}
// saving to docs/photo-views.js: Chrome/Edge write the file you pick (and keep writing it after each change); other browsers download it
let lastW=1;
let idb=(op,val)=>new Promise(res=>{try{const r=indexedDB.open('f4f-gear',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onerror=()=>res(null);
  r.onsuccess=()=>{try{const tx=r.result.transaction('h',op==='get'?'readonly':'readwrite'),s=tx.objectStore('h'),q=op==='get'?s.get('docsdir'):s.put(val,'docsdir');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}catch(_){res(null)}}}catch(_){res(null)}});
function status(t){$('pc_status').textContent=t}
function fileText(){return '// Camera views matched to the reference photos, keyed by photo URL (written by the page\'s "Save views" button).\n// The JSON follows "window.PHOTO_VIEWS =", so the pages can load it from a local file as well as from GitHub Pages.\nwindow.PHOTO_VIEWS = '+JSON.stringify(FILE,null,1)+';\n'}
function download(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([fileText()],{type:'text/javascript'}));a.download='photo-views.js';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  status('Downloaded photo-views.js: move it into the docs folder (next to this page), replacing the old one, to keep this view after a reload.')}
const PAGE=decodeURIComponent(location.pathname.split('/').pop()||'cad-animation.html');
async function isDocs(dir){   // the repo's docs folder: named docs, holding this page, cad-animation.html and photo-views.js
  if(dir.name!=='docs')return false;
  for(const n of new Set([PAGE,'cad-animation.html','photo-views.js'])){try{await dir.getFileHandle(n)}catch(_){return false}}
  return true}
async function docsDir(){   // Chrome lets a page write only inside a folder you pick, so the first save asks for the repo's docs folder once
  let dir=await idb('get');
  if(dir&&await dir.queryPermission({mode:'readwrite'})!=='granted'&&await dir.requestPermission({mode:'readwrite'})!=='granted')dir=null;
  if(!dir){dir=await showDirectoryPicker({id:'f4f-docs',mode:'readwrite'});
    if(!await isDocs(dir))throw new Error('"'+dir.name+'" is not the repo\'s docs folder. Click "Save view" again and pick workspace-wildcat/grumman-f4f-4-wildcat/docs (the folder holding this page and photo-views.js).');
    await idb('put',dir)}
  return dir}
// auto-save: a moment after the last change, write the view without asking (needs the docs folder granted once, by a click on Save view or Auto-save)
let autoOn=false,autoBusy=false,autoT=0;try{autoOn=localStorage.getItem('f4fAutoSave')==='1'}catch(_){}
function schedAuto(i){clearTimeout(autoT);autoT=setTimeout(()=>autoSave(i),1500)}
async function autoSave(i){if(!autoOn||i!==curPhoto||!window.showDirectoryPicker)return;
  let dir=null;try{dir=await idb('get')}catch(_){}
  if(!dir||await dir.queryPermission({mode:'readwrite'})!=='granted'){status('Auto-save is on but has no access to the docs folder yet: click Save view once.');return}
  autoBusy=true;try{await saveView(i,true)}finally{autoBusy=false}}
async function saveView(i,auto){   // copy this one view into the file's contents and write the file (other views stay as they are in the file)
  if(i===curPhoto)editView(i,v=>{v.gear=+(st.k/D.N).toFixed(4);v.showPhoto=bgOn;v.showModel=modelOn;v.gearProfile=gearGrp.visible;v.highlight=st.hl;   // gear position, show photo/model and pin mode are part of the view
    v.pin=pinOn&&pinState?{mode:'backplane',dx:+pinState.dx.toFixed(4),dy:+pinState.dy.toFixed(4),W:+pinState.W.toFixed(4)}:{mode:'wheel'}});
  const u=PHOTOS[i].u,before=FILE[u];if(VIEWS[u])FILE[u]=JSON.parse(JSON.stringify(VIEWS[u]));else delete FILE[u];
  try{
    if(!window.showDirectoryPicker){download();return}
    const dir=await docsDir();
    const fh=await dir.getFileHandle('photo-views.js');
    const w=await fh.createWritable();await w.write(fileText());await w.close();
    SAVED[u]=(UNDO[u]||[]).length;
    status((auto?'Auto-saved':'Saved')+' this view to docs/photo-views.js at '+new Date().toLocaleTimeString()+'.')}
  catch(e){if(before===undefined)delete FILE[u];else FILE[u]=before;if(e.name!=='AbortError')status('Not saved: '+e.message)}}
// Blueprint paper drawn by WebGL itself as the scene background (a grid at screen scale), so it shows whatever the
// browser does with canvas transparency; it steps aside only while a photo is actually showing behind the model
const paperTex=new THREE.CanvasTexture(document.createElement('canvas'));
function paper(w,h){const c=paperTex.image,r=Math.min(devicePixelRatio,2);c.width=Math.max(1,w*r);c.height=Math.max(1,h*r);const x=c.getContext('2d');
  x.fillStyle='#0b3a6f';x.fillRect(0,0,c.width,c.height);
  for(const [step,a] of [[20,.09],[100,.22]]){x.strokeStyle=`rgba(160,205,255,${a})`;x.lineWidth=r;x.beginPath();
    for(let i=0;i<=c.width;i+=step*r){x.moveTo(i+.5,0);x.lineTo(i+.5,c.height)}for(let j=0;j<=c.height;j+=step*r){x.moveTo(0,j+.5);x.lineTo(c.width,j+.5)}x.stroke()}
  paperTex.needsUpdate=true}
const paperOn=()=>{scene.background=bg.hidden?paperTex:null};paperOn();
new MutationObserver(paperOn).observe(bg,{attributes:true,attributeFilter:['hidden']});
let photoZ=1,photoPan=[0,0];   // photo mode zoom and pan (see fitPhoto)
function loadBg(){const p=PHOTOS[curPhoto],on=bgOn&&!!p;if(window.ppUI)ppUI.setPhotoActive(on&&bg.dataset.u===(p&&p.u)&&bg.complete&&bg.naturalWidth>0);
  if(!on){bg.hidden=true;return}   // hiding the photo keeps the zoom and pan, so showing it again lands it where it was
  if(bg.dataset.u!==p.u){bg.dataset.u=p.u;bg.hidden=true;bg.onload=()=>{bg.hidden=!(bgOn&&PHOTOS[curPhoto]&&bg.dataset.u===PHOTOS[curPhoto].u);if(window.ppUI)ppUI.setPhotoActive(!bg.hidden);requestAnimationFrame(()=>fitPhoto(true))};bg.onerror=()=>{bg.hidden=true;if(window.ppUI)ppUI.setPhotoActive(false);const m='This photo could not be loaded here (its site refused it, or this viewer blocks outside images); use "open photo" instead.';$('hovline').textContent=m;status(m)};bg.src=p.u}
  else{bg.hidden=false;requestAnimationFrame(()=>fitPhoto(true))}}
function scr(v){const r=canvas.getBoundingClientRect(),q=v.clone().project(cam);return [(q.x+1)/2*r.width,(1-q.y)/2*r.height]}
function wheelPlace(p){   // photo placement from its anchor: the near wheel (or, for the gear-up photo, the fuselage)
  let c,top;
  if(p.f){c=new THREE.Vector3(0,D.fus.ZC,0).applyMatrix4(scene.matrixWorld);top=c.clone().add(new THREE.Vector3(0,D.fus.R,0))}
  else{const t=byName[(p.az>=0?'R':'L')+'.wheel'];if(!t.geometry.boundingSphere)t.geometry.computeBoundingSphere();const bs=t.geometry.boundingSphere;   // the wheel measured in this photo (its near wheel), whatever side the camera is moved to
    c=bs.center.clone().applyMatrix4(t.matrix).applyMatrix4(scene.matrixWorld);top=c.clone().add(new THREE.Vector3(0,9.92,0))}
  const [cx,cy]=scr(c),[tx,ty]=scr(top),dpx=2*Math.hypot(tx-cx,ty-cy);   // model anchor on screen and its diameter in px
  const a=p.f||p.w,n=nudgeOf(curPhoto),W=dpx/a[2]*n.k,H=W*bg.naturalHeight/bg.naturalWidth;
  return {left:cx-a[0]*W+n.dx*W,top:cy-a[1]*H+n.dy*W,W}}
let pinState=null,pinS=1;   // pinned: the photo's place and size relative to the backplane centre's screen point, in units of 10 mm there
function bpScreen(){const P=BPC.clone().applyMatrix4(scene.matrixWorld),[px,py]=scr(P),[qx,qy]=scr(P.clone().add(new THREE.Vector3(0,10,0)));return [px,py,Math.hypot(qx-px,qy-py)]}
// photo mode: the model's projection and the photo are scaled together about the canvas centre so the whole photo fits
function fitPhoto(setH){if(curPhoto<0||bg.hidden||!bg.naturalWidth||cam!==pcam)return;
  if(setH===true){const v=$('view'),h=Math.round(Math.min(innerHeight*0.92,Math.max(380,v.clientWidth*bg.naturalHeight/bg.naturalWidth)));   // the view takes the photo's shape
    if(Math.abs(v.clientHeight-h)>2){v.style.height=h+'px';resize()}}
  const cw=canvas.clientWidth,ch=canvas.clientHeight,cx=canvas.offsetLeft+cw/2,cy=canvas.offsetTop+ch/2;
  const rect=()=>{alignBg();const L=parseFloat(bg.style.left),T=parseFloat(bg.style.top),W=parseFloat(bg.style.width),H=parseFloat(bg.style.height);return {L,T,W,H}};
  photoPan=[0,0];pcam.clearViewOffset();
  for(let it=0;it<3;it++){let r=rect();const f=0.985*Math.min(cw/r.W,ch/r.H);if(!isFinite(f)||f<=0)return;   // zoom so the photo just fits ...
    photoZ=Math.min(8,Math.max(0.1,photoZ*f));pcam.zoom=photoZ;pcam.updateProjectionMatrix();
    r=rect();photoPan=[photoPan[0]+r.L+r.W/2-cx,photoPan[1]+r.T+r.H/2-cy];pcam.setViewOffset(cw,ch,photoPan[0],photoPan[1],cw,ch)}   // ... and pan so it is centred (model and photo move together)
  alignBg()}
function alignBg(){const p=PHOTOS[curPhoto];if(!p||bg.hidden||!bg.naturalWidth)return;
  let pl;const sim=(VIEWS[p.u]||{}).sim;
  if(sim){const Hc=canvas.clientHeight,cx=canvas.offsetLeft+canvas.clientWidth/2,cy=canvas.offsetTop+Hc/2;   // matched points: photo pixel (u,v) sits at s*(u,v)/imgH + t in canvas-height units from the canvas centre
    pl={left:cx+sim.tx*Hc*photoZ-photoPan[0],top:cy+sim.ty*Hc*photoZ-photoPan[1],W:sim.s*Hc*photoZ*bg.naturalWidth/bg.naturalHeight}}
  else   if(pinOn&&typeof BPC!=='undefined'){const [px,py,s]=bpScreen();pinS=s;
    if(!pinState||pinState.i!==curPhoto){const w=wheelPlace(p);pinState={i:curPhoto,dx:(w.left-px)/s,dy:(w.top-py)/s,W:w.W/s}}   // capture where the photo is right now
    pl={left:px+pinState.dx*s,top:py+pinState.dy*s,W:pinState.W*s}}
  else{pinState=null;pl=wheelPlace(p)}
  const H=pl.W*bg.naturalHeight/bg.naturalWidth;lastW=pl.W;
  bg.style.width=pl.W+'px';bg.style.height=H+'px';bg.style.left=pl.left+'px';bg.style.top=pl.top+'px'}
function initBgEvents(){let nd=null;   // Alt-drag nudges the photo, Alt-scroll resizes it (remembered per photo in this browser)
 view.addEventListener('pointerdown',e=>{if(!e.altKey||bg.hidden)return;e.stopImmediatePropagation();e.preventDefault();nd=[e.clientX,e.clientY];view.setPointerCapture(e.pointerId)},{capture:true});
 view.addEventListener('pointermove',e=>{if(!nd)return;e.stopImmediatePropagation();const ex=e.clientX-nd[0],ey=e.clientY-nd[1];nd=[e.clientX,e.clientY];{const sv=VIEWS[PHOTOS[curPhoto].u];if(sv&&sv.sim){const Hc=canvas.clientHeight;editView(curPhoto,v=>{v.sim.tx+=ex/Hc/photoZ;v.sim.ty+=ey/Hc/photoZ});return}}if(pinOn&&pinState){pinState.dx+=ex/pinS;pinState.dy+=ey/pinS;return}const ddx=ex/lastW,ddy=ey/lastW;editView(curPhoto,v=>{v.nudge.dx+=ddx;v.nudge.dy+=ddy})},{capture:true});
 view.addEventListener('pointerup',e=>{if(!nd)return;e.stopImmediatePropagation();nd=null},{capture:true});
 view.addEventListener('wheel',e=>{if(!e.altKey||bg.hidden)return;e.stopImmediatePropagation();e.preventDefault();const f_=Math.exp(-e.deltaY*0.001);{const sv=VIEWS[PHOTOS[curPhoto].u];if(sv&&sv.sim){const r=canvas.getBoundingClientRect(),mx=(e.clientX-r.left-r.width/2+photoPan[0])/r.height/photoZ,my=(e.clientY-r.top-r.height/2+photoPan[1])/r.height/photoZ;editView(curPhoto,v=>{v.sim.s*=f_;v.sim.tx=mx+(v.sim.tx-mx)*f_;v.sim.ty=my+(v.sim.ty-my)*f_});return}}if(pinOn&&pinState){pinState.W*=f_;pinState.dx*=f_;pinState.dy*=f_;return}editView(curPhoto,v=>{v.nudge.k*=f_})},{capture:true,passive:false});
 view.addEventListener('wheel',e=>{if(!scrollView(e,ctl,canvas)&&Math.abs(e.deltaY)>=4)scrollTip()},{capture:true,passive:false});   // after the photo's own Alt-scroll
 $('photobg').addEventListener('click',()=>{bgOn=!bgOn;$('photobg').setAttribute('aria-pressed',bgOn);if(curPhoto>=0)editView(curPhoto,v=>{v.showPhoto=bgOn});loadBg();update()});
 pinShow();
 $('fitph').addEventListener('click',()=>fitPhoto(true));
 {const h=$('vresize'),v=$('view');let y0=null,h0=0;try{const s=+localStorage.getItem('f4fViewH');if(s>=300)v.style.height=s+'px'}catch(_){}   // drag the bar at the bottom of the view to resize it (remembered in this browser)
  h.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();y0=e.clientY;h0=v.clientHeight;h.setPointerCapture(e.pointerId)});
  h.addEventListener('pointermove',e=>{if(y0===null)return;e.stopPropagation();v.style.height=Math.round(Math.min(innerHeight*0.95,Math.max(300,h0+e.clientY-y0)))+'px'});
  h.addEventListener('pointerup',e=>{if(y0===null)return;y0=null;try{localStorage.setItem('f4fViewH',v.clientHeight)}catch(_){}});
  h.addEventListener('dblclick',e=>{e.stopPropagation();fitPhoto(true)})}
 $('pinbp').addEventListener('click',()=>{if(curPhoto>=0&&(VIEWS[PHOTOS[curPhoto].u]||{}).sim){editView(curPhoto,v=>{delete v.sim});pinState=null;pinShow();return}pinOn=!pinOn;pinState=null;pinShow();if(curPhoto>=0)editView(curPhoto,v=>{v.pin={mode:pinOn?'backplane':'wheel'}})});
 $('gearon').addEventListener('click',()=>{gearGrp.visible=!gearGrp.visible;$('gearon').setAttribute('aria-pressed',gearGrp.visible);if(curPhoto>=0)editView(curPhoto,v=>{v.gearProfile=gearGrp.visible})});
 {const vt=document.querySelector('.vtitle'),x=$('vtx'),set=on=>{vt.hidden=!on;x.textContent=on?'×':'T';x.title=x.ariaLabel=on?'Hide the title':'Show the title';try{localStorage.setItem('f4fTitle',on?'1':'0')}catch(e){}};
  let on=true;try{on=localStorage.getItem('f4fTitle')!=='0'}catch(e){}set(on);x.addEventListener('click',()=>set(vt.hidden))}   // title block: hide or show, remembered in this browser
 $('kiton').addEventListener('click',()=>{kitGrp.visible=!kitGrp.visible;$('kiton').setAttribute('aria-pressed',kitGrp.visible)});
 $('modelon').addEventListener('click',()=>{modelOn=!modelOn;$('modelon').setAttribute('aria-pressed',modelOn);if(curPhoto>=0)editView(curPhoto,v=>{v.showModel=modelOn});if(!modelOn){setHover(null);setSel(null)}});}
function applyPhotoCam(i){const c=camOf(i);
  const d=c.ft*12*25.4/32, az=c.az*Math.PI/180, el=c.el*Math.PI/180, T=new THREE.Vector3(0,CY,0);
  {const s=$('pc_ft');if(s&&+s.max!==maxFt(i))s.max=maxFt(i);const e=$('pc_el'),[lo,hi]=elRange(i,c.ft);if(e){e.min=Math.ceil(lo*2)/2;e.max=hi}}
  cam=pcam;ctl.object=cam;cam.fov=Math.min(95,Math.max(2,2*Math.atan(58/d)*180/Math.PI));   // the camera's distance sets the perspective; the lens frames the gear
  cam.position.set(T.x+d*Math.sin(az)*Math.cos(el),T.y+d*Math.sin(el),T.z+d*Math.cos(az)*Math.cos(el));cam.up.set(0,1,0);
  cam.near=Math.max(1,d-1500);cam.far=d+1500;   // clip planes follow the camera distance (an in-air camera can be 1000 ft = 9.5 m away at 1:32)
  const el_=$('view');cam.aspect=el_.clientWidth/el_.clientHeight;cam.zoom=photoZ;cam.updateProjectionMatrix();ctl.target.copy(T);ctl.maxDistance=1.6*d;ctl.update();
  setRoll(c.roll,c.pitch);
  for(const [k,u] of [['az','°'],['el','°'],['ft',' ft'],['roll','°'],['pitch','°']]){$('pc_'+k).value=c[k];$('pc_'+k+'v').textContent=(+c[k]).toFixed(k==='az'||k==='el'?0:1)+u}
  viewStatus(i)}
function setPhotoView(i){const p=PHOTOS[i];if(!p)return;
  applyPhotoCam(i);$('pcam').hidden=false;
  const sv=VIEWS[p.u]||{};st.play=false;st.k=sv.gear!=null?Math.max(0,Math.min(D.N,Math.round(sv.gear*D.N))):(p.fly?D.NL:(p.up?D.N:0));curPhoto=i;   // saved gear position, else the photo's own pose
  setFit(false);$('fitmodel').disabled=true;   // a photo's camera is matched to the photo
  bgOn=true;$('photobg').setAttribute('aria-pressed','true');   // picking a photo always shows it
  if(sv.showModel!=null){modelOn=!!sv.showModel;$('modelon').setAttribute('aria-pressed',modelOn)}
  st.hl=false;   // closest-pair highlight: off unless the view saved it on
  gearGrp.visible=!!sv.gearProfile;$('gearon').setAttribute('aria-pressed',gearGrp.visible);   // off unless the view saved it on
  pinOn=!!(sv.pin&&sv.pin.mode==='backplane');pinState=pinOn&&sv.pin.W?{i,dx:sv.pin.dx,dy:sv.pin.dy,W:sv.pin.W}:null;pinShow();loadBg();update();
  for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed','false');
  if(window.ppUI)ppUI.load((VIEWS[p.u]||{}).points||{});pinShow();holdShow();requestAnimationFrame(()=>fitPhoto(true));
  const a=$('photolink');a.href=p.u;a.hidden=false;$('pc_name').textContent=p.n+' — '+p.u}
// ---- matched points: click where named model landmarks appear in the photo; the solver fits the photo camera and the photo's place and size
const LM=LANDMARKS.landmarks,LMI=Object.fromEntries(LM.map(l=>[l.id,l]));
// landmark renames: the axle points became the visible hub-face points; strut tops were dropped (can't be located in photos)
{const REN={'L.axle':'L.hub','R.axle':'R.hub'},DROP=['L.strut_top','R.strut_top'];
 for(const S of [VIEWS,FILE])for(const u in S){const pts=S[u]&&S[u].points;if(!pts)continue;for(const [a,b] of Object.entries(REN))if(pts[a]){if(!pts[b])pts[b]=pts[a];delete pts[a]}for(const d of DROP)delete pts[d]}}
function lmModel(id){const l=LMI[id];return l.worldK?l.worldK[Math.max(0,Math.min(l.worldK.length-1,Math.round(st.k)))]:l.world}   // st.k is fractional while the gear plays or is dragged   // model coordinates (before the roll/pitch turn) at this gear step
function solvePoints(points){
  if(curPhoto<0||!bg.naturalWidth)return {ok:false,warning:'Show the photo first.'};
  const ids=Object.keys(points).filter(id=>LMI[id]),imgW=bg.naturalWidth,imgH=bg.naturalHeight;
  PhotoSolve.bounds.ft[1]=maxFt(curPhoto);const air_=inAir(curPhoto);PhotoSolve.bounds.el[0]=air_?-89:-30;PhotoSolve.bounds.el[1]=air_?89:60;PhotoSolve.elMin=air_?null:elMinGround;   // height angle limits   // farthest camera the solver may use: 1000 ft in flight, 300 ft on the ground
  const init=camOf(curPhoto),hold=(VIEWS[PHOTOS[curPhoto].u]||{}).holdPitch,lock={};if(hold!=null){init.pitch=hold;lock.pitch=true}   // Hold pitch: solve the camera only
  const r=PhotoSolve.solve({pairs:ids.map(id=>({uv:points[id],P:lmModel(id)})),imgW,imgH,init,lock,opts:{ZC:D.fus.ZC,CY}});
  if(!r.ok)return {ok:false,rmsPx:r.rmsPx,warning:r.warning||'No fit.'};
  const q=r.params;editView(curPhoto,v=>{v.az=+q.az.toFixed(2);v.el=+q.el.toFixed(2);v.ft=+q.ft.toFixed(2);v.roll=+q.roll.toFixed(2);v.pitch=+q.pitch.toFixed(2);v.sim={s:+r.sim.s.toFixed(6),tx:+r.sim.tx.toFixed(6),ty:+r.sim.ty.toFixed(6)};v.points=points;v.gear=+(st.k/D.N).toFixed(4)});
  applyPhotoCam(curPhoto);pinShow();update();fitPhoto();status(`Solved with ${ids.length} points: RMSE ${r.rmsPx.toFixed(1)} px. Not saved yet.`);
  const sim=VIEWS[PHOTOS[curPhoto].u].sim,projected={},residualsPx={};
  ids.forEach((id,i)=>{const [x,y]=PhotoSolve.project(q,lmModel(id),{ZC:D.fus.ZC,CY});residualsPx[id]=r.residualsPx[i]});
  return {ok:true,rmsPx:r.rmsPx,warning:r.warning?r.warning.replace(/pair (\d+)/,(m,n)=>'"'+(LMI[ids[+n]]||{}).name+'"'):'',projected,residualsPx}}
// model points: every landmark drawn as a heavy yellow plus mark with its name, riding on the model (independent of any photo)
let lmSel=null;   // the model point last clicked: its name always shows
let lmOn=false;try{lmOn=localStorage.getItem('f4fModelPts')==='1'}catch(_){}
let plOn=true,slOn=true;try{slOn=localStorage.getItem('f4fSolvedPts')!=='0'}catch(_){}
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
function syncPtRows(){{const ok=curPhoto>=0&&bgOn&&!bg.hidden&&bg.naturalWidth>0;for(const [id,v_,en] of [['lmon',lmOn,modelOn],['plon',plOn,ok],['slon',slOn,ok&&modelOn]]){const b=$(id),p=String(en&&v_);if(b.disabled===en)b.disabled=!en;   // model and solved points ride on the model: off and locked while it is hidden
   if(b.getAttribute('aria-pressed')!==p)b.setAttribute('aria-pressed',p)}if(!ok)for(const [c,s] of [['plc',''],['slc',''],['rmse','—']])if($(c).textContent!==s)$(c).textContent=s;return ok}}   // placed and solved points: unticked and locked until a photo has loaded
function drawLM(){const sv=$('lmov');if(!sv)return;syncPtRows();sv.hidden=!modelOn;   // with the model hidden nothing is drawn, but the counts and RMSE below still update
  const ox=canvas.offsetLeft,oy=canvas.offsetTop,s=6;let h='';
  const at=id=>{const P=new THREE.Vector3(...lmModel(id)).applyMatrix4(scene.matrixWorld),q=P.clone().project(cam);if(q.z>1||q.z<-1)return null;const [x,y]=scr(P);return [x+ox,y+oy]};
  if(lmOn)for(const l of LM){const p=at(l.id);if(!p)continue;const [X,Y]=p,sl=l.id===lmSel?' class="sel"':'';
    h+=`<circle data-id="${l.id}"${sl} cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="9"/><path d="M${(X-s).toFixed(1)},${Y.toFixed(1)}H${(X+s).toFixed(1)}M${X.toFixed(1)},${(Y-s).toFixed(1)}V${(Y+s).toFixed(1)}"/><text${sl} x="${(X+11).toFixed(1)}" y="${(Y-8).toFixed(1)}">${esc(l.name)}</text>`}
  // solved points: each matched landmark projected with the current camera (so it rides on the model), a cyan ring, with its error line to your click
  const ph=PHOTOS[curPhoto],v=ph&&VIEWS[ph.u];
  let nP=v&&v.points?Object.keys(v.points).filter(id=>LMI[id]).length:0,nS=0,se=0;
  if(v&&v.sim&&v.points&&!bg.hidden&&bg.naturalWidth){const k=parseFloat(bg.style.width)/bg.naturalWidth,L=parseFloat(bg.style.left),T=parseFloat(bg.style.top);
    for(const id in v.points){if(!LMI[id])continue;const p=at(id);if(!p)continue;const [X,Y]=p,cx=L+v.points[id][0]*k,cy=T+v.points[id][1]*k,err=Math.hypot(X-cx,Y-cy)/k,c=err<3?'g':err<8?'f':'b',sl=('s:'+id)===lmSel?' sel':'';nS++;se+=err*err;if(!slOn)continue;
      h+=`<g class="slv ${c}${sl}"><line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${X.toFixed(1)}" y2="${Y.toFixed(1)}"/><circle data-sid="${id}" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="5.5"/><text x="${(X+9).toFixed(1)}" y="${(Y+14).toFixed(1)}">${esc(LMI[id].name)} · ${err.toFixed(1)} px</text></g>`}}
  if(modelOn&&sv.dataset.h!==h){sv.innerHTML=h;sv.dataset.h=h}
  const put=(id,s)=>{const e=$(id);if(e&&e.textContent!==s)e.textContent=s};put('lmc',String(LM.length));if(!(curPhoto>=0&&bgOn&&!bg.hidden&&bg.naturalWidth>0))return;put('plc',String(nP));put('slc',String(v&&v.sim?nP:0));put('rmse',nS?Math.sqrt(se/nS).toFixed(1)+'px':'—')}
// Hold pitch: keep the model's nose-up angle fixed (default: its attitude sitting on its wheels) and fit only the camera, since
// camera height and nose pitch trade off against each other in a matched-points fit
function inAir(i){const p=PHOTOS[i];if(!p)return false;const v=VIEWS[p.u];return v&&v.air!=null?!!v.air:!!p.fly}   // per view; default from the photo list
function maxFt(i){return inAir(i)?1000:300}
// height angle limits: in the air anything from straight below to straight above; on the ground the camera stays at least 1 ft
// (full scale) above the ground, which the model's centre sits ~3.7 ft over, so the floor depends on the distance
const GROUND_Y=-77, FT_MM=12*25.4/32;
function elMinGround(ft){return Math.asin(Math.max(-1,Math.min(1,(GROUND_Y+FT_MM-CY)/(ft*FT_MM))))*180/Math.PI}
function elRange(i,ft){return inAir(i)?[-89,89]:[elMinGround(ft),60]}   // in-flight photos are often taken with long lenses
function groundPitch(){const L=LANDMARKS.landmarks.reduce((m,l)=>(m[l.id]=l,m),{}),tw=L.tw_bottom.world,a=L['R.tire'].worldK[0],b=L['L.tire'].worldK[0];
  return +(Math.atan2(tw[1]-(a[1]+b[1])/2,(a[2]+b[2])/2-tw[2])*180/Math.PI).toFixed(1)}
function holdShow(){const n=$('holdpv');if(!n)return;const v=curPhoto>=0?VIEWS[PHOTOS[curPhoto].u]:null;n.value=v&&v.holdPitch!=null?v.holdPitch:'';
  const b=$('holdgnd');if(b){const a=curPhoto>=0&&inAir(curPhoto);b.textContent=a?'in air':'on ground';b.setAttribute('aria-pressed',String(!a))}}
function holdSet(){if(curPhoto<0)return;const n=$('holdpv'),s=n.value.trim();let val=null;
  if(s!==''){val=parseFloat(s);if(!isFinite(val)){status('Hold pitch: type a number of degrees, or leave it blank to let the solver fit pitch.');holdShow();return}val=Math.max(-20,Math.min(30,val));n.value=val}
  editView(curPhoto,v=>{if(val==null)delete v.holdPitch;else{v.holdPitch=val;v.pitch=val}});if(val!=null)applyPhotoCam(curPhoto);
  status(val==null?'Pitch is free: the solver fits it.':`Pitch held at ${val}°: the solver fits only the camera.`);
  if(Object.keys(ppUI.getPoints()).length>=4)ppUI.solve()}
function initPoints(){
  onDocument('click',e=>{const b=e.target.closest&&e.target.closest('#pc_copyname,#pc_reset,#pc_save,#pc_undo,#fitph,.pp-btn');if(!b||b.disabled)return;b.classList.remove('btnflash');void b.offsetWidth;b.classList.add('btnflash')});
  onDocument('animationend',e=>{if(e.target.classList&&e.target.classList.contains('btnflash'))e.target.classList.remove('btnflash')});   // these buttons flash when clicked
  {const sv=$('lmov');sv.addEventListener('pointerdown',e=>{const sc=e.target.closest('circle[data-sid]');if(sc){e.stopPropagation();e.preventDefault();const id=sc.dataset.sid;lmSel=lmSel==='s:'+id?null:'s:'+id;$('hovline').innerHTML='';const b=document.createElement('b');b.textContent='Solved point: '+LMI[id].name;$('hovline').append(b,' · where the model puts it with this camera');sv.dataset.h='';return}
     const c=e.target.closest('circle[data-id]');if(!c)return;e.stopPropagation();e.preventDefault();
     lmSel=lmSel===c.dataset.id?null:c.dataset.id;const l=LMI[c.dataset.id];$('hovline').innerHTML='';const b=document.createElement('b');b.textContent='Model point: '+l.name;$('hovline').append(b);sv.dataset.h=''})}   // click a model point: its name shows (also with labels hidden); click again to let it go
  view.addEventListener('pointerdown',e=>{const m=e.target.closest&&e.target.closest('.pp-mk');if(!m||!LMI[m.dataset.id])return;$('hovline').innerHTML='';const b=document.createElement('b');b.textContent='Placed point: '+LMI[m.dataset.id].name;$('hovline').append(b,' · your click on the photo')},{capture:true});   // click a placed point: its name
  $('slon').addEventListener('click',()=>{slOn=!slOn;try{localStorage.setItem('f4fSolvedPts',slOn?'1':'0')}catch(_){}});
  {try{plOn=localStorage.getItem('f4fPlacedPts')!=='0'}catch(_){}const b=$('plon'),set=v=>{plOn=v;if(window.ppUI&&ppUI.setShowPoints)ppUI.setShowPoints(v);try{localStorage.setItem('f4fPlacedPts',v?'1':'0')}catch(_){}};requestAnimationFrame(()=>set(plOn));b.addEventListener('click',()=>set(!plOn))}
  {let off=false;try{off=localStorage.getItem('f4fNoLabels')==='1'}catch(_){}const b=$('lblon'),set=v=>{off=v;document.body.classList.toggle('nolabels',v);b.setAttribute('aria-pressed',!v);try{localStorage.setItem('f4fNoLabels',v?'1':'0')}catch(_){}};
   set(off);b.addEventListener('click',()=>set(!off))}   // one switch for every point label: model points, your clicks and their errors
  $('lmon').setAttribute('aria-pressed',lmOn);$('lmon').addEventListener('click',()=>{lmOn=!lmOn;$('lmon').setAttribute('aria-pressed',lmOn);try{localStorage.setItem('f4fModelPts',lmOn?'1':'0')}catch(_){}});

  window.ppUI=PhotoPoints.create({container:$('ppbox'),img:bg,overlayParent:view,landmarks:LM.map(l=>({id:l.id,name:l.name,group:l.group})),
    getPoints:()=>curPhoto>=0?((VIEWS[PHOTOS[curPhoto].u]||{}).points||{}):{},
    onChange:points=>{if(curPhoto<0)return;editView(curPhoto,v=>{v.points=points});   // clearing points keeps the photo where the last fit put it; the pin button goes back to the wheel/backplane anchors
   pinShow()},
    onSolve:solvePoints});
  {const panel=document.querySelector('#ppbox .pp-panel'),d=document.createElement('div');d.className='pp-hold';
   d.innerHTML='<label for="holdpv" title="Optional. Type a nose-up angle to keep it fixed and fit only the camera; leave blank and the solver fits pitch too. Camera height and nose pitch trade off in a matched-points fit, so for a parked airplane holding its ground attitude gives a truer pose.">Hold pitch</label> <input type="text" id="holdpv" inputmode="decimal" placeholder="free" aria-label="Held pitch in degrees; blank lets the solver fit it"> ° <button type="button" id="holdgnd" title="Where the airplane is in this photo. On ground: pitch held at the model\'s sitting attitude, camera up to 300 ft away. In air: pitch free, camera up to 1000 ft away (long lenses). Click to switch.">on ground</button> <button type="button" id="holdclr" title="Clear: let the solver fit pitch">×</button>';
   panel.appendChild(d);$('holdpv').addEventListener('change',holdSet);$('holdpv').addEventListener('keydown',e=>{if(e.key==='Enter')$('holdpv').blur()});
   $('holdgnd').addEventListener('click',()=>{if(curPhoto<0)return;const air=!inAir(curPhoto);editView(curPhoto,v=>{v.air=air;if(!air&&v.ft>300)v.ft=300});
     $('holdpv').value=air?'':groundPitch();holdSet();applyPhotoCam(curPhoto);holdShow();status(air?'In air: pitch free, camera up to 1000 ft.':'On ground: pitch held at '+groundPitch()+'°, camera up to 300 ft.')});$('holdclr').addEventListener('click',()=>{$('holdpv').value='';holdSet()});holdShow()}
  ppUI.setPhotoActive(false)}
function initPhotoCam(){
  for(const k of ['az','el','ft','roll','pitch'])$('pc_'+k).addEventListener('input',e=>{if(curPhoto<0)return;const val=+e.target.value,side=camOf(curPhoto).az>=0;editView(curPhoto,v=>{v[k]=val});applyPhotoCam(curPhoto)});
  $('pc_reset').addEventListener('click',()=>{if(curPhoto<0)return;const u=PHOTOS[curPhoto].u;   // undo unsaved changes: back to the view saved in photo-views.js, or to the starting estimate if none is saved
    (UNDO[u]=UNDO[u]||[]).push(snapView(u));REDO[u]=[];undoAt=0;   // Reset view can be undone
    if(FILE[u])VIEWS[u]=JSON.parse(JSON.stringify(FILE[u]));else delete VIEWS[u];persist();setPhotoView(curPhoto);status((FILE[u]?'View reset to the one saved in photo-views.js.':'View reset to the starting estimate.')+' ⌘Z undoes it.')});   // camera, gear position and pin mode
  $('pc_save').addEventListener('click',()=>{if(curPhoto>=0)saveView(curPhoto)});
  $('pc_undo').addEventListener('click',()=>undoView(false));
  {const b=$('pc_auto'),set=v=>{autoOn=v;b.setAttribute('aria-pressed',v);try{localStorage.setItem('f4fAutoSave',v?'1':'0')}catch(_){}};set(autoOn);
   b.addEventListener('click',()=>{set(!autoOn);if(autoOn&&curPhoto>=0){autoBusy=true;saveView(curPhoto,true).finally(()=>autoBusy=false)}else if(!autoOn){clearTimeout(autoT);status('Auto-save is off.')}})}   // turning it on saves now (this click can grant the docs folder)
  $('pc_copyname').addEventListener('click',async()=>{const t=$('pc_name').textContent;try{await navigator.clipboard.writeText(t);$('pc_copyname').textContent='Copied'}catch(_){const r=document.createRange();r.selectNodeContents($('pc_name'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);$('pc_copyname').textContent='Press ⌘C'}setTimeout(()=>$('pc_copyname').textContent='Copy',1500)});}
function plateShow(){plateArt.visible=st.kitplate&&curPhoto<0;$('kitplate').setAttribute('aria-pressed',st.kitplate);$('kitplate').disabled=curPhoto>=0}   // not over a photo being matched
// "3 wheels on landing" (off by default): the model is pitched nose up until the main tires and the tail wheel rest on one level ground. Follows the oleo's stroke.
// The button is a setting that stays as it is put: while it is on, the tail settles whenever the main wheels are down and the airplane is level in the air.
// While it is off the airplane is always level
const stGround=new THREE.GridHelper(260,52,0xffffff,0xa8d0ff);stGround.material=ground.material;stGround.raycast=()=>{};stGround.visible=false;scene.add(stGround);
const stTail=new THREE.Vector3(...LANDMARKS.landmarks.find(l=>l.id==='tw_axle').world);
function stancePitch(k){const t=D.poses[Math.min(k,D.NL)].bracket,M=bodyMatrix([t[0],t[1]],t[2],'R').multiply(WLOC),o=new THREE.Vector3().setFromMatrixPosition(M),a=new THREE.Vector3().setFromMatrixColumn(M,1).normalize();
  const up=q=>new THREE.Vector3(0,Math.cos(q),Math.sin(q)),main=q=>{const u=up(q),s=a.dot(u),c=Math.sqrt(1-s*s);return o.dot(u)+Math.min(...D.wheel.profile.map(([r,y])=>y*s-r*c))},tail=q=>stTail.dot(up(q))-0.15*25.4;   // lowest point of each tire, for nose-up angle q
  let lo=0,hi=.6;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(tail(m)>main(m))lo=m;else hi=m}return{q:lo,main,up}}
const stOn=()=>st.stance&&!stAir&&curPhoto<0;
let gndOn=true,stAir=false,stT=0,stRun=0,stCam=null;   // stT: 0 level .. 1 tail wheel down; stCam: the camera's own glide after a click, in step with the tilt
function stanceEase(now){if(life.dead)return;const to=stOn()?1:0,dt=stRun?Math.min(50,now-stRun):16,ms=stCam?800:450;stRun=now;stT=to>stT?Math.min(1,stT+dt/ms):Math.max(0,stT-dt/ms);stanceDraw();
  if(stCam){const c=stCam,f=c.t0===to?1:(stT-c.t0)/(to-c.t0),e=f*f*(3-2*f),off=cam.position.clone().sub(ctl.target);if(cam!==ocam||c.to!==to)stCam=null;
    else{ctl.target.lerpVectors(c.a,c.b,e);cam.position.copy(ctl.target).add(off);cam.zoom=c.za*Math.pow(c.zb/c.za,e);cam.updateProjectionMatrix();ctl.update()}}
  if(stT!==to)requestAnimationFrame(stanceEase);else{stRun=0;stCam=null}}
// after a click: where the camera should end up to show the whole airplane in its new attitude, worked out in advance so it can glide there
function stanceGlide(){const to=stOn()?1:0,t0=stT,a=ctl.target.clone(),za=cam.zoom,off=cam.position.clone().sub(a);if(!fitOn){fitPrev=camState();setFit(true)}
  stT=to;stanceDraw();fitModel();const b=ctl.target.clone(),zb=cam.zoom;stT=t0;stanceDraw();ctl.target.copy(a);cam.position.copy(a).add(off);cam.zoom=za;cam.updateProjectionMatrix();ctl.update();stCam={a,b,za,zb,t0,to}}
ctl.addEventListener('start',()=>{stCam=null});   // taking hold of the view stops the glide
function stanceShow(fresh){if(fresh)gndOn=ground.visible;stAir=Math.round(st.k)>D.NL;
  $('threewheel').setAttribute('aria-pressed',st.stance);$('threewheel').disabled=curPhoto>=0;
  const to=stOn()?1:0;if(curPhoto>=0||matchMedia('(prefers-reduced-motion: reduce)').matches)stT=to;else if(stT!==to&&!stRun){stRun=performance.now();requestAnimationFrame(stanceEase)}
  stanceDraw()}
function stanceDraw(){const on=stT>0&&curPhoto<0;stGround.visible=on&&gndOn;ground.visible=!on&&gndOn;
  if(!on){ground.rotation.x=gline.rotation.x=0;gline.position.y=ground.position.y;if(curPhoto<0)setRoll(0);return}
  const k=Math.round(st.k),s=stancePitch(k),e=stT*stT*(3-2*stT),q=s.q*e,u=s.up(q),D0=D.ground_k,n=D0.length,gNL=D0[n-1]+(D0[n-1]-D0[n-2])*(D.NL-n+1),h=s.main(q)+(k>D.NL?ground.position.y-gNL:0);   // the ground stays under the main wheels while the tail comes down
  setRoll(0,q*180/Math.PI);const zt=-83;stGround.position.set(0,(h-zt*u.z)/u.y,zt);stGround.rotation.x=q;gline.rotation.x=q;gline.position.y=h/u.y}
function setView(v){
  st.view=v;st.orbitPart=false;st.home=null;const d=120;curPhoto=-1;setRoll(0);$('pcam').hidden=true;loadBg();cam=ocam;ctl.object=cam;$('photosel').value='';$('photolink').hidden=true;
  const P={front:[0,CY,d],side:[d,CY,0.01],iso:[d/Math.sqrt(3),CY+d/Math.sqrt(3),d/Math.sqrt(3)],top:[0,CY+d,0.01]}[v];
  cam.position.set(...P);cam.up.set(0,1,0);cam.zoom=1;cam.updateProjectionMatrix();ctl.target.set(0,CY,0);ctl.maxDistance=Infinity;ctl.update();
  for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',b.dataset.v===v);
  $('fitmodel').disabled=false;plateShow();stanceShow();if(fitOn){fitPrev=camState();fitModel()}
}
// Fit model: keep the viewing direction, and zoom and centre the (orthographic) camera on everything that is shown. The gear
// counts at several positions, so it stays in view while it moves. Not for photo views, whose camera is matched to the photo.
let fitOn=false,fitPrev=null;
// ---- rods: a show/hide toggle for each kind, and a square at each rod's centre (halfway along it)
const capSq=/square/.test((D.labels||{}).oleo_cap||'');   // a square-ended knee: the oleo's square top is a part of its own
const RODS={crank:['crank'],oleo:['oleo_cap','oleo_tube','oleo_foot','oleo_piston'],upper:['y4_aft','y4_fore'],lower:['y3_aft','y3_fore']};
const sliderRod=bodies.filter(m=>m.userData.body==='rod'||m.userData.body==='darm'),sliderBar=byName['S.rod'];   // the arm and rod that work the keel slider
const rodOn={crank:true,oleo:true,upper:true,lower:true,slider:true,wheel:true,shafts:true};let rodCtr=true;
const rodMarks=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='#06203f';x.fillRect(0,0,32,32);x.fillStyle='#7dff5a';x.fillRect(5,5,22,22);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(24*3),3));
  const m=new THREE.Points(g,new THREE.PointsMaterial({map:new THREE.CanvasTexture(c),size:11,sizeAttenuation:false,depthTest:false,depthWrite:false,transparent:true}));
  m.frustumCulled=false;m.renderOrder=10;m.raycast=()=>{};scene.add(m);return m})();
const rodBox=n=>{const g=byName['R.'+n].geometry;if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox};
const rodLen=Math.hypot(D.poses[0].crank[0]-D.poses[0].oleo[0],D.poses[0].crank[1]-D.poses[0].oleo[1])||0;   // drive rod: pivot A to its far end (parked, where it meets the oleo)
const rodY={crank:(b=>(b.min.y+b.max.y)/2)(rodBox('crank'))};
for(const n of RODS.upper){const b=rodBox(n),s=Math.sign(b.min.y+b.max.y);rodY[n]=s*(Math.min(Math.abs(b.min.y),Math.abs(b.max.y))+0.4)}   // the 0.8 mm plate's mid-plane, not counting its bearing boss
function rodCentres(P){                                      // [kind, side, three.js position] of every rod's centre at pose P
  const o=[],v=(M,x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(M);
  for(const side of ['R','L']){const M=bodyMatrix([0,0],0,side),mid=(kind,a,b,y)=>o.push([kind,side,v(M,(P[a][0]+P[b][0])/2,y,(P[a][1]+P[b][1])/2)]);   // each body's frame starts at a pivot: crank A, oleo H, ofoot J1, yoke4 D4, bracket J2
    o.push(['crank',side,new THREE.Vector3(rodLen/2,rodY.crank,0).applyMatrix4(byName[side+'.crank'].matrix)]);mid('oleo','oleo','ofoot',0);
    for(const n of RODS.upper){mid('upper','yoke4','ofoot',rodY[n]);mid('upper','yoke4','bracket',rodY[n]);mid('upper','ofoot','bracket',rodY[n])}
    for(const n of RODS.lower)o.push(['lower',side,rodBox(n).getCenter(new THREE.Vector3()).applyMatrix4(byName[side+'.'+n].matrix)])}
  if(sliderBar){const g=sliderBar.geometry;if(!g.boundingBox)g.computeBoundingBox();o.push(['slider','S',g.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(sliderBar.matrix)])}
  return o}
const PIN_ON=[[/^[RL]\.pin_H/,['crank','oleo']],[/^[RL]\.pin_A/,['crank']],[/^[RL]\.pin_P/,['oleo','upper']],[/^[RL]\.pin_J2/,['upper','wheel']],[/^[RL]\.pin_Q/,['lower','wheel']],[/\.pin_D4/,['upper','keel']],[/\.(pin|shaft)_D3/,['lower','keel']],[/^S\.pin_(Cp|G)$/,['slider']]];   // a joint's pin shows while any part that it joins does
function drawRods(P){
  for(const [r,ns] of Object.entries(RODS))for(const n of ns)for(const s of ['R','L'])byName[s+'.'+n].visible=rodOn[r];
  for(const n of ['flap','gusset_aft','gusset_fore','rung_1','rung_2'])for(const s of ['R','L'])if(byName[s+'.'+n])byName[s+'.'+n].visible=rodOn.lower;
  for(const m of sliderRod)m.visible=rodOn.slider;
  for(const n of ['wheel','rim','axle','bracket'])for(const s of ['R','L'])if(byName[s+'.'+n])byName[s+'.'+n].visible=rodOn.wheel;
  for(const m of shaftParts)m.visible=rodOn.shafts;
  for(const [re,ks] of PIN_ON)for(const n in byName)if(re.test(n))byName[n].visible=ks.some(k=>k==='keel'?st.keel:rodOn[k]);
  const a=rodMarks.geometry.attributes.position;let i=0;if(rodCtr)for(const [r,side,p] of rodCentres(P))if(rodOn[r]&&side!=='L')   // on the airplane's left leg only: CAD side 'R' (+x) is the airplane's left, on the right of the screen in Front view
    a.setXYZ(i++,p.x,p.y,p.z);
  rodMarks.geometry.setDrawRange(0,i);rodMarks.visible=i>0;a.needsUpdate=true}
for(const b of document.querySelectorAll('[data-rod]'))b.addEventListener('click',()=>{const r=b.dataset.rod;rodOn[r]=!rodOn[r];b.setAttribute('aria-pressed',rodOn[r]);update()});
document.querySelector('[data-rod=slider]').hidden=!sliderBar;
// ---- name labels: every rod and pivot, the wheel and its hub, in a column beside the right wheel. Labels and model parts work as pairs:
// point at either one and both light up; click either one and both are selected (orange), click again to unselect. Only one is selected at a time.
let rodNames=true;const nmOn=new Set(),nmBtn={};let nmSide='R';   // the selected part and the leg it was picked on: 'R' (CAD +x) is the model's left, the leg with the labels; one picked on the right leg ('L') takes its left twin and label with it
let nmSolo=null;   // the double-clicked part: only its label shows, until it is let go or another part is picked
let nmLbl=null,nmRow=null,nmHov=null;const plRow={};   // nmRow: the parts-list row under the mouse; plRow: each part's row
const nmXY=[0,0];

const nmSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');nmSvg.id='rodnames';nmSvg.setAttribute('style','position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2');$('view').appendChild(nmSvg);
const nmMat=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthTest:false,depthWrite:false,side:THREE.DoubleSide});
const selMat=nmMat(0xff8a00,.8),selHovMat=nmMat(0xffb347,.95),nmHovMat=nmMat(0xffc985,.65),boxG=new THREE.BoxGeometry(1,1,1),cylG=new THREE.CylinderGeometry(1,1,1,28);
const nmKey=(n,s)=>n.includes('.')?n:s+'.'+n,nmMesh=(n,s='R')=>byName[nmKey(n,s)];
const selMesh=g=>{const m=new THREE.Mesh(g,selMat);m.matrixAutoUpdate=false;m.visible=false;m.renderOrder=7;m.raycast=()=>{};scene.add(m);return m};
const bbOf=n=>{const g=nmMesh(n).geometry;if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox},T3=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z),S3=(x,y,z)=>new THREE.Matrix4().makeScale(x,y,z);
const midOf=(n,s)=>bbOf(n).getCenter(new THREE.Vector3()).applyMatrix4(nmMesh(n,s).matrix);
const both=mk=>({R:mk('R'),L:mk('L')});
// highlights: the part's own shape; a bar between two pivots on the frame's front and back plates; a pin along the fore-and-aft direction
const shapeSel=ns=>both(s=>{const src=ns.map(n=>nmMesh(n,s)),ms=src.map(m=>selMesh(m.geometry));return{ms,put:()=>ms.forEach((m,i)=>{m.matrix.copy(src[i].matrix);if(!src[i].visible)m.visible=false})}});
const fixSel=ns=>both(s=>{const src=ns.map(n=>byName['F.'+n+(s==='R'?'_1':'_-1')]||(s==='R'?byName['F.'+n]:null)).filter(Boolean),ms=src.map(m=>selMesh(m.geometry));   // parts fixed in the fuselage: a left and right pair, or one in the middle
 return{ms,src,put:()=>ms.forEach((m,i)=>{m.matrix.copy(src[i].matrix);if(!src[i].visible)m.visible=false})}});
const barSel=(a,b)=>both(s=>{const ms=RODS.upper.map(()=>selMesh(boxG));return{ms,put:P=>{const p=P[a],q=P[b],dx=q[0]-p[0],dz=q[1]-p[1],B=bodyMatrix([(p[0]+q[0])/2,(p[1]+q[1])/2],Math.atan2(dz,dx),s);
  ms.forEach((m,i)=>m.matrix.copy(B).multiply(T3(0,rodY[RODS.upper[i]],0)).multiply(S3(Math.hypot(dx,dz)+1.6,1.0,1.9)))}}});
const pinSel=(ns,at,r=1.35)=>both(s=>{const ms=ns.map(()=>selMesh(cylG));return{ms,put:P=>{const f=at(P,s);ns.forEach((n,i)=>{const b=bbOf(n);ms[i].matrix.copy(f).multiply(T3(0,(b.min.y+b.max.y)/2,0)).multiply(S3(r,b.max.y-b.min.y+0.4,r))})}}});
const body0=b=>(P,s='R')=>bodyMatrix([P[b][0],P[b][1]],0,s),onPin=n=>(P,s='R')=>{const c=bbOf(n).getCenter(new THREE.Vector3());return nmMesh(n,s).matrix.clone().multiply(T3(c.x,0,c.z))};
const upC=i=>(P,c)=>c.filter(r=>r[0]==='upper')[i][2],D3P=byName['R.pin_D3_aft']?['pin_D3_aft','pin_D3_fore']:RODS.lower;
// id, label, shown while any of these is shown, is it a rod, where its line points, highlight
const NM=[['A','A: shaft pivot',['crank'],0,P=>new THREE.Vector3(0,rodY.crank,0).applyMatrix4(body0('crank')(P)),pinSel(['crank'],body0('crank'),1.7)],
 ['AH','Drive crank arm (A–H)',['crank'],1,(P,c)=>c.find(r=>r[0]==='crank')[2],shapeSel(['crank'])],
 ['H','H: hinge to oleo',['crank','oleo'],0,()=>midOf('pin_H'),pinSel(['pin_H'],onPin('pin_H'))],
 ...(capSq?[['OT','Oleo square top',['oleo'],0,()=>midOf('oleo_cap'),shapeSel(['oleo_cap'])]]:[]),
 ['OL','Oleo cylinder',['oleo'],1,(P,c)=>c.find(r=>r[0]==='oleo')[2],shapeSel(capSq?['oleo_tube']:['oleo_cap','oleo_tube'])],
 ['OP','Oleo piston (slides)',['oleo'],0,P=>{const b=bbOf('oleo_tube'),x=Math.abs(b.max.x)>Math.abs(b.min.x)?b.max.x:b.min.x;   // halfway along the part that shows, from the cylinder's end to J1
   return new THREE.Vector3(x,0,0).applyMatrix4(byName['R.oleo_tube'].matrix).add(new THREE.Vector3(0,0,0).applyMatrix4(body0('ofoot')(P))).multiplyScalar(.5)},shapeSel(['oleo_foot','oleo_piston'])],
 ['D4J1','Frame top strut (D4–J1)',['upper'],1,upC(0),barSel('yoke4','ofoot')],
 ['D4J2','Frame bottom strut (D4–J2)',['upper'],1,upC(1),barSel('yoke4','bracket')],
 ['J1J2','Frame end link (J1–J2)',['upper'],1,upC(2),barSel('ofoot','bracket')],
 ['D4','D4: upper keel pivot',['upper'],0,P=>new THREE.Vector3(0,rodY.y4_aft,0).applyMatrix4(body0('yoke4')(P)),pinSel(['pin_D4_aft','pin_D4_fore'],body0('yoke4'))],
 ['J1','J1: oleo joint',['oleo','upper'],0,()=>midOf('pin_P'),pinSel(['pin_P'],body0('ofoot'))],
 ['J2','J2: wheel knuckle joint',['upper','wheel'],0,()=>midOf('pin_J2'),pinSel(['pin_J2'],body0('bracket'))],
 ['KN','Wheel knuckle (J2–J3)',['wheel'],1,()=>midOf('pin_J2').add(midOf('pin_Q_aft').add(midOf('pin_Q_fore')).multiplyScalar(.5)).multiplyScalar(.5),shapeSel(['bracket'])],
 ['J3','J3: lower strut joint',['lower','wheel'],0,()=>midOf('pin_Q_aft'),pinSel(['pin_Q_aft','pin_Q_fore'],onPin('pin_Q_aft'))],
 ['LT','Lower strut (D3–J3)',['lower'],1,(P,c)=>c.find(r=>r[0]==='lower')[2],shapeSel(RODS.lower)],
 ['D3','D3: lower keel pivot',['lower'],0,P=>new THREE.Vector3(0,(bbOf('y3_aft').min.y+bbOf('y3_aft').max.y)/2,0).applyMatrix4(body0('yoke3')(P)),pinSel(D3P,body0('yoke3'))],
 ['HB','Wheel hub',['wheel'],0,()=>midOf('rim'),shapeSel(['rim'])],
 ['WH','Wheel',['wheel'],0,()=>{const v=midOf('wheel');v.y-=8;return v},shapeSel(['wheel'])]];
if(byName['R.rung_1'])NM.splice(NM.findIndex(n=>n[0]==='D3'),0,['RG','Lower frame cross-pieces',['lower'],0,()=>midOf('rung_2'),shapeSel(['rung_1','rung_2'])],...(byName['R.flap']?[['FL','Belly flap',['lower'],0,()=>midOf('flap'),shapeSel(['flap'])]]:[]),['GS',byName['R.flap']?'Belly flap ribs':'Cover plates',['lower'],0,()=>midOf('gusset_fore'),shapeSel(['gusset_aft','gusset_fore'])]);
if(byName['S.rod'])NM.push(['SA','Slider drive arm',['slider'],1,()=>midOf('S.darm'),shapeSel(['S.darm'])],['SC','Slider arm-to-rod pivot',['slider'],0,()=>midOf('S.pin_Cp'),pinSel(['S.pin_Cp'],onPin('S.pin_Cp'))],
 ['SR','Slider rod',['slider'],1,()=>midOf('S.rod'),shapeSel(['S.rod'])],['SG','Slider centre pivot',['slider'],0,()=>midOf('S.pin_G'),pinSel(['S.pin_G'],onPin('S.pin_G'))]);
// link beside the parts list to this design's bench sheet (design.json's "bench_sheet", a file in docs/), in a window of its own
if(GEAR.bench_sheet){const a=$('benchlink');a.href=GEAR.bench_sheet;a.hidden=false;a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;const w=window.open(a.href,'benchsheet','popup,width=900,height=1100');if(w){e.preventDefault();w.focus()}})}
// the parts behind the backplane, whichever this design has
const NM_REAR=[['SH','Sheave shaft',['shaft_A']],['SP','Shaft plate',['plate_shaft']],['WS','Shaft washer',['shaft_washer','shaft_washer2','shaft_washer3']],['GR','Shaft gear',['gear']],['DR','Cord drum',['drum']],['CO','Drum cord',['shaft_cord']],['GL','Gear link slider',['shaft_slider']],['SB','Slider guide rod',['shaft_guide']],
 ['LP','Lock pin',['shaft_lock_down','shaft_lock_up']],['LU','Lock-pin plate, gear up',['plate_lock_up']]];
const nmSpot=m=>{if(m.userData.spot)return m.userData.spot;const g=m.geometry,a=g.attributes.position,b=new THREE.Box3(),l=new THREE.Box3(),v=new THREE.Vector3();let mid=false;   // where its line points: its middle, or if that is a gap between two pieces, the left piece's
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);b.expandByPoint(v);if(v.x>0)l.expandByPoint(v)}
  const ix=g.index;for(let i=0;i<ix.count&&!mid;i+=3){const x=[0,1,2].map(j=>a.getX(ix.getX(i+j)));mid=Math.min(...x)<=0&&Math.max(...x)>=0}
  return m.userData.spot=(!mid&&b.min.x<0&&b.max.x>0?l:b).getCenter(new THREE.Vector3())};
for(const [id,t,ns] of NM_REAR){const sel=fixSel(ns),src=sel.R.src;if(!src.length)continue;const seen=()=>src.find(m=>m.visible);
  NM.push([id,t,['shafts'],0,()=>{const m=seen()||src[0];return nmSpot(m).clone().applyMatrix4(m.matrix)},sel,seen])}
const nmVis=n=>n[2].some(k=>rodOn[k])&&(!n[6]||!!n[6]()),nmShown=id=>nmVis(NM.find(n=>n[0]===id));
// which rod or pivot a model part belongs to; on a rod, near a pivot (its eye) means the pivot
const NM_ENDS={crank:['A','H'],oleo_cap:['H','J1'],oleo_tube:['H','J1'],oleo_foot:['H','J1'],oleo_piston:['H','J1'],y4_aft:['D4','J1','J2'],y4_fore:['D4','J1','J2'],y3_aft:['D3','J3'],y3_fore:['D3','J3'],bracket:['J2','J3']},
 NM_ROD={A_H:'AH',H_J1:'OL',D4_J1:'D4J1',D4_J2:'D4J2',J1_J2:'J1J2',D3_J3:'LT',J2_J3:'KN'},NM_PIN={pin_H:'H',pin_A:'A',pin_P:'J1',pin_J2:'J2',pin_Q:'J3',pin_D4:'D4',pin_D3:'D3',shaft_D3:'D3',shaft_A:'SH',plate_shaft:'SP',shaft_washer:'WS',shaft_washer2:'WS',shaft_washer3:'WS',gear:'GR',drum:'DR',shaft_cord:'CO',shaft_slider:'GL',shaft_guide:'SB',shaft_lock_down:'LP',shaft_lock_up:'LP',plate_lock_up:'LU',wheel:'WH',rim:'HB',darm:'SA',rod:'SR',pin_Cp:'SC',pin_G:'SG',rung_1:'RG',rung_2:'RG',gusset:'GS',flap:'FL'};
function nmBase(o){const m=/^([RLFS])\.(.*)$/.exec((o&&o.userData.key)||'');if(!m)return null;const n=m[2].replace(/_(aft|fore)$/,'');let side=m[1],q=n;
  if(side==='F'||side==='S'){if(/_-1$|_L$/.test(n))side='L';else if(/_1$|_R$/.test(n))side='R';else side='R';q=n.replace(/_(-?1|L|R)$/,'')}
  if(NM_ENDS[m[2]])return{side,ends:NM_ENDS[m[2]],slides:/^oleo_(foot|piston)$/.test(m[2]),top:capSq&&m[2]==='oleo_cap'};if(NM_PIN[q]&&NM.some(x=>x[0]===NM_PIN[q]))return{side,id:NM_PIN[q]};return null}
function nmElem(o,x,y){const b=nmBase(o);if(!b)return null;
  const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);const h=ray.intersectObject(o,false)[0];
  if(b.id==='SH'&&h){const y=h.point.clone().applyMatrix4(bodyMatrix([0,0],0,'R').invert()).y;if(Math.abs(y-rodY.crank)<1.3)return{id:'A',side:b.side}}   // the shaft's end inside the crank is pivot A
  if(b.id)return nmShown(b.id)?{id:b.id,side:b.side}:null;if(b.top)return nmShown('OT')?{id:'OT',side:b.side}:null;
  const P=D.poses[Math.round(st.k)],inv=bodyMatrix([0,0],0,b.side).invert(),xz=v=>{const q=v.clone().applyMatrix4(inv);return[q.x,q.z]};
  const at={A:()=>P.crank,D4:()=>P.yoke4,J1:()=>P.ofoot,J2:()=>P.bracket,D3:()=>P.yoke3,H:()=>xz(midOf('pin_H',b.side)),J3:()=>xz(midOf('pin_Q_aft',b.side))},E=b.ends.map(e=>[e,at[e]()]);
  if(h){const p=xz(h.point);let best=null,bd=1/0;for(const [e,c] of E){const d=Math.hypot(p[0]-c[0],p[1]-c[1]);if(d<1.25&&nmShown(e))return{id:e,side:b.side}}
    for(let i=0;i<E.length;i++)for(let j=i+1;j<E.length;j++){const [a,c]=[E[i][1],E[j][1]],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz))),d=Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);if(d<bd){bd=d;best=NM_ROD[E[i][0]+'_'+E[j][0]]}}
    return{id:b.slides?'OP':best,side:b.side}}
  return{id:b.slides?'OP':NM_ROD[E[0][0]+'_'+E[1][0]],side:b.side}}
function nmClear(){for(const id of nmOn)nmBtn[id].setAttribute('aria-pressed',false);nmOn.clear()}
function nmToggle(id,side='R'){const on=!(nmOn.has(id)&&(nmSide===side||nmSide==='L'));nmClear();if(on){nmOn.add(id);nmSide=side;if(sel&&!nmBase(sel))setSel(null)}nmBtn[id].setAttribute('aria-pressed',on)}   // one part at a time: selecting another replaces it
let dnXY=[0,0],dnOn=null;addEventListener('pointerdown',e=>{dnXY=[e.clientX,e.clientY];dnOn=e.target},{capture:true});
addEventListener('click',e=>{const t=e.target;if(e.detail&&Math.hypot(e.clientX-dnXY[0],e.clientY-dnXY[1])>4)return;   // the end of a drag, such as selecting text to copy, is not a click
 const off=q=>q&&q.closest&&!q.closest('#view,.panel,button,a,input,select,label,textarea,summary');if(off(t)&&(!e.detail||off(dnOn))){   // pressed and released there
 nmClear();setSel(null)}});   // a click on an empty part of the page, outside the model
// A press on a part in the 3D view, on its label, or on its row in the parts list. One press selects it, or lets a selected part go again.
// Two quick presses select it, hide every other label (nmSolo) and go to it: from the 3D view to the part viewer, with its row at the top of the
// parts list; from the parts list or the part viewer to a close-up in the 3D view. The second press always means the same part as the first, so it works while the gear is moving; letting go waits a moment, in case a second press is coming.
// In the 3D view and on its labels, two quick presses on a part that was already selected let it go instead; on empty space they let go of whatever is selected.
// h: {id,side} a labelled part, {o} any other part, null empty space
let tapWas=null,tapOff=0,closeUp=()=>{};   // closeUp: set below, with the part viewer
const tapOn=h=>h.id?nmOn.has(h.id)&&(nmSide===h.side||nmSide==='L'):!!h.row&&sel===h.o;
function tapSet(h){if(!h){nmClear();setSel(null)}else if(h.id){setSel(h.o||null);if(!tapOn(h))nmToggle(h.id,h.side)}else{nmClear();setSel(h.o)}}
const partKey=()=>[...nmOn][0]||(sel&&sel.geometry?'~'+(sel.userData.key||sel.name):'');
let pressed=false;for(const [t,v] of [['pointerdown',true],['pointerup',false],['pointercancel',false]]){const f=()=>{pressed=v};addEventListener(t,f,{capture:true});life.ends.push(()=>removeEventListener(t,f,{capture:true}))}
function goPart(go){const key=partKey();if(!key)return;   // waits for the button to come up: if the page moved during the press, the release would land on something else
 const wait=()=>{if(life.dead||partKey()!==key)return;if(pressed)requestAnimationFrame(wait);else{nmSolo=key;requestAnimationFrame(()=>requestAnimationFrame(go))}};wait()}   // the row is highlighted in the next frame
function tapPart(e,hit,go=showPartAndRow){clearTimeout(tapOff);const w=tapWas,two=w&&e.timeStamp-w.t<500&&Math.hypot(e.clientX-w.x,e.clientY-w.y)<8;
  if(two){tapWas=null;if(w.off)tapSet(null);else{tapSet(w.h);goPart(go)}return}
  const h=hit();tapWas=h?{h,off:go===showPartAndRow&&(h.id?tapOn(h):!nmOn.size&&sel===h.o),t:e.timeStamp,x:e.clientX,y:e.clientY}:null;
  if(h&&tapOn(h))tapOff=setTimeout(()=>{if(!life.dead)tapSet(null)},350);else tapSet(h)}
function showPartAndRow(){if(life.dead)return;f4fPanels.open('part');requestAnimationFrame(()=>{const l=$('plist'),b=l.querySelector('.plrow[aria-pressed="true"]'),end=l.querySelector('.plend');if(life.dead||!b)return;const head=l.querySelector('.plg').offsetHeight;
  end.style.height='0';const y=b.offsetTop-l.offsetTop-head;end.style.height=Math.max(0,y+l.clientHeight-l.scrollHeight)+'px';   // room below the last rows, so they can reach the top too
  l.scrollTop=y})}
$('view').addEventListener('pointermove',e=>{nmXY[0]=e.clientX;nmXY[1]=e.clientY},{capture:true});
for(const [id,t,,rod] of NM){const b=document.createElement('button');b.type='button';b.className='rodlbl'+(rod?' rod':'');b.textContent=t;b.title='Click to select or unselect this part. Double-click to go to it in the part viewer and the parts list, and hide the other labels; double-click a selected part to unselect it';b.dataset.nm=id;b.setAttribute('aria-pressed','false');b.hidden=true;
  b.addEventListener('pointerdown',e=>{if(e.button===0)tapPart(e,()=>({id,side:'R'}))});b.addEventListener('click',e=>{if(e.detail===0)nmToggle(id)});   // on press, so a label can be caught while the gear is moving; click with detail 0 is the keyboard
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')nmLbl=id});b.addEventListener('pointerleave',()=>{if(nmLbl===id)nmLbl=null});b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))nmLbl=id});b.addEventListener('blur',()=>{if(nmLbl===id)nmLbl=null});
  $('view').appendChild(b);nmBtn[id]=b}
function drawNames(){requestAnimationFrame(drawNames);let h='';const P=D.poses[Math.round(st.k)],c=rodCentres(P).filter(r=>r[1]!=='L'),L=[];
  if(nmLbl&&nmBtn[nmLbl].hidden)nmLbl=null;if(nmSolo&&nmSolo!==partKey())nmSolo=null;
  nmHov=nmLbl||nmRow?{id:nmLbl||nmRow,side:'R'}:hov&&modelOn&&!drag?nmElem(hov,nmXY[0],nmXY[1]):null;
  const vw=$('view'),W=vw.clientWidth,H=vw.clientHeight,px=v=>{const q=v.clone().project(cam);return[(q.x+1)/2*W,(1-q.y)/2*H]};
  for(const n of NM){const [id,,,rod,pos,sel]=n,show=nmVis(n);
    for(const s of ['R','L']){const hv=!!nmHov&&nmHov.id===id&&(s==='R'||nmHov.side==='L'),on=nmOn.has(id)&&(s==='R'||nmSide==='L'),v=show&&(on||hv);   // a right-leg part ('L') lights up with its left twin; a left-leg part lights up alone
     for(const m of sel[s].ms){m.visible=v;m.material=on?(hv?selHovMat:selMat):nmHovMat}if(v)sel[s].put(P,s)}
    nmBtn[id].classList.toggle('hov',!!nmHov&&nmHov.id===id);if(plRow[id])plRow[id].classList.toggle('hov',!!nmHov&&nmHov.id===id);
    if((nmSolo?nmSolo===id:rodNames)&&modelOn&&show){const v=pos(P,c),p=px(v);if(p[0]>-8&&p[0]<W+8&&p[1]>-8&&p[1]<H+8)L.push({id,rod,v,p})}}   // parts out of the window need no label
  const shown=new Set(L.map(l=>l.id));for(const id in nmBtn)if(nmBtn[id].hidden===shown.has(id))nmBtn[id].hidden=!shown.has(id);
  if(L.length){
    for(const l of L){const b=nmBtn[l.id];l.w=b._w||(b._w=b.offsetWidth)}
    L.sort((a,b)=>a.p[1]-b.p[1]);
    const wv=new THREE.Vector3(0,Math.max(...D.wheel.profile.map(p=>p[1]))/2,0).applyMatrix4(byName['R.wheel'].matrix),r=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(11);
    const wr=wv.clone();wr.x=-wr.x;const flip=px(wv)[0]<px(wr)[0]-20,X=[px(wv.clone().addScaledVector(r,flip?-1:1))[0],...L.map(l=>l.p[0])];   // seen from behind, the model's left leg is on the left of the screen, and so are its labels
    const x0=flip?Math.min(...X)-26:Math.max(...X)+26;for(const l of L)l.x=Math.round(Math.max(8,Math.min(flip?x0-l.w:x0,W-l.w-8)));   // beside the wheel; when zoomed in, against the window's right edge
    if(nmSolo)for(const l of L){const right=l.p[0]+70+l.w<W-8;l.x=Math.round(right?l.p[0]+70:Math.max(8,l.p[0]-70-l.w));l.left=!right}   // a label on its own sits next to its part
    const TOP=L.some(l=>l.x+l.w>W-50)?56:14,GAP=Math.min(20,(H-26-TOP)/L.length);         // below the copy-link button, where the labels reach that corner
    L.forEach((l,i)=>l.y=i?Math.max(l.p[1],L[i-1].y+GAP):l.p[1]);                          // spread down, then centre the column on the parts
    let s=L.reduce((a,l)=>a+l.y-l.p[1],0)/L.length;s=Math.max(s,L[L.length-1].y-(H-34));for(const l of L)l.y-=s;
    L.forEach((l,i)=>l.y=Math.max(l.y,TOP+i*GAP));for(let i=L.length-1,lim=H-14;i>=0;i--,lim-=GAP)L[i].y=Math.min(L[i].y,lim);   // keep every label inside the window
    for(const l of L){const hv=!!nmHov&&nmHov.id===l.id,on=nmOn.has(l.id),col=on||hv?'#ff9a1f':l.rod?'#7dff5a':'#ffffff',a=[l.p[0].toFixed(1),l.p[1].toFixed(1)],y=l.y.toFixed(1),x=l.x+((nmSolo?l.left:flip)?l.w:0),bx=l.x,b=nmBtn[l.id],tf=`translate(${bx}px,${(l.y-9).toFixed(1)}px)`;
      if(b._t!==tf)b.style.transform=b._t=tf;
      h+=`<path d="M${a[0]} ${a[1]}L${x} ${y}" stroke="#06203f" stroke-width="${on||hv?4:3}" opacity=".6"/><path d="M${a[0]} ${a[1]}L${x} ${y}" stroke="${col}" stroke-width="${on||hv?2.2:1.2}"/>`+(l.rod?'':`<circle cx="${a[0]}" cy="${a[1]}" r="3.5" fill="#fff" stroke="#06203f" stroke-width="1.5"/>`)}}
  if(nmSvg.dataset.h!==h){nmSvg.innerHTML=h;nmSvg.dataset.h=h}}
$('rodnm').addEventListener('click',()=>{rodNames=!rodNames;$('rodnm').setAttribute('aria-pressed',rodNames)});
requestAnimationFrame(drawNames);
// ---- wheel-well edge: red where a rod or joint cuts into it now, dark red where one does somewhere in the swing (docs/well-hits.js, made by cad/well_hits.py)
const WH=(window.WELL_HITS||{})[GEAR.id];let hitOn=true;const hitNow=[],hitAll=[],hitCache={};
const hitTube=(run,r,col,side)=>{const n=WH.edge.length,pts=[];for(let i=run[0]-1;i<=run[1]+1;i++){const e=WH.edge[(i+n)%n];pts.push(new THREE.Vector3(side*e[0],e[2],e[1]))}
  const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),Math.max(8,pts.length*2),r,8,false),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true}));m.renderOrder=r>0.5?9:8;m.raycast=()=>{};scene.add(m);return m};
if(WH){const on=new Set();for(const [runs] of WH.hits)for(const [a,b] of runs)for(let i=a;i<=b;i++)on.add(i);
  const s=[...on].sort((a,b)=>a-b);let a=s[0];s.forEach((v,i)=>{if(s[i+1]!==v+1){for(const sd of [1,-1])hitAll.push(hitTube([a,v],0.45,0x9c1420,sd));a=s[i+1]}});
  if(!(D.fus.well_edges||[]).length){const g=new THREE.BufferGeometry().setFromPoints(rimCut([...WH.edge,WH.edge[0]]).map(e=>new THREE.Vector3(e[0],e[2],e[1])));   // this page has no outline of its own
    for(const sd of [1,-1]){const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0x8a6d00}));l.scale.x=sd;l.raycast=()=>{};scene.add(l);hitAll.push(l)}}}
// the keel housing (belly fairing C36 and the belly skin beside the keel) and the rest of the fuselage skin: red dots where a part cuts into them
const ZONES=[['keel','keel housing'],['skin','fuselage skin']].filter(([z])=>WH&&WH[z]),KDOT=new THREE.MeshBasicMaterial({color:0xff1f2d,depthTest:false,transparent:true}),kdots=[];
function drawKeel(k){for(const m of kdots)m.visible=false;if(!hitOn)return;let i=0;for(const [z] of ZONES)for(const [,,c] of WH[z][k])for(const sd of [1,-1]){let m=kdots[i];if(!m){m=kdots[i]=new THREE.Mesh(new THREE.SphereGeometry(.75,16,12),KDOT);m.renderOrder=9;m.raycast=()=>{};scene.add(m)}m.position.set(sd*c[0],c[2],c[1]);m.visible=true;i++}}
const zoneNames=(z,k)=>WH&&WH[z]?WH[z][k].map(h=>h[0]):[],cutNow=k=>ZONES.map(([z,t])=>[t,zoneNames(z,k)]).filter(x=>x[1].length);
function drawHits(k){drawKeel(k);if(!WH){$('wellhit').textContent=hitOn?'Wheel-well contact has not been worked out for this file (cad/well_hits.py does it)':'';return}for(const m of hitNow)m.visible=false;hitNow.length=0;const [runs,names]=WH.hits[k];
  if(hitOn){if(!hitCache[k])hitCache[k]=runs.flatMap(r=>[1,-1].map(sd=>hitTube(r,0.65,0xff1f2d,sd)));for(const m of hitCache[k]){m.visible=true;hitNow.push(m)}}
  for(const m of hitAll)m.visible=hitOn;
  const el=$('wellhit'),cut=cutNow(k);el.textContent=!hitOn?'':[names.length?'Touching the wheel-well edge now: '+names.join(', '):'',...cut.map(([t,n])=>`Cutting into the ${t} now: ${n.join(', ')}`)].filter(Boolean).join('. ')||'Nothing is touching the wheel-well edge, the keel housing or the fuselage skin at this position';el.style.color=hitOn&&(names.length||cut.length)?'#e5202e':''}
$('wellct').addEventListener('click',()=>{hitOn=!hitOn;$('wellct').setAttribute('aria-pressed',hitOn);update()});
$('rodctr').addEventListener('click',()=>{rodCtr=!rodCtr;$('rodctr').setAttribute('aria-pressed',rodCtr);update()});
const camState=()=>({p:cam.position.clone(),t:ctl.target.clone(),z:cam.zoom});
function setFit(on){fitOn=on;$('fitmodel').setAttribute('aria-pressed',on)}
function fitModel(){
  if(cam!==ocam)return;st.orbitPart=false;st.home=null;
  scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);
  const R=new THREE.Vector3(),U=new THREE.Vector3(),F=new THREE.Vector3(),v=new THREE.Vector3(),M=new THREE.Matrix4();cam.matrixWorld.extractBasis(R,U,F);
  let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0,d0=1/0,d1=-1/0;
  const add=(g,m)=>{const a=g.attributes.position;if(!a)return;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);const x=v.dot(R),y=v.dot(U),d=v.dot(F);
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(d<d0)d0=d;if(d>d1)d1=d}};
  for(const k of [0,D.NL,Math.round((D.NL+D.N)/2),D.N])for(const m of bodies){const t=D.poses[k][m.userData.body];M.copy(scene.matrixWorld).multiply(bodyMatrix([t[0],t[1]],t[2],m.userData.side));if(m.userData.local)M.multiply(m.userData.local);add(m.geometry,M)}
  for(const m of Object.values(byName))if(m.visible&&!m.userData.body)add(m.geometry,m.matrixWorld);
  for(const m of tailParts)if(m.visible)add(m.geometry,m.matrixWorld);
  if(kitGrp.visible)kitGrp.traverseVisible(o=>{if(o.geometry)add(o.geometry,o.matrixWorld)});
  if(!(x1>x0&&y1>y0))return;
  const c=new THREE.Vector3().addScaledVector(R,(x0+x1)/2).addScaledVector(U,(y0+y1)/2).addScaledVector(F,(d0+d1)/2),off=cam.position.clone().sub(ctl.target),pad=1.06;
  ctl.target.copy(c);cam.position.copy(c).add(off);
  cam.zoom=Math.min((cam.right-cam.left)/((x1-x0)*pad),(cam.top-cam.bottom)/((y1-y0)*pad));cam.updateProjectionMatrix();ctl.update();
}
$('fitmodel').addEventListener('click',()=>{if(cam!==ocam)return;
  if(!fitOn){fitPrev=camState();setFit(true);fitModel()}
  else{setFit(false);if(fitPrev){const off=cam.position.clone().sub(ctl.target);ctl.target.copy(fitPrev.t);cam.position.copy(fitPrev.t).add(off);cam.zoom=fitPrev.z;cam.updateProjectionMatrix();ctl.update()}}});   // off: back to the zoom and centre from before, keeping the current angle
{let s0=null;const dir=()=>cam.position.clone().sub(ctl.target).normalize();
 ctl.addEventListener('start',()=>{s0=fitOn?{d:dir(),...camState()}:null});
 ctl.addEventListener('end',()=>{if(!s0||!fitOn)return;if(dir().distanceTo(s0.d)>1e-4)fitModel();else if(cam.zoom!==s0.z||ctl.target.distanceTo(s0.t)>1e-4)setFit(false);s0=null})}   // turned: fit again; zoomed or panned by hand: leave it as the person set it
for(const id of ['kiton','gearon','well','plates','keel','tailon'])$(id).addEventListener('click',()=>{if(fitOn)requestAnimationFrame(fitModel)});
// fit the whole assembly (both wheels, ground to backplane) whatever the panel's shape
function resize(){const el=$('view'),w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h,false);paper(w,h);const a=w/h,half=Math.max(FIT_H,FIT_W/a);pcam.aspect=a;pcam.updateProjectionMatrix();if(cam===pcam)requestAnimationFrame(()=>fitPhoto());
  ocam.left=-half*a;ocam.right=half*a;ocam.top=half;ocam.bottom=-half;ctl.minZoom=Math.min(2*half*a/FARTHEST[0],2*half/FARTHEST[1]);if(ocam.zoom<ctl.minZoom)ocam.zoom=ctl.minZoom;ocam.updateProjectionMatrix();if(fitOn)fitModel()}
function update(){
  const k=Math.round(st.k),P=D.poses[k],r=D.sweep[k];
  for(const m of bodies){const t=P[m.userData.body];m.matrix.copy(bodyMatrix([t[0],t[1]],t[2],m.userData.side));if(m.userData.local)m.matrix.multiply(m.userData.local);m.material=m.userData.base}
  drawRods(P);drawHits(k);
  for(const m of spins){const [x,z,sg]=m.userData.spin,a=-sg*P.crank_deg*Math.PI/180;m.matrix.copy(S).multiply(TILT).multiply(new THREE.Matrix4().makeTranslation(x,0,z)).multiply(new THREE.Matrix4().makeRotationY(a))}
  for(const m of slides){const [k,o]=m.userData.slide;m.matrix.copy(S).multiply(TILT).multiply(new THREE.Matrix4().makeTranslation(0,0,k*P.crank_deg+o))}
  for(const n in byName)if(!byName[n].userData.body)byName[n].material=byName[n].userData.base;
  if(st.hl){for(const n of [r.a,r.b]){if(byName[n]&&!n.startsWith('F.'))byName[n].material=HL}}   // plates stay translucent
  for(const p of plates)p.visible=p===byName['F.keel_e7']?st.keel:st.plates;
  for(const m of keelParts)m.visible=st.keel;
  for(const m of locks)m.visible=rodOn.shafts&&k>=m.userData.vis[0]&&k<=m.userData.vis[1];
  $('pos').value=k;
  for(const [id,kk] of Object.entries(KEYS()))if(id!=='posA')$(id).classList.toggle('at',k===kk);
  for(const d of update.hits||[])d.classList.toggle('at',k===d._k);
  {const d=$('posA');d.classList.toggle('at',k===D.NL);                       // lit while the gear sits at A
   if(update.pk!==undefined&&(update.pk-D.NL)*(k-D.NL)<0){d.classList.remove('flash');void d.offsetWidth;d.classList.add('flash')}   // flash when the gear passes A
   if(update.pk!==undefined&&k!==update.pk)update.dir=Math.sign(k-update.pk);  // +1 toward gear-up (takeoff), -1 toward the ground (landing)
   update.pk=k}
  const pct=Math.round(P.load*100);
  if(k===0)$('posv').textContent='the gear is fully extended, the gear carries the full weight, the oleo is fully compressed';
  else if(k<D.NL)$('posv').textContent=(update.dir<0?'oleo compressing as the gear takes on more weight':'oleo expanding as the gear takes on less weight')+` (${pct}% of the weight)`;
  else if(k===D.NL)$('posv').textContent=update.dir<0?'the gear is touching the ground, the oleo starts to compress':'the gear carries no weight, the oleo is fully extended';
  else{const pct=Math.round((k-D.NL)/(D.N-D.NL)*100);$('posv').textContent=pct===0?'the gear carries no weight, the oleo is fully extended':k===D.N?'the gear is fully retracted into the fuselage':(update.dir<0?'extending '+(100-pct):'retracting '+pct)+'%'}
  $('posv').textContent=(k===0?'on ground':k<=D.NL?'taking off/landing':'in flight')+': '+$('posv').textContent;   // phase prefix
  {const cut=cutNow(k),wn=WH?WH.hits[k][1]:[],all=[...(wn.length?['wheel well']:[]),...cut.map(x=>x[0])].map(t=>'the '+t);if(all.length){const w=document.createElement('b');w.className='poswarn';w.textContent=' ⚠ Warning: gear is intersecting '+(all.length>1?all.slice(0,-1).join(', ')+' and ':'')+all[all.length-1];w.title=[...new Set([...wn,...cut.flatMap(x=>x[1])])].join(', ');$('posv').append(w)}}   // shown whether or not Well contact is on
  // Ground only while the tires touch it: from full weight (k = 0, oleo fully compressed) to touchdown / liftoff
  // (k = NL, oleo fully extended, tires just touching). It sits under the tires at every step in between.
  // and for 10% of the whole sequence beyond A (just after liftoff / just before touchdown), falling away and fading.
  const AIR=Math.round(0.1*D.N), kf=k, onG=kf<=D.NL+AIR+1e-6; ground.visible=onG&&!(bgOn&&curPhoto>=0);gline.visible=onG;   // the photo brings its own ground
  if(onG){const G=D.ground_k,n=G.length,gk=x=>{const i=Math.min(Math.floor(x),n-2),f=x-i;return G[i]+(G[i+1]-G[i])*f};   // interpolated; extrapolated past n-1 up to NL
    if(kf<=D.NL){ground.position.y=gline.position.y=gk(kf);ground.material.opacity=0.3;gline.material.opacity=1}
    else{const u=(kf-D.NL)/AIR;ground.position.y=gline.position.y=gk(D.NL)-5*u*u;ground.material.opacity=0.3*(1-0.7*u);gline.material.opacity=1-0.7*u}}
  for(const g of wells)g.visible=st.well||(hitOn&&!!g.userData.wellEdge);   // the outline also shows with Well contact
$('well').setAttribute('aria-pressed',st.well);
  PHOTO.visible=st.photo;$('photo').setAttribute('aria-pressed',st.photo);
  $('play').setAttribute('aria-pressed',st.play);$('pause').setAttribute('aria-pressed',!st.play);   // linked: exactly one is selected
  plateShow();stanceShow(true);
  for(const m of tailParts)m.visible=st.tail;axisGrp.visible=st.axis;$('tailon').setAttribute('aria-pressed',st.tail);$('axison').setAttribute('aria-pressed',st.axis);
  $('plates').setAttribute('aria-pressed',st.plates);$('keel').setAttribute('aria-pressed',st.keel);
}
function spdLabel(){$('spdv').textContent=`${Math.round(st.speed*100)}% · ${(FULL_MS/1000/st.speed).toFixed(1)} s`}
$('spd').addEventListener('input',e=>{st.speed=+e.target.value/100;spdLabel()});spdLabel();
// ---- drag a wheel (or any moving part) to move the gear; drag elsewhere orbits
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),view=$('view'),canvas=$('cv');
const wheels=['R.wheel','L.wheel'].map(n=>byName[n]);
const grabbable=bodies;   // every moving part can be grabbed
const wc=new THREE.Vector3(0,Math.max(...D.wheel.profile.map(p=>p[1]))/2,0).applyMatrix4(WLOC); // tire centre, bracket frame (cad coords)
// where a point of a moving part is on screen at position k, in window pixels. pt: in the part's own coordinates; W: the airplane's attitude
function screenAt(k,o,pt,W,r){const u=o.userData,t=D.poses[k][u.body],M=new THREE.Matrix4().copy(W).multiply(bodyMatrix([t[0],t[1]],t[2],u.side));if(u.local)M.multiply(u.local);
  const p=pt.clone().applyMatrix4(M).project(cam);return[r.left+(p.x+1)/2*r.width,r.top+(1-p.y)/2*r.height]}
// LOW: the last position where the wheel is still within 0.5 mm of where it touches down. With a straight knee it hardly moves for some 13 steps there, and back and forth
const LOW=(()=>{const at=k=>{const t=D.poses[k].bracket;return wc.clone().applyMatrix4(bodyMatrix([t[0],t[1]],t[2],'R'))},p=at(D.NL);let k=D.NL;while(k<D.N-12&&at(k+1).distanceTo(p)<.5)k++;return k})();
// ---- Ctrl held: the mouse moves only the camera. Dragging orbits even over a part (with Shift: translates), scrolling zooms, and nothing is
// highlighted, selected, unselected or moved
let camOnly=false;
function setCamOnly(on){if(on===camOnly)return;camOnly=on;view.classList.toggle('camonly',on);if(on){hoverTire(null);setHover(null);nmLbl=null;downAt=null}}
addEventListener('keydown',e=>{if(e.key==='Control')setCamOnly(true)});addEventListener('keyup',e=>{if(e.key==='Control')setCamOnly(false)});addEventListener('blur',()=>setCamOnly(false));
for(const t of ['pointermove','pointerdown'])addEventListener(t,e=>{if(!drag&&!(t==='pointermove'&&e.buttons))setCamOnly(e.ctrlKey);
  if(t==='pointerdown'&&camOnly&&view.contains(e.target)){Object.defineProperty(e,'ctrlKey',{value:false});if(e.button===2)Object.defineProperty(e,'button',{value:0})}},{capture:true});   // the orbit controls take Ctrl + drag as translate, and some Mac browsers send Ctrl + click as the right button
view.addEventListener('contextmenu',e=>{if(e.ctrlKey||camOnly)e.preventDefault()});   // Ctrl + click on a Mac
function pick(e){if(!modelOn||camOnly)return null;const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
  const h=ray.intersectObjects(grabbable.filter(o=>o.visible),false)[0];pickAt=h?h.point:null;return h?h.object:null}
let pickAt=null;   // the spot on the part under the pointer, from the last pick
let drag=null, hovered=null;
function hoverTire(side){if(drag)return;if(side===hovered)return;hovered=side;for(const w of wheels)w.userData.outline.visible=(w.userData.side===side)}
view.addEventListener('pointerleave',()=>{if(!drag){hoverTire(null);setHover(null);view.style.cursor=''}});
// ---- hover any part: glow it, name it, and light up its entry in the colour key
for(const [k,m] of Object.entries(byName)){m.userData.key=k}
const KIND_OF=m=>m.userData.kind||(m.material===tireMat||m.userData.base===tireMat?'wheel':Object.keys(mats).find(k=>mats[k]===m.userData.base));
const LEG={part:'printed resin',crank:'drive crank arm',white:'wheel rims',metal:'hollow aluminum rod',brass:'brass sheave',styrene:'styrene plates',lock:'lock pins',hinge:'hinge pin H',wheel:'tire',chrome:'sliding',fuselage:'round fuselage',well:'wheel well',plate:'backplane'};
const legSpans=[...document.querySelectorAll('.legend span')];
const legFor=kind=>{const t=LEG[kind];return t?legSpans.find(sp=>sp.textContent.startsWith(t)):null};
function frontBack(m){if(!m)return'';if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();   // body frames turn about cad y only, so the part's cad y says front or back at any pose
  const cy=m.geometry.boundingBox.getCenter(new THREE.Vector3()).y, fz=new THREE.Vector3(0,1,0).transformDirection(S).z;return cy*fz>=0?'front':'back'}
// the CAD's 'right' leg (+x) is the model's own left, so names swap sides: left and right are the model's, as if it were a person facing you
function partName(key,m){return cadName(key,m).replace(/\b(left|right)\b/g,s=>s==='left'?'right':'left')}
function cadName(key,m){if(!key)return'';const [side,n0]=key.split('.');const paired=/_(aft|fore)$/.test(n0);
  const n=n0;const L={R:'right ',L:'left ',F:'',S:''}[side]||'';
  let t=D.labels[n];
  if(!t){if(n==='rim')t='wheel rim';else if(n==='fuselage')t='round fuselage';else if(/^well_/.test(n))t=(n.endsWith('R')?'right':'left')+' wheel well';
    else if(/^shaft_A_/.test(n))t=(/-|_L$/.test(n)?'left':'right')+' sheave shaft A';
    else{const m=n.match(/^pin_([A-Za-z0-9]+?)(?:_(aft|fore|R|L))?$/);t=m?`pin ${m[1]}${m[2]&&!/aft|fore/.test(m[2])?' ('+({R:'right',L:'left'}[m[2]])+')':''}`:n.replace(/_/g,' ')}}
  if(paired){t=t.replace(/\s*\((aft|fore)\)/,'').replace(/\s*\((?:aft|fore)\)$/,'');t=t.replace(/ \((?:right|left)\)$/,m2=>m2);t+=` (${frontBack(m||byName[key])})`}
  return (/^(right|left) /.test(t)?'':L)+t}
const hovMats=new Map();
function hovMat(b){if(!hovMats.has(b)){const m=b.clone();if(m.emissive){m.emissive=new THREE.Color(0xffa000);m.emissiveIntensity=0.55}if(m.transparent)m.opacity=Math.min(1,m.opacity+0.35);hovMats.set(b,m)}return hovMats.get(b)}
let hov=null;
const SHELL=['F.fuselage','F.well_R','F.well_L'];
const THIN=o=>/pin|shaft|axle|piston|oleo_tube/.test(o.userData.key||'');
function firstHit(x,y){const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
  const all=[...new Set([...bodies,...Object.values(byName)])].filter(o=>o.visible);
  const hits=ray.intersectObjects(all,false).filter(h=>!SHELL.includes(h.object.userData.key));
  const solid=hits.find(h=>!h.object.material.transparent)||hits[0];   // click through the see-through plates and webs to what is behind
  return solid?solid.object:null}
function pickAny(e){if(!modelOn||camOnly)return null;                                                    // a part under the cursor; thin pins and shafts snap from 2.5 px over another part, 6 px over empty space
  const c=firstHit(e.clientX,e.clientY);if(c&&THIN(c))return c;
  for(const rr of (c?[2.5]:[3,6]))for(let i=0;i<8;i++){const a=i*Math.PI/4,o=firstHit(e.clientX+rr*Math.cos(a),e.clientY+rr*Math.sin(a));if(o&&THIN(o))return o}
  if(c)return c;
  const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
  const h=ray.intersectObjects([...new Set([...bodies,...Object.values(byName)])].filter(o=>o.visible),false);return h.length?h[0].object:null}
function setHover(o){hov=o}                                   // hover only glows the part; its name shows after a click
let sel=null;
function setSel(o){sel=o;for(const sp of legSpans)sp.classList.remove('on');
  const el=$('hovline');if(!o){el.textContent='Click any part to see its name. Double-click to open it in the part viewer.';return}
  const sp=/oleo_tube/.test(o.userData.key)?legSpans.find(x=>x.textContent.startsWith('oleo:')):legFor(KIND_OF(o));if(sp)sp.classList.add('on');
  el.innerHTML='';const b=document.createElement('b');b.textContent=partName(o.userData.key,o);el.append(b);
  if(sp){el.append(' · ',sp.textContent)}}
view.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('.pp-ov.pp-placing,.pp-mk,#lmov circle,.rodlbl,#vtx,#vlink2'))return;   // placing or dragging a match point: the photo overlay has it
  const o=pick(e);if(!o)return;            // empty space: let the orbit controls have it
  e.stopPropagation();e.preventDefault();ctl.enabled=false;st.play=false;view.setPointerCapture(e.pointerId);
  drag={side:o.userData.side==='F'?'R':o.userData.side,path:dragPath(o,pickAt,e.clientX,e.clientY)};for(const w of wheels)w.userData.outline.visible=(w.userData.side===drag.side);view.style.cursor='grabbing';update()},{capture:true});
view.addEventListener('pointermove',e=>{
  if(!drag){const o=pick(e);view.style.cursor=o?'grab':'';setHover(pickAny(e));hoverTire(o&&o===byName[o.userData.side+'.wheel']?o.userData.side:null);return}
  dragTo(e.clientX,e.clientY);update()},{capture:true});
// The spot that was taken hold of stays under the pointer: its path across the screen is worked out once, at the start, and the gear goes to the
// nearest place on it. At touchdown the wheel stops, so from there the path runs straight on: the next 8 px pass the stretch where it hardly
// moves, and 50 px more load the oleo. The path is that of the level airplane; on the ground it tilts, so a spot taken hold of there comes under
// the pointer as the gear lifts off
function dragPath(o,at,x,y){const r=canvas.getBoundingClientRect(),was=stT;scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);const pt=at.clone().applyMatrix4(o.matrixWorld.clone().invert());
  stT=0;stanceDraw();scene.updateMatrixWorld(true);const W=scene.matrixWorld.clone();stT=was;stanceDraw();scene.updateMatrixWorld(true);
  const len=(p,a,b)=>{let l=0;for(let k=a+1;k<=b;k++)l+=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]);return l},trace=(o,pt)=>D.poses.map((_,k)=>screenAt(k,o,pt,W,r));
  let p=trace(o,pt),own=true;if(len(p,LOW,D.N)<80){own=false;const w=byName[(o.userData.side==='L'?'L':'R')+'.wheel'];w.geometry.computeBoundingBox();p=trace(w,w.geometry.boundingBox.getCenter(new THREE.Vector3()))}   // a spot near a pivot hardly moves: go by the wheel
  if(len(p,LOW,D.N)<40){own=false;p=p.map((_,k)=>[x,y-300*Math.max(0,k-LOW)/(D.N-LOW)])}                      // seen end on, nothing moves on screen: up is up
  const t=len(p,D.NL,LOW)>8?D.NL:LOW,q=[p[t][0]-p[LOW+12][0],p[t][1]-p[LOW+12][1]],l=Math.hypot(...q)||1,on=(k,d)=>{p[k]=[p[t][0]+q[0]/l*d,p[t][1]+q[1]/l*d]},e=t===LOW?8:0;
  for(let k=D.NL;k<t;k++)on(k,e*(t-k)/(t-D.NL));for(let k=0;k<D.NL;k++)on(k,e+50*(D.NL-k)/D.NL);
  const arc=[0];for(let k=1;k<p.length;k++)arc.push(arc[k-1]+Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]));
  const k=Math.min(D.N-1,Math.floor(st.k)),f=st.k-k,here=[0,1].map(i=>p[k][i]+(p[k+1][i]-p[k][i])*f);
  return{p,arc,x,y,own,s:arc[k]+(arc[k+1]-arc[k])*f,s0:arc[LOW],off:[x-here[0],y-here[1]]}}
function dragTo(x,y){const g=drag.path,fade=g.own?1-Math.max(0,Math.min(1,(g.s-g.s0)/Math.max(60,1.5*Math.hypot(...g.off)))):1,px=x-g.off[0]*fade,py=y-g.off[1]*fade,reach=60+3*Math.hypot(x-g.x,y-g.y);g.x=x;g.y=y;let best=1/0,bk=st.k,bs=g.s;
  for(let k=0;k<D.N;k++){if(g.arc[k+1]<g.s-reach||g.arc[k]>g.s+reach)continue;                                 // only near where it is now, so it cannot jump across a bend
    const a=g.p[k],b=g.p[k+1],vx=b[0]-a[0],vy=b[1]-a[1],n=vx*vx+vy*vy,f=n?Math.max(0,Math.min(1,((px-a[0])*vx+(py-a[1])*vy)/n)):0,d=Math.hypot(px-a[0]-vx*f,py-a[1]-vy*f);
    if(d<best){best=d;bk=k+f;bs=g.arc[k]+(g.arc[k+1]-g.arc[k])*f}}
  st.k=bk;g.s=bs}
function endDrag(e){if(!drag)return;drag=null;hovered=null;for(const w of wheels)w.userData.outline.visible=false;ctl.enabled=true;view.style.cursor='';try{view.releasePointerCapture(e.pointerId)}catch(_){}}
let downAt=null;
view.addEventListener('pointerdown',e=>{downAt=camOnly||(e.target.closest&&e.target.closest('.rodlbl,#vtx,#vlink2'))?null:[e.clientX,e.clientY]},{capture:true});   // a press on a label is the label's, wherever it is let go
view.addEventListener('pointerup',e=>{if(e.target.closest&&e.target.closest('#lmov circle,.pp-mk,.pp-ov.pp-placing,.rodlbl')){downAt=null;return}if(downAt&&Math.hypot(e.clientX-downAt[0],e.clientY-downAt[1])<5){tapPart(e,()=>{const o=pickAny(e),n=o&&nmElem(o,e.clientX,e.clientY);return n?{...n,o}:o?{o}:null})}downAt=null},{capture:true});   // a click (not a drag or orbit) names the part; empty space clears it
view.addEventListener('pointerup',endDrag,{capture:true});view.addEventListener('pointercancel',endDrag,{capture:true});
$('posA').addEventListener('click',e=>{e.preventDefault();st.play=false;st.k=D.NL;update()});   // diamond: jump to A
for(const id of ['posG','posF'])$(id).addEventListener('click',e=>{e.preventDefault();st.play=false;st.k=KEYS()[id];update()});   // the other yellow diamonds: on ground, in flight
// red: where the gear cuts into the wheel-well edge. Each stretch of the swing with contact gets a band and, at its worst position, a diamond to jump there
const hitDs=[];if(WH){const w=document.querySelector('.posw'),at=k=>`calc(9px + (100% - 18px) * ${k/D.N})`,size=k=>WH.hits[k][0].reduce((a,[i,j])=>a+j-i+1,0),pct=k=>k<=D.NL?'on the ground':'retracting '+Math.round((k-D.NL)/(D.N-D.NL)*100)+'%';let a=-1;
 for(let k=0;k<=D.N+1;k++){const on=k<=D.N&&size(k)>0;if(on&&a<0)a=k;if(!on&&a>=0){const b=k-1;let m=a;const who=new Set();for(let i=a;i<=b;i++){if(size(i)>size(m))m=i;WH.hits[i][1].forEach(n=>who.add(n))}
  const s=document.createElement('span');s.className='hitband';s.style.left=at(a);s.style.width=`calc((100% - 18px) * ${(b-a)/D.N})`;
  const d=document.createElement('button');d.type='button';d.className='diamond hit';d.style.left=at(m);d.title=d.ariaLabel='Jump to: the gear cuts into the wheel-well edge ('+(a===b?pct(a):pct(a)+' to '+pct(b).replace('retracting ',''))+'): '+[...who].join(', ');d._k=m;
  d.addEventListener('click',e=>{e.preventDefault();st.play=false;st.k=m;update()});w.append(s,d);hitDs.push(d);a=-1}}
 // the keel housing and the skin: a band wherever anything cuts into them, and diamonds at the worst position and where contact starts (for the keel,
 // where each part starts)
 for(const [zone,label] of ZONES){const KH=WH[zone],vol=k=>KH[k].reduce((a,h)=>a+h[1],0),far=(k,n)=>[0,D.NL,D.N,...hitDs.map(d=>d._k)].every(q=>Math.abs(q-k)>=n),jump=(k,t)=>{const d=document.createElement('button');d.type='button';d.className='diamond hit';d.style.left=at(k);d.title=d.ariaLabel=t;d._k=k;d.addEventListener('click',e=>{e.preventDefault();st.play=false;st.k=k;update()});w.append(d);hitDs.push(d)};
  const names=[...new Set(KH.flat().map(h=>h[0]))],start=n=>KH.findIndex(l=>l.some(h=>h[0]===n));let a=-1;
  for(let k=0;k<=D.N+1;k++){const on=k<=D.N&&vol(k)>0;if(on&&a<0)a=k;if(!on&&a>=0){const b=k-1,s=document.createElement('span');s.className='hitband '+zone;s.style.left=at(a);s.style.width=`calc((100% - 18px) * ${(b-a)/D.N})`;s.title=`The gear cuts into the ${label} here`;w.append(s);
    let m=a;for(let i=a;i<=b;i++)if(vol(i)>vol(m)&&far(i,4)||!far(m,4)&&far(i,4))m=i;if(far(m,4))jump(m,`Jump to: the gear cuts deepest into the ${label} (${pct(m)}): ${KH[m].map(h=>h[0]).join(', ')}`);if(zone==='skin'&&far(a,4))jump(a,`Jump to: the gear starts to cut into the ${label} (${pct(a)}): ${KH[a].map(h=>h[0]).join(', ')}`);a=-1}}
  if(zone==='keel')for(const n of names){const k=start(n);if(far(k,4))jump(k,`Jump to: the ${n} starts to cut into the keel housing (${pct(k)})`)}}}
{const wrap=document.querySelector('.posw'),ds=[...['posG','posA','posF'].map($),...hitDs];   // a diamond lights up when the cursor comes within 16 px of it
 const near=e=>{for(const d of ds){const r=d.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;d.classList.toggle('near',Math.hypot(e.clientX-cx,(e.clientY-cy)*0.5)<16)}};
 wrap.addEventListener('pointermove',near);wrap.addEventListener('pointerleave',()=>ds.forEach(d=>d.classList.remove('near')))}
$('pos').addEventListener('input',e=>{st.play=false;let v=+e.target.value;for(const kk of Object.values(KEYS()))if(Math.abs(v-kk)<=Math.max(1,Math.round(D.N*0.025))){v=kk;break}st.k=v;update()});   // snaps to the diamonds
$('play').addEventListener('click',()=>{st.play=true;update()});$('pause').addEventListener('click',()=>{st.play=false;update()});
$('plates').addEventListener('click',()=>{st.plates=!st.plates;update()});
$('threewheel').addEventListener('click',e=>{if(cam!==ocam)return;st.stance=!st.stance;if(!e.isTrusted)stT=stOn()?1:0;   // the camera keeps its angle; tilt, zoom and centre ease together to the new view
  else if(!stAir&&!matchMedia('(prefers-reduced-motion: reduce)').matches)stanceGlide();
  update();if(e.isTrusted&&!stAir&&!stCam&&fitOn)fitModel()});
$('tailon').addEventListener('click',()=>{st.tail=!st.tail;update()});
$('axison').addEventListener('click',()=>{st.axis=!st.axis;update()});
$('kitplate').addEventListener('click',()=>{st.kitplate=!st.kitplate;update()});
$('keel').addEventListener('click',()=>{st.keel=!st.keel;update()});

$('well').addEventListener('click',()=>{st.well=!st.well;update()});
$('photo').addEventListener('click',()=>{st.photo=!st.photo;update()});
for(const b of document.querySelectorAll('[data-v]'))b.addEventListener('click',()=>setView(b.dataset.v));
PHOTOS.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=p.n;$('photosel').append(o)});
$('photosel').addEventListener('change',e=>{if(e.target.value==='')setView('front');else setPhotoView(+e.target.value)});
initBgEvents();initPhotoCam();initPoints();
addEventListener('resize',resize);
{const ro=new ResizeObserver(resize);ro.observe($('view'));life.ends.push(()=>ro.disconnect())}
let dir=1,last=0,hold=0;
function loop(ts){const dt=Math.min(50,ts-(last||ts));last=ts;
  if(st.play){if(hold>0)hold-=dt;else{st.k+=dir*dt*(D.N/FULL_MS)*st.speed;if(st.k>=D.N){st.k=D.N;dir=-1;hold=900}if(st.k<=0){st.k=0;dir=1;hold=2200}}update()}
  ctl.update();
  const glow=[...new Set([nmLbl?null:hov,sel].filter(o=>o&&!nmBase(o)))],hm=glow.map(o=>o.material);glow.forEach(o=>o.material=nmSolo&&o===sel?selMat:hovMat(o.material));   // hover and selection glow, this frame only
  alignBg();scene.visible=modelOn;const kv=kitGrp.visible,pv=plateArt.visible;if(st.home)kitGrp.visible=plateArt.visible=false;renderer.render(scene,cam);kitGrp.visible=kv;plateArt.visible=pv;   // a close-up leaves out the kit outline and backplate photo, which would cover the part
 try{drawLM();updUndoUI()}catch(e){console.error(e)}glow.forEach((o,i)=>o.material=hm[i]);requestAnimationFrame(loop)}
for(const e of document.querySelectorAll('[data-needs]'))e.hidden=!Object.values(D.fixed).some(p=>p.kind===e.dataset.needs);
update.hits=hitDs;$('pos').max=D.N;
for(const [id,kk] of Object.entries(KEYS()))$(id).style.left=`calc(9px + (100% - 18px) * ${kk/D.N})`;   /* thumb ~18 px wide */
resize();setView('front');update();requestAnimationFrame(loop);

// ---- the selected part on its own, below the 3D view's buttons: in 3D, with its label, material and size. Empty when nothing is selected
{const cv=$('pvcv'),tag=$('pvtag'),info=$('pvinfo'),INFO=GEAR.parts||{};let R2=null,sc=null,c2=null,o2=null,grp=null,shownKey='',dirty=false,live=null,rad=1;
 const SW=S.clone(),in3=v=>v.toFixed(3),n2=v=>String(+v.toFixed(2)),mm=v=>n2(v)+' mm ('+in3(v/25.4)+' in)',mms=a=>a.map(n2).join(' × ')+' mm ('+a.map(v=>in3(v/25.4)).join(' × ')+' in)';
 const LONG={AH:'crank',D4J1:['yoke4','ofoot'],D4J2:['yoke4','bracket'],J1J2:['ofoot','bracket'],LT:1,KN:1,SR:0},ROUND=new Set(['H','D4','J1','J2','J3','D3','SH','WS','GR','DR','SB','HB','WH','SC','SG','axleY']);
 const box=m=>{const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox.getSize(new THREE.Vector3())},gap=(P,a,b)=>Math.hypot(P[a][0]-P[b][0],P[a][1]-P[b][1]);
 const PIECES={A:['F.shaft_A_1','R.pin_A'],AH:['R.crank'],H:['R.pin_H'],OL:capSq?['R.oleo_tube']:['R.oleo_tube','R.oleo_cap'],OT:['R.oleo_cap'],OP:['R.oleo_piston','R.oleo_foot'],D4J1:['R.y4_aft','R.y4_fore'],D4J2:['R.y4_aft','R.y4_fore'],J1J2:['R.y4_aft','R.y4_fore'],D4:['R.pin_D4_aft','R.pin_D4_fore'],J1:['R.pin_P'],J2:['R.pin_J2'],KN:['R.bracket'],
  J3:['R.pin_Q_aft','R.pin_Q_fore'],LT:['R.y3_aft','R.y3_fore'],D3:byName['R.pin_D3_aft']?['R.pin_D3_aft','R.pin_D3_fore']:['S.shaft_D3_R'],HB:['R.rim'],WH:['R.wheel','R.rim'],SA:['S.darm'],SC:['S.pin_Cp'],SR:['S.rod'],SG:['S.pin_G'],RG:['R.rung_1','R.rung_2'],GS:['R.gusset_aft','R.gusset_fore'],FL:['R.flap']};
 function pieces(id){const n=NM.find(x=>x[0]===id);return n[6]?n[5].R.src.filter(m=>m.visible||id!=='LP').slice(0,1):PIECES[id].map(k=>byName[k]).filter(Boolean)}
 function sizes(id,ms){const P=D.poses,b=box(ms[0]),out=[];                       // [name, text] rows, measured from the model itself
  if(INFO[id]&&INFO[id].size)out.push(['Size',INFO[id].size]);
  else if(id==='A')out.push(['Shaft','Ø '+mm(b.x+.01)]);
  else if(id==='OL'){const g=P.map(p=>gap(p,'oleo','ofoot'));out.push(['Cylinder','Ø '+mms([b.z,b.x])],[(squareTop?'Square top':'H')+' to J1, extended',mm(Math.max(...g))],['With the airplane’s weight on it',mm(g[0])])}
  else if(id==='OP'){const g=P.map(p=>gap(p,'oleo','ofoot'));out.push(['Piston and core','Ø '+mms([b.z,b.x])],['Slides',mm(Math.max(...g)-g[0])])}
  else if(id==='OT')out.push(...(INFO.OT&&INFO.OT.dims||[]),['Overall',mms([b.x,b.z,b.y].sort((x,y)=>y-x))]);
  else if(id==='AH')out.push([squareTop?'A to its square end':'Pivot to pivot (A to H)',mm(rodLen)],['Overall',mms([b.x,b.z,b.y])]);
  else if(Array.isArray(LONG[id])){out.push(['Pivot to pivot',mm(gap(P[0],...LONG[id]))],['Whole frame, overall',mms([b.x,b.z,b.y])])}
  else if(id==='LT'||id==='KN'){const Q=ctrOf('pin_Q_aft'),a=P[0][id==='LT'?'yoke3':'bracket'];out.push(['Pivot to pivot',mm(Math.hypot(Q[0]-a[0],Q[1]-a[1]))],['Overall',mms([b.x,b.y,b.z].sort((x,y)=>y-x))])}
  else if(id==='CO')out.push(['Length between the drums',mm(Math.hypot(b.x,b.z))]);
  else if(id==='H'&&capSq)out.push(['Pin','Ø '+mm(.99)],['Length',mm(b.y)],['End collars','Ø '+mm(b.x)]);
  else if(ROUND.has(id)){const pin=/pin|shaft_(A|D3)/.test(ms[0].userData.key)?.01:0;out.push(['Diameter',mm(b.x+pin)],[id==='WH'||id==='HB'||id==='GR'||id==='WS'||id==='DR'?'Width':'Length',mm(b.y)])}   // wires are drawn 0.01 mm thin so they never count as touching their holes
  else out.push(['Overall',mms([b.x,b.y,b.z].sort((x,y)=>y-x))]);return out}
 const squareTop=Math.abs(rodLen-(()=>{const p=D.poses[0],m=byName['R.pin_H'].geometry;if(!m.boundingBox)m.computeBoundingBox();const c=m.boundingBox.getCenter(new THREE.Vector3());return Math.hypot(c.x,c.z)})())>.05;   // the hinge H is off the drive rod's end: a square-ended knee
 function ctrOf(n){const m=byName['R.'+n].geometry;if(!m.boundingBox)m.computeBoundingBox();const c=m.boundingBox.getCenter(new THREE.Vector3()),a=D.poses[0].bracket,cs=Math.cos(a[2]),s=Math.sin(a[2]);return[cs*c.x-s*c.z+a[0],s*c.x+cs*c.z+a[1]]}
 function start(){R2=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R2.setClearColor(0,0);R2.setPixelRatio(Math.min(devicePixelRatio,2));sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xffffff,0x56657a,.8));const l=new THREE.DirectionalLight(0xffffff,.8);l.position.set(3,6,8);sc.add(l);
  c2=new THREE.OrthographicCamera(-1,1,1,-1,-500,500);o2=new THREE.OrbitControls(c2,cv);o2.enableDamping=true;cv.addEventListener('wheel',e=>{scrollView(e,o2,cv)},{capture:true,passive:false});o2.minZoom=.4;o2.maxZoom=12;o2.addEventListener('change',()=>dirty=true);fit2();
  life.ends.push(()=>{o2.dispose();R2.dispose();R2.forceContextLoss()})}
 function fit2(){if(!R2)return;const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;R2.setSize(w,h,false);const a=w/h,k=rad*1.12/Math.min(1,a);c2.left=-k*a;c2.right=k*a;c2.top=k;c2.bottom=-k;c2.updateProjectionMatrix();dirty=true}
 {const ro=new ResizeObserver(fit2);ro.observe(cv);life.ends.push(()=>ro.disconnect())}
 const isChrome=m=>!!(m.userData.base&&m.userData.base.isMeshMatcapMaterial);   // the oleo piston: the same chrome and dark edges as in the 3D view
 const tone=(m,on)=>{if(isChrome(m)&&on===undefined)return m.userData.base.clone();const c=(m.userData.base&&m.userData.base.color||new THREE.Color(0x9cc8ff)).clone();return m.userData.key&&/\.wheel$/.test(m.userData.key)?new THREE.MeshLambertMaterial({color:0x2b5f9c,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({color:on?0xff8a00:c,side:THREE.DoubleSide,transparent:on===false,opacity:on===false?.45:1})};
 function place(){if(!live)return;const inv=live.src[0].matrix.clone().invert();live.src.forEach((m,i)=>live.out[i].matrix.copy(SW).multiply(inv).multiply(m.matrix))}   // laid out along the first piece's own axes, so it keeps still while the gear moves
 function show(id,ms,label,rows){if(!R2)start();if(grp)drop();grp=new THREE.Group();live={src:ms,out:[]};const bar=Array.isArray(LONG[id])?LONG[id]:null;
  for(const m of ms){const x=new THREE.Mesh(m.geometry,tone(m,bar?false:undefined));x.matrixAutoUpdate=false;const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry,28),new THREE.LineBasicMaterial({color:isChrome(m)?EDGE.oleorod:0xffffff,transparent:true,opacity:.7}));x.add(e);grp.add(x);live.out.push(x)}
  place();
  if(bar)NM.find(n=>n[0]===id)[5].R.ms.forEach(m=>{NM.find(n=>n[0]===id)[5].R.put(D.poses[Math.round(st.k)],'R');const x=new THREE.Mesh(m.geometry,new THREE.MeshLambertMaterial({color:0xff8a00}));x.matrixAutoUpdate=false;x.matrix.copy(SW).multiply(ms[0].matrix.clone().invert()).multiply(m.matrix);x.userData.own=true;grp.add(x)});
  sc.add(grp);grp.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(grp),c=bb.getCenter(new THREE.Vector3());rad=Math.max(.8,bb.getSize(new THREE.Vector3()).length()/2);
  o2.target.copy(c);c2.position.copy(c).add(new THREE.Vector3(.55,.5,1).multiplyScalar(100));c2.zoom=1;fit2();o2.update();dirty=true;
  tag.textContent=label;tag.hidden=false;info.textContent='';for(const [k,v] of rows){const a=document.createElement('dt'),b=document.createElement('dd');a.textContent=k;b.textContent=v;info.append(a,b)}}
 function drop(){sc.remove(grp);grp.traverse(o=>{if(o.material)o.material.dispose();if(o.isLineSegments)o.geometry.dispose()});grp=null;live=null}
 function empty(){if(grp)drop();tag.hidden=true;info.textContent='';dirty=true}
 const MAT={part:'Printed resin',crank:'Printed resin',metal:'Metal wire or tube',brass:'Brass',styrene:'Styrene sheet',lock:'Steel music wire',hinge:'Steel music wire',plate:'Plate',fairing:'Kit part',fuselage:'Kit fuselage',well:'Kit fuselage',wheel:'Kit part',white:'Kit part'};
 // ---- the parts list: every part of this design. A row selects its part, as clicking the part or its label does
 const OTHER={plate_aft:'Backplane',keel_e7:'Keel web',axle:'Wheel axle',c36:'Belly fairing (kit part C36)',truss:'Keel V-frame (fixed)',truss_pin:'Keel V-frame cross-pin',slider_aft:'Keel slider plate',slider_fore:'Keel slider plate',pin_SR_aft:'Slider pivot pin',pin_SL_aft:'Slider pivot pin',pin_SR_fore:'Slider pivot pin',pin_SL_fore:'Slider pivot pin',pin_Gb:'Slider guide pin',fuselage:'Kit fuselage',well_R:'Wheel well',well_L:'Wheel well'},
  ROW_AS={slider_fore:'slider_aft',pin_SL_aft:'pin_SR_aft',pin_SR_fore:'pin_SR_aft',pin_SL_fore:'pin_SR_aft',well_L:'well_R'};   // alike parts that share a row
 const matOf=(k,m)=>(INFO[k]||{}).material||MAT[KIND_OF(m)]||'Not recorded',rowKey=k=>{if(k[0]!=='~')return k;const n=k.replace(/^~[RLFS]\./,'');return'~'+(ROW_AS[n]||n)};let rowNow=null;
 {const list=$('plist'),legs=NM.filter(n=>!n[6]),rear=NM.filter(n=>n[6]),fixed=[['F.plate_aft',1],['F.keel_e7',1],['F.truss',1],['F.truss_pin',1],['R.axle',2],['F.c36',1],['S.slider_aft',2],['S.pin_SR_aft',4],['S.pin_Gb',1],['F.fuselage',1],['F.well_R',2]].filter(([k])=>byName[k]);
  const head=t=>{const h=document.createElement('div');h.className='plg';h.textContent=t;list.append(h)};
  const row=(key,name,mat,qty,pick)=>{const b=document.createElement('button');b.type='button';b.className='plrow';b.title='Double-click to see it close up in the 3D view';b.setAttribute('aria-pressed','false');for(const [t,x] of [['b',name],['span',mat],['i','× '+qty]]){const e=document.createElement(t);e.textContent=x;b.append(e)}b.addEventListener('click',pick);list.append(b);plRow[key]=b;return b};
  const add=n=>{const id=n[0],ms=n[6]?n[5].R.src:pieces(id),q=id==='LP'?2:n[6]?n[5].R.src.length+n[5].L.src.length:id==='A'||id==='OL'||id==='OP'||id==='WH'?2:ms.length*(id[0]==='S'?1:2),b=row(id,n[1],matOf(id,ms[0]),q,e=>e.detail?tapPart(e,()=>({id,side:'R'}),()=>closeUp()):nmToggle(id));
   b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')nmRow=id});b.addEventListener('pointerleave',()=>{if(nmRow===id)nmRow=null})};
  head('Gear legs');legs.forEach(add);if(rear.length){head('Behind the backplane');rear.forEach(add)}
  head('Other parts');for(const [k,q] of fixed){const o=byName[k];row('~'+k.slice(2),OTHER[k.slice(2)],matOf(k.slice(2),o),q,e=>{const h={o,row:true};if(e.detail)tapPart(e,()=>h,()=>closeUp());else tapSet(tapOn(h)?null:h)})}
  const end=document.createElement('div');end.className='plend';list.append(end)}
 // ---- Center in 3D view: turn and slide the main camera so the part is in the middle, seen from its clearest side, and make its centre the
 // point the view orbits around (st.orbitPart). When nothing is selected any more, that point goes back to the default
 function partCentre(){const id=[...nmOn][0],bb=new THREE.Box3(),add=m=>{if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();bb.union(m.geometry.boundingBox.clone().applyMatrix4(M.multiplyMatrices(scene.matrixWorld,m.matrix)))},M=new THREE.Matrix4();   // the scene itself is tilted when the airplane stands on all three wheels
  if(id){const h=NM.find(n=>n[0]===id)[5],s=h[nmSide].ms.length?nmSide:'R';h[s].put(D.poses[Math.round(st.k)],s);h[s].ms.forEach(add)}   // on the leg it was picked on
  else if(sel&&sel.geometry)add(sel);if(bb.isEmpty())return null;const c=bb.getCenter(new THREE.Vector3());c.r=bb.getSize(new THREE.Vector3()).length()/2;return c}
 let glide=0;ctl.addEventListener('start',()=>glide++);          // taking hold of the camera stops the slide
 function clearestDir(c,now,keep=.4){                                  // of 37 directions: the part unhidden, seen broadside, and not far from the current angle
  const id=[...nmOn][0],pts=[],v=new THREE.Vector3(),names=id&&!NM.find(n=>n[0]===id)[6]?PIECES[id].flatMap(n=>nmSide==='L'?[n,n.replace(/^R\./,'L.').replace(/_1$/,'_-1').replace(/_R$/,'_L')]:[n]):[];
  const n=id&&NM.find(x=>x[0]===id),side=n&&n[5][nmSide].ms.length?nmSide:'R',ms=n?n[5][side].ms:[sel],own=new Set([sel,...names.map(k=>byName[k]),...(n&&n[6]?[...n[5].R.src,...n[5].L.src]:[])]);
  for(const m of ms){const a=m.geometry.attributes.position,q=Math.max(1,Math.floor(a.count/Math.ceil(10/ms.length)));for(let i=0;i<a.count;i+=q)pts.push(v.fromBufferAttribute(a,i).clone().applyMatrix4(m.matrix).applyMatrix4(scene.matrixWorld))}
  const others=[...new Set([...bodies,...Object.values(byName)])].filter(o=>o.visible&&!own.has(o)&&!SHELL.includes(o.userData.key)),rc=new THREE.Raycaster(),all=pts.reduce((a,q)=>a+q.distanceToSquared(c),0)||1,dirs=[now.clone()];
  for(const e of [-15,15,40])for(let a=0;a<360;a+=30){const r=e*Math.PI/180,t=a*Math.PI/180;dirs.push(new THREE.Vector3(Math.cos(r)*Math.sin(t),Math.sin(r),Math.cos(r)*Math.cos(t)))}
  let best=now,bs=-1/0;for(const d of dirs){let seen=0,wide=0;for(const q of pts){rc.set(q.clone().addScaledVector(d,.03),d);if(!rc.intersectObjects(others,false).length)seen++;const o=q.clone().sub(c),along=o.dot(d);wide+=o.lengthSq()-along*along}
   const score=1.5*seen/pts.length+.6*wide/all+keep*d.dot(now);if(score>bs+1e-6){bs=score;best=d}}
  return best}
 function glideTo(c,dir,zoom){                                      // move the orbit point to c, turning the camera to look from dir (or keeping its angle)
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,t0=ctl.target.clone(),a=new THREE.Spherical().setFromVector3(cam.position.clone().sub(t0)),b=dir?new THREE.Spherical().setFromVector3(dir.clone().multiplyScalar(a.radius)):a.clone(),n=++glide,T=calm?0:zoom?900:dir?600:350,z0=cam.zoom;let t1=null;
  const turn=((b.theta-a.theta+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
  const step=ts=>{if(n!==glide)return;if(t1===null)t1=ts;const u=T?Math.min(1,(ts-t1)/T):1,e=u*u*(3-2*u);ctl.target.lerpVectors(t0,c,e);cam.position.setFromSphericalCoords(a.radius,a.phi+(b.phi-a.phi)*e,a.theta+turn*e).add(ctl.target);if(zoom){cam.zoom=z0*Math.pow(zoom/z0,e);cam.updateProjectionMatrix()}if(u<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
 function centrePart(near){scene.updateMatrixWorld(true);const c=partCentre();if(!c)return;
  if(cam!==ocam){const d=cam.position.clone().sub(ctl.target).normalize();$('photosel').value='';setView('front');cam.position.copy(ctl.target).addScaledVector(d,120);ctl.update()}   // a matched photo fixes the camera, so leave it, starting from about the same angle
  if(near&&!st.home)st.home={zoom:cam.zoom,target:st.orbitPart?[0,CY,0]:ctl.target.toArray(),fit:fitOn};      // where to go back to when the part is let go
  if(fitOn)setFit(false);for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed','false');
  glideTo(c,clearestDir(c,cam.position.clone().sub(ctl.target).normalize(),near?.1:.4),near?Math.min(cam.right,cam.top)/(1.6*Math.max(c.r,2)):0);st.orbitPart=true;
  $('view').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
 $('pvcenter').addEventListener('click',()=>centrePart(false));
 // ---- Hide / Show: works the Model visibility button that the selected part belongs to, and follows it. A joint goes with the first rod it joins
 const visBtn=()=>{const id=[...nmOn][0],n=id&&NM.find(x=>x[0]===id);if(n)return n[2].map(k=>document.querySelector(`[data-rod="${k}"]`)).find(Boolean)||null;
  return sel?keelParts.includes(sel)?$('keel'):/\.axle$/.test(sel.userData.key||'')?document.querySelector('[data-rod=wheel]'):plates.includes(sel)?$('plates'):wells.includes(sel)?$('well'):null:null};
 $('pvvis').addEventListener('click',()=>{const b=visBtn();if(b)b.click()});let visWas='';
 function visShow(key){const b=key?visBtn():null,on=b&&b.getAttribute('aria-pressed')==='true',name=b?b.textContent:'',t=!key?'Hide in 3D view':b?(on?'Hide ':'Show ')+name.toLowerCase():'Always shown';if(t===visWas)return;visWas=t;const v=$('pvvis');v.textContent=t;v.disabled=!b;
  v.title=b?`The same as the ${name} button in the Model visibility window`:key?'This part has no button in the Model visibility window':'Select a part first'}
 // ---- the close-up: a double-click on a row of the parts list, or on the part in the part viewer
 const shownNow=()=>{const id=[...nmOn][0];if(!id)return!!sel&&sel.visible;const n=NM.find(x=>x[0]===id);return nmVis(n)&&(n[6]?!!n[6]():pieces(id).some(m=>m.visible))};
 let opened=[];const press=b=>{b.click();opened.push([b,b.getAttribute('aria-pressed')])},unpress=()=>{for(const [b,v] of opened)if(b.getAttribute('aria-pressed')===v)b.click();opened=[]};   // buttons switched on to show a part go off again afterwards
 closeUp=()=>{if(life.dead||!partKey())return;unpress();if(!modelOn)$('modelon').click();
  if(st.play){st.play=false;update()}                         // a moving part would swing out of a close-up
  const id=[...nmOn][0],n=id&&NM.find(x=>x[0]===id);
  if(n)for(const k of n[2])if(!rodOn[k]){const b=document.querySelector(`[data-rod="${k}"]`);if(b)press(b)}   // show what is switched off
  const lock=n&&n[6]&&!shownNow()&&n[5].R.src[0]&&n[5].R.src[0].userData.vis;if(lock){st.k=Math.max(lock[0],Math.min(lock[1],st.k));update()}
  for(const b of ['keel','plates','well'])if(!shownNow()){press($(b));if(!shownNow()){$(b).click();opened.pop()}}
  centrePart(true)};
 {let d=null,was=null;cv.addEventListener('pointerdown',e=>{d=e.button===0?[e.clientX,e.clientY]:null});
  cv.addEventListener('pointerup',e=>{const still=d&&Math.hypot(e.clientX-d[0],e.clientY-d[1])<5;d=null;if(!still||!partKey()){was=null;return}   // a turn of the part is not a click
   if(was&&e.timeStamp-was.t<500&&Math.hypot(e.clientX-was.x,e.clientY-was.y)<8){was=null;goPart(()=>closeUp())}else was={t:e.timeStamp,x:e.clientX,y:e.clientY}})}
 function orbitHome(){const h=st.home;st.home=null;unpress();if(!st.orbitPart)return;st.orbitPart=false;if(cam!==ocam||fitOn)return;
  if(!h){glideTo(new THREE.Vector3(0,CY,0));return}
  glideTo(new THREE.Vector3().fromArray(h.target),null,h.zoom);if(h.fit){const n=glide;setTimeout(()=>{if(n===glide&&!life.dead&&!fitOn&&cam===ocam)$('fitmodel').click()},950)}}   // back out to the whole gear, keeping the angle
 function markRow(key){const b=plRow[rowKey(key)]||null;if(b===rowNow)return;if(rowNow)rowNow.setAttribute('aria-pressed','false');rowNow=b;if(!b)return;b.setAttribute('aria-pressed','true');
  const l=$('plist'),t=b.offsetTop-l.offsetTop;if(t<l.scrollTop+30)l.scrollTop=t-34;else if(t+b.offsetHeight>l.scrollTop+l.clientHeight)l.scrollTop=t+b.offsetHeight-l.clientHeight+6}   // scrolls only the list, never the page
 let lastK=-1;shownKey=null;
 function tick(){requestAnimationFrame(tick);const id=[...nmOn][0]||null,o=!id&&sel&&sel.geometry?sel:null,key=id||(o?'~'+(o.userData.key||o.name):'');
  if(key!==shownKey){shownKey=key;markRow(key);$('pvcenter').disabled=!key;if(!key)orbitHome();
   if(!key)empty();
   else{const ms=id?pieces(id):[o],k=id||(o.userData.key||'').replace(/^[RLFS]\./,''),i=INFO[k]||{},kd=KIND_OF(ms[0]),lab=id?NM.find(n=>n[0]===id)[1]:OTHER[k]||partName(o.userData.key,o)||'Part';
    if(!ms.length)empty();else show(id,ms,lab[0].toUpperCase()+lab.slice(1),[['Material',i.material||MAT[kd]||'Not recorded'],...(id?sizes(id,ms):i.size?[['Size',i.size]]:[['Overall',mms(box(o).toArray().sort((x,y)=>y-x))]]),...(i.note?[['Note',i.note]]:[])])}}
  visShow(key);const kk=Math.round(st.k);if(live&&live.src.length>1&&kk!==lastK){place();grp.updateMatrixWorld(true);dirty=true}lastK=kk;
  if(R2){o2.update();if(dirty){dirty=false;R2.render(sc,c2)}}}
 requestAnimationFrame(tick)}
// ---- viewer state: remembered in this browser between runs, and carried over when another gear geometry is loaded.
// localStorage 'f4fViewer' holds one readable JSON object:
//   {version, gear, gearPosition: 0 (on the ground) .. 1 (retracted), playing, speed, selected: a label's id, or ~name for one of the list's other parts, selectedLeg: the model's left|right, photo,
//    camera: {view, position, target, up, zoom, fit, orbitPart: orbiting around the selected part, home: the zoom, target and fit from before a close-up}, buttons: {<button id>: true|false}}
const STATE0=viewerState();
function stateButtons(){return[...document.querySelectorAll('[data-rod]:not([hidden]),#rodctr,#rodnm,#wellct,#modelon,#well,#plates,#kitplate,#threewheel,#keel,#tailon,#axison,#kiton,#gearon,#photo')]}
function stateKey(b){return b.id||'rod-'+b.dataset.rod}
function viewerState(old){const on=b=>b.getAttribute('aria-pressed')==='true',r=a=>a.map(v=>+v.toFixed(3)),v=document.querySelector('[data-v][aria-pressed=true]');
  return{version:1,gear:GEAR.id,gearPosition:+(st.k/D.N).toFixed(4),playing:st.play,speed:st.speed,selected:partKey()||null,selectedLeg:nmOn.size?(nmSide==='R'?'left':'right'):null,photo:curPhoto>=0?PHOTOS[curPhoto].u:null,
   camera:cam===ocam?{view:v?v.dataset.v:null,position:r(cam.position.toArray()),target:r(ctl.target.toArray()),up:r(cam.up.toArray()),zoom:+cam.zoom.toFixed(4),fit:fitOn,orbitPart:!!st.orbitPart,home:st.home||null}:old&&old.camera||null,
   buttons:Object.assign({},old&&old.buttons,Object.fromEntries(stateButtons().map(b=>[stateKey(b),on(b)])))}}
function applyState(s){
  const ph=s.photo?PHOTOS.findIndex(p=>p.u===s.photo):-1;if(ph>=0){$('photosel').value=String(ph);$('photosel').dispatchEvent(new Event('change'))}
  for(const b of stateButtons()){const k=stateKey(b);if(ph>=0&&(k==='modelon'||k==='gearon'))continue;   // these belong to the photo's saved view
    if(k in(s.buttons||{})&&(b.getAttribute('aria-pressed')==='true')!==s.buttons[k])b.click()}
  const c=s.camera;if(ph<0&&c){if(c.view)setView(c.view);if(c.position){if(fitOn)setFit(false);cam.up.fromArray(c.up);cam.position.fromArray(c.position);ctl.target.fromArray(c.target);cam.zoom=Math.max(ctl.minZoom,c.zoom);cam.updateProjectionMatrix();ctl.update();
    if(!c.view)for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed','false');if(c.fit)$('fitmodel').click();st.orbitPart=!!c.orbitPart;st.home=c.home||null}}
  nmClear();if(s.selected&&Object.prototype.hasOwnProperty.call(nmBtn,s.selected)){nmToggle(s.selected,s.selectedLeg==='right'?'L':'R');if(st.home)nmSolo=s.selected}
  else if(s.selected&&s.selected[0]==='~'&&Object.prototype.hasOwnProperty.call(byName,s.selected.slice(1))){setSel(byName[s.selected.slice(1)]);if(st.home)nmSolo=s.selected}   // a part from the list's Other parts, such as the keel web

  if(s.speed>=.1&&s.speed<=1){st.speed=s.speed;$('spd').value=Math.round(s.speed*100);spdLabel()}
  st.k=Math.max(0,Math.min(1,s.gearPosition||0))*D.N;st.play=!!s.playing&&!matchMedia('(prefers-reduced-motion: reduce)').matches;stAir=Math.round(st.k)>D.NL;st.stance=!!(s.buttons||{}).threewheel;stT=stOn()?1:0;update()}
// the view as a web address: the same state as above, one readable parameter for each part of it. shell.js linkState() reads it back
const EXTRA={title:[()=>!document.querySelector('.vtitle').hidden,'vtx']};for(const i of['lblon','lmon','plon','slon','photobg'])EXTRA[i]=[()=>$(i).getAttribute('aria-pressed')==='true',i];
function viewLink(){const s=viewerState(stateLast),c=s.camera,q=[['gear',s.gear],['pos',s.gearPosition],['play',+s.playing],['speed',s.speed]],n=a=>a.map(v=>+(+v).toFixed(3)).join(','),b=Object.assign(Object.fromEntries(stateButtons().map(x=>[stateKey(x),s.buttons[stateKey(x)]])),Object.fromEntries(Object.entries(EXTRA).map(([k,[f]])=>[k,f()])));
  if(s.selected)q.push(['sel',s.selected],...(s.selectedLeg?[['leg',s.selectedLeg]]:[]));if(s.photo)q.push(['photo',s.photo]);
  else if(c){if(c.view)q.push(['view',c.view]);q.push(['cam',n([...c.position,...c.target,...c.up,c.zoom])]);if(c.fit)q.push(['fit',1]);if(c.orbitPart)q.push(['orbit',1]);if(c.home)q.push(['home',n([c.home.zoom,...c.home.target,+!!c.home.fit])])}
  {const o=f4fPanels.read();if(o.length)q.push(['open',o.join(',')])}
  for(const [k,v] of [['show',true],['hide',false]]){const l=Object.keys(b).filter(x=>b[x]===v);if(l.length)q.push([k,l.join(',')])}
  const local=location.protocol==='file:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname),at=local?'https://sbecker11.github.io/grumman-f4f-4-wildcat/cad-animation.html':location.origin+location.pathname;   // a file on this computer opens for nobody else
  return at+'?'+q.map(([k,v])=>k+'='+encodeURIComponent(v).replace(/%2C/g,',')).join('&')}
{const b=$('vlink'),was=b.textContent,b2=$('vlink2'),note=b2.querySelector('span');b.setAttribute('aria-live','polite');   // two buttons: under the panel, and in the corner of the 3D view
 const wire=(btn,put,back)=>{let t=0;const say=x=>{put(x);clearTimeout(t);t=setTimeout(back,2500)};
 btn.addEventListener('click',async()=>{if(GEAR.id==='file'){say('Not possible: this geometry is a file on your computer');return}const u=viewLink();let ok=false;try{await navigator.clipboard.writeText(u);ok=true}catch(_){const a=document.createElement('textarea');a.value=u;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch(_){}a.remove();btn.focus()}
  if(ok)say('Link copied');else prompt('Copy this link:',u)})};
 wire(b,x=>b.textContent=x,()=>b.textContent=was);wire(b2,x=>note.textContent=x,()=>note.textContent='')}
let stateLast=readState();
function saveState(){if(window.f4fReplaying)return;   // a replay leaves this browser's own view alone
  writeState(stateLast=viewerState(stateLast))}
if(stateLast)try{applyState(stateLast)}catch(e){console.warn('saved viewer state ignored',e);stateLast=null;applyState(STATE0)}
if(stateLast&&stateLast.extra){const x=stateLast.extra,t=setTimeout(()=>{for(const k in x)if(EXTRA[k]&&EXTRA[k][0]()!==x[k])$(EXTRA[k][1]).click();if(x.focus&&partKey()){nmSolo=partKey();closeUp()}},150);delete stateLast.extra;life.ends.push(()=>clearTimeout(t))}   // from a link: the title, labels, points and photo switches, once they have settled
{const n=setInterval(saveState,1000);life.ends.unshift(()=>{clearInterval(n);saveState()})}
addEventListener('pagehide',()=>saveState());onDocument('visibilitychange',()=>{if(document.hidden)saveState()});
// for the UX recorder (ux-log.js): the view as a few plain values, and a way to set any of them again in a replay
window.f4fView={gear:GEAR.id,
 read(){const s=viewerState(),c=s.camera,n=(a,d)=>a.map(v=>+v.toFixed(d)),on=stateButtons().filter(b=>b.getAttribute('aria-pressed')==='true').map(stateKey).concat(Object.keys(EXTRA).filter(k=>EXTRA[k][0]()),'sections');   // 'sections': made with the Wheels and Shafts and gears buttons; an older recording leaves them alone
  return{gear:s.gear,pos:+s.gearPosition.toFixed(3),play:s.playing,speed:s.speed,sel:s.selected,leg:s.selectedLeg,solo:!!nmSolo,photo:s.photo,cam:c&&c.position?[...n(c.position,1),...n(c.target,1),...n(c.up,2),+c.zoom.toFixed(3)]:null,on,panels:f4fPanels.read()}},
 set(s){const has=k=>k in s,own=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
  if(has('photo')){const i=PHOTOS.findIndex(p=>p.u===s.photo);if(i>=0||curPhoto>=0){$('photosel').value=i<0?'':String(i);$('photosel').dispatchEvent(new Event('change'))}}
  if(Array.isArray(s.panels))f4fPanels.set(s.panels);
  if(has('pos')&&Number.isFinite(s.pos))st.k=Math.max(0,Math.min(1,s.pos))*D.N;if(has('play'))st.play=!!s.play;if(has('speed')&&s.speed>=.1&&s.speed<=1){st.speed=s.speed;$('spd').value=Math.round(s.speed*100);spdLabel()}
  if(has('pos')||has('play'))update();
  if(Array.isArray(s.on)){for(const b of stateButtons())if(!b.disabled&&(s.on.includes('sections')||!/^(wheel|shafts)$/.test(b.dataset.rod))&&(b.getAttribute('aria-pressed')==='true')!==s.on.includes(stateKey(b)))b.click();for(const k in EXTRA)if(EXTRA[k][0]()!==s.on.includes(k))$(EXTRA[k][1]).click()}
  if(has('sel')){nmClear();setSel(null);if(own(nmBtn,s.sel))nmToggle(s.sel,s.leg==='right'?'L':'R');else if(typeof s.sel==='string'&&s.sel[0]==='~'&&own(byName,s.sel.slice(1)))setSel(byName[s.sel.slice(1)]);nmSolo=s.solo&&partKey()||null}
  const c=s.cam;if(cam===ocam&&Array.isArray(c)&&c.length===10&&c.every(Number.isFinite)&&c[9]>0){ctl.dispatchEvent({type:'start'});if(fitOn)setFit(false);st.home=null;st.orbitPart=false;cam.position.set(c[0],c[1],c[2]);ctl.target.set(c[3],c[4],c[5]);cam.up.set(c[6],c[7],c[8]);cam.zoom=Math.max(ctl.minZoom,c[9]);cam.updateProjectionMatrix();ctl.update()}}};
$('vreset').addEventListener('click',()=>{if(curPhoto>=0){$('photosel').value='';$('photosel').dispatchEvent(new Event('change'))}stateLast=null;applyState(STATE0);saveState()});
life.ends.push(()=>{if(window.ppUI&&ppUI.destroy)ppUI.destroy();window.ppUI=null;ctl.dispose();renderer.dispose();renderer.forceContextLoss()});
/*TEST*/}
