// What stands around the landing pad on each planet. Every place is built once, when first visited, and merged into three meshes.
// put(kind, geometry, colour, x, y, z, {rx, ry, rz, s}): kind 'a' plain, 'g' glass, 'l' light. y 0 is the ground, .5 the top of the pad.
import * as THREE from 'three';
import {place} from './surface.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;},rand=(a,b)=>a+rnd()*(b-a),pick=l=>l[(rnd()*l.length)|0],PI=Math.PI,flat=-PI/2;
// sky: tint over the painted clouds; haze: air, horizon and fog; mote: what floats in the air [colour, size, x, y, z speed]; ground: extra glow of the ground picture
export const LOOK={
  dune:{sky:0xffd2a0,haze:0xe8b98a,light:1.7,mote:[0xffe2b0,.5,14,-.4,2]},
  glacia:{sky:0xd4ecff,haze:0xcfe4f2,light:1.5,mote:[0xffffff,.8,3,-7,1]},
  aqua:{sky:0xffffff,haze:0xcfdcec,light:1.7,mote:[0xffffff,.35,2,-.5,1]},
  amber:{sky:0xffe2a4,haze:0xf0d08a,light:1.7,mote:[0xffe9a8,.4,5,.6,2]},
  magma:{sky:0x8a3a2a,haze:0x7a2f1c,light:1.15,glow:.95,mote:[0xff7a2a,.8,2,7,0]},
  pelagia:{sky:0xe6fbff,haze:0xa9dcea,light:1.8,sea:1,mote:[0xffffff,.35,6,.4,2]},
  verdia:{sky:0xbfe8b8,haze:0x86b79a,light:1.35,glow:.12,mote:[0x9dffb0,.7,1,1.2,.6]},
  neonix:{sky:0x5a4a9a,haze:0x3a3470,light:2.2,glow:.85,drop:-70,mote:[0x7fdcff,.7,30,0,0]},
  crystara:{sky:0xd8a8ff,haze:0xa884c8,light:1.3,glow:.35,mote:[0xf0b8ff,.6,1,2,0]}};
const Cy=(a,b,h,n=20,o=false)=>new THREE.CylinderGeometry(a,b,h,n,1,o),Co=(r,h,n=8)=>new THREE.ConeGeometry(r,h,n),Bo=(a,b,c)=>new THREE.BoxGeometry(a,b,c),Sp=(r,a=18,b=12)=>new THREE.SphereGeometry(r,a,b),Do=r=>new THREE.SphereGeometry(r,26,12,0,2*PI,0,PI/2),Ri=(a,b,n=48)=>new THREE.RingGeometry(a,b,n),To=(r,t,arc=2*PI)=>new THREE.TorusGeometry(r,t,7,40,arc),Ic=(r,d=1)=>new THREE.IcosahedronGeometry(r,d);
// uneven surface, so hills and rocks are not perfect cones
function rough(g,k,f=5){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,s=rand(0,99);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z)||1,q=1+k*Math.sin(Math.atan2(z,x)*f+s+y*2)*Math.cos(y*4+s*2);p.setXYZ(i,x*q,y*(1+k*.3*Math.sin(x*3+s)),z*q);}g.computeVertexNormals();return g;}
function site(build){const sets={a:[],g:[],l:[]},c=new THREE.Color();
  const put=(m,g,col,x=0,y=0,z=0,{rx=0,ry=0,rz=0,s=1,top=null}={})=>{g=g.index?g.toNonIndexed():g;for(const a of Object.keys(g.attributes))if(a!=='position'&&a!=='normal')g.deleteAttribute(a);
    // top: second colour for the upper part, such as snow on a hill
    const n=g.attributes.position.count,C=new Float32Array(n*3),p=g.attributes.position;let lo=1e9,hi=-1e9;if(top!=null)for(let i=0;i<n;i++){lo=Math.min(lo,p.getY(i));hi=Math.max(hi,p.getY(i));}
    const t=top!=null?new THREE.Color(top):null,b=new THREE.Color(col);if(m==='l')b.multiplyScalar(2);for(let i=0;i<n;i++){c.copy(b);if(t)c.lerp(t,THREE.MathUtils.smoothstep((p.getY(i)-lo)/(hi-lo||1),.3,.75));C.set([c.r,c.g,c.b],i*3);}
    g.setAttribute('color',new THREE.BufferAttribute(C,3));g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s)));sets[m].push(g);};
  build(put);const o=new THREE.Group();for(const k in sets)if(sets[k].length){const m=new THREE.Mesh(mergeGeometries(sets[k]),MAT[k]);m.castShadow=m.receiveShadow=k!=='l';o.add(m);}return o;}
const MAT={a:place(new THREE.MeshLambertMaterial({vertexColors:true})),g:new THREE.MeshPhongMaterial({vertexColors:true,shininess:110,specular:0x6a8a9c}),l:new THREE.MeshBasicMaterial({vertexColors:true})};
// ---------- shared pieces ----------
// pad with n sides: rim, floor and target rings
const pad=(p,n,rim,floor,mark,mid,lamp=0xffd890,lamps=12)=>{const ry=n<9?PI/n:0;p('a',Cy(10.4,11.2,1,n),rim,0,-.08,0,{ry});p('a',Cy(9.6,9.6,.12,n),floor,0,.42,0,{ry});p('a',Ri(6.2,6.7),mark,0,.52,0,{rx:flat});p('a',Ri(3.6,3.8),mid,0,.52,0,{rx:flat});p('a',Ri(1.6,1.95),mark,0,.52,0,{rx:flat});
  for(let i=0;i<4;i++)p('a',Bo(.35,.02,1.6),mark,Math.sin(i*PI/2)*8.2,.5,Math.cos(i*PI/2)*8.2,{ry:i*PI/2});for(let i=0;i<lamps;i++){const a=i/lamps*2*PI;p('l',Sp(.25,8,6),lamp,Math.cos(a)*9.9,.55,Math.sin(a)*9.9);}};
