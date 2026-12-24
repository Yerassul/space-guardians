// Things to fly into: power-ups, crystal trails and boost gates.
import * as THREE from 'three';
import {rocketMesh} from './fx.js';
import {bend} from './track.js';
export const POWER={
  repair:{label:'Repair',glyph:'+',color:'#6fe39a',w:3,msg:'Hull repaired'},
  hullx:{label:'Hull ×1.5',glyph:'×1.5',color:'#ff7f9d',w:1.6,msg:'Hull ×1.5'},
  shield:{label:'Shield',glyph:'shield',color:'#6fc6ff',w:2,msg:'Shield full'},
  triple:{label:'Triple shot',glyph:'triple',color:'#ffb34d',w:2,dur:10,msg:'Triple shot'},
  magnet:{label:'Magnet',glyph:'magnet',color:'#ff6b5e',w:1.5,dur:12,msg:'Magnet'},
  slow:{label:'Slow time',glyph:'clock',color:'#b79bff',w:1.3,dur:5,msg:'Slow time'},
  double:{label:'Score ×2',glyph:'×2',color:'#ffe066',w:1.5,dur:12,msg:'Score ×2'},
  ammo:{label:'Rocket',glyph:'missile',color:'#ff8a5a',w:0,msg:'+1 rocket'},
};
function icon(p){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);
  const gr=g.createRadialGradient(0,0,20,0,0,126);gr.addColorStop(0,p.color+'55');gr.addColorStop(.72,p.color+'33');gr.addColorStop(.8,p.color+'99');gr.addColorStop(1,p.color+'00');g.fillStyle=gr;g.beginPath();g.arc(0,0,126,0,7);g.fill();
  g.fillStyle='rgba(8,13,30,.8)';g.beginPath();g.arc(0,0,88,0,7);g.fill();g.lineWidth=11;g.strokeStyle=p.color;g.beginPath();g.arc(0,0,92,0,7);g.stroke();
  g.fillStyle=g.strokeStyle=p.color;g.lineCap=g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';const L=(...q)=>{g.beginPath();q.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));};
  switch(p.glyph){
    case'+':g.fillRect(-14,-48,28,96);g.fillRect(-48,-14,96,28);break;
    case'shield':L([0,-52],[44,-34],[40,12],[0,54],[-40,12],[-44,-34]);g.closePath();g.fill();break;
    case'triple':for(const x of[-34,0,34]){g.lineWidth=15;L([x,34],[x,x?-14:-42]);g.stroke();}break;
    case'magnet':g.lineWidth=24;g.beginPath();g.arc(0,6,32,0,Math.PI);g.stroke();L([-32,6],[-32,-24]);g.stroke();L([32,6],[32,-24]);g.stroke();g.strokeStyle='#fff';g.lineCap='butt';L([-32,-28],[-32,-44]);g.stroke();L([32,-28],[32,-44]);g.stroke();break;
    case'clock':g.lineWidth=11;g.beginPath();g.arc(0,0,46,0,7);g.stroke();L([0,-26],[0,0],[20,12]);g.stroke();break;
    case'missile':g.rotate(.6);L([0,-56],[17,-26],[17,28],[-17,28],[-17,-26]);g.closePath();g.fill();L([-17,10],[-36,40],[36,40],[17,10]);g.closePath();g.fill();break;
    default:g.font=`700 ${p.glyph.length>2?62:84}px "Space Grotesk",sans-serif`;g.fillText(p.glyph,0,5);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;p.icon=c.toDataURL();return t;}
