// Ship models. Hulls and wings are lofted from cross-sections, with painted liveries and an ink outline
// so they sit close to the concept sheets in assets/ship_*.png.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {PAINTS,tone} from './paint.js';
import {hullSkin} from './surface.js';
import {pieces,shadeOf} from './models.js';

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

// ---------- models from Blender ----------
// The picture of baked shade goes over the paint. '|m' metal, '|g' glass, '|k' black; names without a colour are lights.
const glowing={hot:()=>hot(1),hot2:()=>hot(.3),lamp:()=>lamp,red:()=>once('nR',()=>new THREE.MeshBasicMaterial({color:new THREE.Color(3.4,.6,.5)})),blue:()=>once('nB',()=>new THREE.MeshBasicMaterial({color:new THREE.Color(.4,1.3,4.6)})),vein:()=>once('nV',()=>new THREE.MeshBasicMaterial({color:new THREE.Color(.35,1.9,.6)})),eye:()=>once('nE',()=>new THREE.MeshBasicMaterial({color:new THREE.Color(.6,3,.95)})),green:()=>once('nG',()=>new THREE.MeshBasicMaterial({color:new THREE.Color(.6,3,1)}))};
function skin(type,key,side){if(key==='nav')key=side<0?'red':'green';if(glowing[key])return once('g'+key,glowing[key]);
  return once('b'+PT+type+key,()=>{const [c,k]=key.split('|');if(k==='g')return glassMat(c);if(k==='s')return raw(c,{side:THREE.DoubleSide,transparent:true,opacity:.76,metalness:.55,roughness:.35,emissive:tn(c),emissiveIntensity:.22,map:shadeOf(type)});const map=shadeOf(type),m=k==='m'?raw(c,{metalness:.75,roughness:.34,envMapIntensity:.9,map}):k==='n'?M(c,{metalness:.45,roughness:.42,envMapIntensity:.8,map}):k==='k'?raw(c,{roughness:1,map}):M(c,{map});m.color.multiplyScalar(1.18);return m;});}
// a part named engine:x,y,z grows with the engine around that point, a cargo part grows with the hold
const pivots={};
function modelled(type,spikeZ,engines){const k=kit(),big=1+.085*L.engine;
  for(const p of pieces(type)){const [part,q]=p.part.split(':'),at=q||(part==='engine'&&engines[0].slice(0,3).join());
    if(at){const v=pivots[at]??=at.split(',').map(Number),x=v[0]*(p.side||1);k.add(p.geo,skin(type,p.mat,p.side),x*(1-big),v[1]*(1-big),v[2]*(1-big),{s:big,line:p.line});continue;}
    if(part==='cargo'&&L.cargo){const sx=1+.09*L.cargo,sy=1+.1*L.cargo,sz=1+.06*L.cargo;k.add(p.geo,skin(type,p.mat,p.side),0,.72*(1-sy),.95*(1-sz),{s:[sx,sy,sz],line:p.line});continue;}
    k.add(p.geo,skin(type,p.mat,p.side),0,0,0,{s:1,line:p.line});}
  // engines: x, y, z, radius, length, power; both sides when x is not 0
  for(const [x,y,z,r,l,w]of engines)for(const s of x?[1,-1]:[1])k.nozzles.push([s*x,y,z+l*.55*big,w,r*big]);
  k.spikeZ=spikeZ;return k;}
const SHIPS={
  scout:()=>modelled('scout',-4,[[0,.06,1.95,.47,1.05,1]]),
  interceptor:()=>modelled('interceptor',-4.3,[[.72,.38,1.62,.33,.98,.72]]),
  hauler:()=>modelled('hauler',-4,[[1.55,-.22,1.35,.29,.95,.55],[.5,.02,2.15,.36,.8,.65]]),
  breaker(){const k=modelled('breaker',-4.4,[[1.5,.72,1.05,.62,1.7,1]]);k.drill(1,0,0,-1.25);return k;},
  voyager:()=>modelled('voyager',-4.3,[[.48,.12,2.05,.5,1.25,.95]]),
  sentinel:()=>modelled('sentinel',-4.4,[[.62,.14,1.78,.38,1.08,.85]]),
  helios:()=>modelled('helios',-4.2,[[0,.02,2.15,.24,.7,.6],[.5,0,1.75,.17,.8,.45]]),
  crab(){const k=modelled('crab',-4,[[.75,.05,1.85,.42,1,.85]]);k.drill(.52,0,-.12,-1.55);return k;},
  xeno:()=>modelled('xeno',-4,[[1.35,-.08,1.75,.2,.6,.4],[0,.08,2,.4,.8,1]]),
};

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
const lamp=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,1.15,.55)}),violet=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.8,3.2)});

