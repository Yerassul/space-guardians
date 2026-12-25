// What stands around the landing pad on each planet. Every place is built once, when first visited, and merged into three meshes.
// put(kind, geometry, colour, x, y, z, {rx, ry, rz, s}): kind 'a' plain, 'g' glass, 'l' light. y 0 is the ground, .5 the top of the pad.
import * as THREE from 'three';
import {place} from './surface.js';
import {hasModel,pieces,shadeOf} from './models.js';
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
// far: from here on things throw no shadow
function site(build,far=110){const sets={a:[],g:[],l:[]},own={},c=new THREE.Color();
  const put=(m,g,col,x=0,y=0,z=0,{rx=0,ry=0,rz=0,s=1,top=null}={})=>{g=g.index?g.toNonIndexed():g;for(const a of Object.keys(g.attributes))if(a!=='position'&&a!=='normal')g.deleteAttribute(a);
    // top: second colour for the upper part, such as snow on a hill
    const n=g.attributes.position.count,C=new Float32Array(n*3),p=g.attributes.position;let lo=1e9,hi=-1e9;if(top!=null)for(let i=0;i<n;i++){lo=Math.min(lo,p.getY(i));hi=Math.max(hi,p.getY(i));}
    const t=top!=null?new THREE.Color(top):null,b=new THREE.Color(col);if(m==='l')b.multiplyScalar(2);for(let i=0;i<n;i++){c.copy(b);if(t)c.lerp(t,THREE.MathUtils.smoothstep((p.getY(i)-lo)/(hi-lo||1),.3,.75));C.set([c.r,c.g,c.b],i*3);}
    g.setAttribute('color',new THREE.BufferAttribute(C,3));g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s)));sets[m].push(g);};
  // put.k: a copy of a small thing from a Blender model; its picture of baked shade comes with it. c: a tint
  put.k=(file,name,x=0,y=0,z=0,{rx=0,ry=0,rz=0,s=1,c:tint=1}={})=>{const M=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s));
    for(const q of pieces(file)){if(q.part!==name)continue;const [m,g]=coloured(q,tint);g.applyMatrix4(M);if(m==='a')(own[Math.hypot(x,z+(far<200?20:0))>far?file+' far':file]??=[]).push(g);else{g.deleteAttribute('uv');sets[m].push(g.toNonIndexed());}}};
  build(put);const o=new THREE.Group();for(const k in own){const m=shaded(k.split(' ')[0],own[k]);if(k.endsWith(' far'))m.castShadow=m.receiveShadow=false;o.add(m);}for(const k in sets)if(sets[k].length){const m=new THREE.Mesh(mergeGeometries(sets[k]),MAT[k]);m.castShadow=m.receiveShadow=k!=='l';o.add(m);}return o;}
const MAT={a:place(new THREE.MeshLambertMaterial({vertexColors:true})),g:new THREE.MeshPhongMaterial({vertexColors:true,shininess:110,specular:0x6a8a9c}),l:new THREE.MeshBasicMaterial({vertexColors:true})};
// a building made in Blender: the same three materials, with its picture of baked shade over the colours
const coloured=(p,tint=1)=>{const [hex,f]=p.mat.split('|'),m=f==='g'||f==='l'?f:'a',g=p.geo.clone(),n=g.attributes.position.count,C=new Float32Array(n*3),c=new THREE.Color(hex).multiplyScalar(m==='l'?2:m==='a'?1.2*tint:1);for(let i=0;i<n;i++)C.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(C,3));return[m,g];};
const shadedMat={},shaded=(k,list)=>{const q=new THREE.Mesh(mergeGeometries(list),shadedMat[k]??=place(new THREE.MeshLambertMaterial({vertexColors:true,map:shadeOf(k)})));q.castShadow=q.receiveShadow=true;return q;};
function modelSite(k){const sets={a:[],g:[],l:[]},o=new THREE.Group();for(const p of pieces(k)){const [m,g]=coloured(p);sets[m].push(g);}
  for(const m in sets)if(sets[m].length){const q=m==='a'?shaded(k,sets.a):new THREE.Mesh(mergeGeometries(sets[m]),MAT[m]);q.castShadow=q.receiveShadow=m!=='l';o.add(q);}return o;}