const ring=(n,r0,r1,f)=>{for(let i=0;i<n;i++){const a=i/n*2*PI+rand(-.1,.1),r=rand(r0,r1);f(Math.cos(a)*r,Math.sin(a)*r-60,i);}};
const around=(n,f,x0=17,x1=70,z0=-80,z1=22)=>{for(let i=0;i<n;i++){const s=i%2?1:-1;let x=s*rand(x0,x1),z=rand(z0,z1);if(rnd()<.3){x=rand(-x1,x1);z=rand(z0-30,-26);}f(x,z,i);}};
const dome=(p,x,z,r,wall,glass,trim)=>{p('g',Do(r),glass,x,.6,z);p('a',Cy(r*1.04,r*1.1,1.6,28),wall,x,.6,z);p('a',To(r*.72,.16),wall,x,.6+r*.7,z,{rx:flat});for(let i=0;i<4;i++)p('a',To(r*1.005,.13,PI),wall,x,.6,z,{ry:i*PI/4});p('a',Bo(1.8,2,1),trim,x,1.4,z+r*1.05);};
const mast=(p,x,z,h,wall,trim,lamp=0xffd890)=>{p('a',Cy(1.5,2.4,h,14),wall,x,h/2,z);p('a',Cy(3.4,2.4,2.6,18),trim,x,h,z);p('l',Cy(3.1,3.1,.9,18),lamp,x,h+1.7,z);p('a',Cy(.1,.16,5,8),0x46506a,x,h+4.6,z);p('l',Sp(.34,8,6),0xff6040,x,h+7.2,z);};
const lampRow=(p,c,post=0x46506a)=>{for(let i=0;i<7;i++)for(const s of[1,-1]){p('a',Cy(.09,.12,2.4,8),post,s*5,1.2,-16-i*8);p('l',Sp(.3,8,6),c,s*5,2.5,-16-i*8);}};
const crystal=(p,x,z,h,col,m='g')=>{const n=5+(rnd()*3|0);for(let i=0;i<n;i++){const a=i*2.4,q=i?rand(.35,.7):1,r=i?h*.16*Math.sqrt(i):0,H=h*q,w=h*.13*(.6+q*.5),t=i?.35:.05;const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,o={rx:Math.sin(a)*t,rz:-Math.cos(a)*t,ry:a};const c=Array.isArray(col)?col[i%col.length]:col,g=mergeGeometries([Cy(w,w*.8,H*.7,6).toNonIndexed().translate(0,H*.35,0),Co(w,H*.3,6).toNonIndexed().translate(0,H*.85,0)]);p(m,g,c,X,-.3,Z,o);}};
const SITES={
dune(p){pad(p,48,0xb8703c,0xf0dcbc,0xd8602a,0x8a4a28);
  ring(26,190,420,(x,z,i)=>p('a',rough(Sp(1,18,10),.05,3),0xcf9358,x,-6,z,{s:[rand(60,120),rand(14,34),rand(40,70)],ry:rand(0,3),top:0xf2cf98})); // dunes
  ring(9,150,300,(x,z)=>{const h=rand(26,60),r=rand(12,26),ry=rand(0,3);for(let i=0;i<4;i++)p('a',rough(Cy(r*(1-.07*i),r*(1.06-.07*i),h/4,12),.09,4),[0xb8643a,0xd08a52,0xa9552f,0xe0a468][i],x,h*(i+.5)/4,z,{ry});}); // striped mesas
  for(const [x,z,r]of[[-22,-18,6],[-33,-30,8],[25,-28,7],[37,-16,5],[-20,-46,5]]){p('a',Do(r),0xe8c896,x,.4,z,{s:[1,1.05,1]});p('a',Cy(r*1.02,r*1.08,1.4,26),0xc07a48,x,.5,z);p('a',Cy(r*.22,r*.3,1.4,12),0xc07a48,x,r*1.08,z);p('a',Bo(2,2.8,1.2),0x5a3420,x,1.5,z+r*.96);for(let i=0;i<5;i++){const a=PI*.2+i*PI*.15;p('l',Bo(.5,.7,.2),0xffc070,x+Math.cos(a)*r*.93,2.4,z+Math.sin(a)*r*.93,{ry:PI/2-a});}}
  for(const [x,z]of[[17,-44],[-46,-20],[48,-40]]){for(const s of[[1,1],[1,-1],[-1,1],[-1,-1]])p('a',Cy(.18,.25,16,6),0x7a4a2a,x+s[0]*1.8,8,z+s[1]*1.8);p('a',Cy(3,3,4.4,20),0xc8643a,x,17.5,z);p('a',Co(3.4,2,20),0x8a4a28,x,20.7,z);}
  around(8,(x,z)=>{p('a',Co(3,2.8,4),pick([0xd8602a,0xf2d9a8,0x4f8fa8]),x,1.4,z,{ry:rand(0,2)});p('a',Cy(.06,.06,4,5),0x7a4a2a,x,2,z);});
  around(16,(x,z)=>{const h=rand(2,4.5);p('a',new THREE.CapsuleGeometry(.4,h,4,10),0x6f9a58,x,h/2,z);for(const s of[1,-1]){p('a',new THREE.CapsuleGeometry(.24,h*.3,3,8),0x6f9a58,x+s*.9,h*.62,z);p('a',Cy(.2,.2,.9,8),0x6f9a58,x+s*.5,h*.45,z,{rz:PI/2});}},20,80);},
glacia(p){pad(p,6,0x8fa9bd,0x33465e,0x7fe3ff,0xffffff,0x8fe6ff);p('a',Cy(11.6,13.5,1.1,6),0xf4faff,0,-.35,0,{ry:PI/6});
  ring(30,190,430,(x,z,i)=>{const h=rand(40,120);p('a',rough(Co(1,1,9),.28,4),0x8fb4d0,x,h*.42-4,z,{s:[h*rand(.5,.9),h,h*rand(.5,.9)],ry:rand(0,6),top:0xffffff});});
  around(16,(x,z)=>crystal(p,x,z,rand(4,13),[0xa9e2f8,0xd6f3ff,0x86c8ea]),22,90);
  for(const [x,z,r]of[[-23,-18,5.5],[-34,-27,7],[25,-25,6.5],[36,-14,4.5],[14,-46,6]]){p('a',Do(r),0xf6fbff,x,0,z);for(let i=1;i<4;i++)p('a',To(r*Math.cos(i*.36)*1.005,.07),0xb9d4e6,x,r*Math.sin(i*.36),z,{rx:flat});p('a',Cy(1.7,1.7,3.4,16),0xe6f2fa,x,0,z+r+.6,{rx:PI/2});p('l',Cy(1.15,1.15,.1,16),0xffb860,x,.35,z+r+2.35,{rx:PI/2});p('a',Cy(.25,.25,2.4,8),0x5a6f88,x+r*.4,r,z);} // igloos
  mast(p,-13,-50,26,0xdfeaf4,0x2f6ea8,0x8fe6ff);mast(p,46,-46,18,0xdfeaf4,0x2f6ea8,0x8fe6ff);
  for(let i=0;i<5;i++){p('a',Cy(1.1,1.1,7,16),0xe07a3a,-20+i*1.0,1.2+(i%2)*2,-4-i*2.3,{rx:PI/2});}lampRow(p,0x9fe8ff);around(26,(x,z)=>p('a',Sp(1,12,8),0xffffff,x,-.2,z,{s:[rand(2,6),rand(.7,1.8),rand(2,5)]}),18,90);},
aqua(p){pad(p,48,0x46506a,0xf3f1ea,0xffc947,0x2f94a8);
  ring(28,200,430,(x,z,i)=>{const h=rand(26,80);p('a',rough(Co(1,1,12),.2,3),0x5f9150,x,h*.4-4,z,{s:[h*rand(1,1.7),h,h*rand(1,1.7)],ry:rand(0,6),top:h>60?0xf0f4f0:0xb4cc80});});
  for(const [x,z,r]of[[-24,-16,7],[-36,-30,9.5],[27,-30,8.5],[40,-14,5.5],[-22,-44,5]])dome(p,x,z,r,0xf3f1ea,0x3f86b8,0x2f94a8);
  for(const [x,z,h]of[[17,-40,24],[-11,-54,32],[48,-44,19],[-50,-14,16]])mast(p,x,z,h,0xf3f1ea,0x2f94a8);
  around(44,(x,z)=>{const h=rand(3,6);p('a',Cy(.22,.34,h*.5,7),0x7a5a3a,x,h*.25,z);p('a',Ic(h*.36,1),pick([0x4f8f48,0x6aa851,0x3f7a4a]),x,h*.72,z,{s:[1,1.2,1]});},19,95);
  for(const s of[1,-1]){p('a',Cy(1.9,1.9,6,20),0xf3f1ea,s*17,2.6,-5,{rz:PI/2});for(const k of[1.6,-1.6])p('a',Cy(2,2,.4,20),0x2f94a8,s*17+k,2.6,-5,{rz:PI/2});}lampRow(p,0xffd890);p('a',Bo(8,.14,64),0x46506a,0,.02,-42);},
amber(p){pad(p,4,0x5a4a34,0xd8c08a,0x2b2f38,0xc07a1a,0xffc060,8);for(const s of[1,-1])for(let i=0;i<8;i++)p('a',Bo(1,.03,.5),i%2?0x2b2f38:0xffc030,-3.5+i,.5,s*6.05);
  ring(22,170,400,(x,z)=>{const r=rand(30,60),h=rand(8,22);p('a',rough(Cy(r*.72,r,h,20,true),.08,4),0xc28c38,x,h/2-1,z,{top:0xffe29a});p('a',Cy(r*.7,r*.7,.4,20),0x9a6a28,x,h*.35,z);}); // craters
  const gantry=(x,z,h)=>{for(const s of[[1,1],[1,-1],[-1,1],[-1,-1]])p('a',Bo(.5,h,.5),0x5a4a3a,x+s[0]*3,h/2,z+s[1]*3);for(let i=1;i<5;i++)p('a',Bo(6.4,.3,6.4),i%2?0xc07a1a:0x5a4a3a,x,h*i/5,z,{s:[1,1,1]});p('a',Cy(.8,.8,h+6,12),0x8a94a4,x,h/2+2,z);p('a',Cy(2.6,2.2,3,16),0xe0a030,x,h+1,z);p('l',Sp(.5,8,6),0xff6040,x,h+6,z);};
  gantry(-24,-26,22);gantry(28,-34,28);gantry(-44,-46,18);
  for(const [x,z,r]of[[20,-14,3.6],[27,-15,3.6],[-19,-10,3],[-40,-16,5]]){p('a',Cy(r,r,7,24),0xe8d8b0,x,3.5,z);p('a',Do(r),0xc07a1a,x,7,z,{s:[1,.4,1]});for(const y of[2,5])p('a',To(r*1.02,.14),0x5a4a3a,x,y,z,{rx:flat});}
  p('a',Bo(3,.5,34),0x3a3f4a,12,5,-34,{rx:.16,ry:.5});for(let i=0;i<9;i++)p('g',Ic(rand(.5,1),0),0xffb428,12-Math.sin(.5)*(i*3.4-14),5.9+(i*3.4-14)*-.16,-34-(i*3.4-14)*Math.cos(.5)*1);
  around(14,(x,z)=>{for(let i=0;i<5;i++)p('g',Ic(rand(.7,2),0),pick([0xffb428,0xffd76a,0xd98a18]),x+rand(-2,2),rand(.2,1.2),z+rand(-2,2),{ry:rand(0,3)});},18,80);lampRow(p,0xffc060,0x5a4a3a);},
magma(p){pad(p,8,0x23252d,0x4a4e5a,0xff7a20,0xe8ecf2,0xff7a20,16);p('l',Cy(12.6,12.6,.2,8),0xff4a08,0,-.05,0,{ry:PI/8});p('a',Cy(13.4,14.4,.5,8),0x1c1d24,0,-.2,0,{ry:PI/8});
  ring(17,170,400,(x,z,i)=>{const h=rand(36,105),w=h*rand(.8,1.1);p('a',rough(Cy(w*.2,w,h,16,true),.12,5),0x24222a,x,h/2-3,z,{ry:rand(0,6),top:0x4a3a3a});p('l',Cy(w*.19,w*.19,.5,16),0xff5a10,x,h-6,z);for(let k=0;k<3;k++){const a=rand(.3,2.8);p('l',Bo(w*.045,h*1.12,.6),0xff5206,x+Math.cos(a)*w*.62,h/2-3,z+Math.sin(a)*w*.62,{ry:PI/2-a,rx:-Math.atan(w*.8/h)});}
    for(let k=0;k<4;k++)p('a',Ic(w*rand(.2,.34),1),0x4a3f44,x+k*w*.13,h+k*w*.24,z,{s:[1.2,.9,1]});}); // volcanoes with smoke
  around(20,(x,z)=>p('a',rough(Ic(rand(1,3.4),1),.2,3),0x2c2b33,x,.2,z,{ry:rand(0,3)}),19,90);
  for(const [x,z,r]of[[-23,-17,6],[-35,-32,8],[27,-29,7.5],[39,-15,5]]){p('a',Do(r),0x3a3d48,x,.3,z);for(let i=0;i<6;i++)p('a',Bo(.5,r*1.02,.5),0x8a93a2,x+Math.cos(i*PI/3)*r*.86,r*.42,z+Math.sin(i*PI/3)*r*.86,{ry:-i*PI/3,rz:.42});p('l',To(r*.86,.12),0xff8a2a,x,r*.52,z,{rx:flat});p('l',Bo(1.6,1.8,.3),0xffa040,x,1.2,z+r*.99);p('a',Cy(.7,1,r*.9,10),0x8a93a2,x+r*.3,r*1.1,z);}
  for(const [x,z,h]of[[15,-44,26],[-12,-56,34]]){p('a',Cy(1.2,3,h,8),0x33353f,x,h/2,z);for(let i=0;i<5;i++)p('l',To(2.6-i*.32,.14),0xff6a18,x,h*(i+.6)/5.6,z,{rx:flat});p('l',Sp(.9,12,8),0xffc070,x,h+.6,z);}lampRow(p,0xff8a2a,0x23252d);},
pelagia(p){for(const [x,z]of[[-7,-7],[7,-7],[-7,7],[7,7]])p('a',Cy(1.5,1.5,14,16),0xf2a33a,x,-6,z);pad(p,48,0xf4f7fa,0x2f6f8c,0xffffff,0xf2a33a,0xffe0a0,16);p('a',To(11.4,.5),0xf2a33a,0,-.1,0,{rx:flat});
  const palm=(x,y,z,h)=>{for(let i=0;i<5;i++)p('a',Cy(.24-.02*i,.28-.02*i,h/5+.1,7),0x9a7a50,x+i*i*.07,y+h*(i+.5)/5,z,{rz:-.05*i});for(let i=0;i<7;i++){const a=i*2*PI/7;p('a',Co(.55,3.2,4),i%2?0x4f9a48:0x3f8a4a,x+1.2+Math.cos(a)*1.5,y+h-.2,z+Math.sin(a)*1.5,{ry:-a,rz:-PI/2-.35,s:[.35,1,1]});}};
  const isle=(x,z,r,n)=>{p('a',Cy(r*1.9,r*1.9,.05,30),0x35c9c4,x,.03,z);p('a',Cy(r*1.45,r*1.45,.06,30),0x7fe6d4,x,.05,z);p('a',Sp(1,22,10),0xf2deb0,x,-.2,z,{s:[r*1.15,r*.14,r*1.1]});p('a',rough(Sp(1,18,10),.12,3),0x5fa050,x,.1,z,{s:[r*.85,r*.3,r*.8],top:0x8cc466});for(let i=0;i<n;i++){const a=rand(0,6.28),q=rand(.2,.85)*r;palm(x+Math.cos(a)*q,r*.12,z+Math.sin(a)*q,rand(3.5,6));}};
  isle(-34,-34,14,8);isle(40,-46,18,9);isle(28,-10,6,3);isle(-30,4,5,2);ring(16,150,380,(x,z)=>{const r=rand(16,44);isle(x,z,r,0);p('a',rough(Co(1,1,12),.2,3),0x4f8f58,x,r*.4,z,{s:[r*.6,r*rand(.7,1.3),r*.6],top:0x9ccf78});});
  p('a',Cy(1.6,2.6,20,18),0xf4f7fa,-37,12,-36);for(const y of[6,12,18])p('a',Cy(2.35-y*.045,2.45-y*.045,2.4,18),0xe05a48,-37,y+2,-36);p('l',Cy(1.5,1.5,2,16),0xffe8a0,-37,23,-36);p('a',Co(2.2,2,16),0xe05a48,-37,25,-36); // lighthouse
  for(const [x,z,r]of[[-19,-20,4.5],[19,-26,5.5],[2,-42,6.5]]){p('a',Cy(r*1.15,r*1.15,1.2,28),0xf4f7fa,x,.3,z);p('g',Do(r),0x58b8d8,x,.9,z);for(let i=0;i<4;i++)p('a',To(r*1.005,.12,PI),0xf4f7fa,x,.9,z,{ry:i*PI/4});p('a',To(r*1.2,.35),0xf2a33a,x,.1,z,{rx:flat});}
  p('a',Bo(3,.25,36),0xc89a62,0,.35,-28);p('a',Bo(24,.25,2.2),0xc89a62,0,.36,-21);
  around(7,(x,z)=>{const ry=rand(0,6);p('a',Bo(1.8,.9,5),0xf4f7fa,x,.3,z,{ry});p('a',Co(1.6,5,3),pick([0xf2a33a,0xffffff,0xe05a48]),x,3.4,z,{ry,s:[.25,1,1]});},17,70,-70,10);},
verdia(p){p('a',Cy(3,4.4,16,12),0x6a4a30,0,-7.8,0);p('a',Cy(10.6,10.2,1,36),0x7a5636,0,-.08,0);for(let i=0;i<16;i++)p('a',Bo(1.18,.08,2*Math.sqrt(Math.max(.1,95-((i-7.5)*1.22)**2))),i%2?0xa87c4e:0x96693f,(i-7.5)*1.22,.42,0);
  p('a',Ri(6.2,6.7),0xeaffd0,0,.52,0,{rx:flat});p('a',Ri(3.6,3.8),0x59e0c0,0,.52,0,{rx:flat});p('a',Ri(1.6,1.95),0xeaffd0,0,.52,0,{rx:flat});for(let i=0;i<14;i++){const a=i/14*2*PI;p('a',Cy(.1,.14,1.6,6),0x6a4a30,Math.cos(a)*10.2,1,Math.sin(a)*10.2);p('l',Sp(.3,8,6),i%2?0x59ffd8:0xc08bff,Math.cos(a)*10.2,1.9,Math.sin(a)*10.2);}
  const tree=(x,z,h)=>{const G=[0x3a7a3c,0x4f9a48,0x2f6a44,0x6aa84a];p('a',rough(Cy(h*.035,h*.075,h,9),.12,4),0x5f4530,x,h/2,z);for(let i=0;i<4;i++){const a=i*2*PI/4+x;p('a',Co(h*.05,h*.22,5),0x5f4530,x+Math.cos(a)*h*.07,h*.06,z+Math.sin(a)*h*.07,{rz:Math.cos(a)*.5,rx:-Math.sin(a)*.5});}for(let i=0;i<6;i++){const a=i*2.4,r=i?h*.17:0;p('a',Ic(1,1),G[i%4],x+Math.cos(a)*r,h*(.92+(i%3)*.08)-(i?h*.08:0),z+Math.sin(a)*r,{s:[h*.21,h*.12,h*.21],top:0x8fc860});}};
  around(17,(x,z)=>tree(x,z,rand(18,34)),30,110,-100,14);ring(46,130,330,(x,z)=>tree(x,z,rand(30,64)));
  const shroom=(x,z,h,c)=>{p('a',Cy(h*.07,h*.12,h,10),0xd8f0e8,x,h/2,z);p('l',new THREE.SphereGeometry(h*.42,20,8,0,2*PI,0,PI/2),c,x,h*.9,z,{s:[1,.6,1]});p('a',Cy(h*.41,h*.1,h*.1,18),0xbfe8ff,x,h*.87,z);};
  around(20,(x,z)=>shroom(x,z,rand(2,9),pick([0x2a8ad8,0x2a8ad8,0x8a4ae0,0x20b8a8])),17,66);
  for(const [x,z,h]of[[-22,-26,12],[24,-34,15],[-8,-52,18]]){p('a',Cy(1,1.6,h,10),0x5f4530,x,h/2,z);p('a',Cy(4.6,4.2,.6,20),0x96693f,x,h,z);p('a',Cy(3,3,3.4,14),0xd8b07a,x,h+2,z);p('a',Co(4.6,3.6,14),0x4f8a40,x,h+5.4,z);for(let i=0;i<5;i++)p('l',Bo(.7,1,.2),0xffd890,x+Math.cos(i*1.26+.9)*3,h+2.1,z+Math.sin(i*1.26+.9)*3,{ry:PI/2-(i*1.26+.9)});}
  around(60,(x,z)=>p('a',Co(.7,rand(1,2.6),5),pick([0x4f9a48,0x6fb851,0x2f7a50]),x,.6,z,{rx:rand(-.3,.3)}),14,70);},
neonix(p){const G=-70;p('a',Bo(21,-G,21),0x262a3c,0,G/2-.6,0);pad(p,48,0x3a3f58,0x1c2032,0x36e0ff,0xff4fb0,0x36e0ff,20);for(const s of[1,-1]){p('l',Bo(.2,.2,21),0xff4fb0,s*10.6,-.7,0);p('l',Bo(21,.2,.2),0x36e0ff,0,-.7,s*10.6);}
  const C=[0x36e0ff,0xff4fb0,0x9a6bff,0xffc860],tower=(x,z,w,h)=>{const c=pick(C),H=h-G,ry=pick([0,0,PI/4]);const body=pick([0x232740,0x2c2f4a,0x1d2236]);const kind=rnd();
    if(kind<.25)p('a',Cy(w*.5,w*.56,H,18),body,x,G+H/2,z);else p('a',Bo(w,H,w),body,x,G+H/2,z,{ry});
    const co=Math.cos(ry),si=Math.sin(ry),R=w*(kind<.25?.53:.505);for(let y=G+8;y<h-3;y+=rand(4,8)){if(kind<.25){if(rnd()<.5)p('l',Cy(R,R,.35,18,true),rnd()<.75?0x5a4a28:c,x,y,z);continue;}for(let f=0;f<4;f++)if(rnd()<.6){const a=ry+f*PI/2;p('l',Bo(w*rand(.3,.8),.5,.1),rnd()<.7?pick([0x6a5a34,0x3f6a86,0x6a4a70]):c,x+Math.sin(a)*R,y,z+Math.cos(a)*R,{ry:a});}}
    if(kind>.25)for(let f=0;f<2;f++){const a=ry+PI/4+f*PI;p('l',Bo(.35,H,.35),c,x+Math.sin(a)*w*.7,G+H/2,z+Math.cos(a)*w*.7);}
    if(rnd()<.3){p('g',Do(w*.42),0x3fc8f0,x,h,z);}else if(rnd()<.5){p('a',Cy(.2,.4,h*.2+9,6),0x8a90a8,x,h+5,z);p('l',Sp(.5,8,6),0xff4040,x,h+h*.1+9.5,z);}else p('a',Bo(w*.5,3,w*.5),0x3a3f58,x,h+1.5,z,{ry});};
  for(const [x,z,w,h]of[[-27,-24,12,8],[-40,-44,15,26],[27,-34,13,16],[42,-20,12,-6],[6,-62,16,34],[-18,-72,13,14],[-34,6,12,-14],[34,8,12,-18]])tower(x,z,w,h);ring(64,85,330,(x,z)=>tower(x,z,rand(12,26),rand(-40,60)));
  for(let i=0;i<3;i++)p('l',To(26+i*16,.18),C[i],0,-26-i*9,-20,{rx:flat});p('a',Bo(5,.5,16),0x3a3f58,-15,-1,-15,{ry:.75});},
crystara(p){pad(p,6,0x4a3560,0xcdb4e0,0x59f0ff,0xff7ad8,0xff9ae8);p('g',Cy(11.8,12.6,.6,6),0x59d8f0,0,-.25,0,{ry:PI/6});
  ring(20,170,400,(x,z)=>{const r=rand(26,52),h=rand(16,50);p('a',rough(Cy(r*.8,r,h,9),.12,3),0x5a4272,x,h/2-2,z,{top:0x9a78b0});if(rnd()<.8)crystal(p,x,z,h*1.7,[0x59d8f0,0xa8f4ff,0xe878e0]);});
  around(24,(x,z,i)=>crystal(p,x,z,rand(4,17),i%3?[0x4fd0ea,0x9cf0ff,0x6f9cf0]:[0xf07ad0,0xffb4ea,0xc86af0]),21,90);
  around(20,(x,z)=>p('a',rough(Cy(1,1.15,1,7),.14,3),0x6a5082,x,.2,z,{s:[rand(2,6),rand(.8,3),rand(2,5)],top:0x9a78b0}),18,90);
  for(const [x,z,r]of[[-23,-19,5.5],[26,-27,7],[-34,-36,7.5],[12,-48,6]]){p('g',Sp(r,8,6),0xb48af0,x,r*.35,z,{s:[1,1.1,1]});p('a',Cy(r*1.05,r*1.15,1.4,8),0xe8dcf4,x,.4,z);p('l',To(r*1.0,.12),0xff8ae0,x,r*.5,z,{rx:flat});p('a',Bo(1.7,2.2,1),0x4a3560,x,1.3,z+r*1.05);}lampRow(p,0xff9ae8,0x4a3560);},
};

