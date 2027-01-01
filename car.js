import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

/* Units are metres. The nose points to -x, up is +y, the driver's side is +z. The ground is y = 0. */
const $=id=>document.getElementById(id),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const cv=$('c');
let R;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}catch(e){$('fail').style.display='grid';throw e}
R.setPixelRatio(Math.min(devicePixelRatio,2));R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.92;R.localClippingEnabled=true;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene();
S.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.75;
const cam=new THREE.PerspectiveCamera(30,1,.1,100);
const ctl=new OrbitControls(cam,cv);ctl.enableDamping=true;ctl.target.set(0,.68,0);ctl.minDistance=2.5;ctl.maxDistance=30;
const sun=new THREE.DirectionalLight(0xffffff,1.5);sun.position.set(-3,7,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-4,right:4,top:4,bottom:-4});sun.shadow.bias=-.0006;sun.shadow.normalBias=.015;S.add(sun);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.ShadowMaterial({opacity:.3}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;S.add(ground);

/* ---------- materials ---------- */
const cutPlane=new THREE.Plane(new THREE.Vector3(0,0,-1),0);
const ALL=[];
const M=(c,m,r,cut,o={})=>{const x=new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r,...o});x.userData.cut=!!cut;ALL.push(x);return x};
const mat={white:M(0xf6f7f8,.02,.24,1),black:M(0x191c1f,.1,.55,1),gloss:M(0x0d0f11,.3,.14,1),glass:M(0x1b262d,.35,.08,1,{transparent:true,opacity:.78}),
 lamp:M(0xffffff,.1,.15,1,{emissive:0xdfeeff,emissiveIntensity:.7}),amber:M(0xe98a1e,.1,.3,1),red:M(0xb3141c,.1,.2,1,{emissive:0x8a0008,emissiveIntensity:.45}),
 liner:M(0x24282c,.1,.9,1),seat:M(0x3d4247,.05,.85,1),trim:M(0x2a2e32,.1,.7,1),screen:M(0x0b1116,.2,.15,1,{emissive:0x2b7fc0,emissiveIntensity:.5}),pan:M(0x8b949c,.6,.5,1),
 tray:M(0x59636c,.65,.42,1),module:M(0x2f6f9f,.3,.45),cell:M(0xb9c3cb,.75,.3),steel:M(0xc4cad0,.9,.25),alu:M(0xa7aeb5,.8,.36),iron:M(0x3a3f45,.6,.55),tire:M(0x1a1b1d,0,.9),wheel:M(0xb9bec4,.85,.28),
 chrome:M(0xb9bec4,.85,.3,1),copper:M(0xc76b32,.9,.35),orange:M(0xf07a1a,.1,.5),box:M(0x6d7880,.6,.4),dark:M(0x24292e,.2,.7),coolO:M(0xe89a5a,.1,.25,0,{transparent:true,opacity:.85}),spring:M(0x2c5c8a,.4,.4)};
const hiCache=new Map();const hiOf=m=>{if(!hiCache.has(m)){const h=m.clone();h.emissive=new THREE.Color(0xe0822f);h.emissiveIntensity=.35;h.color.lerp(h.emissive,.6);h.userData.cut=m.userData.cut;ALL.push(h);hiCache.set(m,h)}return hiCache.get(m)};
const flat=c=>[0,1].map(k=>{const x=new THREE.MeshBasicMaterial({color:c,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,side:THREE.DoubleSide});x.userData.cut=!!k;ALL.push(x);return x});
const bpFill=flat(0x22558f),bpSel=flat(0x3a7cc6);
const bpLine=[0,1].map(c=>{const x=new THREE.LineBasicMaterial({color:0xe9f2ff,transparent:true,opacity:.8});x.userData.cut=!!c;ALL.push(x);return x});
const bpHull=[0,1].map(c=>{const x=new THREE.MeshBasicMaterial({color:0xe9f2ff,side:THREE.BackSide});x.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed = position + normal * 0.0035;')};x.userData.cut=!!c;ALL.push(x);return x});

/* ---------- small maths ---------- */
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
/* a smooth curve through a table of [x,y] points */
const table=T=>x=>{const n=T.length;if(x<=T[0][0])return T[0][1];if(x>=T[n-1][0])return T[n-1][1];let i=0;while(x>T[i+1][0])i++;
 const sl=k=>k<=0||k>=n-1?(T[Math.min(n-1,k+1)][1]-T[Math.max(0,k-1)][1])/(T[Math.min(n-1,k+1)][0]-T[Math.max(0,k-1)][0]):(T[k+1][1]-T[k-1][1])/(T[k+1][0]-T[k-1][0]);
 const h=T[i+1][0]-T[i][0],t=(x-T[i][0])/h,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*T[i][1]+(t3-2*t2+t)*h*sl(i)+(3*t2-2*t3)*T[i+1][1]+(t3-t2)*h*sl(i+1)};

/* ---------- a shell: a curved sheet with real thickness, from f(u,v) ---------- */
function shell(f,nu,nv,th,m){
 const P=[],Q=[];for(let i=0;i<=nu;i++){P.push([]);for(let j=0;j<=nv;j++)P[i].push(f(i/nu,j/nv))}
 const last=V(0,1,0);
 for(let i=0;i<=nu;i++){Q.push([]);for(let j=0;j<=nv;j++){
  const du=P[Math.min(nu,i+1)][j].clone().sub(P[Math.max(0,i-1)][j]),dv=P[i][Math.min(nv,j+1)].clone().sub(P[i][Math.max(0,j-1)]);
  const n=du.cross(dv);if(n.lengthSq()>1e-12)last.copy(n.normalize());Q[i].push(P[i][j].clone().addScaledVector(last,-th))}}
 const pos=[],idx=[];const add=p=>{pos.push(p.x,p.y,p.z);return pos.length/3-1};
 const sheet=(G,flip)=>{const b=pos.length/3;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)add(G[i][j]);const w=nv+1;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=b+i*w+j,c=a+w;flip?idx.push(a,c+1,c,a,a+1,c+1):idx.push(a,c,c+1,a,c+1,a+1)}};
 const rim=(A,B)=>{const b=pos.length/3;for(let i=0;i<A.length;i++){add(A[i]);add(B[i])}for(let i=0;i<A.length-1;i++){const a=b+i*2;idx.push(a,a+1,a+3,a,a+3,a+2)}};
 sheet(P,false);sheet(Q,true);
 const col=(G,j)=>G.map(r=>r[j]);
 rim(col(P,0),col(Q,0));rim(col(P,nv).reverse(),col(Q,nv).reverse());rim([...P[0]].reverse(),[...Q[0]].reverse());rim(P[nu],Q[nu]);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return new THREE.Mesh(g,m)}