// ---------- shared pieces ----------
const ring=(n,r0,r1,f)=>{for(let i=0;i<n;i++){const a=i/n*2*PI+rand(-.1,.1),r=rand(r0,r1);f(Math.cos(a)*r,Math.sin(a)*r-60,i);}};
const around=(n,f,x0=17,x1=70,z0=-80,z1=22)=>{for(let i=0;i<n;i++){const s=i%2?1:-1;let x=s*rand(x0,x1),z=rand(z0,z1);if(rnd()<.3){x=rand(-x1,x1);z=rand(z0-30,-26);}f(x,z,i);}};
// the road away from the pad, with its lamps
const way=(k,n=4)=>{for(let i=0;i<n;i++)k('road',0,-12-i*16,{ry:PI});for(let i=0;i<6;i++)for(const s of[1,-1])k('lamp',s*5.4,-15-i*9);};
const SITES={
dune(p){const k=(n,x,z,o)=>p.k('dune',n,x,0,z,o);k('pad',0,0);way(k);
  ring(24,175,420,(x,z,i)=>{const s=rand(7,13);k(i%2?'duneA':'duneB',x,z,{s:[s,s*rand(.55,.9),s],ry:rand(-.7,.7),c:rand(.92,1.06)});}); // dunes
  ring(11,150,300,(x,z,i)=>k(i%2?'mesaA':'mesaB',x,z,{s:rand(2.8,5),ry:rand(0,6),c:rand(.92,1.05)}));
  k('arch',-62,-96,{s:3,ry:.5});k('arch',70,-120,{s:4,ry:-.4});k('mesaA',-84,-58,{s:2.2});k('mesaB',98,-70,{s:2.4,ry:2});
  k('house',-22,-18,{ry:.5});k('homes',-34,-33,{ry:.3});k('house',25,-28,{s:1.2,ry:-.4});k('homes',38,-14,{ry:-.6,s:.95});k('house',-19,-47,{s:.9});
  k('tower',17,-46,{ry:.3});k('tower',-47,-20,{s:1.05});k('tower',48,-42,{s:.9,ry:1});k('crates',15,-6,{ry:-.4});k('crates',-15,6,{ry:2.4,s:.9});k('bones',30,6,{ry:2.2});
  around(9,(x,z)=>k('tent',x,z,{ry:rand(0,6),s:rand(.9,1.2)}));around(18,(x,z,i)=>k(i%3?'cactusA':'cactusB',x,z,{ry:rand(0,6),s:rand(.8,1.4)}),20,80);around(12,(x,z)=>k('stone',x,z,{ry:rand(0,6),s:rand(.8,2.4)}),18,90);},
glacia(p){const k=(n,x,z,o)=>p.k('glacia',n,x,0,z,o);k('pad',0,0);way(k);
  ring(28,190,430,(x,z,i)=>k(i%2?'peakA':'peakB',x,z,{s:[rand(4,7),rand(3,6),rand(4,7)],ry:rand(0,6),c:rand(.94,1.04)}));
  ring(9,120,190,(x,z)=>k('shelf',x,z,{s:rand(1.6,2.8),ry:rand(0,6)}));
  around(16,(x,z,i)=>k(i%2?'iceA':'iceB',x,z,{s:rand(.7,1.7),ry:rand(0,6)}),24,90);
  k('igloo',-23,-17,{ry:.5,s:1.15});k('igloo',-35,-29,{ry:.4,s:1.4});k('igloo',37,-13,{ry:-.7});k('igloo',13,-47,{ry:-.1,s:1.2});k('station',27,-30,{ry:-.35,s:1.15});
  k('mast',-13,-52,{s:1.2});k('mast',47,-48,{s:.9});k('pipes',-19,-4,{ry:.5});k('crates',16,-5,{ry:-.4});k('crates',19,10,{ry:1.2,s:.9});
  around(26,(x,z)=>k('drift',x,z,{s:[rand(.4,.9),rand(.3,.8),rand(.4,.8)],ry:rand(0,6)}),20,90);around(20,(x,z)=>k('pine',x,z,{s:rand(.9,1.8),ry:rand(0,6)}),22,95);around(10,(x,z)=>k('stone',x,z,{s:rand(.8,2),ry:rand(0,6)}),18,80);},
aqua(p){const k=(n,x,z,o)=>p.k('aqua',n,x,0,z,o);k('pad',0,0);way(k,4);
  ring(30,200,430,(x,z,i)=>k(['hillA','peak','hillB'][i%3],x,z,{s:[rand(4,7),rand(3,5.4),rand(4,7)],ry:rand(0,6),c:rand(.93,1.05)}));ring(9,120,180,(x,z)=>k('mound',x,z,{s:rand(1.8,3),ry:rand(0,6)}));
  for(const [x,z,s,r,n]of[[-24,-16,1.1,.5,'dome'],[-37,-31,1.5,.4,'dome'],[28,-30,1.35,-.35,'dome'],[40,-13,1.2,-.7,'hut'],[-21,-45,1.2,.1,'hut'],[-30,2,.9,.9,'hut']])k(n,x,z,{s,ry:r});
  k('mast',17,-42,{s:1.05});k('mast',-11,-56,{s:1.35});k('mast',50,-46,{s:.85});k('mast',-52,-14,{s:.7});k('lake',-46,-66,{s:1.7});k('lake',62,-24,{s:1.2,ry:2});
  k('tank',-17,-5,{ry:.2});k('tank',17.5,-7,{ry:-.3});k('crates',15,6,{ry:-.6});around(46,(x,z,i)=>k(i%3?'treeA':'treeB',x,z,{s:rand(.8,1.4),ry:rand(0,6),c:rand(.85,1.1)}),19,95);around(24,(x,z,i)=>k(i%3?'bush':'stone',x,z,{s:rand(.7,1.4),ry:rand(0,6)}),16,70);},
amber(p){const k=(n,x,z,o)=>p.k('amber',n,x,0,z,o);k('pad',0,0);way(k);for(const s of[1,-1])p.k('amber','stripe',0,.52,s*6.05);
  ring(22,170,400,(x,z,i)=>k(i%2?'craterA':'craterB',x,z,{s:[rand(3,6),rand(2.4,5),rand(3,6)],ry:rand(0,6),c:rand(.92,1.05)}));ring(12,240,430,(x,z)=>k('hill',x,z,{s:rand(5,8),ry:rand(0,6)}));k('craterA',62,-78,{s:1.8});k('craterB',-72,-70,{s:2.2});
  k('gantry',-25,-27);k('gantry',30,-38,{s:1.25});k('gantry',-46,-50,{s:.85});k('silo',21,-15,{ry:-.6});k('silo',29,-17,{ry:-.6});k('silo',-41,-15,{s:1.3,ry:.8});k('silo',-20,-10,{s:.8,ry:.8});
  k('belt',14,-52,{ry:.5});k('house',42,-6,{ry:-.8});k('house',-16,-48,{ry:.1});k('rover',-16,3,{ry:.7});k('rover',17,8,{ry:-2.3,s:.9});k('crates',15,-3,{ry:-.5});k('crates',36,-24,{ry:.4});
  around(18,(x,z,i)=>k(i%2?'gemA':'gemB',x,z,{s:rand(.7,1.4),ry:rand(0,6)}),18,85);around(16,(x,z)=>k('stone',x,z,{s:rand(.8,2.4),ry:rand(0,6)}),18,90);},
magma(p){const k=(n,x,z,o)=>p.k('magma',n,x,0,z,o);k('pad',0,0);k('moat',0,0);way(k);
  ring(16,170,400,(x,z,i)=>{const s=rand(4,8);k(i%2?'volcanoA':'volcanoB',x,z,{s:[s,s*rand(.8,1.1),s],ry:rand(0,6)});p.k('magma','smoke',x,s*(i%2?10:13)*.95,z,{s:s*.75,ry:rand(-.5,.5)});});ring(14,140,260,(x,z)=>k('ridge',x,z,{s:[rand(2.4,4),rand(2,4),rand(2.4,4)],ry:rand(0,6)}));
  k('volcanoA',-86,-104,{s:3});p.k('magma','smoke',-86,29,-104,{s:2.4});
  k('bunker',-24,-17,{ry:.5});k('bunker',-37,-34,{s:1.35,ry:.4});k('bunker',28,-29,{s:1.25,ry:-.4});k('bunker',41,-14,{s:.9,ry:-.7});k('pylon',15,-47,{s:1.1});k('pylon',-12,-60,{s:1.4});k('pylon',52,-46);
  k('pool',-20,8,{s:.8});k('pool',22,-52,{s:1.2,ry:2});k('pool',60,-22,{s:1.5,ry:1});k('pool',-58,-12,{s:1.3,ry:4});k('crates',16,-6,{ry:-.5});k('crates',-16,-4,{ry:2.2});
  around(14,(x,z)=>k('basalt',x,z,{s:rand(.8,1.9),ry:rand(0,6)}),24,90);around(20,(x,z)=>k('stone',x,z,{s:rand(.8,2.6),ry:rand(0,6)}),18,90);},
pelagia(p){const k=(n,x,z,o)=>p.k('pelagia',n,x,0,z,o),palms=(x,z,r,n)=>{for(let i=0;i<n;i++){const a=rand(0,6.28),q=rand(.35,.78)*r*.8;k2(x+Math.cos(a)*q,z+Math.sin(a)*q,r);}},k2=(x,z,r)=>p.k('pelagia','palm',x,r*.1,z,{ry:rand(0,6),s:rand(.8,1.3)});
  k('pad',0,0);k('float',0,0);for(let i=0;i<3;i++)k('pier',0,-12-i*16,{ry:PI});for(let i=0;i<5;i++)for(const s of[1,-1])p.k('pelagia','lamp',s*2.4,.2,-15-i*10);p.k('pelagia','pier',11,0,-24,{ry:PI/2,s:[.6,1,.7]});p.k('pelagia','pier',-10,0,-24,{ry:-PI/2,s:[.6,1,.7]});
  const isle=(n,x,z,r)=>k(n,x,z,{s:[r/10,Math.min(r/10,2.4),r/10],ry:rand(0,6)});
  isle('isleB',-38,-38,17);palms(-38,-38,15,8);isle('isleB',44,-48,21);palms(44,-48,18,9);isle('isleA',30,-8,8);palms(30,-8,8,3);isle('isleA',-32,5,7);palms(-32,5,7,2);
  ring(16,150,380,(x,z,i)=>{const r=rand(20,46);isle(i%2?'isleA':'isleB',x,z,r);k('hill',x,z,{s:[r*.055,r*rand(.06,.11),r*.055],ry:rand(0,6)});});
  p.k('pelagia','light',-35,3,-35,{s:1.1,ry:.6});k('house',-22,-24,{ry:.8});k('house',23,-24,{ry:-.6,s:1.1});k('house',3,-66,{s:1.25});p.k('pelagia','crates',5.6,.5,5.4,{ry:.8,s:.5});
  around(9,(x,z)=>k('boat',x,z,{ry:rand(0,6),s:rand(.9,1.3)}),18,75,-75,12);around(8,(x,z)=>k('buoy',x,z,{s:rand(.9,1.3)}),15,50,-50,12);around(10,(x,z)=>k('stone',x,z,{ry:rand(0,6),s:rand(.8,2)}),24,80);},
verdia(p){const k=(n,x,z,o)=>p.k('verdia',n,x,0,z,o);k('pad',0,0);for(let i=0;i<3;i++)k('bridge',0,-11-i*16,{ry:PI});for(let i=0;i<5;i++)for(const s of[1,-1])k('lamp',s*2.9,-15-i*10);
  around(18,(x,z,i)=>k(i%2?'treeA':'treeB',x,z,{s:rand(2,3.6),ry:rand(0,6),c:rand(.85,1.08)}),32,110,-100,14);ring(56,125,330,(x,z)=>k('treeC',x,z,{s:rand(3.4,7),ry:rand(0,6),c:rand(.8,1.05)}));
  k('arch',0,-62,{s:1.7});k('arch',-54,-58,{s:2,ry:.8});around(20,(x,z,i)=>k(['shroomA','shroomB','shroomC'][i%3],x,z,{s:rand(.5,2),ry:rand(0,6)}),17,66);
  k('house',-23,-27,{ry:.5,s:1.1});k('house',25,-35,{ry:-.4,s:1.35});k('house',-14,-58,{s:1.5,ry:.1});k('crates',15,-5,{ry:-.5});
  around(56,(x,z)=>k('fern',x,z,{s:rand(.8,2),ry:rand(0,6)}),14,70);around(18,(x,z)=>k('stone',x,z,{s:rand(.8,2.6),ry:rand(0,6)}),16,80);},
neonix(p){const k=(n,x,y,z,o)=>p.k('neonix',n,x,y,z,o),T=['towerA','towerB','towerC','towerD','towerE'];p.k('neonix','pad');p('a',Bo(20,62,20),0x1c2032,0,-40,0);
  // the ground is 70 below; a tower is 10 high in the model
  const tower=(x,z,w,h,i)=>k(T[i%5],x,-71,z,{s:[w*.62,(h+71)/10,w*.62],ry:pick([0,PI/2,PI/4,.3]),c:rand(.9,1.2)});
  [[-27,-24,12,8],[-40,-44,15,26],[27,-34,13,16],[42,-20,12,-6],[6,-62,16,34],[-18,-72,13,14],[-34,6,12,-14],[34,8,12,-18]].forEach(([x,z,w,h],i)=>tower(x,z,w,h,i+1));ring(40,85,330,(x,z,i)=>tower(x,z,rand(14,28),rand(-40,60),i));
  k('bridge',-10.4,-.2,-9,{ry:-2.45,s:[1,1,.95]});k('sign',27,20.5,-26.5,{ry:-.4,s:1.3});k('sign',-27,13,-15.5,{ry:.5,s:1.1});k('sign',6,40,-51,{s:2});k('crates',8.6,.5,-3,{ry:.4,s:.5});
  for(let i=0;i<20;i++){const a=rand(0,6.28),r=rand(26,95);k('car',Math.cos(a)*r,rand(-34,16),Math.sin(a)*r-25,{ry:pick([0,PI,PI/2,-PI/2]),s:rand(1,1.6)});}for(let i=0;i<3;i++)p('l',To(26+i*16,.18),[0x36e0ff,0xff4fb0,0x9a6bff][i],0,-26-i*9,-20,{rx:flat});},
crystara(p){const k=(n,x,z,o)=>p.k('crystara',n,x,0,z,o);k('pad',0,0);k('moat',0,0);way(k);
  ring(20,165,400,(x,z,i)=>{if(i%3===2)return k('peak',x,z,{s:[rand(4,6),rand(4,7),rand(4,6)],ry:rand(0,6)});k(i%3?'mesaA':'mesaB',x,z,{s:[rand(2.6,4.6),rand(2,4.4),rand(2.6,4.6)],ry:rand(0,6)});});ring(12,100,170,(x,z,i)=>k(i%2?'gemA':'gemB',x,z,{s:rand(2.4,4.4),ry:rand(0,6)}));
  k('arch',-56,-74,{s:2.6,ry:.6});k('arch',60,-90,{s:3.2,ry:-.5});around(24,(x,z,i)=>k(['gemA','gemB','gemC'][i%3],x,z,{s:rand(.6,1.8),ry:rand(0,6)}),23,90);
  k('geode',-24,-19,{ry:.5});k('geode',27,-28,{ry:-.4,s:1.25});k('geode',-36,-38,{ry:.4,s:1.4});k('geode',13,-50,{s:1.1});k('spire',-12,-56,{s:1.2});k('spire',46,-46,{s:1.1});k('spire',-50,-16,{s:.9});k('crates',17,-6,{ry:-.5});
  around(22,(x,z)=>k('stone',x,z,{s:rand(.8,2.8),ry:rand(0,6)}),18,90);},
};