// ---------- the battle over Aqua (js/siege.js) ----------
// what a ship can bump into: [x, z, radius, height]
export const SOLID={
  battle:[[-150,-60,5,40],[165,20,5,46],[60,-190,5,52],[-90,170,5,38],[-215,90,5,44],[150,175,5,40]],
  citadel:[[0,0,15,60],[24,24,5.5,29],[-24,24,5.5,29],[24,-24,5.5,29],[-24,-24,5.5,29]],
  fort:[[0,0,25,46]]};
// domes seen from the air: the same shape with thin, simple ribs
const farDome=(p,x,z,r,wall,glass)=>{p('g',Do(r),glass,x,.6,z);p('a',Cy(r*1.04,r*1.1,1.6,20),wall,x,.6,z);p('a',new THREE.TorusGeometry(r*.72,.18,4,20),wall,x,.6+r*.7,z,{rx:flat});for(let i=0;i<3;i++)p('a',new THREE.TorusGeometry(r*1.005,.15,4,12,PI),wall,x,.6,z,{ry:i*PI/3});};
const tree=(p,x,z)=>{const h=rand(3.5,8);p('a',Cy(.25,.4,h*.5,5),0x7a5a3a,x,h*.25,z);p('a',Ic(h*.38,1),pick([0x4f8f48,0x6aa851,0x3f7a4a]),x,h*.72,z,{s:[1,1.2,1]});};
Object.assign(SITES,{
battle(p){
  for(const [r0,r1,n,h0,h1]of[[430,640,40,50,130],[345,420,22,18,46]])for(let i=0;i<n;i++){const a=(i+rand(-.3,.3))/n*2*PI,r=rand(r0,r1),h=rand(h0,h1);p('a',rough(Co(1,1,14),.2,3),0x5f9150,Math.cos(a)*r,h*.4-4,Math.sin(a)*r,{s:[h*rand(1.1,1.8),h,h*rand(1.1,1.8)],ry:rand(0,6),top:h>75?0xf0f4f0:0xb4cc80});}
  for(let i=0;i<16;i++){const a=i*2.4,r=rand(215,320),h=rand(6,15);p('a',rough(Sp(1,16,9),.1,3),0x6a9a55,Math.cos(a)*r,-2,Math.sin(a)*r,{s:[rand(20,42),h,rand(18,34)],ry:rand(0,3),top:0xa8c878});}
  for(const [x,z,a,b]of[[-120,-150,40,26],[190,-90,34,46],[90,120,26,20],[-190,20,22,34],[-40,250,50,24]]){p('a',new THREE.CircleGeometry(1,40),0xd8c890,x,.35,z,{rx:flat,s:[a*1.12,b*1.12,1]});p('g',new THREE.CircleGeometry(1,40),0x2f86a8,x,.75,z,{rx:flat,s:[a,b,1]});}
  for(let i=0;i<4;i++){const a=i*PI/2;p('a',Bo(9,.5,290),0x59637c,Math.sin(a)*185,.2,Math.cos(a)*185,{ry:a});for(let j=0;j<9;j++)for(const s of[1,-1]){const r=52+j*30,x=Math.sin(a)*r+Math.cos(a)*6.4*s,z=Math.cos(a)*r-Math.sin(a)*6.4*s;p('a',Cy(.12,.16,3.4,4),0x46506a,x,1.7,z);p('l',Ic(.5,0),0xffd890,x,3.6,z);}}
  p('a',Ri(58,64,72),0x59637c,0,.55,0,{rx:flat});
  for(const [cx,cz]of[[95,-95],[-105,85],[-120,-45],[120,75],[35,175],[-50,-170]])for(let i=0;i<4;i++){const a=i*1.57+cx,q=i?rand(13,19):0;farDome(p,cx+Math.cos(a)*q,cz+Math.sin(a)*q,i?rand(3.4,5):rand(6.5,8.5),0xf3f1ea,0x3f86b8);}
  for(const [x,z,,h]of SOLID.battle)mast(p,x,z,h-9,0xf3f1ea,0x2f94a8);
  for(let i=0;i<150;i++){const a=rand(0,2*PI),r=rand(72,335),x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<9||Math.abs(z)<9||rnd()<.12)continue;tree(p,x,z);if(rnd()<.6)tree(p,x+rand(4,8),z+rand(-6,6));}},
// the big building of the colony
citadel(p){const W=0xf3f1ea,D=0x3a4663,B=0x2f94a8,L=0xaef0ff,Y=0xffd890;
  p('a',Cy(35,39,3,8),D,0,1.5,0,{ry:PI/8});p('a',Cy(32,34,1.4,8),W,0,3.6,0,{ry:PI/8});p('a',Ri(26,28,8),B,0,4.4,0,{rx:flat,rz:PI/8});
  p('a',Cy(9.5,15,32,24),W,0,20,0);for(let i=0;i<8;i++){const a=i*PI/4;p('a',Bo(1.5,33,3.2),D,Math.cos(a)*12.2,20,Math.sin(a)*12.2,{ry:-a+PI/2,rx:0});for(let j=0;j<5;j++){const q=a+PI/8,r=14.4-j*1.12;p('l',Bo(2.6,1.5,.4),j%2?L:Y,Math.cos(q)*r,9+j*5.6,Math.sin(q)*r,{ry:-q+PI/2});}}
  p('a',Cy(16,10,5,32),B,0,38,0);p('a',Cy(16.6,16.6,1.6,32),W,0,41,0);p('l',To(16.7,.35),L,0,41,0,{rx:flat});p('g',Do(13),0x3f86b8,0,41.8,0);for(let i=0;i<4;i++)p('a',To(13.05,.24,PI),W,0,41.8,0,{ry:i*PI/4});
  p('a',Cy(.5,1.7,14,10),W,0,60,0);p('l',Sp(1.1,12,8),0xff6a4a,0,67.6,0);p('a',To(4,.3),B,0,59,0,{rx:flat});
  for(const [x,z]of[[24,24],[-24,24],[24,-24],[-24,-24]]){p('a',Cy(3.4,4.8,20,16),W,x,13,z);p('a',Cy(5,3.4,3,18),B,x,24,z);p('l',Cy(4.6,4.6,.8,18),L,x,25.9,z);p('g',Do(4.2),0x3f86b8,x,26.2,z);p('a',Bo(2.6,2,19),D,x*.62,18,z*.62,{ry:Math.atan2(x,z)});}
  for(let i=0;i<4;i++){const a=i*PI/2;p('a',Bo(8,6,5),D,Math.sin(a)*33,5,Math.cos(a)*33,{ry:a});p('l',Bo(5,3.6,.4),Y,Math.sin(a)*35.7,4.6,Math.cos(a)*35.7,{ry:a});}},
// the same place after the pirates took it
fort(p){const W=0x3b3644,D=0x211e29,R=0xff4a26,M=0x7a3528;
  p('a',Cy(37,44,7,6),D,0,3.5,0);p('l',To(37.4,.4),R,0,7,0,{rx:flat});p('a',Cy(25,31,13,6),W,0,13.5,0,{ry:PI/6});p('a',Cy(16,23,13,6),D,0,26,0);
  for(let i=0;i<6;i++){const a=i*PI/3,c=Math.cos(a),s=Math.sin(a);p('a',rough(Co(3.4,30,5),.1,3),W,c*37,15,s*37,{rz:c*.3,rx:-s*.3,top:M});p('a',Bo(2.4,14,3.6),M,c*11,37,s*11,{ry:-a});for(let j=0;j<3;j++)p('l',Bo(.5,6-j,5-j),R,c*(28.4-j*4),13+j*9,s*(28.4-j*4),{ry:-a});
    const b=a+PI/6;p('a',Bo(6,5,8),W,Math.cos(b)*31,9,Math.sin(b)*31,{ry:-b+PI/2});p('l',Bo(3.6,1,8.3),0xffa04a,Math.cos(b)*31,10,Math.sin(b)*31,{ry:-b+PI/2});}
  p('l',Cy(6.4,6.4,13,20),0xff5a2a,0,38,0);p('a',Cy(14,17,3,6),D,0,45,0);p('a',Co(13,17,6),W,0,55,0);p('a',Cy(.3,.8,14,6),M,0,68,0);p('l',Sp(1.1,10,8),R,0,75,0);},
// a post that feeds the shield of the fort
generator(p){p('a',Cy(6,7.4,2.4,8),0x211e29,0,1.2,0);for(let i=0;i<3;i++){const a=i*2.094;p('a',Bo(1.4,13,2.2),0x3b3644,Math.cos(a)*4.6,7.6,Math.sin(a)*4.6,{ry:-a,rz:Math.cos(a)*.16,rx:-Math.sin(a)*.16});}p('l',Ic(2.9,2),0xff5a2a,0,13.4,0);p('a',To(4.4,.45),0x7a3528,0,13.4,0,{rx:flat});p('a',To(3.4,.3),0x7a3528,0,13.4,0);p('l',Cy(5.2,5.2,.4,8),0xff8a4a,0,2.5,0);}});
// turrets: foot and head are apart, because the head turns. Barrels point to -z.
const arms=(p,w,d,l,big)=>{p('a',Sp(1.5,14,10),d,0,0,0);p('a',Bo(3,2,3.6),w,0,.5,.5);if(big){for(const s of[1,-1]){p('a',Bo(1.9,2.4,4.4),w,s*2.2,1,-.3);for(let i=0;i<4;i++)p('l',Cy(.36,.36,.2,10),l,s*2.2+(i%2?.45:-.45),1+(i>1?.55:-.55),-2.6,{rx:PI/2});}}
  else for(const s of[1,-1]){p('a',Cy(.32,.42,5,10),d,s*.95,.5,-3,{rx:PI/2});p('a',Cy(.52,.52,.8,10),w,s*.95,.5,-5.2,{rx:PI/2});}p('l',Bo(1.6,.35,.3),l,0,1.2,-1.4);};