const mir=f=>(u,v)=>{const p=f(1-u,v);p.z*=-1;return p};
const both=(f,...a)=>[shell(f,...a),shell(mir(f),...a)];

/* ---------- the lower body: one surface wrapped round the car ----------
   s runs along the plan outline from the middle of the nose to the middle of the tail. */
const HW=.885,plan=[];
for(let i=0;i<=120;i++){const a=i/120*Math.PI/2,e=2/3.5;plan.push([-1.2-.95*Math.pow(Math.cos(a),e),HW*Math.pow(Math.sin(a),e)])}
for(let i=1;i<80;i++)plan.push([lerp(-1.2,1.35,i/80),HW]);
for(let i=120;i>=0;i--){const a=i/120*Math.PI/2,e=2/3.3;plan.push([1.35+.805*Math.pow(Math.cos(a),e),HW*Math.pow(Math.sin(a),e)])}
const arc=[0];for(let i=1;i<plan.length;i++)arc.push(arc[i-1]+Math.hypot(plan[i][0]-plan[i-1][0],plan[i][1]-plan[i-1][1]));
const LEN=arc.at(-1);
const at=s=>{s=clamp(s,0,LEN);let a=0,b=arc.length-1;while(b-a>1){const m=a+b>>1;arc[m]<=s?a=m:b=m}const t=(s-arc[a])/(arc[b]-arc[a]||1);return[lerp(plan[a][0],plan[b][0],t),lerp(plan[a][1],plan[b][1],t)]};
const sAt=x=>{let a=0,b=LEN;for(let i=0;i<40;i++){const m=(a+b)/2;at(m)[0]<x?a=m:b=m}return(a+b)/2};
const dF=table([[.18,.13],[.33,.05],[.5,0],[.62,0],[.72,.03],[.8,.08],[.95,.2]]),dR=table([[.18,.13],[.34,.03],[.52,0],[.62,.04],[.8,.055],[.95,.05],[1.1,.1]]);
const wS=table([[.18,.94],[.33,.975],[.6,1],[.8,.995],[.92,.975],[1.02,.94],[1.15,.9]]);
const belt=table([[-2.15,.82],[-1.95,.885],[-1.7,.945],[-1.4,.99],[-1,1.02],[-.4,1.04],[.5,1.08],[1.2,1.135],[1.7,1.165],[2.16,1.11]]);
function LB(s,y,off=0){const raw=(s,y)=>{if(s>LEN)s-=2*LEN;const k=s<0?-1:1,[x0,z0]=at(Math.abs(s));
  const mid=smooth(-1.05,-.5,x0)*(1-smooth(.5,1.05,x0)),cr=.036*mid*Math.exp(-(((y-(.53+.05*x0))/.1)**2));
  const hip=.022*smooth(.7,1.35,x0)*(1-smooth(1.5,2,x0))*Math.exp(-(((y-.86)/.12)**2));
  return V(x0+dF(y)*smooth(-1.2,-2.1,x0)-dR(y)*smooth(1.35,2.1,x0),y,k*(z0*wS(y)-cr+hip))};
 const p=raw(s,y);if(off){const e=.004,n=raw(s+e,y).sub(raw(s-e,y)).cross(raw(s,y+e).sub(raw(s,y-e))).normalize();p.addScaledVector(n,off)}return p}
const x0Of=s=>at(Math.abs(s>LEN?s-2*LEN:s))[0];
/* a panel on that surface between two stations, with top and bottom given as functions of x */
const lb=(sa,sb,bot,top,off=0)=>(u,v)=>{const s=lerp(sa,sb,u),x=x0Of(s);return LB(s,lerp(typeof bot==='function'?bot(x,s):bot,typeof top==='function'?top(x,s):top,v),off)};
const lbx=(xa,xb,b,t,o)=>lb(sAt(xa),sAt(xb),b,t,o);
const FX=-1.33,RX=1.345,WY=.325,RA=.405;
const arch=c=>x=>Math.abs(x-c)<RA?WY+Math.sqrt(RA*RA-(x-c)**2):WY;
/* shut lines: thin dark strips where two panels meet */
const seam=(x,b,t)=>both(lbx(x-.0035,x+.0035,b,t,.0025),1,14,.004,mat.gloss);
const topAt=s=>LB(s,belt(x0Of(s))),topX=x=>topAt(sAt(x));

/* ---------- the upper body: patches stretched between four curves ---------- */
const quad=(a,m,b)=>{const c=m.clone().multiplyScalar(2).addScaledVector(a,-.5).addScaledVector(b,-.5),q=new THREE.QuadraticBezierCurve3(a,c,b);return t=>q.getPoint(t)};
const cross=(c,e,p=2.6)=>t=>V(lerp(c.x,e.x,t*t),lerp(c.y,e.y,Math.pow(t,p)),e.z*t);
const coons=(C,Sd,F,K,ta=-1,tb=1)=>(a,v)=>{let t=lerp(tb,ta,v);const k=t<0?-1:1;t=Math.abs(t);const w=t*t;
 const p=F(t).multiplyScalar(1-a).addScaledVector(K(t),a).addScaledVector(C(a),1-w).addScaledVector(Sd(a),w)
  .addScaledVector(F(0),-(1-a)*(1-w)).addScaledVector(F(1),-(1-a)*w).addScaledVector(K(0),-a*(1-w)).addScaledVector(K(1),-a*w);p.z*=k;return p};