// ---------- the battle over Aqua (js/siege.js) ----------
// what a ship can bump into: [x, z, radius, height]
export const SOLID={
  battle:[[-150,-60,5,40],[165,20,5,46],[60,-190,5,52],[-90,170,5,38],[-215,90,5,44],[150,175,5,40]],
  citadel:[[0,0,15,60],[24,24,5.5,29],[-24,24,5.5,29],[24,-24,5.5,29],[-24,-24,5.5,29],[0,33,6,11],[0,-33,6,11],[33,0,6,11],[-33,0,6,11]],
  fort:[[0,0,25,46]]};
Object.assign(SITES,{
battle(p){const k=(n,x,z,o)=>p.k('aqua',n,x,0,z,o);
  for(const [r0,r1,n,h0,h1]of[[430,640,40,3.2,8],[345,420,20,1.8,4]])for(let i=0;i<n;i++){const a=(i+rand(-.3,.3))/n*2*PI,r=rand(r0,r1),h=rand(h0,h1);k(h>4.6?'peak':i%2?'hillA':'hillB',Math.cos(a)*r,Math.sin(a)*r,{s:[h*rand(1.1,1.6),h,h*rand(1.1,1.6)],ry:rand(0,6),c:rand(.92,1.05)});}
  for(let i=0;i<16;i++){const a=i*2.4,r=rand(215,320);k('mound',Math.cos(a)*r,Math.sin(a)*r,{s:[rand(2,4.2),rand(2,5),rand(1.8,3.4)],ry:rand(0,3)});}
  for(const [x,z,a,b]of[[-120,-150,40,26],[190,-90,34,46],[90,120,26,20],[-190,20,22,34],[-40,250,50,24]])p.k('aqua','lake',x,.25,z,{s:[a/8.4,5,b/8.4],ry:0});
  for(let q=0;q<4;q++){const a=q*PI/2,s=Math.sin(a),c=Math.cos(a);for(let j=0;j<7;j++)k('road',s*(44+j*42),c*(44+j*42),{ry:a,s:[1.15,1,2.625]});for(let j=0;j<9;j++)for(const e of[1,-1]){const r=52+j*30;k('lamp',s*r+c*6.4*e,c*r-s*6.4*e,{s:1.4});}}
  p('a',Ri(58,64,72),0x59637c,0,.4,0,{rx:flat});
  for(const [cx,cz]of[[95,-95],[-105,85],[-120,-45],[120,75],[35,175],[-50,-170]]){for(let i=0;i<4;i++){const a=i*1.57+cx,q=i?rand(15,20):0;k(i?'hut':'dome',cx+Math.cos(a)*q,cz+Math.sin(a)*q,{s:i?rand(.85,1.2):1.4,ry:rand(0,6)});}k('tank',cx+11,cz-13,{ry:rand(0,3)});k('crates',cx-12,cz+11,{ry:rand(0,3)});}
  for(const [x,z,,h]of SOLID.battle)k('mast',x,z,{s:[1.6,h/28.7,1.6]});
  for(let i=0;i<150;i++){const a=rand(0,2*PI),r=rand(72,335),x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<9||Math.abs(z)<9||rnd()<.12)continue;const t=(X,Z)=>k(rnd()<.7?'treeA':'treeB',X,Z,{s:rand(.8,1.6),ry:rand(0,6),c:rand(.8,1.1)});t(x,z);if(rnd()<.6)t(x+rand(4,8),z+rand(-6,6));if(rnd()<.3)k(rnd()<.6?'bush':'stone',x-4,z+3,{s:rand(1,2),ry:rand(0,6)});}},
// the citadel is a model: js/models/citadel.js
// and so is the same place after the pirates took it: js/models/fort.js
});
// what is shot at and what shoots, all from one model. Foot and head of a turret are apart, because the head turns; barrels point to -z.
for(const k of['generator','padFoot','foot','gunHead','rocketHead','foeFoot','foeHead'])SITES[k]=p=>p.k('guns',k);
const cache={};
export function getSite(k){if(!cache[k]){seed=9176+k.length*331+k.charCodeAt(0)*97;cache[k]=!SITES[k]?modelSite(k):site(SITES[k],k==='battle'?345:110);cache[k].visible=false;}return cache[k];}

// another copy of a place, for things that stand in several spots; the shape itself is shared
export function copySite(k){const o=new THREE.Group();for(const m of getSite(k).children){const c=new THREE.Mesh(m.geometry,m.material);c.castShadow=m.castShadow;c.receiveShadow=m.receiveShadow;o.add(c);}return o;}