Object.assign(SITES,{
  padFoot(p){p('a',Cy(4.6,5.2,.9,8),0x3a4663,0,.45,0);p('l',Ri(3.4,3.9,32),0x59f0c8,0,.98,0,{rx:flat});p('l',Bo(.5,.1,2.4),0x59f0c8,0,1,0);p('l',Bo(2.4,.1,.5),0x59f0c8,0,1,0);},
  foot(p){p('a',Cy(3.1,3.9,2.2,8),0x3a4663,0,1.8,0);p('a',Cy(1.7,2.3,2,14),0xf3f1ea,0,3.7,0);p('l',To(2.9,.16),0x7fe8ff,0,2.9,0,{rx:flat});},
  gunHead(p){arms(p,0xf3f1ea,0x2f94a8,0x7fe8ff,false);},rocketHead(p){arms(p,0xf3f1ea,0x2f94a8,0xffc25a,true);},
  foeFoot(p){p('a',Cy(3.4,4.6,3,6),0x211e29,0,1.5,0);p('a',Cy(1.8,2.6,2.4,6),0x3b3644,0,4,0);p('l',To(3,.18),0xff4a26,0,3.1,0,{rx:flat});},
  foeHead(p){arms(p,0x4a4250,0x7a3528,0xff4a26,false);}});
const cache={};
export function getSite(k){if(!cache[k]){seed=9176+k.length*331+k.charCodeAt(0)*97;cache[k]=site(SITES[k]);cache[k].visible=false;}return cache[k];}

// another copy of a place, for things that stand in several spots; the shape itself is shared
export function copySite(k){const o=new THREE.Group();for(const m of getSite(k).children){const c=new THREE.Mesh(m.geometry,m.material);c.castShadow=m.castShadow;c.receiveShadow=m.receiveShadow;o.add(c);}return o;}