const sHood=sAt(-1.9),xCowl=-.99;
const cowl=cross(V(-1.17,1.085,0),topX(xCowl)),header=cross(V(-.24,1.55,0),V(-.13,1.505,.6)),tail=cross(V(1.62,1.535,0),V(1.58,1.475,.575));
const hoodF=t=>topAt(t*sHood),hoodC=quad(hoodF(0),V(-1.66,1.015,0),cowl(0)),hoodS=a=>topAt(lerp(sHood,sAt(xCowl),a));
const wsC=quad(cowl(0),V(-.72,1.33,0),header(0)),wsS=quad(cowl(1),V(-.57,1.27,.735),header(1));
const roofC=quad(header(0),V(.62,1.605,0),tail(0)),roofS=quad(header(1),V(.66,1.545,.645),tail(1));
const sGl=sAt(1.9),rgB=t=>topAt(LEN-t*(LEN-sGl)),rgC=quad(tail(0),V(1.84,1.33,0),rgB(0)),rgS=quad(tail(1),V(1.76,1.32,.64),rgB(1));
/* side windows sit between the belt line and this upper edge */
const up=[];for(const c of[wsS,roofS,rgS])for(let i=0;i<=40;i++)up.push(c(i/40));
const upAt=x=>{for(let i=1;i<up.length;i++)if(up[i].x>=x){const a=up[i-1],b=up[i],t=clamp((x-a.x)/((b.x-a.x)||1));return a.clone().lerp(b,t)}return up.at(-1).clone()};
const side=(xa,xb,off=0,f0=0,f1=1)=>(u,v)=>{const f=lerp(f0,f1,v),x=lerp(typeof xa==='function'?xa(f):xa,typeof xb==='function'?xb(f):xb,u);const a=topX(x),b=upAt(x);const p=a.lerp(b,f);p.z+=Math.sin(f*Math.PI)*.018+off;return p};

/* ---------- plain solids ---------- */
const mesh=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);return o};
const box=(w,h,d,x,y,z,m)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);
const cz=(r,len,x,y,z,m,seg=36,r2=r)=>mesh(new THREE.CylinderGeometry(r2,r,len,seg).rotateX(Math.PI/2),m,x,y,z);
const cy=(r,len,x,y,z,m,seg=28,r2=r)=>mesh(new THREE.CylinderGeometry(r2,r,len,seg),m,x,y,z);
const latheZ=(pts,m,x,y,z,seg=56)=>mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),seg).rotateX(Math.PI/2),m,x,y,z);
const tube=(pts,r,m,n=60)=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,8),m);
const pill=(w,h,d,x,y,z,m,r=.03)=>{const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,Math.PI*1.5);s.absarc(a,-b,r,Math.PI*1.5,Math.PI*2);const g=new THREE.ExtrudeGeometry(s,{depth:d-.02,bevelEnabled:true,bevelSize:.01,bevelThickness:.01,bevelSegments:2,curveSegments:6});g.translate(0,0,-(d-.02)/2);return mesh(g,m,x,y,z)};
const coil=(x,y0,y1,z,r,w,m,turns=6)=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:turns*12+1},(_,i)=>{const t=i/(turns*12),a=t*turns*Math.PI*2;return V(x+Math.cos(a)*r,lerp(y0,y1,t),z+Math.sin(a)*r)})),turns*26,w,7),m);
const rot=(o,x=0,y=0,z=0)=>{o.rotation.set(x,y,z);return o};

/* ---------- the parts ---------- */
const root=new THREE.Group();S.add(root);const PARTS=[];
/* ex: how the part moves when exploded. side: a mirrored pair that moves apart along z by this much. */
function part(no,name,role,ex,objs,sideEx=0){const g=new THREE.Group();objs.flat(3).forEach(o=>g.add(o));g.userData={no,name,role,ex:V(...ex),sideEx};root.add(g);PARTS.push(g);return g}

// 1–2 nose
const xB=FX-RA;
const nose=[shell(lb(-sAt(xB),sAt(xB),WY,belt),72,14,.016,mat.white)];
part(1,'Front bumper and nose','The nose has no grille to feed an engine. The white panel in the middle is solid, and the lower opening feeds the radiators.',[-1.25,0,0],[nose,
 shell(lb(-sAt(xB),sAt(xB),.19,WY),60,4,.016,mat.black),
 shell(lb(-.56,.56,(x,s)=>.335+.02*Math.abs(s),(x,s)=>.715-.16*Math.pow(Math.abs(s)/.56,3),.006),36,8,.006,mat.gloss),
 shell(lb(-.5,.5,(x,s)=>.535+.02*Math.abs(s),(x,s)=>.69-.1*Math.pow(Math.abs(s)/.5,3),.014),36,6,.008,mat.white),
 [.375,.415,.455,.495].map(y=>shell(lb(-.47,.47,y,y+.014,.014),24,1,.01,mat.dark)),
 (()=>{const s=new THREE.Shape();[[-.075,.006],[-.03,.006],[-.03,.022],[.036,.022],[.036,.006],[.075,.006],[.068,-.01],[.03,-.01],[.03,-.024],[-.036,-.024],[-.036,-.01],[-.082,-.01]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false});g.rotateY(-Math.PI/2);const p=LB(0,.752,.004);return rot(mesh(g,mat.gloss,p.x,p.y,0),0,0,-.5)})()]);
part(2,'Headlamps','A thin daytime light runs along the top edge. The main beams sit lower down, in the dark corner pods.',[-1.65,.12,0],[
 both(lb(sAt(-2.02),sAt(-1.5),x=>belt(x)-.012-.07*Math.sin(Math.PI*clamp((x+2.06)/.58))**.7,x=>belt(x)-.008,.008),30,4,.008,mat.gloss),
 both(lb(sAt(-2),sAt(-1.72),x=>belt(x)-.03,x=>belt(x)-.016,.013),20,1,.005,mat.lamp),
 both(lb(sAt(-1.68),sAt(-1.55),x=>belt(x)-.045,x=>belt(x)-.018,.013),8,1,.005,mat.amber),
 both(lb(.64,.84,(x,s)=>.44+.25*(s-.64),(x,s)=>.64+.25*(s-.64),.008),10,8,.008,mat.gloss),
 both(lb(.69,.79,.54,.6,.014),6,4,.006,mat.lamp),both(lb(.69,.79,.475,.515,.014),6,4,.006,mat.lamp)]);
