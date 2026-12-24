// Scenery outside the flight lane: moons and glowing clouds that stand far away, and stations, satellites and wrecks that drift past.
// Nothing here can be hit. Every model is one or two draw calls.
import * as THREE from 'three';
import {metalwork,SURF} from './surface.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const rand=(a,b)=>a+Math.random()*(b-a),pick=l=>l[(Math.random()*l.length)|0];
const col=new THREE.Color();
function model(build){const body=[],lamps=[];
  const put=(g,c,x=0,y=0,z=0,{rx=0,ry=0,rz=0,s=1,lamp=false}={})=>{g=g.index?g.toNonIndexed():g;const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),Array.isArray(s)?new THREE.Vector3(...s):new THREE.Vector3(s,s,s));g.applyMatrix4(m);g.deleteAttribute('uv');
    col.set(c);if(lamp)col.multiplyScalar(2.4);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([col.r,col.g,col.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));(lamp?lamps:body).push(g);};
  build(put);return{body:mergeGeometries(body),lamps:lamps.length?mergeGeometries(lamps):null};}
const B=(x,y,z)=>new THREE.BoxGeometry(x,y,z),C=(a,b,h,n=14)=>new THREE.CylinderGeometry(a,b,h,n),TO=(r,t,n=48)=>new THREE.TorusGeometry(r,t,8,n),SP=(r,d=1)=>new THREE.IcosahedronGeometry(r,d);
const solar=(p,x,y,z,w,h,o={})=>{p(B(w,h,.06),0x24457e,x,y,z,o);for(let i=0;i<4;i++)p(B(.05,h,.09),0x9fb4d0,x-w/2+w*(i+.5)/4,y,z,o);p(B(w,.05,.09),0x9fb4d0,x,y,z,o);};
const MODELS={
  wheel:p=>{p(TO(3,.34),0xb9c4d6);p(TO(3,.12),0xffd890,0,0,.3,{lamp:true});p(TO(2.2,.08),0x7d8ba3);p(C(.75,.75,2.6),0x8f9cb4,0,0,0,{rx:Math.PI/2});p(C(.3,.5,1.4),0x59688a,0,0,1.9,{rx:Math.PI/2});for(let i=0;i<4;i++)p(B(.24,6,.24),0x8f9cb4,0,0,0,{rz:i*Math.PI/4});
    for(let i=0;i<8;i++){const a=i*Math.PI/4;p(B(.8,.8,.8),0xdfe6f0,Math.cos(a)*3,Math.sin(a)*3,0,{rz:a});}solar(p,0,0,-2.6,4.6,1.1);p(SP(.16),0xff5548,0,0,2.7,{lamp:true});},
  satellite:p=>{p(B(.9,.9,1.5),0xc9a24a);p(C(.18,.18,2),0x8b98ae,0,0,0,{rz:Math.PI/2});solar(p,2.6,0,0,3,1.1);solar(p,-2.6,0,0,3,1.1);p(new THREE.SphereGeometry(.8,18,8,0,6.283,0,1.1),0xe6ebf3,0,.5,.6,{rx:-.6});p(C(.03,.03,1.2),0xe6ebf3,0,1.3,.2);p(SP(.12),0xff5548,0,1.9,.2,{lamp:true});p(SP(.1),0x66ffb0,0,-.55,.7,{lamp:true});},
  wreck:p=>{p(B(1.7,1.4,4.6),0x7d8798,0,0,-1);p(B(1.2,.9,2.2),0x59627a,.3,.9,-1.6,{rz:.1});p(B(.5,1.6,2.4),0x8d97a8,-1,.2,2.6,{rx:.4,rz:.3});p(C(.55,.7,1.6),0x454d5e,.6,-.2,-3.9,{rx:Math.PI/2});p(C(.55,.7,1.6),0x454d5e,-.6,-.2,-3.9,{rx:Math.PI/2});for(let i=0;i<5;i++)p(B(.1,1.7,.1),0xa8623a,.75-i*.35,0,1.5,{rx:i*.22});p(B(3.6,.14,1.1),0x6b7488,1.4,-.1,-.6,{rz:-.2});for(let i=0;i<5;i++)p(B(.5,.35,.6),0x8d97a8,rand(-2,2),rand(-1.4,1.4),rand(2.6,4.6),{rx:rand(0,3),ry:rand(0,3)});p(SP(.12),0xff7a30,.2,.1,1.35,{lamp:true});p(SP(.09),0xff7a30,-.4,-.3,1.4,{lamp:true});},
  rig:p=>{p(SP(2.2,1),0x7c5648,0,-1.6,0,{s:[1.3,.75,1]});p(C(1.3,1.5,.4,8),0x9aa5b8,0,.1,0);p(C(.5,.6,2.2),0xd8a53e,0,1.3,0);p(B(.24,3,.24),0x8390a8,1.1,1.5,0,{rz:-.35});p(B(.24,3,.24),0x8390a8,-1.1,1.5,0,{rz:.35});p(B(2.8,.2,.2),0xd8a53e,.8,2.9,0);p(C(.35,.35,1),0xc7cfdd,-.9,.7,.8);p(C(.35,.35,1),0xc7cfdd,-.3,.7,1.1);p(C(.06,.3,1.6),0xffb060,2,2,0,{lamp:true});p(SP(.14),0xff5548,0,3.1,0,{lamp:true});for(let i=0;i<4;i++)p(B(.2,.14,.05),0xffe0a0,-.75+i*.5,.3,1.42,{lamp:true});},
  crystals:p=>{p(SP(1.7,1),0x7f98b8,0,-1,0,{s:[1.4,.6,1.1]});for(let i=0;i<9;i++){const a=i*2.4,r=.25*i**.7;p(C(0,.28,rand(1.6,3.6),6),i%3?0x9fe4ff:0xd8f6ff,Math.cos(a)*r,.6,Math.sin(a)*r,{rx:Math.sin(a)*.5,rz:-Math.cos(a)*.5});}p(SP(.3),0x5fc8ff,0,.1,0,{lamp:true});},
  freighter:p=>{p(B(1.1,1.1,6.4),0x8b96aa);p(B(1.5,1.2,1.4),0xdfe5ee,0,.3,3.6);p(B(1.2,.3,.06),0xffe0a0,0,.5,4.32,{lamp:true});for(let i=0;i<4;i++)for(const s of[1,-1])p(B(1.1,1.2,1.2),[0xd8963e,0x4f7fae,0xb24a3e,0x5f9a6a][(i+(s>0?1:0))%4],s*1.15,0,1.8-i*1.35);p(C(.7,.5,1),0x4a5366,0,0,-3.6,{rx:Math.PI/2});p(C(.5,.5,.1),0x7fc4ff,0,0,-4.1,{rx:Math.PI/2,lamp:true});},
  gate:p=>{p(new THREE.TorusGeometry(2.6,.36,6,6),0x6f7d98);p(new THREE.TorusGeometry(2.15,.07,6,6),0x7fd4ff,0,0,0,{lamp:true});for(let i=0;i<6;i++){const a=i*Math.PI/3;p(B(.9,.7,1),0xb9c4d6,Math.cos(a)*2.6,Math.sin(a)*2.6,0,{rz:a});}},
};
// far: [kind, x, y, z, size, colours...]
const SETS={
  abyss:{pass:['wheel','satellite','freighter','gate'],puff:[0x4a3a9a,0xa0501e],moons:[[-430,190,-820,86,'#6d6486','#3c3658','#a79cc0',1],[400,-190,-900,40,'#8a7f74','#544a48','#c8b9a6',0]]},
  frozen:{pass:['crystals','satellite','wheel','crystals'],puff:[0x2f7fa8,0x4fc0c8],moons:[[-400,230,-860,64,'#a9cfe2','#6a9dbd','#f2fbff',0],[430,-170,-900,96,'#7fb2cc','#4a7fa6','#d5f0fa',1]]},
  crimson:{pass:['rig','freighter','rig','satellite'],puff:[0xa82848,0x6a2a90],moons:[[-420,-170,-860,100,'#8c3a34','#4f1d26','#d2795a',0],[360,270,-900,46,'#a06a58','#5f3532','#e0ab88',1]]},
  shattered:{pass:['wreck','rig','wreck','gate'],puff:[0xb0501c,0x5a3a8a],moons:[[-430,-210,-900,72,'#6a5450','#352a30','#c8683a',0],[430,250,-880,50,'#7a7086','#413a50','#b5a8c0',0]]},
  wormhole:{pass:['gate','satellite','wheel','gate'],puff:[0x4a4ad0,0x8a3ad0],moons:[[-430,220,-860,58,'#6a68a8','#3b3a70','#b4b8ff',1],[420,-200,-900,84,'#574a8a','#332a5c','#a48ae0',0]]},
  emerald:{pass:['rig','wheel','satellite','freighter'],puff:[0x1f9a6a,0x2f8a9a],moons:[[-420,-190,-880,92,'#4f8a6c','#2b5a4c','#c9e6a0',1],[410,240,-860,48,'#a08a50','#6a5a34','#ffe6a0',0]]},
  graveyard:{pass:['wreck','wreck','freighter','wreck'],puff:[0x50707a,0x9a5a34],moons:[[430,230,-900,70,'#5f6a70','#3a4448','#a8b4b8',0],[-440,-210,-880,44,'#6a5a50','#40362f','#c09070',0]]},
  twinsuns:{pass:['satellite','gate','rig','wheel'],puff:[0xc07020,0x2a70d0],moons:[[-300,-260,-900,46,'#8a5a40','#54342a','#ffc080',0],[330,-250,-880,52,'#486a92','#2a4468','#a8d8ff',1]]},
  storm:{pass:['crystals','wreck','satellite','gate'],puff:[0x5a3ac0,0x9a3aa8],moons:[[-430,200,-870,66,'#5a4a80','#342a54','#b09ae0',0],[420,-230,-900,90,'#40386a','#262044','#8f8ad8',1]]}};
