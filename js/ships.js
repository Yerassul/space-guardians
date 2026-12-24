// Ship models. Hulls and wings are lofted from cross-sections, with painted liveries and an ink outline
// so they sit close to the concept sheets in assets/ship_*.png.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {PAINTS,tone} from './paint.js';
import {fleet} from './fleet.js';
import {hullSkin} from './surface.js';

// What a hull reflects: the sky of the map it flies in, with a strong light where the map's sun is and long studio lamps for clean highlights.
let env=null,pm=null,studio=null;const envMats=[],envs={};
export function initShipEnv(renderer){pm=new THREE.PMREMGenerator(renderer);const S=new THREE.Scene(),u={top:{value:new THREE.Color()},mid:{value:new THREE.Color()},low:{value:new THREE.Color()},sunC:{value:new THREE.Color()},dir:{value:new THREE.Vector3(0,1,0)}};
  S.add(new THREE.Mesh(new THREE.SphereGeometry(20,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:u,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;uniform vec3 top,mid,low,sunC,dir;void main(){vec3 d=normalize(p);float h=d.y;vec3 c=mix(mid,top,smoothstep(.02,.7,h));c=mix(c,low,smoothstep(.02,-.35,h));
      float s=clamp(dot(d,dir),0.,1.);c+=sunC*(smoothstep(.93,.965,s)*7.+pow(s,6.)*.8);
      float lamp=smoothstep(.09,.06,abs(abs(d.x)-.42))*smoothstep(.55,.62,h)*smoothstep(.75,.6,abs(d.z));c+=vec3(1.,1.03,1.1)*lamp*3.4;
      float side=smoothstep(.13,.09,abs(h-.14))*smoothstep(.72,.8,abs(d.x));c+=mix(vec3(1.),mid,.4)*side*1.5;gl_FragColor=vec4(c,1.);}`})));studio={S,u};shipEnv('start',{light:0xffe0c0,dir:[4,6,-5],top:0x6a7488,mid:0x7c8aa4,low:0x20263a});}
export function shipEnv(key,{light,dir,top,mid,low}){if(!pm)return;if(!envs[key]){const u=studio.u;u.top.value.set(top);u.mid.value.set(mid);u.low.value.set(low);u.sunC.value.set(light);u.dir.value.set(...dir).normalize();envs[key]=pm.fromScene(studio.S,.02).texture;}
  env=envs[key];for(const m of envMats)m.envMap=env;}
export const shines=m=>{envMats.push(m);m.envMap=env;return m;}; // other metal that should mirror the same sky
export function dropEnvs(){for(const k in envs){envs[k].dispose();delete envs[k];}} // after the graphics card has been reset

// the ship and paint being built; paint swaps the hull colours of the sheet for its own
let TY='scout',PT='classic';const css=c=>typeof c==='string'?c:'#'+c.toString(16).padStart(6,'0'),tn=c=>tone(PT,TY,css(c)),fin=()=>PAINTS[PT].fin||{};
const M=(c,o={})=>raw(tn(c),tn(c)!==css(c)?{...o,...fin()}:o);
const raw=(color,{skin=1,...o}={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.46,metalness:.1,envMap:env,envMapIntensity:.32,...o});m.color.multiplyScalar(.6);envMats.push(m);return hullSkin(m,skin,TY==='xeno');}; // toned down so white paint keeps its shading under bloom
const memo=new Map(),once=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k);};
const metal=(color,o={})=>once('m'+color+JSON.stringify(o),()=>raw(color,{metalness:.75,roughness:.34,envMapIntensity:.9,...o}));
const glassMat=(c=0x18324f)=>raw(c,{skin:0,roughness:.06,metalness:.55,envMapIntensity:1.7,emissive:0x0b2038,emissiveIntensity:.6});
const hot=(k=1)=>new THREE.MeshBasicMaterial({color:new THREE.Color(1.3*k,2.6*k,5.2*k)});

// ---------- geometry helpers ----------
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
function smooth(secs,keys,steps){const out=[],n=secs.length;for(let i=0;i<n-1;i++)for(let s=0;s<steps;s++){const t=s/steps,o={};for(const k of keys)o[k]=cr(secs[Math.max(0,i-1)][k],secs[i][k],secs[i+1][k],secs[Math.min(n-1,i+2)][k],t);out.push(o);}
  const l={};for(const k of keys)l[k]=secs[n-1][k];out.push(l);return out;}
function rings(rs,vs){ // rs: rings of points, first point repeated at the end
  const n=rs[0].length,m=rs.length,pos=[],uv=[],idx=[];
  rs.forEach((r,j)=>r.forEach((p,i)=>{pos.push(...p);uv.push(i/(n-1),vs?vs[j]:j/(m-1));}));
  for(let j=0;j<m-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c);}
  for(const j of [0,m-1]){const c=pos.length/3,mid=[0,0,0];for(let i=0;i<n-1;i++)for(let k=0;k<3;k++)mid[k]+=rs[j][i][k]/(n-1);
    pos.push(...mid);uv.push(.5,j?1:0);const base=pos.length/3;rs[j].forEach((p,i)=>{pos.push(...p);uv.push(i/(n-1),j?1:0);});
    for(let i=0;i<n-1;i++)j?idx.push(c,base+i,base+i+1):idx.push(c,base+i+1,base+i);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const N=g.attributes.normal;for(let j=0;j<m;j++){const a=j*n,b=a+n-1,v=new THREE.Vector3(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z);}
  return g;}
const spow=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),2/e);
// hull section: z, w half width, t height above y, b depth below y, e squareness. u: 0/1 keel, .25 right, .5 spine, .75 left; v: nose to tail
function hull(secs,{seg=40,steps=6}={}){const S=smooth(secs.map(s=>({x:0,y:0,e:2.2,...s})),['x','y','z','w','t','b','e'],steps),z0=S[0].z,z1=S[S.length-1].z;
  return rings(S.map(s=>{const r=[];for(let i=0;i<=seg;i++){const a=-Math.PI/2+i/seg*Math.PI*2,c=Math.cos(a),q=Math.sin(a);r.push([s.x+Math.max(.001,s.w)*spow(c,s.e),s.y+(q>0?s.t:s.b)*spow(q,s.e),s.z]);}return r;}),S.map(s=>(s.z-z0)/(z1-z0)));}
// wing section: x span, y, le/te leading and trailing z, th thickness. u: .5 leading edge, 0/1 trailing edge; v: root to tip
function wing(secs,side=1){const g=rings(secs.map(s=>{const r=[],n=24;for(let i=0;i<=n;i++){const p=i/n,top=p>.5,c=top?(p-.5)*2:1-p*2;const h=s.th*Math.pow(Math.sin(Math.PI*Math.pow(c,.7)),.75)*.5;r.push([s.x,s.y+(top?h:-h),s.le+(s.te-s.le)*c]);}return r;}));
  // mirroring turns the faces inside out, so flip them back
  if(side<0){g.scale(-1,1,1);flip(g);}
  g.computeVertexNormals();return g;}
function flip(g){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t;}return g;}
function lathe(pr,seg=36){const g=new THREE.LatheGeometry(pr.map(([r,z])=>new THREE.Vector2(r,z)),seg);g.rotateX(Math.PI/2);return g;} // profile (radius, z)

// ---------- painted liveries ----------
function paint(base,fn,w=1024,h=1024){const T=c=>tn(c);base=T(base);const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,w,h);
  const X=u=>u*w,Y=v=>(1-v)*h;
  const P={g,poly(col,...pts){g.fillStyle=T(col);g.beginPath();pts.forEach(([u,v],i)=>i?g.lineTo(X(u),Y(v)):g.moveTo(X(u),Y(v)));g.closePath();g.fill();},
    box(col,u0,v0,u1,v1){P.poly(col,[u0,v0],[u1,v0],[u1,v1],[u0,v1]);},
    line(pts,col='rgba(38,50,78,.55)',lw=4){g.lineJoin='round';if(col[0]==='r'){g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=lw;g.beginPath();pts.forEach(([u,v],i)=>i?g.lineTo(X(u)+3,Y(v)+3):g.moveTo(X(u)+3,Y(v)+3));g.stroke();}g.strokeStyle=T(col);g.lineWidth=lw;g.beginPath();pts.forEach(([u,v],i)=>i?g.lineTo(X(u),Y(v)):g.moveTo(X(u),Y(v)));g.stroke();},
    panel(u0,v0,u1,v1,col){if(col)P.box(col,u0,v0,u1,v1);P.line([[u0,v0],[u1,v0],[u1,v1],[u0,v1],[u0,v0]]);
      g.fillStyle='rgba(38,50,78,.6)';for(const [u,v] of[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]){const du=u===u0?.008:-.008,dv=v===v0?.012:-.012;g.beginPath();g.arc(X(u+du),Y(v+dv),3,0,7);g.fill();}},
    both(f){f(u=>u);f(u=>1-u);}}; // mirror left/right
  fn(P);if(PAINTS[PT].a&&w>300&&base!=='#000000')P.both(m=>{const q=PAINTS[PT];g.save();for(const [v,d,c]of[[.5,.075,q.b],[.6,.028,q.c]]){g.fillStyle=c;g.beginPath();[[.5,v],[.36,v+.1],[.24,v+.02],[.24,v+.02+d],[.36,v+.1+d],[.5,v+d]].forEach(([u,k],i)=>i?g.lineTo(X(m(u)),Y(k)):g.moveTo(X(m(u)),Y(k)));g.fill();}g.restore();}); // racing chevrons
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const liv=(base,fn,o)=>once('l'+PT+TY+base+fn,()=>raw(0xffffff,{map:paint(base,fn),...o,...fin()}));
// a livery with lights: glow is painted on black
const lit=(base,fn,glow,o)=>once('L'+PT+TY+base+fn+glow,()=>raw(0xffffff,{map:paint(base,fn),emissive:0xffffff,emissiveIntensity:1.6,emissiveMap:paint('#000000',glow),...o,...fin()}));
const hazard=()=>once('hz',()=>makeHazard()),makeHazard=(o={})=>{const t=paint('#e2b53c',({g})=>{g.fillStyle='#2b2f38';for(let i=-4;i<8;i++){g.beginPath();g.moveTo(i*80,256);g.lineTo(i*80+40,256);g.lineTo(i*80+140,0);g.lineTo(i*80+100,0);g.fill();}},256,256);return raw(0xffffff,{map:t,roughness:.55,...o});};

// ---------- ink outline ----------
const ink=new THREE.MeshBasicMaterial({color:0x141a2c,side:THREE.BackSide});
ink.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normal*.022;');};

// ---------- parts ----------
const NONE={hull:0,engine:0,cannon:0,rack:0,core:0,cargo:0,seats:0};
let L=NONE; // upgrade levels of the ship being built
function kit(){const g=new THREE.Group(),nozzles=[],big=1+.085*L.engine;
  const add=(geo,mat,x=0,y=0,z=0,{rx=0,ry=0,rz=0,s=1,line=true,to=g}={})=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);Array.isArray(s)?m.scale.set(...s):m.scale.setScalar(s);
    if(line){const o=new THREE.Mesh(geo,ink);o.userData.ink=true;m.add(o);}to.add(m);return m;};
  // engine: ribbed casing, dark petals and a glowing throat
  // a better engine is a bigger engine
  const engine=(x,y,z,r,len,mat,power,{front=null}={})=>{r*=big;len*=1+.05*L.engine;const dark=metal(0x39404f),rib=metal(0x596275);
    add(lathe([[r*.72,-len*.5],[r*.92,-len*.46],[r,-len*.3],[r,len*.18],[r*.95,len*.26]]),mat,x,y,z);
    for(let i=0;i<4;i++)add(new THREE.TorusGeometry(r*(.95-i*.028),r*.075,10,36),i%2?dark:rib,x,y,z+len*(.27+i*.06),{line:i===3});
    add(lathe([[r*.86,len*.44],[r*.8,len*.62],[r*.66,len*.6],[r*.6,len*.36],[0,len*.34]]),dark,x,y,z,{line:false});
    add(new THREE.CircleGeometry(r*.6,28),hot(1),x,y,z+len*.42,{line:false});
    if(front){add(new THREE.CircleGeometry(r*.7,28),hot(.55),x,y,z-len*.47,{ry:Math.PI,line:false});add(new THREE.TorusGeometry(r*.72,r*.12,10,36),rib,x,y,z-len*.5);for(let k=0;k<6;k++)add(new THREE.BoxGeometry(r*.09,r*1.3,.05),dark,x,y,z-len*.485,{rz:k*Math.PI/6,line:false});add(new THREE.SphereGeometry(r*.2,14,10),dark,x,y,z-len*.48,{line:false});}
    nozzles.push([x,y,z+len*.55,power,r]);};
  const rib=(z,w,t,y,mat,th=.035)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:15},(_,i)=>{const a=i/14*Math.PI;return new THREE.Vector3(Math.cos(a)*w,y+Math.sin(a)*t,z);})),28,th,8),mat,0,0,0,{line:false});
  // helical drill, turned by the game
  const drill=(s,x,y,z)=>{const R=[],n=56,m=120,L=2.7;for(let j=0;j<=m;j++){const t=j/m,r=[],base=.02+.94*Math.pow(t,.82);for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,f=((t*6.2-i/n)%1+1)%1,ridge=f<.72?f/.72:1-(f-.72)/.28;const q=base*(.8+.24*ridge);r.push([Math.cos(a)*q*s,Math.sin(a)*q*s,(-L+t*L)*s]);}R.push(r);}
    const d=new THREE.Group();d.position.set(x,y,z);g.add(d);add(rings(R),metal(0xb4bac6,{roughness:.28}),0,0,0,{to:d});g.userData.drill=d;};
  return{g,add,engine,rib,nozzles,drill};}

function scout(){const k=kit(),{add,engine,rib}=k;const blue='#7fb0da',yel='#e8b83f',wh='#eef1f6';
  add(hull([{z:-2.8,w:.03,t:.03,b:.03,y:-.08},{z:-2.6,w:.2,t:.15,b:.14,y:-.08},{z:-2.15,w:.37,t:.27,b:.25,y:-.05},{z:-1.4,w:.53,t:.4,b:.36},{z:-.4,w:.66,t:.55,b:.42},{z:.6,w:.66,t:.58,b:.42},{z:1.3,w:.56,t:.52,b:.4},{z:1.75,w:.46,t:.44,b:.38}]),
    liv(wh,P=>{P.box(blue,0,0,1,.15);P.line([[0,.15],[1,.15]]);P.both(m=>{P.poly(yel,[m(.27),.2],[m(.31),.2],[m(.325),.62],[m(.285),.62]);P.poly(yel,[m(.27),.23],[m(.24),.27],[m(.24),.3],[m(.27),.26]);
      P.panel(m(.33),.66,m(.43),.9);P.panel(m(.12),.3,m(.22),.55);P.panel(m(.12),.6,m(.24),.88,blue);P.line([[m(.25),.15],[m(.25),1]]);});P.line([[0,.6],[1,.6]]);}));
  // bubble canopy with frame
  add(hull([{z:-1.85,w:.05,t:.03,b:.02,y:.2},{z:-1.6,w:.27,t:.2,b:.05,y:.2},{z:-1.05,w:.42,t:.46,b:.08,y:.24},{z:-.45,w:.45,t:.54,b:.08,y:.28},{z:.05,w:.36,t:.4,b:.08,y:.36},{z:.35,w:.14,t:.18,b:.05,y:.42}]),glassMat());
  const fr=M(0xdfe5ee);rib(-1.2,.41,.42,.23,fr);rib(-.3,.455,.54,.29,fr);
  const wl=liv(wh,P=>{P.both(m=>{P.box(blue,m(.5),0,m(.6),1);P.poly(yel,[m(.68),0],[m(.74),0],[m(.72),1],[m(.66),1]);P.panel(m(.78),.12,m(.93),.5);P.line([[m(.6),0],[m(.6),1]]);});P.box(blue,0,.86,1,1);P.line([[0,.86],[1,.86]]);});
  const bl=M(0x7fb0da);
  for(const s of[1,-1]){
    add(wing([{x:.4,y:-.05,le:-.55,te:1.35,th:.26},{x:1.4,y:-.1,le:.2,te:1.5,th:.17},{x:2.45,y:-.16,le:.95,te:1.68,th:.09},{x:2.55,y:-.16,le:1.15,te:1.62,th:.03}],s),wl);
    add(wing([{x:.3,y:0,le:-2.0,te:-1.45,th:.1},{x:1.0,y:-.03,le:-1.6,te:-1.25,th:.05}],s),bl);
    // intake pods
    add(hull([{z:-.35,w:.27,t:.28,b:.26},{z:.1,w:.31,t:.33,b:.3},{z:.9,w:.29,t:.3,b:.28},{z:1.6,w:.16,t:.18,b:.16}]),liv(wh,P=>{P.box(blue,0,0,1,.16);P.line([[0,.16],[1,.16]]);P.panel(.3,.3,.45,.6);P.panel(.55,.3,.7,.6);}),s*.68,.3,0);
    add(new THREE.CircleGeometry(.23,24),M(0x10151f,{roughness:1}),s*.68,.31,-.36,{ry:Math.PI,line:false});}
  add(wing([{x:0,y:0,le:-.05,te:1.0,th:.14},{x:.7,y:0,le:.6,te:1.2,th:.09},{x:1.1,y:0,le:.95,te:1.38,th:.04}],1),liv(wh,P=>{P.both(m=>P.box(blue,m(.5),0,m(.64),1));P.box(blue,0,.75,1,1);P.line([[0,.75],[1,.75]]);}),0,.45,.7,{rz:Math.PI/2});
  engine(0,.06,1.95,.47,1.05,metal(0x5b6578),1);
  k.spikeZ=-4;return k;}

function interceptor(){const k=kit(),{add,engine,rib}=k;const nv='#31527f',yel='#e8b13a',wh='#e9ecf2';
  add(hull([{z:-3.1,w:.04,t:.04,b:.04,y:-.04},{z:-2.7,w:.24,t:.13,b:.12,y:-.03},{z:-1.8,w:.52,t:.3,b:.22},{z:-.6,w:.82,t:.46,b:.32},{z:.6,w:1.0,t:.48,b:.36},{z:1.5,w:.95,t:.4,b:.34},{z:1.9,w:.8,t:.3,b:.28}].map(s=>({e:2.9,...s}))),
    liv(wh,P=>{P.both(m=>{P.poly(nv,[m(.18),0],[m(.29),0],[m(.29),.55],[m(.33),.75],[m(.33),1],[m(.18),1]);P.panel(m(.36),.6,m(.44),.8,nv);P.box(yel,m(.31),.3,m(.34),.34);P.box(yel,m(.31),.37,m(.34),.41);P.panel(m(.35),.12,m(.44),.24);P.line([[m(.29),0],[m(.29),.55],[m(.33),.75],[m(.33),1]]);});P.box(nv,0,0,1,.07);P.box(nv,.46,.62,.54,1);P.line([[0,.55],[1,.55]]);}));
  add(hull([{z:-2.1,w:.05,t:.03,b:.03,y:.2},{z:-1.75,w:.24,t:.18,b:.05,y:.2},{z:-1.0,w:.4,t:.34,b:.08,y:.3},{z:-.4,w:.36,t:.3,b:.08,y:.38},{z:.1,w:.12,t:.12,b:.05,y:.44}].map(s=>({e:1.8,...s}))),glassMat(0x1a3050));
  const fr=M(0x31527f);rib(-1.35,.35,.29,.25,fr);rib(-.65,.4,.35,.34,fr);
  const wl=liv(wh,P=>{P.both(m=>{P.box(nv,m(.5),0,m(.62),1);P.poly(nv,[m(.86),0],[m(1),0],[m(1),1],[m(.9),1]);P.panel(m(.67),.12,m(.82),.42);P.panel(m(.67),.5,m(.82),.78);P.box(yel,m(.7),.2,m(.76),.32);P.box(yel,m(.7),.56,m(.75),.66);P.line([[m(.62),0],[m(.62),1]]);});P.line([[0,.46],[1,.46]]);});
  const dark=metal(0x424b5c),gun=M(0xe9ecf2),y=M(0xe8b13a);
  for(const s of[1,-1]){
    add(wing([{x:.55,y:0,le:-1.2,te:1.75,th:.36},{x:1.5,y:-.1,le:.05,te:1.7,th:.24},{x:2.55,y:-.24,le:1.0,te:1.75,th:.13}],s),wl);
    // cannon pod
    add(hull([{z:.1,w:.13,t:.13,b:.13},{z:.4,w:.24,t:.21,b:.21},{z:1.3,w:.25,t:.22,b:.22},{z:1.8,w:.14,t:.14,b:.14}].map(o=>({e:3,...o}))),gun,s*2.62,-.24,0);
    add(lathe([[0,-1.35],[.1,-1.35],[.11,-1.0],[.075,-.98],[.075,-.3],[.12,-.28],[.12,.2]],18),dark,s*2.62,-.24,0);
    add(new THREE.BoxGeometry(.08,.05,.5),y,s*2.62,-.0,.85,{line:false});
    // engine nacelle, intake and canted fin
    add(hull([{z:-.35,w:.3,t:.26,b:.22},{z:.2,w:.37,t:.34,b:.26},{z:1.3,w:.37,t:.36,b:.3}].map(o=>({e:2.8,...o}))),liv(wh,P=>{P.box(nv,0,0,1,.15);P.panel(.36,.3,.64,.62);P.box(nv,.4,.7,.6,1);}),s*.72,.36,0);
    add(new RoundedBoxGeometry(.46,.34,.06,2,.03),M(0x10151f,{roughness:1}),s*.72,.38,-.37,{line:false});
    for(let i=0;i<3;i++)add(new THREE.BoxGeometry(.42,.025,.05),dark,s*.72,.29+i*.09,-.4,{line:false});
    engine(s*.72,.38,1.6,.33,.95,gun,.72);
    add(wing([{x:0,y:0,le:0,te:1.0,th:.13},{x:.6,y:0,le:.5,te:1.2,th:.09},{x:1.15,y:0,le:.95,te:1.4,th:.04}],1),liv(nv,P=>{P.both(m=>P.box(wh,m(.62),.1,m(.88),.62));P.box(yel,0,.72,1,.78);}),s*.95,.55,.75,{rz:Math.PI/2-s*.35});}
  k.spikeZ=-4.3;return k;}

function hauler(){const k=kit(),{add,engine}=k;const cream='#e6dfd0',gr='#8d97a8',or='#e39a34';
  const cr=liv(cream,P=>{P.both(m=>{P.box(gr,m(0),0,m(.17),1);P.panel(m(.2),.42,m(.29),.66);P.panel(m(.2),.7,m(.29),.93);P.panel(m(.34),.4,m(.45),.55);P.box(or,m(.31),.44,m(.33),.52);P.box(or,m(.31),.2,m(.33),.25);P.box(or,m(.22),.36,m(.25),.39);P.line([[m(.17),0],[m(.17),1]]);});P.line([[0,.38],[1,.38]],undefined,6);P.line([[0,.68],[1,.68]],undefined,6);});
  add(hull([{z:-2.3,w:.45,t:.2,b:.35,y:-.15},{z:-2.1,w:.72,t:.42,b:.55,y:-.1},{z:-1.6,w:.95,t:.68,b:.7,y:-.05},{z:-.8,w:1.05,t:.85,b:.75},{z:.6,w:1.05,t:.72,b:.75},{z:1.7,w:.98,t:.62,b:.7},{z:2.1,w:.85,t:.5,b:.6}].map(s=>({e:3.4,...s}))),cr);
  // wraparound visor
  add(hull([{z:-2.2,w:.4,t:.2,b:.12,y:.08},{z:-1.98,w:.66,t:.42,b:.16,y:.12},{z:-1.5,w:.8,t:.62,b:.16,y:.16},{z:-1.0,w:.72,t:.7,b:.14,y:.22}].map(s=>({e:2.8,...s}))),glassMat(0x173a63));
  const grey=metal(0x8791a3,{metalness:.4}),dark=metal(0x454d5c),yl=M(0xdba233,{roughness:.55}),yd=M(0xc08722,{roughness:.6});
  add(new RoundedBoxGeometry(1.7,.16,.3,3,.06),grey,0,.86,-1.0);
  // cargo crate: ribs, corner caps, latches
  const cg=new THREE.Group(),cs=1+.09*L.cargo;cg.scale.set(cs,1+.1*L.cargo,1+.06*L.cargo);cg.position.set(0,.72,.95);k.g.add(cg);const box={to:cg};
  add(new RoundedBoxGeometry(2.1,1.4,2.1,5,.24),yl,0,.7,0,box);
  for(const z of[-.7,0,.7])add(new RoundedBoxGeometry(2.2,1.5,.2,3,.08),yd,0,.7,z,box);
  add(new RoundedBoxGeometry(2.18,.12,2.18,2,.05),yd,0,.7,0,box);
  for(const s of[1,-1]){for(const y of[.86,1.98])for(const z of[.02,1.88])add(new RoundedBoxGeometry(.34,.34,.34,3,.1),yd,s*.92,y-.72,z-.95,box);
    add(new RoundedBoxGeometry(.3,.2,.08,2,.03),dark,s*.45,.72,-1.08,box);
    // stub wing with engine and blue running light
    const wm=liv(cream,P=>{P.both(m=>{P.box(gr,m(.5),0,m(.6),1);P.panel(m(.66),.2,m(.86),.75);P.box(or,m(.7),.8,m(.8),.9);});});
    add(wing([{x:.85,y:.12,le:-.35,te:1.35,th:.4},{x:1.7,y:.05,le:0,te:1.35,th:.32},{x:2.35,y:-.02,le:.35,te:1.3,th:.2}],s),wm);
    add(new RoundedBoxGeometry(.2,.3,1.1,3,.08),grey,s*2.38,-.02,.8);
    add(new RoundedBoxGeometry(.07,.09,.5,2,.03),hot(.5),s*2.5,0,.72,{line:false});
    // side pod and vents
    add(hull([{z:-1.1,w:.16,t:.2,b:.2},{z:-.8,w:.3,t:.34,b:.34},{z:.3,w:.3,t:.34,b:.34},{z:.7,w:.18,t:.2,b:.2}].map(o=>({e:3,...o}))),cr,s*1.12,-.22,0);
    for(let i=0;i<4;i++)add(new THREE.BoxGeometry(.05,.05,.5),dark,s*1.42,-.42+i*.13,-.3,{line:false});
    engine(s*1.55,-.22,1.35,.29,.95,grey,.55);engine(s*.5,.02,2.15,.36,.8,grey,.65);
    // landing skids
    for(const z of[-1.0,1.0]){add(new THREE.CylinderGeometry(.07,.09,.42,12),dark,s*.68,-.88,z,{rz:s*.18});add(new RoundedBoxGeometry(.32,.1,.66,3,.04),dark,s*.73,-1.1,z);}}
  add(new THREE.CylinderGeometry(.02,.03,.6,8),dark,-.55,1.05,-.75,{line:false});add(new THREE.SphereGeometry(.05,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(4,.8,.5)}),-.55,1.36,-.75,{line:false});
  k.spikeZ=-4;return k;}

function breaker(){const k=kit(),{add,engine}=k;const gm='#7b838f',dk='#565d69',yel='#e2b53c';
  add(hull([{z:-1.1,w:.86,t:.86,b:.86},{z:-.7,w:1.0,t:1.0,b:.98},{z:.5,w:1.0,t:.95,b:.92},{z:1.5,w:.92,t:.8,b:.8},{z:2.1,w:.62,t:.52,b:.55}].map(s=>({e:2.7,...s}))),
    liv(gm,P=>{P.both(m=>{P.panel(m(.2),.12,m(.32),.42,dk);P.panel(m(.2),.5,m(.32),.8);P.panel(m(.35),.55,m(.46),.85,dk);});P.line([[0,.46],[1,.46]],undefined,7);P.line([[0,.1],[1,.1]],undefined,7);P.g.fillStyle='rgba(30,34,44,.7)';for(let i=0;i<40;i++)for(const v of[.05,.49,.86]){P.g.beginPath();P.g.arc(i/40*1024,(1-v)*1024,6,0,7);P.g.fill();}},{metalness:.45,roughness:.42,envMapIntensity:.8}));
  const steel=metal(0xb4bac6,{roughness:.28}),dark=metal(0x3b414d),plate=metal(0x7b838f,{metalness:.5}),hz=hazard();
  // collar and helical drill
  add(lathe([[.7,-.35],[1.06,-.33],[1.12,-.2],[1.12,.05],[1.02,.12]],44),dark,0,0,-1.0);
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2;add(new THREE.SphereGeometry(.055,8,6),steel,Math.cos(a)*1.12,Math.sin(a)*1.12,-1.07,{line:false});}
  k.drill(1,0,0,-1.25);
  // cockpit set back behind the drill
  add(hull([{z:-.75,w:.3,t:.12,b:.1,y:.86},{z:-.35,w:.44,t:.36,b:.2,y:.86},{z:.3,w:.46,t:.42,b:.2,y:.86},{z:1.1,w:.34,t:.24,b:.2,y:.8}].map(s=>({e:3,...s}))),plate);
  add(hull([{z:-.72,w:.24,t:.14,b:.04,y:.92},{z:-.38,w:.4,t:.4,b:.05,y:.92},{z:.12,w:.41,t:.43,b:.05,y:.92}].map(s=>({e:2.6,...s}))),glassMat(0x2467a0),0,0,-.04);
  k.rib(-.38,.41,.39,.9,plate,.04);k.rib(.02,.43,.43,.9,plate,.04);
  const wm=liv(gm,P=>{P.both(q=>{P.box(dk,q(.5),0,q(.6),1);P.poly(yel,[q(.68),.12],[q(.76),.12],[q(.76),.9],[q(.68),.9]);P.poly(yel,[q(.81),.12],[q(.89),.12],[q(.89),.9],[q(.81),.9]);});},{metalness:.4,envMapIntensity:.8});
  for(const s of[1,-1]){
    engine(s*1.5,.72,1.05,.62,1.7,plate,1,{front:true});
    add(new RoundedBoxGeometry(.75,.34,.9,3,.1),dark,s*.98,.52,1.0,{rz:s*.35});
    add(new RoundedBoxGeometry(.5,.12,.6,3,.05),hz,s*1.5,1.34,1.0);
    add(wing([{x:.8,y:-.3,le:-.1,te:1.5,th:.3},{x:1.7,y:-.42,le:.5,te:1.6,th:.2},{x:2.35,y:-.5,le:1.0,te:1.65,th:.1}],s),wm);
    add(new RoundedBoxGeometry(.16,.7,.95,3,.07),hz,s*1.0,.08,-.32);
    // lower guard blade
    add(wing([{x:.45,y:-.8,le:-1.6,te:.6,th:.24},{x:.95,y:-.98,le:-1.15,te:.45,th:.12}],s),plate);
    for(let i=0;i<3;i++)add(new THREE.BoxGeometry(.06,.08,.55),dark,s*1.02,-.12-i*.13,.75,{line:false});}
  k.spikeZ=-4.4;return k;}

// ---------- parts that grow with upgrades ----------
// where each ship carries them: belly pod, cabin windows, guns, armour, missiles, warp ring, extra thrusters
const MOUNT={
  scout:{pod:[0,-.5,.45,.62],cab:[.5,.02,-1.55,.21,.13],gun:[.4,-.3,-1.7],arm:[1.0,.1,.55],mis:[1.25,-.33,.55,.32],ring:[0,.05,1.42,.68],jet:[1.05,-.12,1.45]},
  interceptor:{pod:[0,-.42,.4,.8],cab:[.6,.06,-1.75,.2,.12],gun:[.5,-.2,-1.9],arm:[1.45,.12,.55],mis:[1.25,-.4,.6,.34],ring:[0,.05,1.72,.98],jet:[1.35,-.08,1.75]},
  hauler:{pod:null,cab:[1.03,.28,-1.2,.27,.15],gun:[.55,-.62,-2.0],arm:[1.55,.36,.5],mis:[1.95,-.35,.45,.24],ring:[0,0,2.0,1.1],jet:[1.0,-.45,2.05]},
  voyager:{pod:[0,-.62,.3,.9],cab:[.78,-.02,-1.2,.24,.12],gun:[.45,-.45,-2.1],arm:[1.3,.02,.9],mis:[1.2,-.35,.9,.3],ring:[0,.1,1.95,1.12],jet:[1.05,-.28,1.7]},
  sentinel:{pod:[0,-.45,.5,.75],cab:[.62,.1,-1.2,.2,.11],gun:[.45,-.3,-2.0],arm:[1.35,.08,.75],mis:[1.0,-.36,.8,.3],ring:[0,.1,1.75,1.0],jet:[1.05,-.1,1.6]},
  helios:{pod:[0,-.42,1.0,.55],cab:[.4,.02,.4,.2,.1],gun:[.3,-.25,-1.6],arm:[.7,.05,1.0],mis:[.75,-.25,1.0,.24],ring:[0,0,1.75,.62],jet:[.62,-.2,1.9]},
  crab:{pod:[0,-.75,.6,1.1],cab:[.8,.62,-.4,.24,.12],gun:[.9,-.55,-1.0],arm:[1.45,.42,.3],mis:[1.35,-.62,.6,.3],ring:[0,0,1.75,1.1],jet:[.3,-.3,1.9]},
  xeno:{pod:[0,-.72,.4,.9],cab:[1.0,.16,-.7,.24,.12],gun:[.55,-.5,-1.5],arm:[1.35,.3,.4],mis:[1.3,-.45,.5,.3],ring:[0,0,1.75,.85],jet:[.6,-.3,1.8]},
  breaker:{pod:[0,-1.0,.75,1.0],cab:[1.0,.42,-.75,.24,.13],gun:[.62,-.95,-1.3],arm:[1.45,-.12,1.0],mis:[1.55,-.66,1.0,.32],ring:[0,0,1.9,.86],jet:[.45,-.28,2.05]}};
function grow(type,k){const m=MOUNT[type],{add}=k,dark=metal(0x3b4352),grey=metal(0x8791a3,{metalness:.4}),yl=once('crateA',()=>M(0xdba233,{roughness:.55})),yd=once('crateB',()=>M(0xc08722,{roughness:.6})),wh=once('white',()=>M(0xe9ecf2)),red=once('red',()=>M(0xd8483a));
  const [hx,hy,hz]=m.arm;
  if(L.cargo&&m.pod){const [x,y,z,w0]=m.pod,w=w0*(1+.13*L.cargo),h=.32+.085*L.cargo,l=.9+.27*L.cargo,Y=y-h/2; // luggage pod under the belly
    add(new RoundedBoxGeometry(w,h,l,4,.09),yl,x,Y,z);for(let i=0;i<=L.cargo;i++)add(new RoundedBoxGeometry(w*1.06,h*1.08,.1,2,.03),yd,x,Y,z-l*.4+l*.8*i/L.cargo,{line:false});
    for(const s of[1,-1])add(new RoundedBoxGeometry(.12,.1,.06,2,.02),dark,s*w*.25,Y,z+l/2+.02,{line:false});}
  for(const s of[1,-1]){
    if(L.seats){const [x,y,z,st,r]=m.cab,n=L.seats,len=st*n; // passenger cabin: one lit window for every seat
      add(new RoundedBoxGeometry(.2,r*3.1,len+.2,3,.08),wh,s*(x+.02),y,z+len/2-st/2);
      for(let i=0;i<n;i++){add(new THREE.CylinderGeometry(r*.98,r*.98,.05,20),dark,s*(x+.115),y,z+i*st,{rz:Math.PI/2,s:[1,1,st/r*.42],line:false});add(new THREE.CylinderGeometry(r*.72,r*.72,.07,20),lamp,s*(x+.12),y,z+i*st,{rz:Math.PI/2,s:[1,1,st/r*.42],line:false});}}
    if(L.cannon){const [x,y,z]=m.gun,q=.62+.13*L.cannon;for(let i=0;i<(L.cannon>3?2:1);i++)add(lathe([[0,-1.1],[.1,-1.1],[.11,-.85],[.075,-.83],[.075,-.2],[.13,-.18],[.15,.25],[.08,.5],[0,.5]],18),dark,s*(x+i*.26*q),y-i*.06,z,{s:q});}
    for(let i=0;i<L.hull;i++)add(new RoundedBoxGeometry(.24,.09+.012*L.hull,.62+.05*L.hull,2,.035),i%2?grey:wh,s*(hx+(i-(L.hull-1)/2)*.25),hy-.045*i,hz+.1*i); // armour plates
    for(let i=0;i<Math.ceil((L.rack+(s>0?0:-1))/2);i++){const [x,y,z,d]=m.mis,X=s*(x+i*d);add(lathe([[0,-.62],[.05,-.52],[.09,-.38],[.09,.36],[.06,.42],[0,.42]],14),wh,X,y,z+i*.12);add(lathe([[0,-.64],[.055,-.52],[.092,-.38],[.092,-.28],[0,-.28]],14),red,X,y,z+i*.12,{line:false});add(new THREE.BoxGeometry(.04,.16,.3),dark,X,y+.14,z+i*.12,{line:false});}
    if(L.engine>2){const [x,y,z]=m.jet,r=.1+.03*L.engine;k.engine(s*x,y,z,r/(1+.085*L.engine),.55,grey,.3);}}
  if(L.core){const [x,y,z,r]=m.ring;add(new THREE.TorusGeometry(r,.035+.012*L.core,10,48),dark,x,y,z);add(new THREE.TorusGeometry(r+.03,.012+.008*L.core,8,48),violet,x,y,z+.05,{line:false});}}
// five more ships live in their own file and borrow the tools above
const more=()=>fleet({THREE,RoundedBoxGeometry,kit,hull,wing,lathe,liv,lit,M,raw,metal,glassMat,hot,hazard,once,tn,L:()=>L});
const lamp=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,1.15,.55)}),violet=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.8,3.2)});

// ---------- exhaust ----------
export const jetUniforms={time:{value:0},power:{value:1}};
const jetMat=new THREE.ShaderMaterial({uniforms:jetUniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:`varying vec2 vUv;varying float vF;uniform float time,power;void main(){vUv=uv;vec3 p=position;float w=1.+.12*sin(time*38.+p.z*9.);p.xy*=mix(1.,w,uv.y);p.z*=power*(1.+.06*sin(time*51.));vec4 mv=modelViewMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*normal);vF=abs(dot(n,normalize(-mv.xyz)));gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 vUv;varying float vF;uniform float time;void main(){float l=clamp(1.-vUv.y,0.,1.),vf=clamp(vF,0.,1.); // antialiased edges can push these outside 0..1, and pow() of that is NaN
   float dia=.75+.25*sin(vUv.y*26.-time*30.);float a=pow(l,1.7)*pow(vf,1.4)*dia;vec3 c=mix(vec3(.12,.35,1.6),vec3(1.4,2.2,3.4),pow(l,4.)*vf);gl_FragColor=vec4(c*a,a);}`});

const greenJet=jetMat.clone();greenJet.uniforms=jetUniforms;greenJet.fragmentShader=jetMat.fragmentShader.replace('vec3(.12,.35,1.6)','vec3(.1,1.3,.3)').replace('vec3(1.4,2.2,3.4)','vec3(1.5,3.2,1.6)');
// Join everything that shares a look: a ship goes from about a hundred draw calls to about ten.
function weld(group,skip){const by=new Map(),lines=[],parts=[];
  for(const c of [...group.children])if(c.isGroup&&c!==group.userData.drill){c.updateMatrix();for(const m of [...c.children]){m.updateMatrix();m.matrix.premultiply(c.matrix).decompose(m.position,m.quaternion,m.scale);group.add(m);}group.remove(c);} // open up scaled sub-groups
  for(const m of [...group.children]){if(!m.isMesh||skip.has(m))continue;m.updateMatrix();const q=m.material,k=[q.type,q.color.getHex(),q.type==='MeshBasicMaterial'?q.color.toArray().map(v=>v.toFixed(2)).join('/'):0,q.roughness,q.metalness,q.map&&q.map.uuid,q.envMapIntensity,q.opacity,q.side].join();
    const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix);for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);
    if(!by.has(k))by.set(k,{q,l:[]});by.get(k).l.push(g);if(m.children.length)lines.push(g);
    if(m.children.length)parts.push({geometry:m.geometry,material:q,matrix:m.matrix.clone()});group.remove(m);}
  for(const{q,l}of by.values()){const m=new THREE.Mesh(mergeGeometries(l),q);m.castShadow=m.receiveShadow=!q.isMeshBasicMaterial;group.add(m);}
  if(lines.length){const o=new THREE.Mesh(mergeGeometries(lines),ink);group.add(o);}return parts;}
// light copy for rivals: shares all geometry
export function cloneShip(type,paint){const src=buildShip(type,null,paint),g=new THREE.Group();for(const c of src.children){if(c===src.userData.spike)continue;const twin=m=>{const o=new THREE.Mesh(m.geometry,m.material);o.castShadow=m.castShadow;o.receiveShadow=m.receiveShadow;return o;};if(c.isMesh)g.add(twin(c)).children.at(-1).position.copy(c.position);else{const d=new THREE.Group();d.position.copy(c.position);for(const m of c.children)d.add(twin(m));g.add(d);}}g.scale.copy(src.scale);g.userData.nozzles=src.userData.nozzles;return g;}

const cache={};
// levels: upgrade levels of this ship; the model is rebuilt only when they change
export function buildShip(type,levels,paint='classic'){
  const lv={...NONE,...levels},key=type+(levels?'+':'')+paint,sig=JSON.stringify(lv),old=cache[key];if(old&&old.sig===sig)return old.g;
  if(old)old.g.traverse(o=>o.geometry&&o.geometry.dispose());
  L=lv;TY=type;PT=PAINTS[paint]?paint:'classic';const k=({scout,interceptor,hauler,breaker}[type]||more()[type])();grow(type,k);L=NONE;PT='classic';const g=k.g;
  const drill=g.userData.drill;g.userData.parts=weld(g,new Set());if(drill)weld(drill,new Set());
  // one jet per nozzle: cone, wide at the throat
  for(const [x,y,z,,r] of k.nozzles){const L=r*6,geo=new THREE.CylinderGeometry(.02,r*.66,L,24,14,true);geo.translate(0,L/2,0);geo.rotateX(Math.PI/2);const j=new THREE.Mesh(geo,type==='xeno'?greenJet:jetMat);j.position.set(x,y,z-.1);j.userData.fx=true;g.add(j);}
  const spike=new THREE.Mesh(new THREE.ConeGeometry(.85,3.2,24,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.3,.5),transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  spike.rotation.x=-Math.PI/2;spike.position.z=k.spikeZ;spike.visible=false;spike.userData.fx=true;g.add(spike);
  g.userData.spike=spike;g.userData.nozzles=k.nozzles;g.scale.setScalar({scout:1,interceptor:.95,hauler:.85,breaker:.85,voyager:.9,sentinel:.92,helios:.86,crab:.88,xeno:.9}[type]);
  cache[key]={g,sig};return g;}