// 3 hood, 4 windshield, 5 roof
part(3,'Hood','Short, because there is no engine under it. It covers the inverter, the charger and the 12-volt battery.',[-.75,1.0,0],[shell(coons(hoodC,hoodS,hoodF,cowl),24,28,.016,mat.white)]);
part(4,'Windshield','Steeply raked to cut drag. The forward camera for the driver-assist features sits behind the mirror.',[-.5,1.2,0],[shell(coons(wsC,wsS,cowl,header,-.955,.955),16,24,.008,mat.glass),rot(box(.05,.05,.1,-.3,1.475,0,mat.black),0,0,.6)]);
const rail=(c,r,a=0,b=1)=>{const q=Array.from({length:22},(_,i)=>c(lerp(a,b,i/21)));return [1,-1].map(k=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q.map(p=>V(p.x,p.y-.012,k*(p.z-.006)))),44,r,8),mat.white))};
part(5,'Roof and pillars','The steel frame around the cabin. The Bolt EUV stands 63.6 inches tall, and the pack under the floor keeps the weight low.',[0,1.25,0],[shell(coons(roofC,roofS,header,tail),30,26,.016,mat.white),rail(wsS,.026),rail(roofS,.026),rail(rgS,.022,0,.9),
 shell((u,v)=>{const t=lerp(.93,-.93,v),p=tail(Math.abs(t));p.z*=Math.sign(t)||1;p.x+=u*(.2-.05*t*t);p.y-=u*.035;return p},6,20,.022,mat.white),
 shell((u,v)=>{const t=lerp(.93,-.93,v),p=tail(Math.abs(t));p.z*=Math.sign(t)||1;const a=1+u*.14;p.x+=a*(.2-.05*t*t);p.y-=a*.04+.006;return p},2,20,.014,mat.gloss),
 (()=>{const s=new THREE.Shape();s.moveTo(-.1,0);s.quadraticCurveTo(.03,.02,.07,.07);s.lineTo(.085,0);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2});g.translate(0,0,-.006);return mesh(g,mat.white,1.38,1.553,0)})()]);
// 6 fenders, 7–8 doors, 9 quarter panels
const FS=-.8,BP=.36,QP=1.06,TB=1.76;
part(6,'Front fenders','Bolt-on panels over the front wheels. The charge port is set into the one on the driver\'s side.',[-.35,.1,0],[both(lbx(xB,FS,arch(FX),belt),70,12,.016,mat.white),seam(xB+.008,arch(FX),belt),both(lbx(-1.88,-1.0,x=>belt(x)-.007,x=>belt(x),.0025),30,1,.004,mat.gloss)],1.0);
const handle=x=>[both((u,v)=>{const p=LB(sAt(lerp(x-.1,x+.1,u)),lerp(.875,.905,v)+.02*(x>.4),.012+.014*Math.sin(Math.PI*u));return p},12,3,.01,mat.chrome)];
part(7,'Front doors','Steel door, glass and mirror. Lift it away and you can see the sill that the battery bolts up between.',[0,0,0],[both(lbx(FS,BP,WY,belt),40,14,.03,mat.white),both(side(-.6,.3),22,8,.008,mat.glass),both(side(-.97,-.62),12,6,.012,mat.gloss),both(side(.31,BP),3,8,.014,mat.gloss),handle(.2),seam(FS+.005,WY,belt),seam(BP-.004,WY,belt),
 [1,-1].map(k=>{const o=mesh(new THREE.SphereGeometry(1,24,16),mat.gloss,-.66,1.06,k*.965);o.scale.set(.065,.07,.11);return[o,box(.05,.03,.12,-.64,1.01,k*.87,mat.black)]})],1.25);
const rEnd=f=>1.06+.2*f;
part(8,'Rear doors','The EUV\'s wheelbase is about 3 inches longer than the Bolt EV\'s, and the back seat gets that space.',[.12,0,0],[both(lbx(BP,QP,arch(RX),belt),44,14,.03,mat.white),both(side(BP,.42),3,8,.014,mat.gloss),both(side(.43,rEnd),22,8,.008,mat.glass),handle(.87),seam(QP-.006,arch(RX),belt)],1.25);
part(9,'Rear quarter panels','Part of the welded body, drawn separately here. They carry the load from the rear springs up to the roof.',[.45,.1,0],[both(lbx(QP,TB,arch(RX),belt),60,12,.016,mat.white),both(side(rEnd,f=>1.17+.3*f),6,8,.014,mat.gloss),both(side(f=>1.17+.3*f,1.84),14,8,.014,mat.white)],1.0);
// 10–12 tail
const sT=sAt(TB);
part(10,'Hatch and rear glass','Opens to the cargo floor. The black band across it joins the two tail lamps.',[1.0,.55,0],[shell(lb(sT,2*LEN-sT,.575,.94),60,8,.016,mat.white),shell(lb(sT,2*LEN-sT,.94,belt),60,4,.018,mat.gloss),shell(coons(rgC,rgS,tail,rgB,-.94,.94),14,22,.008,mat.glass),
 (()=>{const p=LB(LEN,.77,.004);return[box(.012,.13,.32,p.x,p.y,0,mat.trim),rot(tube([[1.9,1.2,.0],[1.86,1.24,.12],[1.87,1.21,.34]],.008,mat.black,16),0,0,0)]})()]);
part(11,'Tail lamps','They wrap round onto the quarter panels. Brake lights also come on when one-pedal driving slows the car hard.',[1.3,.15,0],[both(lb(sAt(1.62),sAt(2.06),x=>1.0-.03*smooth(1.9,1.62,x),x=>1.065-.02*smooth(1.9,1.62,x),.008),22,3,.01,mat.red),both(lb(sAt(1.86),sAt(2.1),.585,.62,.008),10,2,.006,mat.red)]);
part(12,'Rear bumper','A deep black bumper. There is no exhaust to hide behind it.',[1.35,-.05,0],[shell(lb(sAt(TB-.01),2*LEN-sAt(TB-.01),.22,.575,.006),60,8,.018,mat.black)]);
// 13 cladding
const ring=c=>both((u,v)=>{const a=u*Math.PI,r=lerp(.368,.425,v);return LB(sAt(c-r*Math.cos(a)),WY+r*Math.sin(a),.012)},40,3,.02,mat.black);
part(13,'Lower cladding','Black plastic round the wheel arches and sills. It takes the stone chips so the white paint doesn\'t.',[0,-.1,0],[ring(FX),ring(RX),both(lbx(FX+.42,RX-.42,.2,x=>.4+.015*x,.012),40,5,.02,mat.black),both(lbx(-.72,.9,x=>.345+.02*x,x=>.362+.02*x,.02),30,1,.008,mat.chrome)],1.0);
// 14 charge port
const cpS=sAt(-.9),cp=LB(cpS,.83,.006);
const flap=shell(lb(cpS-.085,cpS+.085,.745,.915,.004),6,6,.008,mat.white);
const port=new THREE.Group();[cz(.075,.012,cp.x,cp.y,cp.z,mat.white,40),cz(.062,.03,cp.x,cp.y,cp.z-.012,mat.dark,36),cz(.026,.045,cp.x,cp.y+.018,cp.z-.006,mat.orange,24),[-.016,.016].map(d=>cz(.012,.045,cp.x+d,cp.y-.03,cp.z-.006,mat.orange,16))].flat().forEach(o=>port.add(o));port.position.z=-.045;
part(14,'Charge port','On the driver\'s side, just behind the front wheel. AC power goes to the car\'s own charger, up to 11.5 kW. DC fast charging skips it and feeds the battery directly, up to 55 kW.',[-.35,.1,1.45],[flap,port]);