const rand=(a,b)=>a+Math.random()*(b-a),q=new THREE.Quaternion(),e=new THREE.Euler(),mt=new THREE.Matrix4(),one=new THREE.Vector3(),v=new THREE.Vector3();
export function makePickups(scene,glow){
  const mats={};for(const k in POWER)mats[k]=new THREE.SpriteMaterial({map:icon(POWER[k]),transparent:true,depthWrite:false,fog:false});
  const items=Array.from({length:8},()=>{const s=new THREE.Sprite(mats.repair),h=new THREE.Mesh(new THREE.TorusGeometry(2.1,.07,8,40),new THREE.MeshBasicMaterial({color:0xffffff,fog:false}));s.scale.set(3.6,3.6,1);const m=new THREE.Group();const k=rocketMesh();k.scale.setScalar(1.7);k.rotation.order='YXZ';m.add(s,h,k);m.visible=false;scene.add(m);return{m,s,h,k,on:false,kind:''};});
  const NC=140,cg=new THREE.OctahedronGeometry(.52,0);cg.scale(.75,1.2,.75);
  const cm=new THREE.InstancedMesh(cg,new THREE.MeshStandardMaterial({color:0x49d8f2,emissive:0x0a8fd0,emissiveIntensity:1.0,roughness:.15,metalness:.1,flatShading:true}),NC);cm.frustumCulled=false;scene.add(cm);
  const crystals=Array.from({length:NC},()=>({p:new THREE.Vector3(0,-9999,0),on:false,a:rand(0,6)}));
  const gates=Array.from({length:4},()=>{const m=new THREE.Group(),a=new THREE.Mesh(new THREE.TorusGeometry(5,.28,12,56),new THREE.MeshBasicMaterial({color:new THREE.Color(.5,1.7,2.6)}));m.add(a);
    for(let i=0;i<8;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(.42,1.1,3),new THREE.MeshBasicMaterial({color:new THREE.Color(2,1.6,.6)}));const t=i/8*6.283;c.position.set(Math.cos(t)*5.7,Math.sin(t)*5.7,0);c.rotation.z=t+Math.PI/2;m.add(c);}m.visible=false;scene.add(m);return{m,on:false};});
  const api={items,crystals,gates,
    clear(){for(const i of items){i.on=false;i.m.visible=false;}for(const c of crystals)c.on=false;for(const g of gates){g.on=false;g.m.visible=false;}},
    spawn(kind,x,y,z){const i=items.find(o=>!o.on);if(!i)return;if(!kind){let t=0;for(const k in POWER)t+=POWER[k].w;t*=Math.random();for(const k in POWER){kind=k;t-=POWER[k].w;if(t<=0)break;}}
      i.kind=kind;i.k.visible=kind==='ammo';i.s.visible=kind!=='ammo';i.s.material=mats[kind];i.h.material.color.set(POWER[kind].color).multiplyScalar(1.6);i.m.position.set(x,y,z);i.on=i.m.visible=true;return i;},
    pictures:()=>Object.values(mats).map(m=>m.map),
    // a winding trail that invites the player to steer both ways
    trail(z,n=14,x=rand(-16,16),y=rand(-7,7)){const ax=rand(4,9)*(Math.random()<.5?-1:1),ay=rand(3,7),ph=rand(0,6),f=rand(.25,.4);for(let i=0;i<n;i++){const c=crystals.find(o=>!o.on);if(!c)return;c.on=true;c.p.set(THREE.MathUtils.clamp(x+Math.sin(i*f+ph)*ax,-26,26),THREE.MathUtils.clamp(y+Math.cos(i*f*1.1+ph)*ay,-11,11),z-i*7);}},
    gate(x,y,z){const g=gates.find(o=>!o.on);if(!g)return;g.on=g.m.visible=true;g.m.position.set(x,y,z);},
    update(dt,move,T,ship,r,magnet,on){
      for(const i of items){if(!i.on)continue;const p=i.m.position;p.z+=move;i.h.rotation.set(T*1.3,T*1.9,0);if(i.k.visible)i.k.rotation.set(-.6,T*1.6,0);i.s.scale.setScalar(3.6+Math.sin(T*4)*.2);if(ship){if(magnet)pull(p,ship,dt,26*magnet);if(p.distanceTo(ship)<r+2.3){i.on=i.m.visible=false;on.power(i.kind,p);}}if(p.z>3)i.on=i.m.visible=false;}
      for(let j=0;j<NC;j++){const c=crystals[j];if(c.on){c.p.z+=move;if(ship){if(magnet)pull(c.p,ship,dt,45*magnet);if(c.p.distanceTo(ship)<r+1.5){c.on=false;on.crystal(c.p);}}if(c.p.z>3)c.on=false;}
        e.set(.2,T*2.2+c.a,.15);q.setFromEuler(e);one.setScalar(c.on?1:0);if(c.on){v.copy(c.p);if(bend.on){v.x+=bend.x(v.z);v.y+=bend.y(v.z);}}mt.compose(c.on?v:v.set(0,-9999,0),q,one);cm.setMatrixAt(j,mt);}
      cm.instanceMatrix.needsUpdate=true;
      for(const g of gates){if(!g.on)continue;const p=g.m.position,z0=p.z;p.z+=move;g.m.rotation.z=T*.7;if(ship&&z0<0&&p.z>=0&&Math.hypot(p.x-ship.x,p.y-ship.y)<5.4){on.gate(p);g.on=g.m.visible=false;}if(p.z>14)g.on=g.m.visible=false;}}};
  function pull(p,s,dt,R){v.subVectors(s,p);const d=v.length();if(d<R&&p.z>-R)p.addScaledVector(v.normalize(),Math.min(d,dt*(55+90*(1-d/R))));}
  return api;}