function moonTex(a,b,c){const k=document.createElement('canvas');k.width=512;k.height=256;const g=k.getContext('2d');g.fillStyle=a;g.fillRect(0,0,512,256);
  const blob=(x,y,r,f,o)=>{g.globalAlpha=o;g.fillStyle=f;for(const X of[x-512,x,x+512]){g.beginPath();g.ellipse(X,y,r*1.5,r,0,0,7);g.fill();}};
  for(let i=0;i<46;i++)blob(rand(0,512),rand(10,246),rand(8,38),i%3?b:c,.16);
  for(let i=0;i<34;i++){const x=rand(0,512),y=rand(26,230),r=rand(2,13);blob(x,y,r,b,.7);blob(x+r*.2,y+r*.25,r*.78,a,.9);g.globalAlpha=.5;g.strokeStyle=c;g.lineWidth=1.4;g.beginPath();g.ellipse(x,y,r*1.5,r,0,2.6,5.2);g.stroke();}
  const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;return t;}
export function makeDecor(scene,glow){
  let up=0,front=-1e9;const root=new THREE.Group(),far=new THREE.Group();scene.add(root,far);
  const mat=metalwork(new THREE.MeshLambertMaterial({vertexColors:true})),lampMat=new THREE.MeshBasicMaterial({vertexColors:true}),geo={},get=k=>geo[k]||(geo[k]=model(MODELS[k]));
  const props=Array.from({length:5},()=>{const g=new THREE.Group(),a=new THREE.Mesh(undefined,mat),b=new THREE.Mesh(undefined,lampMat);g.add(a,b);g.visible=false;root.add(g);return{g,a,b,rx:0,ry:0};});
  const puffs=Array.from({length:4},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.13,fog:false}));root.add(s);return s;});
  const moonMat=t=>new THREE.ShaderMaterial({uniforms:{map:{value:t},grain:SURF.grain},vertexShader:`varying vec3 n,v,e,s;varying vec2 t;void main(){t=uv;float k=max(length(position.xz),.02);vec3 q=vec3(position.z/k,0.,-position.x/k);e=normalMatrix*q;s=normalMatrix*cross(normal,q);vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-w.xyz;gl_Position=projectionMatrix*w;}`,
    fragmentShader:`varying vec3 n,v,e,s;varying vec2 t;uniform sampler2D map,grain;float H(vec2 q){return dot(texture2D(map,q).rgb,vec3(.33));}void main(){vec3 N0=normalize(n);vec4 gr=texture2D(grain,t*vec2(6.,3.));float h=H(t);vec2 g=vec2(H(t+vec2(.004,0.))-h,H(t+vec2(0.,.008))-h)*3.2-(gr.gb-.5)*.9;vec3 N=normalize(N0-normalize(e)*g.x-normalize(s)*g.y),L=normalize(vec3(.7,.45,.42));float l=clamp(dot(N,L),0.,1.)*smoothstep(-.1,.15,dot(N0,L)),r=pow(clamp(1.-dot(N,normalize(v)),0.,1.),3.);vec3 c=texture2D(map,t).rgb*(.72+gr.r*.56);gl_FragColor=vec4(c*(.07+l*1.12)+vec3(.25,.4,.65)*r*(.15+l)*.5,1.);}`});
  const sets={};let S=null,moons=[];
  const place=(o,z)=>{const m=get(pick(S.pass)),s=Math.random()<.5?-1:1,q=rand(3,6.5);o.a.geometry=m.body;o.b.visible=!!m.lamps;if(m.lamps)o.b.geometry=m.lamps;o.g.scale.setScalar(q);
    if(Math.random()<.7)o.g.position.set(s*rand(58,120),rand(-26,40),z);else o.g.position.set(rand(-40,40),s*rand(44,62),z);o.g.rotation.set(rand(-.5,.5),rand(0,6.28),rand(-.5,.5));o.rx=rand(-.05,.05);o.ry=rand(-.14,.14);o.g.visible=true;};
  const puff=(s,z)=>{const k=rand(120,230);s.scale.set(k*1.7,k,1);s.material.color.set(pick(S.puff));s.position.set((Math.random()<.5?-1:1)*rand(90,260),rand(-110,130),z);};
  return{tint:id=>(SETS[id]||SETS.abyss).puff,models(add){for(const k of new Set(S.pass)){const m=get(k);add(m.body,mat);if(m.lamps)add(m.lamps,lampMat);}},rich(v){puffs.forEach(s=>s.visible=v);}, // the glowing clouds cost the most fill, so only the High setting has them
    show(v){root.visible=far.visible=v;},limit(z){front=z;}, // nothing new appears farther away than this
    lift(v){up=v;root.position.y=v*320;}, // 0..1: slides everything up and out of view as the ship goes down
    
    setMap(id){front=-1e9;if(S===SETS[id])return;S=SETS[id]||SETS.abyss;moons.forEach(m=>m.visible=false);
      moons=sets[id]||(sets[id]=S.moons.map(([x,y,z,r,a,b,c,ring])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,40,26),moonMat(moonTex(a,b,c)));m.position.set(x,y,z);m.rotation.z=.3;
        if(ring){const q=new THREE.Mesh(new THREE.RingGeometry(r*1.35,r*2.05,72,1),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false,fog:false}));q.rotation.x=1.25;const q2=new THREE.Mesh(new THREE.RingGeometry(r*1.55,r*1.62,72,1),new THREE.MeshBasicMaterial({color:0x05070f,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false,fog:false}));q2.rotation.x=1.25;m.add(q,q2);}
        far.add(m);return m;}));
      moons.forEach(m=>m.visible=true);props.forEach((o,i)=>place(o,-120-i*130));puffs.forEach((s,i)=>puff(s,-200-i*160));},
    update(dt,flow,cam,menu){far.visible=!menu;if(!S||!root.visible)return;far.position.set(cam.x*.9,cam.y*.9+up*620,cam.z);for(const m of moons)m.rotation.y+=dt*.012;
      for(const o of props){o.g.position.z+=flow*.85;o.g.rotation.x+=o.rx*dt;o.g.rotation.y+=o.ry*dt;if(o.g.position.z>60){const z=rand(-640,-560);if(front<-700)place(o,z);else o.g.visible=false;}if(o.g.position.z<front+30)o.g.visible=false;}
      for(const s of puffs){s.position.z+=flow*.5;if(s.position.z>-40)puff(s,-760);s.material.opacity=.13*Math.min(1,(-40-s.position.z)/120)*Math.min(1,Math.max(0,(760+s.position.z)/160))*Math.min(1,Math.max(0,(-front-700)/600));}}};}