// 15 cabin
const seat=(x,z,w=.5)=>[pill(.5,.14,w,x,.56,z,mat.seat,.05),rot(pill(.13,.6,w,x+.3,.87,z,mat.seat,.05),0,0,-.2),rot(pill(.09,.16,w*.5,x+.39,1.25,z,mat.seat,.03),0,0,-.2)];
part(15,'Seats','Five seats. The rear bench sits on top of the tallest part of the battery.',[.1,.62,0],[seat(-.32,.38),seat(-.32,-.38),pill(.5,.13,1.26,.72,.61,0,mat.seat,.05),rot(pill(.13,.6,1.26,1.03,.9,0,mat.seat,.05),0,0,-.28),[.4,0,-.4].map(z=>rot(pill(.08,.13,.24,1.14,1.24,z,mat.seat,.03),0,0,-.28))]);
part(16,'Dashboard and wheel','The 10.2-inch centre screen, the driver display and the steering wheel. The paddle for Regen on Demand is behind the wheel.',[-.3,.82,0],[pill(.42,.2,1.42,-.86,.9,0,mat.trim,.07),rot(box(.02,.16,.27,-.63,1.0,0,mat.screen),0,0,-.15),rot(box(.02,.11,.24,-.67,.99,.38,mat.screen),0,0,-.15),rot(mesh(new THREE.TorusGeometry(.175,.016,12,40).rotateY(Math.PI/2),mat.trim,-.5,.93,.38),0,0,.35),rot(pill(.05,.1,.3,-.51,.925,.38,mat.trim,.02),0,0,.35),pill(.6,.16,.2,-.35,.54,0,mat.trim,.04)]);
part(17,'Floor and firewall','The floor the battery bolts to. The firewall keeps the cabin apart from the front compartment.',[0,.38,0],[box(1.95,.02,1.44,.1,.415,0,mat.pan),rot(box(.02,.6,1.42,-.93,.66,0,mat.pan),0,0,.08),box(.9,.02,1.1,1.55,.58,0,mat.pan),box(.02,.17,1.3,1.1,.5,0,mat.pan)]);

// 18–19 battery
part(18,'Battery case','A sealed tray bolted under the floor, part of the car\'s structure. Coolant plates inside warm or cool the cells.',[0,-.42,0],[box(1.81,.02,1.3,.19,.165,0,mat.tray),[1,-1].map(k=>box(1.81,.15,.025,.19,.25,k*.64,mat.tray)),box(.025,.15,1.3,-.71,.25,0,mat.tray),box(.025,.34,1.3,1.09,.345,0,mat.tray),[1,-1].map(k=>box(.5,.19,.025,.84,.42,k*.64,mat.tray)),[-.4,0,.4].map(x=>[1,-1].map(k=>box(.07,.03,.06,x+.15,.2,k*.68,mat.tray)))]);
const mods=[];const module=(x,y,z,n)=>{mods.push(box(.38,.1,.58,x,y,z,mat.module));for(let i=0;i<n;i++)mods.push(box(.38*.9/n-.006,.016,.52,x-.17+(i+.5)*.34/n,y+.056,z,mat.cell))};
[-.48,-.07,.34].forEach(x=>[.31,-.31].forEach(z=>module(x,.24,z,10)));[.24,.385].forEach(y=>[.31,-.31].forEach(z=>module(.83,y,z,y<.3?10:8)));
part(19,'Battery cells','65 kWh of lithium-ion cells: 288 of them, wired as 96 groups of three. In the Bolt EV the whole pack weighs about 950 pounds. The modules here are simplified.',[0,-.16,0],mods);

