// Explosions: fire and smoke puffs, shock rings and a swarm of broken pieces that tumble, slow down and keep the push of what hit them.
import * as THREE from 'three';
import {bend} from './track.js';
const rand=(a,b)=>a+Math.random()*(b-a),PUFF=64,CHIP=360;
function puffTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');for(let i=0;i<26;i++){const a=rand(0,6.28),r=rand(0,30),R=rand(14,32),x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,'rgba(255,255,255,.34)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function ringTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,44,64,64,63);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.6,'rgba(255,255,255,.07)');q.addColorStop(.88,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);}
export function makeFx(scene){
  const bp=new THREE.Vector3(),pt=puffTex(),rt=ringTex(),col=new THREE.Color(),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sv=new THREE.Vector3(),none=new THREE.Vector3(0,-9999,0);
  const puffs=Array.from({length:PUFF},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:pt,transparent:true,depthWrite:false,fog:false}));s.visible=false;scene.add(s);return{s,v:new THREE.Vector3(),t:0,len:1,a:1,b:1,hot:0,c0:new THREE.Color(),c1:new THREE.Color(),o:1};});let pi=0;
  const rings=Array.from({length:8},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:rt,transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));s.visible=false;scene.add(s);return{s,t:0,size:1};});let ri=0;
  // one draw call for all pieces
  const cg=new THREE.IcosahedronGeometry(1,0),p=cg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.35*Math.sin(x*4+y*7)*Math.cos(z*5);p.setXYZ(i,x*k*1.15,y*k*.75,z*k);}cg.computeVertexNormals();
  const cm=new THREE.InstancedMesh(cg,new THREE.MeshLambertMaterial({flatShading:true}),CHIP);cm.frustumCulled=false;scene.add(cm);
  const chips=Array.from({length:CHIP},(_,i)=>{cm.setColorAt(i,col.set(0xffffff));return{p:new THREE.Vector3(),v:new THREE.Vector3(),r:new THREE.Vector3(),w:new THREE.Vector3(),s:0,t:0,len:1};});let ci=0,dirty=true;
  // A cloud right in front of the camera covers the whole screen, and several of them on top of each other stop a phone.
  // room: how many screens' worth of cloud may still be drawn; what does not fit is left out
  let ROOM=5;let room=ROOM;const spare={s:new THREE.Sprite(),v:new THREE.Vector3()};const cover=(P,size)=>{if(!api.eye)return 0;const d=Math.max(2,api.eye.distanceTo(P));return Math.min(1.6,(size*1.3/d)**2*1.1);};
  const puff=(P,size,len,c0,c1,hot,o=1,spd=3)=>{const area=cover(P,size);if(area>room)return spare;room-=area;const u=puffs[pi++%PUFF];u.s.position.copy(P);u.s.position.x+=rand(-.3,.3)*size;u.s.position.y+=rand(-.3,.3)*size;u.v.randomDirection().multiplyScalar(spd*rand(.4,1));u.t=0;u.len=len*rand(.75,1.25);u.a=size*.5;u.b=size*rand(1.1,1.7);u.c0.set(c0);u.c1.set(c1);u.hot=hot;u.o=o;u.s.material.rotation=rand(0,6.28);u.spin=rand(-.8,.8);u.s.visible=true;u.s.material.opacity=0;return u;};
  const api={puff,sprites:[...puffs.map(u=>u.s),...rings.map(r=>r.s)],all:[...puffs.map(u=>u.s),...rings.map(r=>r.s),cm],free:false,eye:null, // eye: where the camera is; free: the ship flies anywhere, so nothing is hidden for having passed the camera

    ring(P,size,c=0xffd0a0){const r=rings[ri++%8];r.s.position.copy(P);r.s.material.color.set(c);r.t=0;r.size=size;r.s.visible=true;},
    // pieces of colour c; push: velocity shared by all of them
    chips(P,r,c,n,push,speed=1){for(let i=0;i<n;i++){const k=chips[ci++%CHIP];k.v.randomDirection();k.p.copy(P).addScaledVector(k.v,r*rand(.2,.8));k.v.multiplyScalar(rand(4,15)*speed*(1+r*.1));if(push)k.v.addScaledVector(push,rand(.4,1));k.s=rand(.07,.26)*Math.min(3.2,.6+r*.7);k.w.set(rand(-9,9),rand(-9,9),rand(-9,9));k.t=0;k.len=rand(1.1,2.4);col.set(c).multiplyScalar(rand(.6,1.15));cm.setColorAt((ci-1)%CHIP,col);}cm.instanceColor.needsUpdate=true;dirty=true;},
    // kind: 'fire' or a dust colour
    boom(P,size,kind='fire'){const fire=kind==='fire',n=fire?Math.min(12,5+size|0):Math.min(6,2+size*.7|0);
      if(fire){for(let i=0;i<n;i++)puff(P,size*rand(.5,.95),rand(.45,.8),i%3?0xff8a24:0xffd27a,0x7a1c06,1,1,size*1.4);for(let i=0;i<n*.6;i++)puff(P,size*rand(.7,1.1),rand(1,1.7),0x4a3a38,0x14141c,0,.5,size*.9);api.ring(P,size*3,0xff9a50);}
      else for(let i=0;i<n;i++)puff(P,size*rand(.6,1.1),rand(.6,1.1),kind,kind,0,.42,size*1.1);},
    get busy(){return ROOM-room;},set room(v){ROOM=v;},
    update(dt,flow){let used=0;
      for(const u of puffs){if(!u.s.visible)continue;const k=(u.t+=dt)/u.len;if(k>=1){u.s.visible=false;continue;}u.s.position.addScaledVector(u.v,dt);u.s.position.z+=flow*.75;u.v.multiplyScalar(Math.exp(-2*dt));const z=u.a+(u.b-u.a)*(1-(1-k)*(1-k));used+=cover(u.s.position,z*.77);u.s.scale.set(z,z,1);u.s.material.rotation+=u.spin*dt;
        u.s.material.color.copy(u.c0).lerp(u.c1,k).multiplyScalar(u.hot?1+1.5*(1-k)*(1-k):1);u.s.material.blending=u.hot?THREE.AdditiveBlending:THREE.NormalBlending;u.s.material.opacity=u.o*Math.min(1,k*9)*(1-k*k)*(api.free?1:Math.min(1,Math.max(0,(7-u.s.position.z)/8)));}
      room=ROOM-used;
      for(const r of rings){if(!r.s.visible)continue;const k=(r.t+=dt)/.55;if(k>=1){r.s.visible=false;continue;}const z=r.size*(1-(1-k)**3);r.s.scale.set(z,z,1);r.s.position.z+=flow*.75;r.s.material.opacity=(1-k)*(1-k)*.7;}
      let any=false;for(let i=0;i<CHIP;i++){const k=chips[i];if(k.t>=k.len)continue;any=true;k.t+=dt;k.p.addScaledVector(k.v,dt);k.p.z+=flow*.9;k.v.multiplyScalar(Math.exp(-.7*dt));k.r.addScaledVector(k.w,dt);const f=k.len-k.t,s=k.t>=k.len||k.p.z>9&&!api.free?0:k.s*Math.min(1,f*2.5);q.setFromEuler(e.set(k.r.x,k.r.y,k.r.z));cm.setMatrixAt(i,m4.compose(s?bend.on?bp.set(k.p.x+bend.x(k.p.z),k.p.y+bend.y(k.p.z),k.p.z):k.p:none,q,sv.setScalar(s||.0001)));if(!s)k.t=k.len;}
      if(any||dirty){cm.instanceMatrix.needsUpdate=true;dirty=any;}cm.visible=any;},
    clear(){puffs.forEach(u=>u.s.visible=false);rings.forEach(r=>r.s.visible=false);chips.forEach(k=>k.t=k.len);cm.visible=false;}};
  chips.forEach((k,i)=>{k.t=k.len;cm.setMatrixAt(i,m4.compose(none,q,sv.setScalar(.0001)));});
  return api;}
// Rocket, also used by the pickup and by enemies. Nose to -z.
export function rocketMesh(body=0xeef3fb,tip=0xff4a3a){const L=pr=>{const g=new THREE.LatheGeometry(pr.map(([r,z])=>new THREE.Vector2(r,z)),14);g.rotateX(Math.PI/2);return g;},M=c=>new THREE.MeshLambertMaterial({color:c,emissive:c,emissiveIntensity:.25}),o=new THREE.Group(),t=M(tip);
  o.add(new THREE.Mesh(L([[.17,-.45],[.17,.55],[.12,.68],[0,.68]]),M(body)),new THREE.Mesh(L([[0,-1.05],[.07,-.92],[.14,-.68],[.175,-.42],[.175,-.3],[0,-.3]]),t));for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.05,.34,.36),t);f.position.set(Math.cos(i*Math.PI/2)*.27,Math.sin(i*Math.PI/2)*.27,.5);f.rotation.z=i*Math.PI/2+Math.PI/2;o.add(f);}o.userData.tip=t;return o;}