// ---------- exhaust ----------
export const jetUniforms={time:{value:0},power:{value:1}};
const jetMat=new THREE.ShaderMaterial({uniforms:jetUniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:`varying vec2 vUv;varying float vF;uniform float time,power;void main(){vUv=uv;vec3 p=position;float w=1.+.12*sin(time*38.+p.z*9.);p.xy*=mix(1.,w,uv.y);p.z*=power*(1.+.06*sin(time*51.));vec4 mv=modelViewMatrix*vec4(p,1.);vec3 n=normalize(normalMatrix*normal);vF=abs(dot(n,normalize(-mv.xyz)));gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying vec2 vUv;varying float vF;uniform float time;void main(){float l=clamp(1.-vUv.y,0.,1.),vf=clamp(vF,0.,1.); // antialiased edges can push these outside 0..1, and pow() of that is NaN
   float dia=.75+.25*sin(vUv.y*26.-time*30.);float a=pow(l,1.7)*pow(vf,1.4)*dia;vec3 c=mix(vec3(.12,.35,1.6),vec3(1.4,2.2,3.4),pow(l,4.)*vf);gl_FragColor=vec4(c*a,a);}`});

const greenJet=jetMat.clone();greenJet.uniforms=jetUniforms;greenJet.fragmentShader=jetMat.fragmentShader.replace('vec3(.12,.35,1.6)','vec3(.1,1.3,.3)').replace('vec3(1.4,2.2,3.4)','vec3(1.5,3.2,1.6)');
// flames of other colours, sold in the shop: [edge, core]
export const FLAMES={blue:{name:'Blue',sw:'#5fa8ff'},violet:{name:'Violet',sw:'#a86bff',jet:['.7,.15,1.7','2.4,1.5,3.6'],glow:0xc79bff},green:{name:'Green',sw:'#4fe08a',jet:['.1,1.3,.3','1.5,3.2,1.6'],glow:0x8fffb0},gold:{name:'Gold',sw:'#ffc23a',jet:['1.7,.7,.06','3.5,2.7,1.2'],glow:0xffd27a},ice:{name:'Ice',sw:'#d8f6ff',jet:['.5,1.1,1.5','2.8,3.3,3.5'],glow:0xe6fbff},rose:{name:'Rose',sw:'#ff6fa8',jet:['1.7,.16,.6','3.5,1.7,2.5'],glow:0xff9fc6},plasma:{name:'Plasma',pass:true,sw:'#5affe0',jet:['1.3,.1,1.6','.6,3.4,3'],glow:0x9affee}};
const jets={};for(const k in FLAMES)if(FLAMES[k].jet){const [a,b]=FLAMES[k].jet,m=jets[k]=jetMat.clone();m.uniforms=jetUniforms;m.fragmentShader=jetMat.fragmentShader.replace('vec3(.12,.35,1.6)',`vec3(${a})`).replace('vec3(1.4,2.2,3.4)',`vec3(${b})`);}
export function setFlame(g,type,flame){for(const o of g.children)if(o.userData.jet)o.material=jets[flame]||(type==='xeno'?greenJet:jetMat);return g;}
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
export function cloneShip(type,paint,flame){const src=buildShip(type,null,paint),g=new THREE.Group();for(const c of src.children){if(c===src.userData.spike)continue;const twin=m=>{const o=new THREE.Mesh(m.geometry,m.material);o.castShadow=m.castShadow;o.receiveShadow=m.receiveShadow;o.userData.jet=m.userData.jet;return o;};if(c.isMesh)g.add(twin(c)).children.at(-1).position.copy(c.position);else{const d=new THREE.Group();d.position.copy(c.position);for(const m of c.children)d.add(twin(m));g.add(d);}}g.scale.copy(src.scale);g.userData.nozzles=src.userData.nozzles;return setFlame(g,type,flame);}

const cache={};
// levels: upgrade levels of this ship; the model is rebuilt only when they change
export function buildShip(type,levels,paint='classic'){
  const lv={...NONE,...levels},key=type+(levels?'+':'')+paint,sig=JSON.stringify(lv),old=cache[key];if(old&&old.sig===sig)return old.g;
  if(old)old.g.traverse(o=>o.geometry&&o.geometry.dispose());
  L=lv;TY=type;PT=PAINTS[paint]?paint:'classic';const k=SHIPS[type]();grow(type,k);L=NONE;PT='classic';const g=k.g;
  const drill=g.userData.drill;g.userData.parts=weld(g,new Set());if(drill)weld(drill,new Set());
  // one jet per nozzle: cone, wide at the throat
  for(const [x,y,z,,r] of k.nozzles){const L=r*6,geo=new THREE.CylinderGeometry(.02,r*.66,L,24,14,true);geo.translate(0,L/2,0);geo.rotateX(Math.PI/2);const j=new THREE.Mesh(geo,type==='xeno'?greenJet:jetMat);j.position.set(x,y,z-.1);j.userData.fx=j.userData.jet=true;g.add(j);}
  const spike=new THREE.Mesh(new THREE.ConeGeometry(.85,3.2,24,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.3,.5),transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  spike.rotation.x=-Math.PI/2;spike.position.z=k.spikeZ;spike.visible=false;spike.userData.fx=true;g.add(spike);
  g.userData.spike=spike;g.userData.nozzles=k.nozzles;g.scale.setScalar({scout:1,interceptor:.95,hauler:.85,breaker:.85,voyager:.9,sentinel:.92,helios:.86,crab:.88,xeno:.9}[type]);
  cache[key]={g,sig};return g;}