// 20–24 drive
part(20,'Drive motor','A permanent-magnet motor: 200 horsepower and 266 pound-feet, with full torque from a stop. It turns into a generator when you slow down.',[-.1,-.35,0],[cz(.165,.3,-1.42,.4,.1,mat.alu,48),cz(.175,.03,-1.42,.4,.25,mat.alu,48),cz(.175,.03,-1.42,.4,-.05,mat.alu,48),Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2;return rot(box(.02,.012,.26,-1.42+Math.cos(a)*.168,.4+Math.sin(a)*.168,.1,mat.alu),0,0,a+Math.PI/2)}),cz(.06,.06,-1.42,.4,.28,mat.steel,28)]);
part(21,'Gearbox and differential','One fixed gear, so it never shifts. The Bolt EV\'s ratio is 7.05 to 1: the motor turns about seven times for each turn of the wheels.',[-.1,-.35,0],[cz(.17,.12,-1.42,.4,-.13,mat.box,40),cz(.135,.14,FX,WY,-.13,mat.box,40),cz(.07,.05,FX,WY,-.22,mat.steel,28),box(.16,.1,.12,-1.37,.33,-.13,mat.box)]);
part(22,'Half-shafts','Carry torque from the differential to the two front wheels. The ribbed boots keep grease in the joints.',[0,-.42,0],[cz(.016,1.3,FX,WY,0,mat.steel,18),[.62,.36,-.34,-.62].map(z=>[0,1,2].map(i=>cz(.05-.008*i,.018,FX,WY,z-Math.sign(z)*i*.022,mat.dark,24)))]);
part(23,'Power inverter','Turns the battery\'s DC into three-phase AC for the motor, and back again when the car slows itself.',[-.15,.5,0],[box(.34,.12,.34,-1.44,.66,.1,mat.alu),box(.3,.02,.3,-1.44,.73,.1,mat.box),[-.08,0,.08].map(d=>tube([[-1.44+d,.6,.24],[-1.44+d,.52,.3],[-1.42+d*.6,.45,.25]],.013,mat.orange,20))]);
part(24,'On-board charger','Turns AC from a home charger into DC for the battery. 11.5 kW at most, on a 48-amp supply.',[-.15,.72,0],[box(.3,.09,.34,-1.43,.8,-.28,mat.box),Array.from({length:6},(_,i)=>box(.28,.02,.008,-1.43,.855,-.41+i*.05,mat.box))]);
part(25,'12-volt system','A small ordinary battery for the lights, locks and computers. A DC-to-DC converter keeps it charged from the big pack, since there is no alternator.',[-.15,.55,.35],[box(.24,.17,.17,-1.45,.72,.48,mat.dark),[-.07,.07].map(d=>cy(.012,.03,-1.45+d,.82,.48,mat.steel,14)),box(.2,.09,.2,-1.18,.7,-.1,mat.alu)]);
part(26,'High-voltage cables','Orange means high voltage on every EV. Never touch or cut these.',[0,.14,0],[tube([[-.7,.27,.12],[-.95,.3,.14],[-1.05,.5,.14],[-1.27,.66,.12]],.016,mat.orange),tube([[-.7,.27,.07],[-.97,.3,.08],[-1.08,.5,.08],[-1.27,.64,.07]],.016,mat.orange),tube([[cp.x,cp.y,cp.z-.05],[-.98,.74,.72],[-1.1,.82,.2],[-1.28,.82,-.2]],.016,mat.orange),tube([[cp.x,cp.y-.03,cp.z-.05],[-.95,.6,.7],[-.95,.34,.45],[-.72,.27,.3]],.018,mat.orange)]);
// 27–28 cooling
part(27,'Radiators and fan','Coolant from the electronics and heat from the air conditioner leave the car here.',[-.62,0,0],[box(.03,.36,1.05,-1.86,.52,0,mat.iron),box(.02,.34,1.0,-1.825,.52,0,mat.alu),Array.from({length:12},(_,i)=>box(.006,.34,.008,-1.878,.52,-.46+i*.0836,mat.alu)),rot(mesh(new THREE.TorusGeometry(.16,.012,10,44).rotateY(Math.PI/2),mat.dark,-1.77,.52,0)),Array.from({length:7},(_,i)=>{const b=box(.012,.14,.05,-1.77,.52,0,mat.dark);b.geometry.translate(0,.08,0);b.rotation.x=i/7*Math.PI*2;return b})]);
part(28,'Coolant tanks','Three separate loops: one for the power electronics, one for the battery, one for cabin heat.',[-.1,.9,0],[[-.3,-.44,-.58].map((z,i)=>[pill(.13,.13,.11,-1.15,.84,z,mat.coolO,.03),cy(.026,.025,-1.15,.92,z,[mat.dark,mat.spring,mat.orange][i],20)])]);
// 29 suspension
part(29,'Front suspension and subframe','MacPherson struts: spring and damper in one leg for each front wheel. The subframe carries the motor.',[0,-.18,0],[box(.5,.05,.72,-1.3,.2,0,mat.iron),[1,-1].map(k=>[box(.1,.03,.34,FX,.22,k*.5,mat.iron),cy(.024,.5,FX+.02,.6,k*.58,mat.steel,16),cy(.034,.24,FX+.02,.46,k*.58,mat.dark,18),coil(FX+.02,.56,.82,k*.58,.065,.009,mat.spring,5),cy(.085,.02,FX+.02,.84,k*.58,mat.dark,24),box(.06,.16,.04,FX,WY+.02,k*.63,mat.iron)]),tube([[-1.14,.27,-.6],[-1.14,.27,0],[-1.14,.27,.6]],.02,mat.steel,8)]);
part(30,'Rear axle','A torsion beam: one twisting crossbar joins the two rear wheels, which saves space and weight.',[.25,-.25,0],[box(.09,.07,1.15,1.14,.29,0,mat.iron),[1,-1].map(k=>[rot(box(.42,.06,.06,1.28,.3,k*.58,mat.iron),0,0,.08),coil(1.32,.35,.56,k*.5,.055,.009,mat.spring,5),rot(cy(.022,.42,1.46,.5,k*.56,mat.steel,16),0,0,-.1),rot(cy(.03,.22,1.45,.42,k*.56,mat.dark,18),0,0,-.1)])]);
// 31 brakes, 32 wheels
const disc=(x,k,r)=>[latheZ([[.05,-.012],[r,-.012],[r,.012],[.05,.012],[.05,-.012]],mat.steel,x,WY,k*.69),cz(.07,.05,x,WY,k*.7,mat.iron,28),(()=>{const o=box(.07,.15,.07,x+(x<0?.115:-.1),WY,k*.69,mat.iron);return o})()];
part(31,'Brakes','Ordinary disc brakes. They last a long time here, because the motor does most of the slowing.',[0,0,0],[disc(FX,1,.14),disc(FX,-1,.14),disc(RX,1,.132),disc(RX,-1,.132)],.42);
const wheels=[];
function wheel(x,k){const g=new THREE.Group();g.position.set(x,WY,k*.755);
 const T=[[.222,-.09],[.245,-.104],[.29,-.107],[.315,-.095],[.3235,-.07],[.3235,.07],[.315,.095],[.29,.107],[.245,.104],[.222,.09]];
 g.add(latheZ(T,mat.tire,0,0,0,72),latheZ([[.222,-.09],[.205,-.08],[.195,0],[.205,.085],[.224,.095],[.218,.085],[.2,0],[.214,-.085],[.222,-.09]],mat.wheel,0,0,0,64),cz(.055,.03,0,0,k*.075,mat.wheel,32),cz(.026,.036,0,0,k*.078,mat.dark,24));
 for(let i=0;i<5;i++)for(const d of[-.17,.17]){const a=i/5*Math.PI*2+Math.PI/2,sh=new THREE.Shape();const c=(r,q)=>[r*Math.cos(a+q),r*Math.sin(a+q)];
  sh.moveTo(...c(.045,d*1.2-.22));sh.lineTo(...c(.207,d*1.25-.075));sh.lineTo(...c(.207,d*1.25+.075));sh.lineTo(...c(.045,d*1.2+.22));sh.closePath();
  const e=new THREE.ExtrudeGeometry(sh,{depth:.016,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1});e.translate(0,0,k*.07-.008);g.add(new THREE.Mesh(e,mat.wheel))}
 for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.3;g.add(cz(.008,.034,Math.cos(a)*.036,Math.sin(a)*.036,k*.08,mat.steel,6))}
 g.add(cz(.2,.01,0,0,0,mat.dark,40));g.userData.k=k;wheels.push(g);return g}
part(32,'Wheels and tires','17-inch wheels with low-rolling-resistance all-season tires. The front pair does the driving, the steering and nearly all of the energy recovery.',[0,0,0],[wheel(FX,1),wheel(FX,-1),wheel(RX,1),wheel(RX,-1)],.95);
// wheel-arch liners belong to the body and are cut with it
part(33,'Wheel-arch liners','Plastic tubs that keep road water away from the electronics.',[0,.5,0],[FX,RX].map(c=>both((u,v)=>{const a=lerp(.06,Math.PI-.06,u);return V(c-.39*Math.cos(a),WY+.39*Math.sin(a),lerp(.66,.86,v))},30,2,.006,mat.liner)),.4);

/* ---------- blueprint twins: every mesh gets edges, a silhouette and a fill ---------- */
const MESHES=[];
root.traverse(o=>{if(o.isMesh){o.castShadow=o.material!==mat.glass;o.receiveShadow=true;o.userData.orig=o.material;o.userData.cut=!!o.material.userData.cut;MESHES.push(o)}});
MESHES.forEach(o=>{const c=o.userData.cut?1:0,e=new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry,30),bpLine[c]),h=new THREE.Mesh(o.geometry,bpHull[c]);e.raycast=h.raycast=()=>{};e.visible=h.visible=false;o.add(e,h);o.userData.bp=[e,h]});
const partOf=o=>{while(o&&!PARTS.includes(o))o=o.parent;return o};
PARTS.forEach(p=>{
 p.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(p);
 p.userData.pair=p.userData.sideEx?p.children.map(o=>{const c=new THREE.Box3().setFromObject(o).getCenter(V(0,0,0));return{o,z:o.position.z,k:Math.sign(c.z)||1}}):null;
 // the label sits on the driver's-side half of a mirrored pair
 if(p.userData.sideEx){const q=new THREE.Box3();p.userData.pair.forEach(t=>{if(t.k>0)q.expandByObject(t.o)});p.userData.anchor=q.getCenter(V(0,0,0))}else p.userData.anchor=b.getCenter(V(0,0,0))});
$('cnt').textContent=MESHES.length+' parts';$('tbn').textContent=MESHES.length+' / '+PARTS.length+' ITEMS';

PARTS[31].userData.anchor.set(FX,WY,.9);
const OUTER=[1,3,5,7,8,10,14,32];
/* ---------- blueprint dimensions ---------- */
const dimMat=new THREE.LineBasicMaterial({color:0xffffff});const dimG=new THREE.Group();S.add(dimG);const DIMS=[];
function dim(a,b,ext,txt,at=.5){const d=b.clone().sub(a).normalize(),pts=[a,b];const e=ext.clone().multiplyScalar(.06),w=Math.abs(d.y)>.5?V(0,0,1):V(0,1,0);
 [[a,1],[b,-1]].forEach(([p,k])=>{pts.push(p.clone().sub(e),p.clone().add(e));[1,-1].forEach(j=>pts.push(p,p.clone().addScaledVector(d,k*.07).addScaledVector(w,j*.025)))});
 dimG.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),dimMat));const el=document.createElement('div');el.className='dim';el.textContent=txt;document.body.append(el);DIMS.push({p:a.clone().lerp(b,at),el})}
dim(V(-2.15,0,1.45),V(2.15,0,1.45),V(0,0,1),'169.5 in',.25);dim(V(FX,0,1.15),V(RX,0,1.15),V(0,0,1),'105.3 in wheelbase');dim(V(2.45,0,.9),V(2.45,1.615,.9),V(1,0,0),'63.6 in');dim(V(-2.55,0,-.885),V(-2.55,0,.885),V(1,0,0),'69.7 in');
dimG.visible=false;

/* ---------- energy, as particles that follow the cables ---------- */
const path=p=>new THREE.CatmullRomCurve3(p.map(q=>V(...q)));
const pack=[[.9,.33,.3],[.3,.33,.2],[-.5,.33,.12],[-.85,.33,.12],[-1.05,.5,.12],[-1.28,.68,.1]];
const WAY={drive:[path([...pack,[-1.44,.6,.2],[-1.42,.4,.12],[-1.38,.35,-.1],[FX,WY,.3],[FX,WY,.72]]),path([...pack,[-1.44,.6,.2],[-1.42,.4,.12],[-1.38,.35,-.1],[FX,WY,-.35],[FX,WY,-.72]])],
 charge:[path([[cp.x-.02,cp.y,1.25],[cp.x,cp.y,cp.z],[-.98,.74,.72],[-1.1,.85,.2],[-1.43,.88,-.28],[-1.2,.7,-.05],[-1.05,.5,.1],[-.85,.33,.12],[-.3,.33,.2],[.9,.33,.3]]),path([[cp.x-.02,cp.y-.03,1.25],[cp.x,cp.y-.03,cp.z],[-.94,.6,.72],[-.95,.36,.45],[-.6,.33,.3],[.9,.33,.35]])]};
Object.keys(WAY).forEach(k=>WAY[k]=WAY[k].map(c=>c.getSpacedPoints(240)));
const NP=220,pg=new THREE.BufferGeometry(),pp=new Float32Array(NP*3);pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
const spark=new THREE.Points(pg,new THREE.PointsMaterial({color:0xffa62b,size:.05,transparent:true,opacity:.95,depthWrite:false}));spark.frustumCulled=false;S.add(spark);
const seeds=Array.from({length:NP},(_,i)=>({t:i/NP,w:i%2,j:[0,0,0].map(()=>(Math.random()-.5)*.03)}));
function flow(dt){const W=WAY[mode==='charge'?'charge':'drive'],dir=mode==='regen'?-1:1;for(let i=0;i<NP;i++){const s=seeds[i];s.t=(s.t+dir*dt*.22+1)%1;const p=W[s.w][Math.min(240,Math.floor(s.t*241))];pp.set([p.x+s.j[0],p.y+s.j[1],p.z+s.j[2]],i*3)}pg.attributes.position.needsUpdate=true}
const COL={drive:[0xff9a1f,0xffc46b],regen:[0x1fae62,0x86f0b4],charge:[0x1e88e5,0x9fe0ff],park:[0,0]};

/* ---------- state ---------- */
let bp=false,cut=false,mode='drive',ex=0,sel=null;
const selEl=$('sel');
const tags=PARTS.filter(p=>[1,3,5,7,8,10,14,15,18,19,20,23,25,27,30,32].includes(p.userData.no)).map(p=>{const el=document.createElement('div');el.className='tag';el.textContent=p.userData.no;document.body.append(el);return{p,el}});
function applyMats(){MESHES.forEach(o=>{const c=o.userData.cut?1:0,isSel=sel&&partOf(o)===sel;o.material=bp?(isSel?bpSel[c]:bpFill[c]):(isSel?hiOf(o.userData.orig):o.userData.orig);o.userData.bp.forEach(t=>t.visible=bp);o.castShadow=!bp&&o.userData.orig!==mat.glass});
 ALL.forEach(m=>{const want=cut&&m.userData.cut;if(!!m.clippingPlanes!==want){m.clippingPlanes=want?[cutPlane]:null;if(m.isMeshStandardMaterial)m.side=want?THREE.DoubleSide:THREE.FrontSide;m.needsUpdate=true}});
 ground.visible=!bp;dimG.visible=bp;spark.material.color.set(COL[mode][bp?1:0]);spark.material.depthTest=!cut;spark.material.needsUpdate=true;spark.renderOrder=5}
function select(p){sel=p;applyMats();tags.forEach(t=>t.el.classList.toggle('on',t.p===p));
 if(p){$('pn').textContent=`${p.userData.no} · ${p.userData.name}`;$('pd').textContent=p.userData.role;selEl.textContent=p.userData.name}
 else{$('pn').textContent='Tap any part';$('pd').innerHTML='Drag to turn the car, pinch or scroll to zoom. Cut it open, then switch between Drive, Regen and Charge to see which way the power runs. To drive it yourself, open the <a href="mimic/">power-flow mimic</a>.'}}
select(null);
const tog=(id,fn)=>{const b=$(id);b.onclick=()=>{const v=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',v);fn(v)}};
tog('bp',v=>{bp=v;document.body.classList.toggle('bp',v);applyMats()});
tog('cut',v=>{cut=v;applyMats()});
/* ---------- sound: Drive pulls away to 25 mph, eases off and goes again; Regen slows to a crawl ---------- */
let vs=0,lap=0;const snd=boltAudio($('sound'),$('music'),s=>mode==='charge'?s.plug():s.start());
function hear(dt){const a=snd.s;if(!a||!a.on)return;lap=mode==='drive'?(lap+dt)%17:0;const want={drive:lap<1.5?0:lap<11?11.2:2.5,regen:1.5,park:0,charge:0}[mode],d=clamp(want-vs,-(mode==='drive'?1.5:mode==='regen'?1.3:4)*dt,1.7*dt);vs+=d;
 a.set({v:vs,ready:mode==='drive'||mode==='regen',pm:dt?clamp(1.75*vs*(d/dt)+(vs>.2?.5:0),-60,60):0,pin:mode==='charge'?11.5:0})}
const ST={park:'parked',drive:'driving',regen:'slowing down',charge:'charging'};
document.querySelectorAll('#mode button').forEach(b=>b.onclick=()=>{const was=mode;mode=b.dataset.m;if(snd.s?.on&&was!==mode){if(mode==='charge'){vs=0;snd.s.plug()}else if(was==='charge')snd.s.unplug();if(mode==='regen'&&vs<6)vs=10}document.querySelectorAll('#mode button').forEach(o=>o.setAttribute('aria-pressed',o===b));$('st').textContent=ST[mode];flap.visible=mode!=='charge';port.position.z=mode==='charge'?0:-.045;applyMats()});
$('ex').oninput=e=>{ex=+e.target.value};
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;if(e.key==='b'||e.key==='B')$('bp').click();if(e.key==='Escape')select(null)});
// tap to pick (ignore drags)
ctl.maxPolarAngle=Math.PI*.62;const ray=new THREE.Raycaster(),m2=new THREE.Vector2();let down=null;
cv.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
cv.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;m2.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(m2,cam);
 const hits=ray.intersectObjects(MESHES,false).filter(h=>!cut||!h.object.userData.cut||h.point.z<=.001),p=hits.length?partOf(hits[0].object):null;select(p===sel?null:p)});

let shown=0;function resize(){const w=innerWidth,h=innerHeight,a=w/h;R.setSize(w,h,false);cam.aspect=a;const d=(a<.6?21.5:a<.8?14.5:a<1.2?11:a<1.5?9.4:8.4)*(1+.5*shown);cam.position.copy(V(-.62,.3,1).normalize().multiplyScalar(d).add(ctl.target));cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

const clock=new THREE.Clock(),v3=V(0,0,0),RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const place=(el,x,y,z)=>{v3.set(x,y,z).project(cam);el.style.left=(v3.x*.5+.5)*innerWidth+'px';el.style.top=(-v3.y*.5+.5)*innerHeight+'px'};
const where=p=>{const a=p.userData.anchor,e=p.userData;return[a.x+e.ex.x*shown,a.y+e.ex.y*shown,a.z+e.ex.z*shown+e.sideEx*shown]};
function frame(){const dt=Math.min(clock.getDelta(),.05);
 const prev=shown;shown+=(ex-shown)*Math.min(1,dt*8);if(Math.abs(shown-prev)>1e-4){const o=new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target));o.radius*=(1+.5*shown)/(1+.5*prev);o.phi=clamp(o.phi-.32*(shown-prev),.1,Math.PI-.1);cam.position.setFromSpherical(o).add(ctl.target)}
 PARTS.forEach(p=>{p.position.copy(p.userData.ex).multiplyScalar(shown);p.userData.pair?.forEach(t=>t.o.position.z=t.z+t.k*p.userData.sideEx*shown)});
 if(!RM&&(mode==='drive'||mode==='regen'))wheels.forEach(w=>w.rotation.z+=dt*(mode==='drive'?5:2.6));
 hear(dt);spark.visible=mode!=='park'&&shown<.03;if(spark.visible)flow(RM?0:dt);
 const dm=bp&&shown<.03;dimG.visible=dm;document.body.classList.toggle('dims',dm);
 ctl.update();R.render(S,cam);
 if(bp){tags.forEach(({p,el})=>{el.style.opacity=cut||shown>.3||OUTER.includes(p.userData.no)?1:0;place(el,...where(p))});DIMS.forEach(d=>place(d.el,d.p.x,d.p.y,d.p.z))}
 if(sel){selEl.style.display='block';place(selEl,...where(sel))}else selEl.style.display='none';
 requestAnimationFrame(frame)}
frame();
window.CAR={PARTS,MESHES,select,cam,ctl,set ex(v){ex=v;$('ex').value=v},get ex(){return ex}};
