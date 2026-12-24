import * as THREE from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildShip,initShipEnv,jetUniforms} from './ships.js';
import {makeSky} from './sky.js';
import {Pipe} from './render.js';
import {MISSIONS,PLANETS,GOAL,STAR2,STAR3,stars} from './missions.js';
import {makePlanet} from './planet.js';
import {makeRace,LENGTH,PRIZE} from './race.js';
import {icon,fillIcons} from './icons.js';
import {makeDecor} from './decor.js';
import {makeLanding,FLOOR,CLEAR,TOP,LOOK} from './landing.js';
import {makeFx,rocketMesh} from './fx.js';
import {makeEnemies,shieldMesh} from './enemies.js';
import {PAINTS} from './paint.js';
import {CODEX} from './codex.js';
import {SKILLS,ROCKETS,RANGE} from './skills.js';
import {makeFireworks} from './fireworks.js';
import {makeSound} from './sound.js';
import {GIFTS,giftText,giftIcons,today,makeShot} from './daily.js';
import {WORLD,ROUTES,LOADS,route,wants,contract} from './galaxy.js';
import {makePickups,POWER} from './pickups.js';

const $=id=>document.getElementById(id);
const rand=(a,b)=>a+Math.random()*(b-a);
fillIcons();
const clamp=THREE.MathUtils.clamp;
const store={get(k,d){try{const v=localStorage.getItem('sg-'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('sg-'+k,JSON.stringify(v));}catch(e){}}};

// ================= DATA (later: JSON files) =================
const SHIPS={ // numbers that upgrades change are in skills.js (RANGE)
  scout:{name:'Scout',desc:'Light and nimble. The quickest warp of the human ships.',radius:1.0,warpTime:13,fireRate:7},
  interceptor:{name:'Interceptor',desc:'Twin cannons. The most firepower.',radius:1.15,warpTime:21,fireRate:10},
  hauler:{name:'Hauler',desc:'Slow and tough. The biggest cargo bay.',radius:1.45,warpTime:21,fireRate:6},
  breaker:{name:'Breaker',desc:'A mining drill with engines.',radius:1.25,warpTime:21,fireRate:6},
  voyager:{name:'Voyager',desc:'Star liner. Slowest of all, but seats the most people.',radius:1.45,warpTime:19,fireRate:6},
  sentinel:{name:'Sentinel',desc:'Patrol ship. Pirates take double damage.',radius:1.15,warpTime:21,fireRate:9},
  helios:{name:'Helios',desc:'Solar yacht. The fastest, with a thin hull.',radius:1.15,warpTime:15,fireRate:7},
  crab:{name:'Crab',desc:'Digger. Broken rocks drop crystals.',radius:1.4,warpTime:21,fireRate:6},
  xeno:{name:'Xeno',desc:'Alien ship. Turns best, warps in seconds.',radius:1.2,warpTime:9,fireRate:8},
};
const MAPS={}; // loaded from maps/*.json
async function loadMaps(){try{const idx=await (await fetch('maps/index.json')).json();for(const id of idx.maps){MAPS[id]=await (await fetch('maps/'+id+'.json')).json();}}catch(e){console.error('maps',e);}}
const MAT={
  ice:{color:0xcfeefc,emissive:0x1a4a66,rough:.25,metal:.05,hpMul:.5},
  rock:{color:null,emissive:0x000000,rough:.95,metal:0,hpMul:1},
  iron:{color:0x6f6a70,emissive:0x000000,rough:.45,metal:.75,hpMul:2},
};
// size classes relative to ship radius
const SIZES={small:[.35,.6],medium:[.9,1.5],large:[2.6,4.5],huge:[7,12]};

// ================= QUALITY =================
const ROCKS=190,DUST=600,SP0=-620; // SP0: where asteroids appear
const QUALS={low:{pr:1,aa:0,detail:4,sky:.5},medium:{pr:1.5,aa:2,detail:5,sky:.5},high:{pr:2,aa:4,detail:7,sky:.75}}; // sharpness only: the game itself is the same on every setting
let qName=store.get('quality',null);
if(!qName){const mob=matchMedia('(pointer:coarse)').matches;qName=mob?'medium':'high';}

// ================= RENDERER =================
let VW=innerWidth,VH=innerHeight,ROT=false;const COARSE=matchMedia('(pointer:coarse)').matches;
const renderer=new THREE.WebGLRenderer({antialias:false,stencil:false,powerPreference:'high-performance'});
renderer.setSize(VW,VH);
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0;
$('app').prepend(renderer.domElement);
const scene=new THREE.Scene();
const FOG=.0022;scene.fog=new THREE.FogExp2(0x070914,FOG);
const camera=new THREE.PerspectiveCamera(62,VW/VH,.1,4000);
camera.position.set(0,4.5,12);
initShipEnv(renderer);
const skyScene=new THREE.Scene();skyScene.matrixWorldAutoUpdate=true;const composer=new Pipe(renderer,scene,camera,skyScene);
let dyn=1; // drops by itself when the device cannot keep up
function applyQuality(){
  const q=QUALS[qName],pr=Math.min(devicePixelRatio,q.pr)*dyn;renderer.setPixelRatio(pr);renderer.setSize(VW,VH);
  composer.setSize(VW*pr,VH*pr,{aa:dyn<.8?0:q.aa,sky:q.sky});decor.rich(qName==='high'&&dyn>.8);
}
function layout(){try{shot.resize();}catch(e){}ROT=COARSE&&innerHeight>innerWidth;VW=ROT?innerHeight:innerWidth;VH=ROT?innerWidth:innerHeight;const a=$('app');a.style.width=VW+'px';a.style.height=VH+'px';a.style.transform=ROT?`translateX(${innerWidth}px) rotate(90deg)`:'none';const fit=Math.min(VH/390,VW/800);$('hud').style.zoom=clamp(fit,.5,1.25);$('menus').style.zoom=$('load').style.zoom=clamp(fit,.45,1.9);camera.aspect=VW/VH;camera.updateProjectionMatrix();applyQuality();$('turn').style.display=ROT&&state.mode!=='play'?'block':'none';}

const hemi=new THREE.HemisphereLight(0xd5dcf2,0x3a4058,1.7); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffcf9a,2.0); scene.add(sun);
const rim=new THREE.DirectionalLight(0xdfe6ff,1.15); rim.position.set(-30,35,45); scene.add(rim);

// ================= TEXTURES =================
const loader=new THREE.TextureLoader();
const skyTex={};
function loadSky(key){
  for(const k in skyTex)if(k!==key&&k!==mapKey){skyTex[k].dispose();delete skyTex[k];} // these pictures are large: keep only what is on screen
  if(skyTex[key]) return Promise.resolve(skyTex[key]);
  return new Promise(res=>loader.load(MAPS[key].sky,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;skyTex[key]=t;res(t);},undefined,()=>res(null)));
}
function glowTex(){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(150,190,255,.55)');gr.addColorStop(1,'rgba(80,140,255,0)');
  g.fillStyle=gr;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const glow=glowTex();
const sky=makeSky(scene,skyScene),picks=makePickups(scene,glow),planet=makePlanet(scene),decor=makeDecor(scene,glow),land=makeLanding(scene,glow),works=makeFireworks(scene),race=makeRace(scene),fx=makeFx(scene),foes=makeEnemies(scene,glow,fx);

// ================= NOISE + ROCK GEOMETRY =================
const perm=new Uint8Array(512);{const p=[...Array(256).keys()].sort(()=>Math.random()-.5);for(let i=0;i<512;i++)perm[i]=p[i&255];}
const fade=t=>t*t*t*(t*(t*6-15)+10),lerp=(a,b,t)=>a+(b-a)*t;
function grad(h,x,y,z){const u=h<8?x:y,v=h<4?y:(h===12||h===14?x:z);return((h&1)?-u:u)+((h&2)?-v:v);}
function noise(x,y,z){const X=Math.floor(x)&255,Y=Math.floor(y)&255,Z=Math.floor(z)&255;x-=Math.floor(x);y-=Math.floor(y);z-=Math.floor(z);const u=fade(x),v=fade(y),w=fade(z),A=perm[X]+Y,AA=perm[A]+Z,AB=perm[A+1]+Z,B=perm[X+1]+Y,BA=perm[B]+Z,BB=perm[B+1]+Z;return lerp(lerp(lerp(grad(perm[AA]&15,x,y,z),grad(perm[BA]&15,x-1,y,z),u),lerp(grad(perm[AB]&15,x,y-1,z),grad(perm[BB]&15,x-1,y-1,z),u),v),lerp(lerp(grad(perm[AA+1]&15,x,y,z-1),grad(perm[BA+1]&15,x-1,y,z-1),u),lerp(grad(perm[AB+1]&15,x,y-1,z-1),grad(perm[BB+1]&15,x-1,y-1,z-1),u),v),w);}
const LOD=130;
// each shape comes in two weights: g.far has the same silhouette with far fewer triangles
function rockGeo(seed,detail,smooth){const sp=[rand(.8,1.2),rand(.75,1.05),rand(.8,1.2)],cr=Array.from({length:smooth?0:7},()=>({d:new THREE.Vector3().randomDirection(),r:rand(.16,.42)}));
  const g=rockMesh(seed,detail,smooth,sp,cr);g.far=rockMesh(seed,Math.max(2,Math.round(detail*.4)),smooth,sp,cr);return g;}
function rockMesh(seed,detail,smooth,[sx,sy,sz],craters){
  let g=new THREE.IcosahedronGeometry(1,detail);g.deleteAttribute('normal');g.deleteAttribute('uv');g=mergeVertices(g);
  const p=g.attributes.position,v=new THREE.Vector3();
  const col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);
    let n=noise(v.x*1.3+seed,v.y*1.3,v.z*1.3)*.3+noise(v.x*3+seed,v.y*3,v.z*3)*(smooth?.05:.11)+(smooth?0:noise(v.x*8+seed,v.y*8,v.z*8)*.04);
    n+=Math.max(0,noise(v.x*.9+seed*2,v.y*.9,v.z*.9))*.3;
    let c=.74+noise(v.x*2.2+seed,v.y*2.2,v.z*2.2)*.5+noise(v.x*9,v.y*9+seed,v.z*9)*.3; // painted light and dark patches
    for(const k of craters){const a=v.distanceTo(k.d)/k.r;if(a<1.25){const bowl=a<1?(a*a-1)*.5:0,rim=Math.exp(-Math.pow((a-1)/.16,2))*.16;n+=(bowl+rim)*k.r*.55;c+=bowl*.5+rim*1.6;}}
    c=clamp(c,.3,1.15);col.set([c,c,c*1.02],i*3);
    v.multiplyScalar(1+n);p.setXYZ(i,v.x*sx,v.y*sy,v.z*sz);}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
let rockGeos=[],iceGeos=[],bigGeos=[];
function buildGeos(){
  const d=QUALS[qName].detail;
  rockGeos.forEach(g=>{g.dispose();g.far.dispose();});iceGeos.forEach(g=>{g.dispose();g.far.dispose();});
  bigGeos.forEach(g=>{g.dispose();g.far.dispose();});bigGeos=Array.from({length:4},(_,i)=>rockGeo(90+i*9.3,d*3,false));
  rockGeos=Array.from({length:6},(_,i)=>rockGeo(i*13.1,d,false));
  iceGeos=Array.from({length:3},(_,i)=>rockGeo(50+i*7.7,d*2,true));
}
buildGeos();
const mats={ // simple shading: these cover much of the screen
  ice:new THREE.MeshPhongMaterial({color:MAT.ice.color,emissive:MAT.ice.emissive,emissiveIntensity:.5,shininess:60,specular:0x5a7a90,vertexColors:true}),
  rock:new THREE.MeshLambertMaterial({color:0xb2b3cf,vertexColors:true}),
  iron:new THREE.MeshPhongMaterial({color:0x9a96a6,shininess:45,specular:0x8a8694,vertexColors:true}),
};

const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.15,...o});
// far rocks: every shape and material pair is one draw call, however many rocks there are
const farM={};let batches=[];
function buildBatches(){for(const b of batches){scene.remove(b);b.dispose();}batches=[];for(const k in mats)farM[k]=farM[k]||mats[k].clone();
  for(const [list,ms] of [[rockGeos,['rock','iron']],[bigGeos,['rock','iron']],[iceGeos,['ice']]])for(const g of list){g.batch={};for(const k of ms){const b=new THREE.InstancedMesh(g.far,farM[k],ROCKS);b.count=0;b.frustumCulled=false;scene.add(b);g.batch[k]=b;batches.push(b);}}}
const noFar=()=>batches.forEach(b=>b.count=0);
// see-through copies, one per rock, used only while it passes the camera
const ghost=k=>{let m=k.ghost[k.mat];if(!m){m=k.ghost[k.mat]=mats[k.mat].clone();m.transparent=true;}m.color.copy(mats[k.mat].color);return m;};

// ================= WORLD OBJECTS =================
for(const k in mats){const m=mats[k].clone();m.transparent=true;const o=new THREE.Mesh(rockGeos[0],m);o.visible=false;scene.add(o);} // only so that the see-through look is prepared in advance
buildBatches();
let upg=store.get('upg',{});
let ship=null, shipType=store.get('ship','scout'), mapKey=store.get('map','abyss');
const shipRoot=new THREE.Group();scene.add(shipRoot);
const flames=[];let mounted='';
const shipLight=new THREE.PointLight(0x5f8fff,18,26,1.6);shipLight.position.set(0,.6,5);shipRoot.add(shipLight);
let paintOf=store.get('paint',{});
function mountShip(type,paint=paintOf[type]||'classic'){mounted=type+paint;
  if(ship){shipRoot.remove(ship);}
  flames.forEach(f=>shipRoot.remove(f));flames.length=0;
  ship=buildShip(type,upg[type],paint);shipRoot.add(ship);
  for(const [x,y,z,s] of ship.userData.nozzles){const f=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0x8fb8ff,blending:THREE.AdditiveBlending,depthWrite:false}));
    f.position.set(x*ship.scale.x,y*ship.scale.x,z*ship.scale.x+.1);f.userData.s=s*1.15;shipRoot.add(f);flames.push(f);}
}

// landing pad: only under the ship in the menu
const pad=new THREE.Group();{const ring=(a,b,c,o)=>{const m=new THREE.Mesh(new THREE.RingGeometry(a,b,64),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.rotation.x=-Math.PI/2;pad.add(m);return m;};
  ring(3.5,3.56,0x59c8ff,.9);ring(3.85,3.89,0x59c8ff,.4);ring(0,3.5,0x1b5fa8,.16);ring(2.1,2.13,0x59c8ff,.35);
  for(let i=0;i<24;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(.05,i%6?.18:.42),new THREE.MeshBasicMaterial({color:0x9fe0ff,transparent:true,opacity:.8,depthWrite:false,fog:false,side:THREE.DoubleSide}));const a=i/24*Math.PI*2;m.position.set(Math.cos(a)*4.15,0,Math.sin(a)*4.15);m.rotation.set(-Math.PI/2,0,-a+Math.PI/2);pad.add(m);}
  pad.position.y=-1.75;scene.add(pad);}

// shield bubble, visible when something hits it
const bubble=shieldMesh(3.1);bubble.visible=false;shipRoot.add(bubble);
// muzzle flash
const muzzle=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xffd27a,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));muzzle.scale.set(2.4,2.4,1);shipRoot.add(muzzle);

// dust
// speed streaks: short lines that stretch with speed
const dustGeo=new THREE.BufferGeometry(),dustU={off:{value:0},len:{value:1},c:{value:new THREE.Vector2()}};{const P=new Float32Array(DUST*6),E=new Float32Array(DUST*2);for(let i=0;i<DUST;i++){const x=rand(-60,60),y=rand(-34,34),z=rand(0,420);P.set([x,y,z,x,y,z],i*6);E[i*2+1]=1;}dustGeo.setAttribute('position',new THREE.BufferAttribute(P,3));dustGeo.setAttribute('e',new THREE.BufferAttribute(E,1));}
const dust=new THREE.LineSegments(dustGeo,new THREE.ShaderMaterial({uniforms:dustU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`attribute float e;uniform float off,len;uniform vec2 c;varying float k;void main(){k=1.-e;vec3 p=position;p.z=mod(p.z+off,420.)-400.-e*len;p.x=mod(p.x-c.x+60.,120.)-60.+c.x;p.y=mod(p.y-c.y+34.,68.)-34.+c.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying float k;void main(){gl_FragColor=vec4(vec3(.62,.72,1.)*k*.6,1.);}`}));dust.frustumCulled=false;scene.add(dust);

// asteroids
const rocks=[];
function buildRocks(){rocks.forEach(k=>scene.remove(k.m));rocks.length=0;
  for(let i=0;i<ROCKS;i++){const m=new THREE.Mesh(rockGeos[0],mats.rock);m.visible=false;scene.add(m);rocks.push({m,active:false,r:1,hp:1,maxHp:1,mat:'rock',cls:'small',spin:new THREE.Vector3(),vx:0,vy:0,vz:0,near:false,passed:false,hitCd:0,flash:0,op:1,ghost:{}});}}
buildRocks();
function pickMat(){const mix=MAPS[mapKey].mix,r=Math.random();return r<mix.ice?'ice':r<mix.ice+mix.iron?'iron':'rock';}
function pickSize(){const b=MAPS[mapKey].big,r=Math.random();if(r<b*.18)return'huge';if(r<b)return'large';if(r<b+.38)return'medium';return'small';}
const hunting=()=>!!state.run.m&&state.run.m.type==='hunt'; // hunts bring more targets, no giants and stronger guns
function spawnRock(z,opts={}){
  const k=rocks.find(o=>!o.active);if(!k)return null;
  let cls=opts.cls||pickSize();if(hunting())cls=cls==='huge'?'medium':cls==='small'&&Math.random()<.45?'medium':cls;const mat=opts.mat||pickMat();
  const [a,b]=SIZES[cls];const r=opts.r||rand(a,b);
  k.cls=cls;k.mat=mat;k.r=r;k.active=true;k.passed=false;k.near=false;k.hitCd=0;k.flash=0;k.op=1;
  const base={small:1,medium:4,large:12,huge:60}[cls];k.maxHp=k.hp=base*MAT[mat].hpMul;
  k.geo=mat==='ice'?iceGeos[(Math.random()*iceGeos.length)|0]:r>2?bigGeos[(Math.random()*4)|0]:rockGeos[(Math.random()*rockGeos.length)|0];k.m.geometry=k.geo.far;
  k.m.material=mats[mat];
  const port=camera.aspect<1, lane=port?12:30;
  const aim=!opts.decor&&!opts.at&&Math.random()<Math.min(.36,state.time*.012); // rocks only start aiming at the player after a gentle opening
  let x=aim?state.x+rand(-5,5):rand(-lane-12,lane+12), y=aim?state.y+rand(-4,4):rand(-LY-7,LY+7);
  if(cls==='huge'){x=rand(-lane,lane);y=rand(-LY,LY);}
  if(opts.decor){if(Math.random()<.5)y=(Math.random()<.5?-1:1)*rand(LY+12,LY+34);else x=(Math.random()<.5?-1:1)*rand(lane+18,lane+60);}
  if(opts.at){[x,y]=opts.at;}
  k.m.position.set(x,y,z);k.vx=rand(-1.2,1.2)*(cls==='small'?2:1);k.vy=opts.at?0:rand(-.9,.9);k.vz=opts.vz||0;k.free=!!opts.v;if(opts.v){k.vx=opts.v[0];k.vy=opts.v[1];}
  k.m.scale.setScalar(r);k.m.rotation.set(rand(0,6),rand(0,6),rand(0,6));
  const sp=cls==='small'?1.6:cls==='medium'?.8:cls==='large'?.3:.08;k.spin.set(rand(-sp,sp),rand(-sp,sp),rand(-sp,sp));
  k.m.visible=true;return k;
}

// a rock breaks: pieces of its own colour, dust, and for the big ones smaller rocks that fly on by themselves
const chipCol=mat=>mat==='ice'?0xcfeefc:mat==='iron'?0x8f8b9c:mats.rock.color.getHex();
function shatter(k,push){const p=k.m.position,r=k.r;fx.chips(p,r,chipCol(k.mat),Math.min(46,7+r*7|0),push,1);fx.boom(p,r*1.7+.6,k.mat==='ice'?0xcfeaff:0x8d8790);burst(p,k.mat==='ice'?0xbfe8ff:k.mat==='iron'?0xffe0a0:0xffb980,Math.min(34,8+r*6),r);if(r>2)fx.ring(p,r*4,k.mat==='ice'?0xa8dcff:0xffc890);}
const SPLIT={large:[4,1.0,1.7],huge:[7,2,3.4]};
function split(k,push){const q=SPLIT[k.cls];if(!q)return;const p=k.m.position,n=q[0],a0=rand(0,6);for(let i=0;i<n;i++){const a=a0+i/n*6.283,r=rand(q[1],q[2]),d=k.r*.55,vx=Math.cos(a),vy=Math.sin(a),o=spawnRock(p.z+rand(-.5,.4)*k.r,{cls:r>2.4?'large':'medium',mat:k.mat,r,at:[p.x+vx*d,p.y+vy*d],v:[vx*rand(7,15)+(push?push.x*.3:0)+k.vx,vy*rand(6,12)+(push?push.y*.3:0)+k.vy],vz:rand(-16,2)});if(!o)return;o.free=false;o.hitCd=.35;o.spin.multiplyScalar(3);}}

// sparks / explosions
const SP=500,spPos=new Float32Array(SP*3),spVel=new Float32Array(SP*3),spLife=new Float32Array(SP),spCol=new Float32Array(SP*3);
const spGeo=new THREE.BufferGeometry();spGeo.setAttribute('position',new THREE.BufferAttribute(spPos,3));spGeo.setAttribute('color',new THREE.BufferAttribute(spCol,3));
const spMat=new THREE.PointsMaterial({map:glow,size:1.1,vertexColors:true,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true});
scene.add(new THREE.Points(spGeo,spMat));let spIdx=0;
for(let i=0;i<SP;i++)spPos[i*3+1]=-9999;
const bc=new THREE.Color(),bv=new THREE.Vector3();function burst(p,color,n,spread=1){const c=bc.set(color);for(let i=0;i<n;i++){const j=spIdx++%SP;spPos.set([p.x,p.y,p.z],j*3);const v=bv.randomDirection().multiplyScalar(rand(4,22)*Math.sqrt(spread));spVel.set([v.x,v.y,v.z],j*3);spLife[j]=rand(.4,1.1);spCol.set([c.r,c.g,c.b],j*3);}}
const flashes=[];for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xffb070,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));scene.add(s);flashes.push(s);}let flIdx=0;
function flashAt(p,size,color=0xffb070){const s=flashes[flIdx++%flashes.length];s.position.copy(p);s.material.color.set(color);s.material.opacity=1;s.scale.set(size,size,1);s.userData.grow=size*1.6;}

// projectiles
const BOLTS=60,bolts=[];const boltGeo=new THREE.CapsuleGeometry(.1,1.7,2,6);boltGeo.rotateX(Math.PI/2);const haloGeo=new THREE.CapsuleGeometry(.26,2.3,3,8);haloGeo.rotateX(Math.PI/2);
const boltMat=new THREE.MeshBasicMaterial({color:new THREE.Color(4.2,3.2,1.5)}),haloMat=new THREE.MeshBasicMaterial({color:new THREE.Color(1.1,.55,.08),transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending});
for(let i=0;i<BOLTS;i++){const m=new THREE.Mesh(boltGeo,boltMat);m.add(new THREE.Mesh(haloGeo,haloMat));m.visible=false;scene.add(m);bolts.push({m,life:0,v:new THREE.Vector3()});}let boltIdx=0;
const missiles=[];for(let i=0;i<9;i++){const m=new THREE.Group(),body=rocketMesh();m.add(body);const f=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xffb060,blending:THREE.AdditiveBlending,depthWrite:false}));f.scale.set(3,3,1);f.position.z=1;m.add(f);m.visible=false;scene.add(m);missiles.push({m,f,tip:body.userData.tip,life:0,t:0,puff:0,target:null,vel:new THREE.Vector3()});}
// what the next rocket will follow
const lock=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.strokeStyle='#ff6a4d';g.lineWidth=7;for(let i=0;i<4;i++){g.beginPath();g.arc(64,64,50,i*Math.PI/2+.35,i*Math.PI/2+1.22);g.stroke();}g.fillStyle='#ff6a4d';g.beginPath();g.arc(64,64,5,0,7);g.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const o=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,fog:false}));o.visible=false;scene.add(o);return o;})();
let booms=[]; // explosions still to come

// ship wreck pieces
const wreck=[],tmpM=new THREE.Matrix4();

// ================= AUDIO =================
const snd=makeSound({on:store.get('sound',true),amb:store.get('amb',true)}),at3=p=>({p,x:state.x});
const HEAVY=['breaker','sentinel','hauler','crab'],AMB={glacia:'amb_ice',dune:'amb_desert',amber:'amb_desert',aqua:'amb_ocean',pelagia:'amb_ocean',magma:'amb_lava',verdia:'amb_jungle',neonix:'amb_city',crystara:'amb_crystal'};
const no=()=>snd.play('denied');
// what is heard all the time: engine, wind, the planet's own air. Quiet, and always moving with the ship
function beds(){const r=state.run,m=r.m,w={};
  if(state.mode==='menu')w.hangar=[.5];
  else if(r.phase==='land'){const s=land.s,low=clamp(1-s.alt/45,0,1);w.air=[.55*(1-low*.7)*(s.down?0:1),.9+(1-low)*.2];w.retro=[s.down?0:.35+.65*low,.95+low*.1];w[AMB[m.to]||'amb_desert']=[.25+.75*low];}
  else if(state.mode==='play'&&state.respawn<=0){const v=clamp(state.speed/110,0,1.3),q=r.phase?smooth(.2,.8,r.at/ORBIT):0;w.engine=[(state.hold>0?.3:.32+v*.34)*(1-q*.6),.82+v*.3];
    if(sprinting()&&!state.brake&&state.hold<=0)w.sprint=[.5,.95+v*.1];if(act('drill'))w.drill=[.8];if(q)w.air=[.9*q,.85+q*.25];}
  snd.beds(w);}
let lockOn=null,hpBeat=0,shWas=1,placeWas=0;
function cues(dt){ // small signs that follow the numbers, not an event
  const hp=state.hp/state.maxHp,sh=state.sh/state.maxSh;if(hp<.3&&state.respawn<=0&&!state.run.phase){if((hpBeat-=dt)<=0){hpBeat=hp<.15?4.5:7;snd.play('alarm');}}else hpBeat=0;
  if(sh>=1&&shWas<1)snd.play('shield_up');shWas=sh;
  if(race.on&&state.hold<=0&&state.respawn<=0){const n=race.place(state.dist*10);if(placeWas&&n<placeWas)snd.play('overtake');placeWas=n;}else placeWas=0;}

// ================= STATE =================
const LX=28,LY=12; // flight box half size
const state={mode:'menu',hold:0,run:{mode:'endless',n:0,cargo:100,density:1},x:0,vx:0,y:0,vy:0,ix:0,iy:0,combo:0,comboT:0,evT:22,ev:null,evLeft:0,pickT:6,trailT:3,gateT:14,gems:0,hullMul:1,pw:{},speed:40,target:60,hp:100,maxHp:100,dist:0,score:0,time:0,spawnAcc:0,shake:0,stun:0,
  boost:1,boostT:0,heat:0,overheat:0,fireCd:0,missiles:3,spike:1,spikeT:0,warp:0,warpT:0,invuln:0,firing:false,sh:30,maxSh:30,shHit:0,shLow:0,rkT:12,foeT:40,respawn:0,slowmo:0,sprint:false};
// ---- garage: credits + upgrades (per ship) ----
const km=v=>(v*3.1).toFixed(1);
const UPG=[ // id, name, which number it changes, how to write it
 ['engine','Engine','speed',km],['turn','Thrusters','turn',v=>Math.round(v*100)],['cannon','Cannon','power',v=>v.toFixed(0)+'/s'],
 ['hull','Hull','hull'],['shield','Shield','shield'],['rack','Rocket rack','rockets'],
 ['cargo','Cargo bay','cargo'],['seats','Cabin','seats'],['core','Warp core',null]];
const UPG_COST=[200,450,900,1600,2800];
let credits=store.get('credits',0),gems=store.get('gems',20),parts=store.get('parts',0),usePart=false,owned=store.get('owned',[]);
const lvl=(t,id)=>(upg[t]&&upg[t][id])||0;
// level 0 is the start, level 5 the limit of that ship
const KEYS={speed:'engine',turn:'turn',hull:'hull',shield:'shield',power:'cannon',rockets:'rack',cargo:'cargo',seats:'seats'};
const at=(t,key,L)=>{const [a,b]=RANGE[t][key],v=a+(b-a)*L/5;return key==='speed'||key==='turn'||key==='power'?v:Math.round(v);};
function stats(t){const d=SHIPS[t],v=key=>at(t,key,lvl(t,KEYS[key])),k=1-.08*lvl(t,'core');return{...d,cargo:v('cargo'),seats:v('seats'),hp:v('hull'),shield:v('shield'),speed:v('speed'),handle:v('turn'),power:v('power'),dmg:v('power')/d.fireRate,heatMul:1-.1*lvl(t,'cannon'),missiles:v('rockets'),spikeCd:SKILLS[t].cd*k,spikeDur:SKILLS[t].dur,warpTime:d.warpTime*k};}
function buy(id){const L=lvl(shipType,id);if(L>=5)return;const c=UPG_COST[L];if(usePart&&parts>0){parts--;store.set('parts',parts);if(!parts)usePart=false;}else{if(credits<c)return;credits-=c;}upg[shipType]=upg[shipType]||{};upg[shipType][id]=L+1;store.set('credits',credits);store.set('upg',upg);snd.play('upgrade');}
let def=stats(shipType);
let best=store.get('best',{});
const bestKey=()=>shipType+'/'+mapKey;

// ================= INPUT =================
const keys={};
addEventListener('keydown',e=>{if(e.repeat&&e.code!=='KeyF')return;if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat){if(state.mode==='play'||state.mode==='land')pauseGame();else if(state.mode==='pause')resumeGame();return;}
  keys[e.code]=true;if(state.mode==='land'&&e.code.startsWith('Arrow'))e.preventDefault();if(state.mode!=='play'){if(e.code==='KeyR'&&state.mode==='over'&&!$('over').classList.contains('hide'))start();return;}
  if(e.code.startsWith('Arrow'))e.preventDefault();
  if(e.code==='Space'){e.preventDefault();doBoost();}if(e.code==='KeyQ')doMissile();if(e.code==='KeyE')doSpike();if(e.code==='KeyR')doWarp();if(e.code==='KeyX')doBrake();if(e.code.startsWith('Shift')&&!e.repeat)unbrake();});
addEventListener('keyup',e=>keys[e.code]=false);
// ---- where the buttons are: [side, edge, distance from the side, distance from the edge, size], centre of the button in HUD units ----
// both hands: what is pressed all the time lies under the right thumb with wide gaps; rarer abilities go to the left edge
const LAYOUTS={split:{bFire:['r','b',74,74,98],bBoost:['r','b',186,58,74],bMissile:['r','b',152,154,66],bSprint:['r','b',58,184,62],bSpike:['l','t',54,150,62],bWarp:['l','t',54,232,62]},
  right:{bFire:['r','b',74,74,98],bBoost:['r','b',186,58,74],bMissile:['r','b',154,152,66],bSprint:['r','b',58,184,62],bSpike:['r','b',232,142,60],bWarp:['r','b',140,234,60]}};
LAYOUTS.left=Object.fromEntries(Object.entries(LAYOUTS.split).map(([k,v])=>[k,[v[0]==='r'?'l':'r',...v.slice(1)]]));
let lay=store.get('lay',{name:'split',size:1});
const layNow=()=>({...(LAYOUTS[lay.name]||LAYOUTS.split),...lay.own}),flipped=()=>layNow().bFire[0]==='l';
function applyLay(){for(const [id,[h,v,x,y,z]] of Object.entries(layNow())){const b=$(id).style,q=z*lay.size;b.left=h==='l'?x+'px':'auto';b.right='auto';b.left=h==='l'?x+'px':`calc(100% - ${x}px)`;b.top=v==='t'?y+'px':`calc(100% - ${y}px)`;b.width=b.height=q+'px';b.padding=q*.2+'px';}
  $('hud').classList.toggle('flip',flipped());document.querySelectorAll('[data-lay]').forEach(b=>b.classList.toggle('on',b.dataset.lay===lay.name&&!lay.own));}
function saveLay(){store.set('lay',lay);applyLay();}
{let mv=null;const A=$('abil'),z=()=>+$('hud').style.zoom||1;
  A.addEventListener('pointerdown',e=>{if(!$('hud').classList.contains('edit'))return;const b=e.target.closest('.ab');if(!b)return;e.stopPropagation();e.preventDefault();mv={id:e.pointerId,b:b.id};},true);
  addEventListener('pointermove',e=>{if(!mv||mv.id!==e.pointerId)return;const W=VW/z(),H=VH/z(),x=clamp(cx(e)/z(),36,W-36),y=clamp(cy(e)/z(),36,H-36),r=x>W/2,bt=y>H/2;lay.own={...lay.own,[mv.b]:[r?'r':'l',bt?'b':'t',Math.round(r?W-x:x),Math.round(bt?H-y:y),layNow()[mv.b][4]]};applyLay();});
  addEventListener('pointerup',e=>{if(mv&&mv.id===e.pointerId){mv=null;store.set('lay',lay);}});addEventListener('pointercancel',()=>mv=null);}
// touch: a floating stick with the same two axes as the keys, so both devices fly the same ship
let drag=null;const STICK=62;
const cx=e=>ROT?e.clientY:e.clientX, cy=e=>ROT?innerWidth-e.clientX:e.clientY;
const stick=$('stick');
function dropStick(){drag=null;stick.style.display='none';state.ix=state.iy=0;}
renderer.domElement.addEventListener('pointerdown',e=>{if(state.mode!=='play'&&state.mode!=='land')return;if(e.pointerType==='mouse'){if(e.button===0)state.mouseFire=true;return;}
  if(drag||(flipped()?cx(e)<VW*.38:cx(e)>VW*.62))return;drag={id:e.pointerId,x0:cx(e),y0:cy(e)};stick.style.display='block';stick.style.left=cx(e)+'px';stick.style.top=cy(e)+'px';stick.firstChild.style.transform='none';});
addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;let dx=cx(e)-drag.x0,dy=cy(e)-drag.y0;const l=Math.hypot(dx,dy);
  if(l>STICK){const o=1-STICK/l;drag.x0+=dx*o;drag.y0+=dy*o;dx-=dx*o;dy-=dy*o;stick.style.left=drag.x0+'px';stick.style.top=drag.y0+'px';}
  const m=Math.min(l,STICK)/STICK,k=m<.1?0:Math.pow((m-.1)/.9,1.25)/(m||1);state.ix=dx/STICK*k;state.iy=-dy/STICK*k;stick.firstChild.style.transform=`translate(${dx}px,${dy}px)`;});
addEventListener('pointerup',e=>{if(drag&&drag.id===e.pointerId)dropStick();if(e.pointerType==='mouse')state.mouseFire=false;});
addEventListener('pointercancel',e=>{if(drag&&drag.id===e.pointerId)dropStick();});
addEventListener('contextmenu',e=>e.preventDefault());
function release(){for(const k in keys)keys[k]=false;state.mouseFire=state.btnFire=false;dropStick();}
addEventListener('blur',()=>{release();pauseGame();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){release();pauseGame();}});
function hold(btn,on,off){btn.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();on();if(e.pointerType==='touch'&&navigator.vibrate)try{navigator.vibrate(8);}catch(x){}});if(off){btn.addEventListener('pointerup',off);btn.addEventListener('pointerleave',off);btn.addEventListener('pointercancel',off);}}
hold($('bFire'),()=>state.btnFire=true,()=>state.btnFire=false);
hold($('bBoost'),doBoost);hold($('bBrake'),doBrake);hold($('bSprint'),()=>{state.sprint=!state.sprint;if(state.sprint)unbrake();snd.play('tab');});hold($('bMissile'),doMissile);hold($('bSpike'),doSpike);hold($('bWarp'),doWarp);

// ================= ABILITIES =================
let popT=0;function pop(t,d=1){const p=$('pop');p.textContent=t;p.style.opacity=1;popT=d;}
// Brake: one press stops the ship. The stick, gas, sprint or a warp jump sets it going again
function doBrake(){if(state.mode!=='play'||state.brake||state.hold>0||state.respawn>0||state.run.phase)return;Object.assign(state,{brake:true,brakeFree:false,boostT:0,sprint:false});pop('Full stop');snd.play('brake');for(const s of[-1,1])for(let i=0;i<5;i++){const u=fx.puff(tmp.set(state.x+s*1.1,state.y-.2,-1.4),1.1,.5,0xbfe4ff,0x4a6a90,0,.5,.6);u.v.set(s*5,0,-12-i*2);}}
const unbrake=()=>{if(state.brake){state.brake=false;snd.play('go');}};
function doBoost(){if(state.mode!=='play')return;if(state.boost<1)return no();unbrake();state.boost=0;state.boostT=2;snd.play('boost');}
const tmpA=new THREE.Vector3();
// ships come first, then whatever lies ahead of the nose
function pickTarget(z0,x,y){let best=null,bd=1e9;for(const k of targets()){if(!k.active||k.m.position.z>z0-6||k.m.position.z<-330)continue;const p=k.m.position,ship=k.sh!==undefined,off=Math.hypot(p.x-x,p.y-y),dz=z0-p.z;if(off>k.r+(ship?14:5)+dz*(ship?.3:.09))continue;const d=(ship?-260:0)+off*3.2+dz*.45-Math.min(k.r,8)*6;if(d<bd){bd=d;best=k;}}return best;}
const rk=()=>ROCKETS[shipType];
function doMissile(){if(state.mode!=='play'||state.respawn>0||state.hold>0||state.run.phase)return;if(state.missiles<=0){pop('No rockets. Look among the rocks');no();return;}const q=rk(),n=q.n||1;let main=pickTarget(0,state.x,state.y),got=0;const used=new Set();
  for(let i=0;i<n;i++){const m=missiles.find(o=>!o.m.visible);if(!m)break;got++;state.gun2=-(state.gun2||1);let t=main;if(i){t=null;let bd=1e9;for(const k of targets()){const p=k.m.position;if(used.has(k)||p.z>-10||p.z<-260||k.r<.9)continue;const d=Math.hypot(p.x-state.x,p.y-state.y)*2.2-p.z*.5-(k.sh!==undefined?200:0);if(d<bd){bd=d;t=k;}}}used.add(t);
    const side=n>2?(i-(n-1)/2)*1.5:state.gun2;m.m.position.copy(shipRoot.position).add(tmpA.set(side*1.1,-.7,-.6));m.vel.set(state.vx*.5+side*8,state.vy*.5-7+(n>2?Math.abs(side)*2:0),-34);
    Object.assign(m,{life:4.5,t:0,puff:0,target:t,q,mini:i>0,left:q.pierce||0});m.m.scale.setScalar((q.size||1)*(n>2?.7:1));m.tip.color.set(q.color);m.tip.emissive.set(q.color);m.f.material.color.set(q.color).lerp(tmpC.set(0xffa050),.45);m.m.visible=true;m.f.visible=false;}
  if(got){state.missiles--;snd.play('rocket');}}
// ---- each ship's own ability ----
const act=id=>state.spikeT>0&&SKILLS[shipType].id===id;
const drones=[0,1].map(i=>{const g=new THREE.Group(),b=new THREE.Mesh(new THREE.OctahedronGeometry(.42,1),new THREE.MeshLambertMaterial({color:0xe8f2ff,emissive:0x24507a})),r=new THREE.Mesh(new THREE.TorusGeometry(.62,.07,8,24),new THREE.MeshBasicMaterial({color:new THREE.Color(.6,1.5,2.6)}));g.add(b,r);g.visible=false;g.userData.r=r;scene.add(g);return{g,cd:i*.12};});
function doSpike(){if(state.mode==='play'&&state.spike<1&&state.spikeT<=0)no();if(state.mode!=='play'||state.spike<1||state.respawn>0||state.hold>0||state.run.phase)return;const k=SKILLS[shipType],p=shipRoot.position;state.spike=0;state.spikeT=def.spikeDur;pop(k.name);if(k.id!=='drill')snd.play(k.id);fx.ring(p,11,k.color);burst(p,k.color,40,1.2);
  if(k.id==='phase')state.invuln=Math.max(state.invuln,k.dur+.3);
  if(k.id==='overdrive')state.heat=state.overheat=0;
  if(k.id==='flare')state.wave=0;
  if(k.id==='pulse'){foes.hush();fx.ring(p,60,0x5f9dff);fx.ring(p,34,0xbfe0ff);for(const f of race.on?race.list:foes.list)if(f.active&&f.m.position.z>-430){f.jam=5;if(f.sh>0)shipHit(f,0,true);}}}
function skillTick(dt){const on=act('drones');
  drones.forEach((d,i)=>{d.g.visible=on;if(!on)return;const a=T*2.4+i*Math.PI,p=d.g.position;p.set(state.x+Math.cos(a)*4.6,state.y+Math.sin(a)*2.2+.4,Math.sin(a)*2-.5);d.g.userData.r.rotation.set(T*3,T*2,0);d.cd-=dt;if(d.cd>0)return;
    let best=null,bd=230;for(const k of targets()){const q=k.m.position;if(q.z>-8||q.z<-230||k.cls==='small'||k.cls==='huge')continue;const w=Math.hypot(q.x-p.x,q.y-p.y),e=-q.z*.6+w*1.6-(k.sh!==undefined?150:0);if(w<34&&e<bd){bd=e;best=k;}}
    if(!best){d.cd=.1;return;}d.cd=.24;const b=bolts[boltIdx++%BOLTS],q=best.m.position,t=-q.z/(BV+state.speed);b.m.position.copy(p);b.v.set(q.x+best.vx*t-p.x,q.y+best.vy*t-p.y,q.z+state.speed*t-p.z).normalize().multiplyScalar(BV);b.m.lookAt(tmp2.copy(p).add(b.v));b.life=1;b.m.visible=true;snd.play('shot_light',{v:.45,rate:1.25});});
  if(act('flare')){const a=state.wave,b=state.wave=a+dt*230;for(const k of targets()){const z=-k.m.position.z;if(z<a-6||z>b+k.r)continue;if(k.sh!==undefined)shipHit(k,12);else if(k.cls!=='huge')destroyRock(k,true,tmpA.set(0,0,-20));}
    for(let i=0;i<3;i++){const w=rand(0,6.28),r=6+b*.12;fx.puff(tmp.set(state.x+Math.cos(w)*r,state.y+Math.sin(w)*r*.7,-b),5+b*.03,.4,0xffd060,0xff5a10,1,.8,5);}}}
function doWarp(){if(state.mode!=='play')return;if(state.warp<1)return no();unbrake();state.warp=0;state.warpT=.6;$('warpFx').style.transition='none';$('warpFx').style.opacity=1;
  requestAnimationFrame(()=>{$('warpFx').style.transition='opacity .7s';$('warpFx').style.opacity=0;});
  const jump=state.run.mode==='race'?200:500;for(const k of foes.list)if(k.active)k.t=Math.max(k.t,k.stay);state.dist+=jump*.1;addScore(jump*.2);picks.clear();
  for(const k of rocks){if(!k.active)continue;k.m.position.z+=jump;if(k.m.position.z>-70){k.active=false;k.m.visible=false;}}
  for(let z=-120;z>SP0;z-=9)if(Math.random()<.8*state.run.density*thin())spawnRock(z+rand(-4,4));picks.trail(-150);
  state.invuln=1.2;pop('Warp jump');snd.play('warp');snd.play('warp_out',{wait:.75});}
const aimV=new THREE.Vector3();
// light aim assist: bolts lean toward the nearest rock inside a narrow cone, never the giants you cannot break
const tg=[],targets=()=>{tg.length=0;for(const k of rocks)if(k.active)tg.push(k);for(const k of race.on?race.list:foes.list)if(k.active)tg.push(k);return tg;};
function aimDir(){aimV.set(0,0,-1);let bs=1;for(const k of targets()){if(!k.active||k.m.position.z>-12||k.m.position.z<-260)continue;const p=k.m.position,dz=-p.z,off=Math.max(0,Math.hypot(p.x-state.x,p.y-state.y)-k.r*.6)/dz;const s=off/.085+dz/600+(k.cls==='huge'?.5:0)-(k.sh!==undefined?.7:0);if(off<(k.sh!==undefined?.13:.085)&&s<bs){bs=s;const t=dz/(420+state.speed);aimV.set(p.x+k.vx*t-state.x,p.y+k.vy*t-state.y,-dz).normalize();}}return aimV;}
const GUN={interceptor:2.45,sentinel:1.5,helios:1,voyager:1.3,crab:1.9,xeno:1,hauler:1.1,breaker:.9},BV=460;
function fire(){const d=aimDir(),side=state.gun=-(state.gun||1),ox=side*(GUN[shipType]||.45),n=state.pw.triple>0?[-.07,0,.07]:[0];
  for(const a of n){const b=bolts[boltIdx++%BOLTS];b.m.position.set(state.x+ox,state.y-.1,-2.2);const j=rand(-.004,.004);b.v.set((d.x+a+j)*BV-ox*1.6,(d.y+rand(-.004,.004))*BV,d.z*BV);b.m.lookAt(tmp2.copy(b.m.position).add(b.v));b.life=1;b.m.visible=true;}
  muzzle.position.set(ox,-.1,-2.3);muzzle.material.opacity=1;muzzle.material.rotation=rand(0,6);state.kick=Math.min(.3,(state.kick||0)+.13);
  if(!act('overdrive'))state.heat+=(shipType==='interceptor'?5.4:7)*def.heatMul;if(state.heat>=100){state.heat=100;state.overheat=1.6;pop('Overheated');snd.play('overheat');}
  snd.play(shipType==='xeno'?'shot_alien':HEAVY.includes(shipType)?'shot_heavy':'shot_light',{v:n.length>1?1.15:1});}
// a rocket goes off: any rock dies at once, a ship loses its shield first
const holes=[0,1].map(()=>{const g=new THREE.Group(),c=new THREE.Mesh(new THREE.SphereGeometry(1.7,24,16),new THREE.MeshBasicMaterial({color:0x000000,fog:false})),r=new THREE.Mesh(new THREE.TorusGeometry(3.1,.34,10,48),new THREE.MeshBasicMaterial({color:new THREE.Color(1.7,.8,3),fog:false})),s=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0x9a5aff,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));r.rotation.x=1.2;s.scale.set(17,17,1);g.add(s,c,r);g.visible=false;scene.add(g);return{g,r,t:0};});
function holeTick(dt,flow){for(const h of holes){if(h.t<=0)continue;h.t-=dt;const c=h.g.position;c.z+=flow*.4;h.r.rotation.z+=dt*9;h.g.scale.setScalar(Math.min(1,h.t*2.5)*(1+.06*Math.sin(T*20)));if(h.t<=0||c.z>-6){h.t=0;h.g.visible=false;fx.ring(c,16,0xc08bff);continue;}
    for(const k of targets()){tmp.subVectors(c,k.m.position);const d=tmp.length();if(d>52)continue;if(k.sh!==undefined){k.vx+=tmp.x/d*60*dt;k.vy+=tmp.y/d*60*dt;if(d<6)shipHit(k,30*dt);continue;}if(d<k.r*.7+3.4){destroyRock(k,true,tmpA.copy(tmp).multiplyScalar(2),true);continue;}const f=dt*230/(1+d*.05);k.vx+=tmp.x/d*f;k.vy+=tmp.y/d*f;k.vz+=tmp.z/d*f*.6;}}}
function explode(p,direct,mis={}){const q=mis.q||{},mini=!!mis.mini,b=(q.blast||1)*(q.n>2?.7:1);fx.boom(p,8*b,'fire');flashAt(p,16*b);flashAt(p,8*b,0xffffff);burst(p,q.color||0xffa050,mini?30:70,2.4*b);fx.chips(p,2,0x3a3a44,mini?6:16,null,1.6);if(!q.hole)snd.play(q.n>2?'cluster':(q.blast||1)>1.2?'bigboom':'boom',{...at3(p),v:mini?.6:1.25});state.shake=Math.max(state.shake,clamp((mini?.6:1.1)+p.z/160,.2,1));
  for(const k of targets()){if(!k.active)continue;const d=k.m.position.distanceTo(p)-k.r;if(k.sh!==undefined){if(k===direct)mini?shipHit(k,7):shipHit(k,0,true);else if(d<8*b)shipHit(k,9);if(q.jam&&d<70){k.jam=q.jam;}}
    else if(k===direct||d<1.5*b){if(q.loot&&p.z<-15)picks.trail(p.z,q.loot,clamp(p.x,-20,20),clamp(p.y,-8,8));destroyRock(k,true,tmpA.set(0,0,-30));}else if(d<9*b)damageRock(k,22,p);else if(d<26*b){tmpA.subVectors(k.m.position,p).normalize().multiplyScalar(26*(1-d/26/b)/Math.max(1,k.r*.7));k.vx+=tmpA.x;k.vy+=tmpA.y;k.vz+=tmpA.z;}}
  if(q.jam){fx.ring(p,46,0x5f9dff);snd.play('jammer',at3(p));}
  if(q.cluster)for(let i=0;i<q.cluster;i++){const a=i/q.cluster*6.283;booms.push({t:.12+i*.07,s:4.5,hit:true,p:p.clone().add(new THREE.Vector3(Math.cos(a)*rand(8,13),Math.sin(a)*rand(6,10),rand(-14,4)))});}
  if(q.hole){const h=holes.find(h=>h.t<=0);if(h){h.t=q.hole;h.g.position.copy(p);h.g.visible=true;snd.play('hole',at3(p));}}}
// bullets and rockets against pirates and rivals
function shipHit(k,dmg,rocket=false){const api=k.name?race:foes,p=k.m.position,r=rocket?api.strike(k):api.hurt(k,dmg*(shipType==='sentinel'&&k.cls?2:1));
  if(r==='shield'){fx.ring(p,14,0x7fd0ff);burst(p,0x7fd0ff,50,1.6);flashAt(p,7,0x7fd0ff);pop('Shield broken');addScore(50,1);snd.play('shield_break',at3(p));}
  if(r==='dead'){tmpA.copy(p);blowShip(tmpA,k.vx,k.vy);addScore(k.name?150:250,4);if(!k.name){k.active=k.m.visible=false;state.run.kills=(state.run.kills||0)+1;if(state.run.m&&state.run.m.type==='pirates')state.run.n++;picks.trail(p.z,7,clamp(p.x,-20,20),clamp(p.y,-8,8));if(Math.random()<.45)picks.spawn('ammo',clamp(p.x,-24,24),clamp(p.y,-10,10),p.z-12);}
    pop(k.name?k.name+' is out':'Pirate destroyed +250');state.sh=Math.min(state.maxSh,state.sh+state.maxSh*.25);}}
function blowShip(p,vx=0,vy=0){fx.boom(p,7,'fire');flashAt(p,13);flashAt(p,6,0xffffff);burst(p,0xffb060,90,2.6);fx.chips(p,.8,0x4a4650,26,tmp2.set(vx,vy,-12),1.3);fx.chips(p,.7,0xa33428,12,tmp2,1.3);snd.play('bigboom',at3(p));for(let i=1;i<4;i++)booms.push({t:i*.16+rand(0,.08),s:rand(3,5),p:p.clone().add(new THREE.Vector3(rand(-3,3)+vx*.1*i,rand(-2,2)+vy*.1*i,rand(-6,2)))});}
// ---- score, combo, pickups ----
const mult=()=>Math.min(5,1+Math.floor(state.combo/8))*(state.pw.double>0?2:1);
function addScore(n,link=0){state.score+=n*mult();if(link){state.combo+=link;state.comboT=4;}}
function onPower(kind,p){const d=POWER[kind];burst(p,d.color,26,.7);flashAt(p,3,d.color);pop(d.msg);snd.play(kind==='rocket'||kind==='ammo'?'ammo':'power');addScore(20,2);
  if(d.dur)state.pw[kind]=d.dur;
  if(kind==='repair')state.hp=Math.min(state.maxHp,state.hp+state.maxHp*.35);
  if(kind==='hullx'){if(state.hullMul<2.25){state.hullMul=Math.min(2.25,state.hullMul*1.5);const m=Math.round(def.hp*state.hullMul);state.hp+=m-state.maxHp;state.maxHp=m;state.maxSh=Math.round(def.shield*state.hullMul);}else state.hp=state.maxHp;}
  if(kind==='shield')state.sh=state.maxSh;
  if(kind==='ammo'){if(state.missiles<def.missiles)state.missiles++;else pop('Rocket rack is full');}}
// a chain of crystals climbs a soft five-note scale
const SCALE=[0,2,4,7,9,12].map(n=>.84*2**(n/12)),pickOn={power:onPower,crystal(p){state.gems++;state.sh=Math.min(state.maxSh,state.sh+3);if(state.run.m&&state.run.m.type==='collect')state.run.n++;addScore(10,1);burst(p,0x7ff0ff,5,.2);snd.play('crystal',{exact:true,v:.85+Math.random()*.15,rate:SCALE[Math.min(state.combo,SCALE.length-1)]});},
  gate(p){if(state.run.m&&state.run.m.type==='gates')state.run.n++;state.run.gates=(state.run.gates||0)+1;addScore(100,3);state.boostT=Math.max(state.boostT,1.1);state.spike=Math.min(1,state.spike+.25);state.warp=Math.min(1,state.warp+.25);burst(p,0x66ddff,40,1.4);pop('Gate +100');snd.play('gate');}};
// ---- events: a change of pace every half minute ----
const EVENTS={storm:{name:'Meteor storm',len:9},rush:{name:'Crystal rush',len:10},giants:{name:'Giants ahead',len:11}};
function events(dt){
  const R=state.run,ty=R.m&&R.m.type,go=dt*Math.min(1,state.speed/30); // go: things that lie ahead wait while the ship stands still, or they would pile up in one place
  if(R.mode!=='endless'){ // missions and races keep their own pace
    if(ty==='survive'){state.ev='storm';state.evLeft=9;}
    if(ty==='gates')state.gateT=Math.min(state.gateT,4.2);if(ty==='collect')state.trailT=Math.min(state.trailT,2.6);if(R.mode==='race')state.gateT=Math.min(state.gateT,8);
    if(ty!=='survive')state.evT=99;
  }
  // rockets are rare and lie next to a rock
  if((state.rkT-=go)<=0){state.rkT=ty==='hunt'||ty==='pirates'?rand(11,16):rand(19,28);const x=rand(-19,19),y=rand(-8,8);picks.spawn('ammo',x,y,-420);spawnRock(-424,{cls:'medium',at:[x+rand(3,5)*(Math.random()<.5?-1:1),y+rand(-3,3)],v:[0,0]});}
  // pirates
  if(R.mode!=='race'&&ty!=='hunt'&&ty!=='survive'&&(state.foeT-=dt)<=0){const alive=foes.list.filter(k=>k.active).length;let n=0;
    if(ty==='pirates'){n=Math.min(R.m.n-R.n-alive,Math.min(1+(R.n>1)+(R.n>4),3)-alive);state.foeT=1.6;}
    else if(!alive){n=R.mode==='endless'?1+(state.time>95)+(state.time>190):1+(R.m.n>5);state.foeT=R.mode==='endless'?rand(34,48):rand(45,60);}else state.foeT=4;
    if(n>0){for(let i=0;i<n;i++){const k=foes.spawn(1+Math.min(1,state.time/260));if(k&&ty==='pirates')k.stay=70;}if(!alive){pop('Pirates ahead',1.8);snd.play('pirates');}}}
  if(state.ev){{const e=state.ev==='storm'?dt:go;state.evLeft-=e;state.evTick-=e;}const z=SP0+10;
    if(state.evTick<=0){
      if(state.ev==='storm'){state.evTick=.16;const s=Math.random()<.5?-1:1,V=Math.max(state.speed,55),t=-z/V,w=state.brake?.4:1,tx=state.x+rand(-14,14)*w,ty=state.y+rand(-9,9)*w,vx=s*rand(5,11),vy=rand(-3,-7);spawnRock(z,{cls:Math.random()<.75?'small':'medium',at:[tx-vx*t,ty-vy*t],v:[vx,vy],vz:V-state.speed});}
      if(state.ev==='rush'){state.evTick=1.1;picks.trail(-430,12);}
      if(state.ev==='giants'){state.evTick=.75;const a=rand(0,6.28);spawnRock(z,{cls:Math.random()<.6?'huge':'large',at:[Math.cos(a)*rand(20,30),Math.sin(a)*rand(14,20)],v:[0,0]});if(Math.random()<.5)picks.trail(-430,6,0,0);}}
    if(state.evLeft<=0){state.ev=null;state.evT=rand(20,28);}
  }else if((state.evT-=dt)<=0){const l=Object.keys(EVENTS).filter(k=>k!==state.lastEv);state.ev=state.lastEv=l[(Math.random()*l.length)|0];state.evLeft=EVENTS[state.ev].len;state.evTick=0;pop(EVENTS[state.ev].name);snd.play('load');}
  if((state.pickT-=go)<=0){state.pickT=rand(6,9);const low=state.hp<state.maxHp*.4&&Math.random()<.6;picks.spawn(low?'repair':null,rand(-20,20),rand(-9,9),-420);}
  if((state.trailT-=go)<=0){state.trailT=rand(5,8);picks.trail(-420);}
  if((state.gateT-=go)<=0){state.gateT=rand(13,19);picks.gate(rand(-17,17),rand(-7,7),-420);}
}

// ================= DAMAGE / COLLISIONS =================
function damageRock(k,dmg,p,v){k.hp-=dmg;k.flash=.12;if(v){const f=1.5/Math.max(.6,k.r*k.r);k.vx+=v.x*.02*f;k.vy+=v.y*.02*f;k.vz=Math.max(-26,k.vz-5*f);k.spin.x+=rand(-1,1)*f;k.spin.y+=rand(-1,1)*f;}
  if(k.hp<=0)destroyRock(k,true,v&&tmpA.copy(v).multiplyScalar(.05));else if(p){snd.play('crack',at3(p));burst(p,0xffd8a0,6,.35);fx.chips(p,.35,chipCol(k.mat),2,null,.8);flashAt(p,1.3,0xffe0a0);}}
function destroyRock(k,reward,push,whole){if(!k.active)return;const p=k.m.position;if(reward&&k.cls!=='small'&&state.run.m&&state.run.m.type==='hunt')state.run.n++;const pts={small:10,medium:25,large:100,huge:300}[k.cls];
  if(reward){addScore(pts,1);if(k.r>1.1&&Math.random()<(k.r>2?.5:.12)&&p.z<-15)picks.spawn(null,clamp(p.x,-26,26),clamp(p.y,-11,11),p.z);if(p.z<-15&&k.cls!=='small'&&(shipType==='crab'||k.r>2))picks.trail(p.z,shipType==='crab'?5:3,clamp(p.x,-20,20),clamp(p.y,-8,8));}
  shatter(k,push);if(k.r>2)flashAt(p,k.r*3);snd.play(k.r>3?'bigrock':k.mat==='ice'?'ice':k.mat==='iron'?'iron':'rock',{...at3(p),v:clamp(.55+k.r*.2,.6,1.3),rate:clamp(1.18-k.r*.07,.8,1.15)});k.active=false;k.m.visible=false;if(!whole)split(k,push);}
function hurt(n,why){if(state.invuln>0||state.respawn>0||act('bulwark'))return;state.combo=0;const total=n;
  if(state.sh>0){const a=Math.min(state.sh,n);state.sh-=a;n-=a;state.shHit=.45;snd.play(state.sh<=0?'shield_break':'shield',{v:clamp(.6+total/50,.6,1.2)});if(state.sh<=0){state.sh=0;pop('Shield down. Collect crystals');burst(shipRoot.position,0x6fc6ff,50,1.2);fx.ring(shipRoot.position,9,0x6fc6ff);state.invuln=Math.max(state.invuln,.5);}}
  state.run.cargo=Math.max(0,state.run.cargo-Math.min(45,(n+(total-n)*.35)*.55*(state.run.m&&state.run.m.frag||1)));state.shake=Math.max(state.shake,Math.min(1.3,.25+total/50));if(n<=0)return;snd.play('hull',{v:clamp(.6+n/50,.65,1.3)});
  state.hp-=n;$('dmgFx').style.transition='none';$('dmgFx').style.opacity=Math.min(1,.3+n/60);requestAnimationFrame(()=>{$('dmgFx').style.transition='opacity .6s';$('dmgFx').style.opacity=0;});
  if(state.hp<=0){state.hp=0;gameOver(why);}}
const foeOn={shot(p){snd.play('enemy_shot',p?at3(p):{});},warn(){pop('Rocket incoming');snd.play('missile');},
  bolt(p){burst(p,0xff7a5a,10,.5);flashAt(p,2.5,0xff6a4a);hurt(state.run.m&&state.run.m.free?5:7,'Shot down by pirates');},
  rocket(p){fx.boom(p,6,'fire');flashAt(p,12);snd.play('boom',{v:1.2});state.shake=1;if(state.invuln>0||act('drill')||act('bulwark'))return;if(state.sh>0)hurt(state.sh,'');else hurt(9999,'Hit by a rocket');}};
function collide(k,dx,dy){
  if(state.invuln>0&&!act('drill'))return;
  const sp=act('drill');
  if(act('bulwark')&&k.cls==='huge'){const l=Math.hypot(dx,dy)||1;state.vx=-dx/l*50;state.vy=-dy/l*36;k.hitCd=.6;state.shake=.8;return;}
  if(sp||act('bulwark')){destroyRock(k,true);state.shake=Math.max(state.shake,k.r>3?.8:.3);return;}
  const c=k.cls,m=k.mat;
  if(c==='huge'){if(state.sh<=0)return hurt(9999,'Hit a giant asteroid');state.sh=0;state.shHit=.45;const nl=Math.hypot(dx,dy)||1;hurt(state.maxHp*.45,'Hit a giant asteroid');state.vx=-dx/nl*62;state.vy=-dy/nl*46;state.stun=.5;state.invuln=Math.max(state.invuln,1.4);k.hitCd=2;state.speed*=.5;fx.ring(shipRoot.position,12,0x6fc6ff);pop('Shield broken');return;}
  if(c==='small'){destroyRock(k,false);if(m==='ice'){hurt(5);state.speed*=.9;}else if(m==='iron'){hurt(18);state.vx+=Math.sign(dx||1)*-10;}else{hurt(10);}return;}
  const dir=Math.sign(dx)||1; // dx = rock.x - ship.x
  if(c==='medium'){
    if(m==='ice'){destroyRock(k,false);hurt(12);state.speed*=.85;return;}
    const n=m==='iron'?40:25;hurt(n);const nl=Math.hypot(dx,dy)||1,f=m==='iron'?34:26;state.vx=-dx/nl*f;state.vy=-dy/nl*f*.8;k.vx=dx/nl*14;k.vy=dy/nl*14;state.invuln=Math.max(state.invuln,.5);k.hitCd=.8;k.m.position.x+=dir*1.5;state.speed*=.8;
    burst(k.m.position.clone().lerp(shipRoot.position,.5),0xffe0b0,16,.6);snd.play(m==='iron'?'iron':'rock',{v:1.1,rate:.85});
    if(m==='rock'&&Math.random()<.35){destroyRock(k,false);}
    return;}
  // large
  hurt(60,'Hull crushed by an asteroid');const nq=Math.hypot(dx,dy)||1;state.vx=-dx/nq*40;state.vy=-dy/nq*28;state.stun=.7;state.invuln=Math.max(state.invuln,1);k.vx=dx/nq*6;k.vy=dy/nq*6;k.hitCd=1.2;state.speed*=.6;
  burst(k.m.position.clone().lerp(shipRoot.position,.6),0xffd0a0,30,1);snd.play('bigrock');
}

// ================= FLOW =================
const SCREENS=['home','galaxy','btnEd','missions','sectors','garage','daily','shot','codex','settings','sounds','brief','paused','over'];
let screenId='home';
function setScreen(id){if(screenId==='shot'&&id!=='shot')shot.close();screenId=id;if(state.mode==='menu'&&id!=='codex'&&id!=='garage'&&mounted!==shipType+(paintOf[shipType]||'classic'))mountShip(shipType);for(const s of SCREENS)$(s).classList.toggle('hide',s!==id);$('hud').classList.toggle('hide',id!==null&&id!=='btnEd');$('hud').classList.toggle('edit',id==='btnEd');$('turn').style.display=ROT&&id==='home'?'block':'none';}
async function enterMap(){const m=MAPS[mapKey];const t=await loadSky(mapKey);if(t)sky.setMap(mapKey,m,t);
  decor.setMap(mapKey);mapLight();}
function mapLight(){$('hud').classList.remove('landing');const m=MAPS[mapKey];land.end();decor.show(true);decor.lift(0);sun.intensity=2;hemi.intensity=1.7;rim.intensity=1.15;dust.visible=true;sky.show(true);$('flash').style.opacity=0;
  scene.fog.density=FOG;scene.fog.color.set(m.fog);sun.color.set(m.light);sun.position.set(...m.lightDir);mats.rock.color.set(m.rock);farM.rock.color.set(m.rock);}
// one door into every mode: {mode:'endless'|'race', map} or {mode:'mission', m}
let cfg={mode:'endless'},busy=false;
// Shows every hidden thing for one frame, so that shapes, pictures and effects are already on the graphics card when they are first needed.
// Without it each new rock shape, pirate or moon stopped the picture for a moment in the middle of a flight.
function warmAll(landing){if(cfg.mode!=='race')foes.prep();const box=new THREE.Group(),add=(g,m)=>{const o=new THREE.Mesh(g,m);o.position.set(0,0,-50);box.add(o);};
  for(const g of [...rockGeos,...bigGeos,...iceGeos]){const m=iceGeos.includes(g)?mats.ice:mats.rock;add(g,m);add(g.far,m);}decor.models(add);scene.add(box);
  for(const t of picks.pictures())renderer.initTexture(t);
  const was=[],show=o=>{if(o===land.group&&!landing)return;was.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false;o.children.forEach(show);};scene.children.forEach(show);
  const counts=batches.map(b=>b.count);batches.forEach(b=>b.count=Math.max(1,b.count));composer.render();batches.forEach((b,i)=>b.count=counts[i]);
  for(const [o,v,f] of was){o.visible=v;o.frustumCulled=f;}scene.remove(box);}
const wait=ms=>new Promise(r=>setTimeout(r,ms)),frame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
const TIPS=['Crystals refill your shield','Hold Shift, or tap the sprint button, to fly faster for free','Rockets lie next to asteroids. Take them one by one','A near miss gives points and a little shield','The first rocket breaks a shield, the second the ship','Daily gifts and Gravity Shot give diamonds for new paint'];
const bar=v=>$('ldBar').style.transform=`scaleX(${v})`;
// Everything slow happens behind this screen: pictures are unpacked, effects prepared, and the device is timed to choose the sharpness before the flight, not during it
async function go(c){if(busy)return;busy=true;const m=c.m,key=m?m.map:c.map||mapKey,mp=MAPS[key],k=SKILLS[shipType],r=ROCKETS[shipType],t0=performance.now();snd.init();snd.play('load');
  $('ldPic').style.backgroundImage=`url(assets/th/sky_${key}.jpg)`;$('ldInfo').innerHTML=`<h2>${m?m.name:c.mode==='race'?'Race':'Endless'}</h2><p>${mp.name}${m&&m.from?` · ${PLANETS[m.from]} to ${PLANETS[m.to]}`:m?' · '+GOAL[m.type](m):''}</p>`;
  $('ldShip').innerHTML=`<div>${icon(k.id)}<b>${k.name}</b><span>${k.text}</span></div><div>${icon('missile')}<b>${r.name}</b><span>${r.text}</span></div>`;$('ldTip').textContent=TIPS[(Math.random()*TIPS.length)|0];bar(0);$('load').classList.add('on');await wait(380);
  try{cfg=c;mapKey=key;store.set('map',mapKey);loading=true;
    await Promise.all([snd.load('fly'),m&&m.to&&snd.load('land',n=>!n.startsWith('amb_')||n===AMB[m.to]),enterMap(),m&&m.to&&planet.load(m.to),m&&m.to&&land.load()]);bar(.35);$('ldPic').style.backgroundImage=`url(${mp.sky})`;await frame();
    for(const t of [skyTex[mapKey],m&&planet.tex[m.to]])if(t)renderer.initTexture(t);bar(.5);await frame();
    if(m&&m.to){land.prep(m.to,planet.tex[m.to]);bar(.6);await frame();}
    start(true);step(.001);renderer.setRenderTarget(composer.main);await ready(renderer.compileAsync(scene,camera));renderer.setRenderTarget(composer.sky);await ready(renderer.compileAsync(skyScene,camera));renderer.setRenderTarget(null);bar(.8);await frame();
    warmAll(!!(m&&m.to));await frame();works.warm();await tune();works.stop();bar(1);
    const left=1500-(performance.now()-t0);if(left>0)await wait(left);
  }finally{busy=loading=false;last=0;$('load').classList.remove('on');}}
const ready=p=>Promise.race([p.catch(()=>{}),wait(5000)]); // never wait for ever
const px1=new Uint8Array(4),timed=()=>{const gl=renderer.getContext(),t=performance.now();composer.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px1);return performance.now()-t;};
async function tune(){let ms=1e9;for(let i=0;i<5;i++){const t=timed();if(i>1)ms=Math.min(ms,t);bar(.8+i*.035);await frame();}
  if(!store.get('tune',true))return;const want=clamp(Math.round(Math.sqrt(10.5/(ms/(dyn*dyn)))*10)/10,.6,cap);if(Math.abs(want-dyn)>.05){dyn=want;applyQuality();timed();}adapt=true;}
function start(fresh){fresh=fresh===true;state.brake=false;
  mapLight();works.stop();holes.forEach(h=>{h.t=0;h.g.visible=false;});
  snd.init();
  def=stats(shipType);mountShip(shipType);shipRoot.visible=true;
  wreck.forEach(w=>scene.remove(w.m));wreck.length=0;
  rocks.forEach(k=>{k.active=false;k.m.visible=false;});missiles.forEach(m=>m.m.visible=false);bolts.forEach(b=>b.m.visible=false);fx.clear();foes.clear();booms=[];lock.visible=false;
  const m=cfg.m;state.run={mode:cfg.mode,m,phase:'',at:0,n:0,gates:0,cargo:100,limit:m&&m.time||0,density:m?m.density*(m.type==='hunt'?1.3:.8):cfg.mode==='race'?.6:.47,downs:0};
  Object.assign(state,{mode:'play',hold:cfg.mode!=='race'?3:fresh?10:5,x:0,vx:0,y:0,vy:0,combo:0,comboT:0,ev:null,evT:22,evLeft:0,evTick:0,pickT:5,trailT:1,gateT:m&&m.type==='gates'?.5:12,gems:0,hullMul:1,pw:{},speed:50,target:62*def.speed,hp:def.hp,maxHp:def.hp,dist:0,score:0,time:0,spawnAcc:0,shake:0,stun:0,boost:1,boostT:0,heat:0,overheat:0,fireCd:0,missiles:1,maxSh:def.shield,sh:def.shield,shHit:0,rkT:m&&(m.type==='hunt'||m.type==='pirates')?4:11,foeT:m?m.type==='pirates'?3:m.type==='deliver'?m.n>=4?rand(16,24):999:m.type==='collect'?45:999:36,respawn:0,slowmo:0,sprint:false,spike:1,spikeT:0,warp:.3,warpT:0,invuln:3});
  release();picks.clear();camReset();picks.trail(-170,16,0,0);race.stop();planet.hide();tickCount(state.hold);$('bSpike').firstElementChild.outerHTML=icon(SKILLS[shipType].id);$('bSpike').style.setProperty('--k',SKILLS[shipType].color);$('bSpike').setAttribute('aria-label',SKILLS[shipType].name);
  if(cfg.mode==='race'){race.order=0;race.start(def.speed*1.06);}
  if(m&&m.type==='deliver')planet.show(m.to);
  for(let z=-260;z>SP0;z-=8/state.run.density)spawnRock(z+rand(-4,4));
  for(let z=-60;z>SP0;z-=34)spawnRock(z,{decor:true,cls:Math.random()<.5?'large':'medium'});
  $('goal').style.display=cfg.mode==='endless'?'none':'flex';$('gIcon').innerHTML=icon(m?m.type:'race');$('gBar').innerHTML='<i></i>'+(race.on?race.list.map(k=>`<u style="background:${k.col}"></u>`).join('')+'<u style="background:#fff;width:13px;height:13px;top:-4px"></u>':'');$('gTime').classList.remove('low');
  hudT=0;if(m)pop(GOAL[m.type](m),2.6);
  setScreen(null);
}
// the countdown: 10 seconds before a race, 3 before the rest
function tickCount(n){const c=$('count'),race=state.run.mode==='race';if(n<0){c.innerHTML='';return;}const big=n<=3;c.innerHTML=(race&&n>0&&n<=5?`<div class="lamps">${[5,4,3,2,1].map(i=>`<i class="${n<=i?'on':''}"></i>`).join('')}</div>`:race&&n>5?'<small>Get ready</small>':'')+`<b class="${n?big?'big':'':'go2'}">${n||'GO'}</b>`;
  snd.play(n?race&&big?'tick3':'tick':'start',{exact:true,v:n||race?1:.6});if(!n){fx.ring(shipRoot.position,14,0x9fe0ff);state.shake=Math.max(state.shake,.5);}}
const ORBIT=7.5; // seconds from the edge of the air to the clouds
// a delivery gets quieter towards the end: fewer and fewer rocks, and none at all when the planet is near
const thin=()=>{const m=state.run.m;return m&&m.type==='deliver'?smooth(650,2700,(m.n-state.run.n)*1000):1;};
// goal of the current run, every frame
function runTick(dt){const r=state.run,m=r.m;
  if(r.mode==='race'){if(state.dist*10>=LENGTH)finish(true);return;}
  if(!m)return;
  if(r.phase){if((r.at+=dt)>ORBIT)touchdown();return;}
  if(m.type==='deliver')r.n=Math.min(m.n,state.dist/100);if(m.type==='survive')r.n=Math.min(m.n,state.time);
  if(m.type==='deliver'&&r.cargo<=0)return finish(false,m.load==='people'?'The passengers want their money back':'The cargo was destroyed');
  if(r.n>=m.n&&m.type==='deliver'){r.phase='orbit';state.time=Math.min(state.time,r.limit||1e9);state.invuln=99;state.boostT=0;state.pw={};picks.clear();foes.clear();lock.visible=false;const L=LOOK[m.to]||LOOK.dune;planet.haze(L.haze);r.haze=L.haze;$('flash').style.background=hex(L.haze);pop('Entering the atmosphere',2.4);return;}
  if(r.n>=m.n)return finish(true);
  if(r.limit&&state.time>=r.limit)finish(false,'Out of time');}
const hex=c=>'#'+new THREE.Color(c).getHexString();
// ---- landing: its own small scene instead of the asteroid field ----
function touchdown(){$('hud').classList.add('landing');state.mode='land';release();const m=state.run.m;state.run.phase='land';state.vx=state.vy=0;
  rocks.forEach(k=>{k.active=false;k.m.visible=false;});bolts.forEach(b=>b.m.visible=false);missiles.forEach(b=>b.m.visible=false);picks.clear();fx.clear();noFar();drones.forEach(d=>d.g.visible=false);holes.forEach(h=>{h.t=0;h.g.visible=false;});planet.hide();decor.show(false);sky.show(false);dust.visible=false;state.invuln=0;state.ev=null;if(ship)ship.visible=true;
  land.begin(m.to,planet.tex[m.to],m);scene.fog.color.set(land.s.haze);scene.fog.density=.0026;sun.color.set(0xfff2dc);sun.position.set(30,60,45);sun.intensity=land.s.light;hemi.intensity=.75;rim.intensity=.3;rig.x=land.s.x;
  const f=$('flash');f.style.transition='none';f.style.opacity=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='opacity 1.1s';f.style.opacity=0;}));pop('Steer over the ring',2.6);}
function dustRing(s,n){for(let i=0;i<n;i++){const a=rand(0,6.28),r=rand(2,3.6);const u=fx.puff(tmp.set(s.x+Math.cos(a)*r,FLOOR+.9,s.z+Math.sin(a)*r),rand(1.2,2),.9,s.haze,s.haze,0,.35,.1);u.v.set(Math.cos(a)*7,.6,Math.sin(a)*7);}}
function landStep(dt){const s=land.s,[ix,iy]=steer(),ev=land.update(dt,ix,iy,def.handle),y=FLOOR+CLEAR+s.alt,near=clamp(1-s.alt/10,0,1);
  shipRoot.position.set(s.x,y+(s.down?0:Math.sin(T*1.6)*.1),s.z);const e=1-Math.exp(-7*dt);rig.pr+=(clamp(-s.vx*.05,-.4,.4)-rig.pr)*e;rig.px+=((s.down?0:clamp(s.vz*.03,-.25,.25)+.1*(1-near))-rig.px)*e;shipRoot.rotation.set(rig.px,0,rig.pr);
  jetUniforms.time.value=T;const p=s.down?Math.max(.05,.6-s.down):.75;jetUniforms.power.value+=(p-jetUniforms.power.value)*Math.min(1,dt*5);flames.forEach(f=>{const q=f.userData.s*(s.down?Math.max(.15,1-s.down):1);f.scale.set(q,q,1);});shipLight.intensity=6;bubble.visible=false;ship.userData.spike.visible=false;
  if(!s.down&&s.alt<8&&Math.random()<dt*14)dustRing(s,1);
  if(ev==='touch'){const r=state.run,o=s.off;r.land=o<1.7?2:o<4?1:0;const t=['Landed','Good landing','Perfect landing'][r.land];pop(t,2);snd.play('touch',{v:r.land?1:1.3});state.shake=Math.max(state.shake,r.land?.25:.7);dustRing(s,12);if(navigator.vibrate)try{navigator.vibrate(30);}catch(e){}}
  // the party starts only once the ship stands still
  if(s.down>1&&!state.run.party){state.run.party=true;snd.play('cheer',{exact:true});works.start(s.x,FLOOR+1,s.z,{rise:()=>snd.play('fw_up'),boom:()=>snd.play('fw',{v:rand(.6,1)})});}
  {const d=1-.62*smooth(.7,2,s.down);land.dusk(d);sun.intensity=s.light*d;hemi.intensity=.75*d;scene.fog.color.set(s.haze).multiplyScalar(d);works.update(dt,composer.main.height*.95);}
  if(s.down>5.4&&state.mode==='land')finish(true);
  sparks(dt,0);
  state.shake=Math.max(0,state.shake-dt*1.6);const sh=state.shake*state.shake*.9;camera.fov+=(55-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix();
  rig.x+=(s.x*.72-rig.x)*Math.min(1,dt*3.2);const hi=clamp(s.alt/40,0,1),far=smooth(60,190,s.alt);const lo=smooth(0,2.2,s.down);camera.position.set(rig.x+Math.sin(T*.5)*.3+Math.sin(T*47)*sh+lo*2.5,y+5+hi*7-lo*2.4,s.z+14.5+hi*5-lo*1.5);camera.lookAt(rig.x+(s.x-rig.x)*.4,y-1.2-hi*9+lo*2.6+far*5+smooth(1,2.4,s.down)*3.6,s.z-3-hi*5-far*14);camera.rotateZ(rig.pr*.12);hudTick(dt);}
const mmss=t=>{t=Math.max(0,Math.ceil(t));return (t/60|0)+':'+String(t%60).padStart(2,'0');};
function goalHud(){const r=state.run,m=r.m,B=$('gBar');if(r.mode==='endless')return;
  if(r.mode==='race'){const p=state.dist*10,n=race.place(p);$('gText').textContent=['1st','2nd','3rd','4th','5th','6th'][n-1]+' of 6';B.firstChild.style.transform=`scaleX(${Math.min(1,p/LENGTH)})`;race.list.forEach((k,i)=>B.children[i+1].style.left=Math.min(100,k.p/LENGTH*100)+'%');B.lastChild.style.left=Math.min(100,p/LENGTH*100)+'%';$('gTime').textContent=mmss(state.time);return;}
  const left=r.limit-state.time;
  if(r.phase){$('gText').textContent=r.phase==='orbit'?`Approaching ${PLANETS[m.to]}`:land.s.down?`Landed on ${PLANETS[m.to]}`:`Altitude ${Math.round(land.s.alt*22)} m`;B.firstChild.style.transform=`scaleX(${r.phase==='orbit'?1:clamp(1-land.s.alt/TOP,0,1)})`;$('gTime').textContent='';return;}
  $('gText').textContent=m.type==='deliver'?`${PLANETS[m.to]} ${Math.max(0,m.n-r.n).toFixed(1)} km · ${m.load==='people'?'comfort':'cargo'} ${Math.ceil(r.cargo)}%`:m.type==='survive'?'Survive the storm':`${{collect:'Crystals',gates:'Gates',hunt:'Asteroids',pirates:'Pirates'}[m.type]} ${Math.min(r.n,m.n)} / ${m.n}`;
  B.firstChild.style.transform=`scaleX(${Math.min(1,r.n/m.n)})`;$('gTime').textContent=mmss(m.type==='survive'?m.n-state.time:left);$('gTime').classList.toggle('low',!!r.limit&&left<11);}
function pauseGame(){if(state.mode!=='play'&&state.mode!=='land')return;release();state.back=state.mode;state.mode='pause';const m=state.run.m;$('pGoal').textContent=m?m.name+': '+GOAL[m.type](m):state.run.mode==='race'?'Race, '+MAPS[mapKey].name:'Endless, '+MAPS[mapKey].name;setScreen('paused');}
function resumeGame(){if(state.mode!=='pause')return;state.mode=state.back||'play';state.invuln=Math.max(state.invuln,.8);setScreen(null);}
// the ship comes apart
function wreckShip(){shipRoot.visible=false;state.shake=1.4;state.slowmo=.55;snd.play('wreck',{exact:true});
  const p=shipRoot.position.clone();blowShip(p,state.vx,state.vy);burst(p,0x9fc0ff,60,2);ship.updateMatrixWorld(true);
  for(const o of ship.userData.parts){const m=new THREE.Mesh(o.geometry,o.material);tmpM.multiplyMatrices(ship.matrixWorld,o.matrix).decompose(m.position,m.quaternion,m.scale);scene.add(m);
    wreck.push({m,v:new THREE.Vector3().subVectors(m.position,p).normalize().multiplyScalar(rand(4,14)).add(new THREE.Vector3(rand(-3,3)+state.vx*.4,rand(-2,4)+state.vy*.4,rand(-9,3))),spin:new THREE.Vector3(rand(-4,4),rand(-4,4),rand(-4,4)),life:rand(1.8,3),puff:0});}}
function gameOver(why){if(state.mode!=='play')return;wreckShip();
  // a race goes on: out for a moment, then back a little way behind
  if(state.run.mode==='race'){state.run.downs++;state.respawn=1.7;state.hp=1;state.sh=0;state.boostT=0;lock.visible=false;release();pop('Destroyed. Back in a moment',1.6);return;}
  state.mode='over';conclude(false,why||'Hull destroyed');}
function respawn(){Object.assign(state,{respawn:0,hp:state.maxHp,sh:state.maxSh,dist:Math.max(0,state.dist-10),speed:24,x:0,y:0,vx:0,vy:0,stun:0,invuln:3,heat:0,overheat:0});shipRoot.visible=true;camReset();for(const k of rocks)if(k.active&&k.m.position.z>-70){k.active=false;k.m.visible=false;}fx.ring(shipRoot.position,10,0x9fe0ff);snd.play('respawn');}
function finish(win,why){if(state.mode!=='play'&&state.mode!=='land')return;if(win){state.mode='won';state.boostT=0;foes.clear();lock.visible=false;flashAt(shipRoot.position,6,0x9fe0ff);}else state.mode='over';conclude(win,why);}
let loc=store.get('loc','dune'),runs=store.get('runs',0),log=store.get('log',{});if(!WORLD[loc])loc='dune';
let done=store.get('missions',{}),raceBest=store.get('race',{});
const mstars=id=>done[id]||0,open=i=>i<=MISSIONS.filter(m=>mstars(m.id)).length+1,total=()=>MISSIONS.reduce((a,m)=>a+mstars(m.id),0);
function conclude(win,why){
  release();{const good=win&&(state.run.mode!=='race'||race.place(state.dist*10)<4);snd.play(good?'win':'lose',{exact:true,wait:win?.15:.9});}const r=state.run,m=r.m,sc=Math.floor(state.score);let pay=Math.floor(sc/20)+state.gems+(r.kills||0)*40,title,line='',st=-1;
  if(m){title=m.free?win?'Delivered':'Delivery failed':win?'Mission complete':'Mission failed';if(win&&m.free){st=stars(m,{hull:state.hp/state.maxHp,cargo:r.cargo});pay+=Math.round(m.pay*r.cargo/100);loc=m.to;runs++;store.set('loc',loc);store.set('runs',runs);}else if(win){st=stars(m,{hull:state.hp/state.maxHp,left:r.limit-state.time,cargo:r.cargo,gems:state.gems});const old=mstars(m.id);pay+=old?Math.round(m.pay*.25):m.pay;if(st>old){done[m.id]=st;store.set('missions',done);}}else st=0;line=win?m.name:why;if(win&&r.land){const b=Math.round(m.pay*.1*r.land);pay+=b;line+=` · ${r.land===2?'Perfect':'Good'} landing +${b}`;}}
  else if(r.mode==='race'){const n=race.place(state.dist*10);title=['1st place','2nd place','3rd place','4th place','5th place','6th place'][n-1];pay+=PRIZE[n-1];line=MAPS[mapKey].name+' · '+mmss(state.time);if(!raceBest[mapKey]||n<raceBest[mapKey]){raceBest[mapKey]=n;store.set('race',raceBest);}}
  else{const b=best[bestKey()]||0;if(sc>b){best[bestKey()]=sc;store.set('best',best);}title=sc.toLocaleString();line='Best '+Math.max(sc,b).toLocaleString()+' · '+SHIPS[shipType].name+' · '+MAPS[mapKey].name;}
  const lg=log[shipType]||(log[shipType]={f:0,km:0});lg.f++;lg.km+=state.dist/100;store.set('log',log);credits+=pay;store.set('credits',credits);
  $('overWhy').textContent=m?'':r.mode==='race'?'Finish':why;$('final').textContent=title;$('final').style.color=m&&!win?'#ff7a66':'';$('overBest').textContent=line;$('earned').textContent='+'+pay.toLocaleString()+' credits';
  $('overStars').innerHTML=st<0?'':[1,2,3].map(i=>icon('star',i<=st?'on':'')).join('');
  const i=m?MISSIONS.indexOf(m):-1,nx=win&&i>=0&&MISSIONS[i+1],fd=win&&m&&m.free;$('nextM').style.display=nx?'':'none';$('again').style.display=fd?'none':'';$('again').className=nx?'ghost':'go';$('back').className=fd?'go':'ghost';$('back').innerHTML=icon(m&&m.free?'map':'home')+(m&&m.free?'Star map':'Menu');
  const run=state.run;setTimeout(()=>{if(state.run===run&&(state.mode==='over'||state.mode==='won')){setScreen('over');for(let i=0;i<st;i++)snd.play('star',{exact:true,wait:.25+i*.3,rate:1+i*.12});}},win?1700:1400);}
function toMenu(id='home'){state.mode='menu';works.stop();noFar();holes.forEach(h=>{h.t=0;h.g.visible=false;});$('count').innerHTML='';fx.clear();foes.clear();booms=[];lock.visible=false;missiles.forEach(b=>b.m.visible=false);bolts.forEach(b=>b.m.visible=false);mapLight();camera.up.set(0,1,0);mountShip(shipType);shipRoot.visible=true;picks.clear();race.stop();planet.hide();wreck.forEach(w=>scene.remove(w.m));wreck.length=0;rocks.forEach(k=>{k.active=false;k.m.visible=false;});renderMenus();setScreen(id);}

// ================= MENUS =================
setTimeout(()=>snd.get('ui'),1500);setTimeout(()=>snd.get('fly'),4000);
let pick='endless',briefM=null,mPage=0;
// ---- every sound of the game in a list, to hear them one by one ----
const SOUNDS={Flight:{engine:'Engine',sprint:'Sprint',boost:'Boost',brake:'Brake',go:'Start again',warp:'Warp jump',warp_out:'Warp end',near:'Near miss',pass:'Giant rock passes'},
  Weapons:{shot_light:'Light guns',shot_heavy:'Heavy guns',shot_alien:'Xeno guns',overheat:'Overheated',rocket:'Rocket launch',boom:'Explosion',bigboom:'Big explosion',cluster:'Cluster rocket',jammer:'Jammer rocket',hole:'Black hole',lock:'Target lock'},
  Rocks:{crack:'Bullet hits rock',rock:'Stone breaks',bigrock:'Big rock breaks',ice:'Ice breaks',iron:'Iron breaks'},
  Ship:{hull:'Hull hit',shield:'Shield hit',shield_break:'Shield breaks',shield_up:'Shield full',alarm:'Low hull',wreck:'Ship destroyed',respawn:'Back in the race'},
  Abilities:{phase:'Phase shift',overdrive:'Overdrive',bulwark:'Bulwark',drill:'Drill rush',drones:'Guard drones',pulse:'Shutdown pulse',flare:'Solar flare',claws:'Tractor claws',bend:'Time bend'},
  Pickups:{crystal:'Crystal',power:'Power-up',ammo:'Rocket found',gate:'Gate'},Enemies:{pirates:'Pirates ahead',enemy_shot:'Enemy guns',missile:'Rocket incoming'},
  Race:{tick:'Count',tick3:'Last three',start:'Go',overtake:'Overtake',win:'Win',lose:'Loss'},
  Landing:{air:'Air',retro:'Landing engines',touch:'Touchdown',cheer:'Applause',fw_up:'Firework rises',fw:'Firework'},
  Planets:{amb_ice:'Glacia',amb_desert:'Dune, Amber',amb_ocean:'Aqua, Pelagia',amb_lava:'Magma',amb_jungle:'Verdia',amb_city:'Neonix',amb_crystal:'Crystara'},
  Menu:{click:'Button',back:'Back',tab:'Tab',ship:'Next ship',slide:'Next page',upgrade:'Upgrade',buy:'Purchase',gift:'Gift',star:'Star',denied:'Not possible',load:'Loading',hangar:'Hangar'}};
const LOOPS=['engine','sprint','drill','hangar','air','retro','alarm'];
function openSounds(){snd.init();for(const g of['ui','fly','land'])snd.load(g);
  $('sndList').innerHTML=Object.entries(SOUNDS).map(([g,l])=>`<h3>${g}</h3><div>${Object.entries(l).map(([k,n])=>`<button data-play="${k}">${n}<small></small></button>`).join('')}</div>`).join('');}
function hear(b){const n=b.dataset.play,all=snd.takes(n);if(!all)return;const i=b.take=((b.take??-1)+1)%all,long=LOOPS.includes(n)||n.startsWith('amb_');snd.stop('test');snd.play(n,{take:i,exact:true,force:true,dur:long?5:0,tag:'test',v:long?.6:1});b.lastChild.textContent=all>1?`${i+1} of ${all}`:'';}
// ---- once a day ----
const daily=()=>store.get('daily',{n:0,day:''}),canClaim=()=>daily().day!==today();
function give(g){credits+=g.credits||0;gems+=g.gems||0;parts+=g.parts||0;store.set('credits',credits);store.set('gems',gems);store.set('parts',parts);wallet();}
function renderDaily(){const d=daily(),can=canClaim(),at=d.n%7,left=shot.left();$('giftB').classList.toggle('dot',can||left>0);
  $('days').innerHTML=GIFTS.map((g,i)=>{const got=can?i<at:at===0?true:i<at;return `<div class="day${can&&i===at?' now':''}${got?' got':''}"><small>Day ${i+1}</small><div>${giftIcons(g)}</div>${got?icon('ok'):''}</div>`;}).join('');
  $('claim').disabled=!can;$('claim').textContent=can?'Take '+giftText(GIFTS[at]):'Next gift tomorrow';$('shotLeft').textContent=left?`${left} probe${left>1?'s':''} left today`:'New probes tomorrow';$('shotGo').textContent=left?'Play':'Look';}
const shot=makeShot({canvas:$('shotC'),store,give,pos:e=>{const z=+$('menus').style.zoom||1;return{x:cx(e)/z,y:cy(e)/z};},view:()=>{const z=+$('menus').style.zoom||1;return[VW/z,VH/z];},
  note(msg,left){$('shotN').textContent=left?`${left} left`:'No probes left';$('shotH').textContent=left?'Pull the probe back and let go. Gravity bends its path.':'Come back tomorrow for three more.';if(msg){snd.play(msg.includes('!')?'gift':'denied');renderMenus();}}});
// ---- the "?" ----
let cxTab='ships',cxId='scout';
function openCodex(tab,id){cxTab=tab;cxId=id;cxBack=screenId;renderCodex();setScreen('codex');}let cxBack='home';
function renderCodex(){const list=cxTab==='ships'?SHIPS:cxTab==='planets'?WORLD:MAPS;if(!list[cxId])cxId=Object.keys(list)[0];const nm=k=>cxTab==='planets'?PLANETS[k]:list[k].name;
  document.querySelectorAll('[data-cx]').forEach(b=>b.classList.toggle('on',b.dataset.cx===cxTab));$('cxList').innerHTML=Object.keys(list).map(k=>`<button class="${k===cxId?'on':''}" data-cid="${k}">${nm(k)}</button>`).join('');
  $('cxPic').innerHTML=cxTab==='planets'?`<i class="pl ${cxId}"></i>`:cxTab==='maps'?`<div class="mpic" style="background-image:url(assets/th/sky_${cxId}.jpg)"></div>`:'';$('codex').classList.toggle('dim',cxTab!=='ships');
  let t,f;if(cxTab==='ships'){const a=stats(cxId);t=CODEX.ships[cxId];f=[`<b>${SKILLS[cxId].name}.</b> ${SKILLS[cxId].text}. Recharge ${Math.round(a.spikeCd)} s`,`<b>${ROCKETS[cxId].name}.</b> ${ROCKETS[cxId].text}`,SHIPS[cxId].desc];const l=log[cxId];if(l)f.push(`${l.f} flights, ${l.km.toFixed(0)} km flown`);if(mounted!==cxId+(paintOf[cxId]||'classic'))mountShip(cxId);}
  else if(cxTab==='planets'){t=CODEX.planets[cxId].text;f=CODEX.planets[cxId].facts;}else{const x=MAPS[cxId].mix;t=CODEX.maps[cxId];f=[MAPS[cxId].desc,`Rocks: ${[['ice',x.ice],['iron',x.iron],['stone',1-x.ice-x.iron]].filter(q=>q[1]>.01).sort((a,b)=>b[1]-a[1]).map(q=>`${Math.round(q[1]*100)}% ${q[0]}`).join(', ')}`,`Missions here: ${MISSIONS.filter(m=>m.map===cxId).length}`];}
  $('cxInfo').innerHTML=`<h2>${nm(cxId)}</h2><p>${t}</p><ul>${f.map(q=>`<li>${q}</li>`).join('')}</ul>`;}
const starRow=n=>`<span class="stars">${[1,2,3].map(i=>icon('star',i<=n?'on':'')).join('')}</span>`;
// numbers of a ship as it is now; the gold end of a bar is what upgrades added
function shipStats(t,small){const a=stats(t),row=(i,n,key,v,max,txt)=>`${icon(i)}<span class="bar" role="img" aria-label="${n} ${txt}, limit ${at(t,key,5).toFixed(1)}"><s style="width:${at(t,key,5)/max*100}%"></s><u style="width:${v/max*100}%"></u><i style="width:${at(t,key,0)/max*100}%"></i></span><span>${txt}</span>`;
  return `<div class="sn">${row('engine','Speed','speed',a.speed,1.5,km(a.speed)+' km/s')}${row('turn','Turning','turn',a.handle,1.65,Math.round(a.handle*100))}${row('cannon','Firepower','power',a.power,26,a.power.toFixed(0)+'/s')}${row('hull','Hull','hull',a.hp,250,a.hp)}${row('shield','Shield','shield',a.shield,105,a.shield)}</div>
  <div class="sc3"><span aria-label="Rockets ${a.missiles}">${icon('rack')}${a.missiles}</span><span aria-label="Cargo slots ${a.cargo}">${icon('cargo')}${a.cargo}</span><span aria-label="Seats ${a.seats}">${icon('seats')}${a.seats}</span></div>`;}
let gTab='upg',tryPaint=null;const wallet=()=>{for(const [c,v] of [['credits',credits],['gemsN',gems],['partsN',parts]])document.querySelectorAll('.'+c).forEach(e=>e.textContent=v.toLocaleString());};
const paintNow=()=>paintOf[shipType]||'classic',hasPaint=k=>!PAINTS[k].gem||owned.includes(k);
function renderPaint(){const cur=tryPaint||paintNow();$('paints').innerHTML=Object.entries(PAINTS).filter(([,q])=>!q.hide).map(([k,q])=>`<button class="pt${k===cur?' on':''}" data-paint="${k}"><i style="background:linear-gradient(115deg,${q.sw[0]} 52%,${q.sw[1]} 52% 82%,${q.sw[2]} 82%)"></i><b>${q.name}</b><small>${k===paintNow()?'On the ship':hasPaint(k)?'Yours':icon('gem')+q.gem}</small></button>`).join('')+
  `<div class="ptb">${cur===paintNow()?`<p>${PAINTS[cur].name} is on your ${SHIPS[shipType].name}.</p>`:hasPaint(cur)?`<button class="go" data-wear="${cur}">Paint the ship</button>`:gems>=PAINTS[cur].gem?`<button class="go" data-wear="${cur}">Buy for ${PAINTS[cur].gem} diamonds</button>`:`<p>You need ${PAINTS[cur].gem-gems} more diamonds. Daily gifts and Gravity Shot give them.</p>`}</div>`;}
function renderUpg(){$('gTitle').textContent=SHIPS[shipType].name;wallet();renderPaint();
  $('upg').classList.toggle('off',gTab!=='upg');$('paints').classList.toggle('off',gTab!=='paint');$('gStat').classList.toggle('off',gTab!=='upg');document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===gTab));$('partB').classList.toggle('on',usePart&&parts>0);$('partB').disabled=!parts;
  $('upg').innerHTML=UPG.map(([id,name,key,f=v=>v])=>{const L=lvl(shipType,id),c=UPG_COST[L],part=usePart&&parts>0,no=L>=5||!part&&credits<c,t=shipType,now=key?f(at(t,key,L)):Math.round(SHIPS[t].warpTime*(1-.08*L))+' s',nx=key?f(at(t,key,Math.min(5,L+1))):Math.round(SHIPS[t].warpTime*(1-.08*Math.min(5,L+1)))+' s';return `<button class="ur${no?'':' can'}" data-buy="${id}" ${no?'disabled':''}>${icon(id)}<b>${name}</b><small>${now}${L<5&&nx!==now?` <em>→ ${nx}</em>`:''}</small><span class="pips">${[0,1,2,3,4].map(i=>`<i class="${i<L?'on':''}"></i>`).join('')}</span><strong>${L>=5?'Limit':part?'1 part':c.toLocaleString()}</strong></button>`;}).join('');
  $('gStat').innerHTML=shipStats(shipType);}
const skillRow=t=>`<div class="sk" style="--k:${SKILLS[t].color}">${icon(SKILLS[t].id)}<b>${SKILLS[t].name}</b></div><div class="sk">${icon('missile')}<b>${ROCKETS[t].name}</b></div>`;
function renderShip(){const s=SHIPS[shipType];$('shipCard').innerHTML=`<h2>${s.name}</h2>${shipStats(shipType)}${skillRow(shipType)}<button class="ghost" data-go="garage">${icon('garage')}Upgrade</button>`;}
// ---- star map ----
let dest=null,load='food';
function renderGalaxy(){const st=stats(shipType);if(!dest||dest===loc)dest=ROUTES.find(r=>r[0]===loc||r[1]===loc).slice(0,2).find(p=>p!==loc);
  $('gMap').innerHTML=`<svg viewBox="0 0 530 324" preserveAspectRatio="none">${ROUTES.map(([a,b])=>{const A=WORLD[a],B=WORLD[b],on=(a===loc&&b===dest)||(b===loc&&a===dest),f=b===loc&&on;return `<line class="${on?'on':a===loc||b===loc?'near':''}" vector-effect="non-scaling-stroke" x1="${f?B.x:A.x}" y1="${(f?B.y:A.y)-46}" x2="${f?A.x:B.x}" y2="${(f?A.y:B.y)-46}"/>`;}).join('')}</svg>`+
    ROUTES.map(([a,b,m,n])=>{if(a!==loc&&b!==loc)return'';const A=WORLD[a],B=WORLD[b],on=a===dest||b===dest;return `<div class="rt${on?' on':''}" style="left:${(A.x+B.x)/2/5.3}%;top:${((A.y+B.y)/2-46)/3.24}%">${n} km</div>`;}).join('')+
    Object.entries(WORLD).map(([k,w])=>`<button class="wp${k===dest?' on':''}${k===loc?' here':route(loc,k)?'':' far'}" data-planet="${k}" style="left:${w.x/5.3}%;top:${(w.y-46)/3.24}%;width:${w.size}px"><i class="pl ${k}"></i><span>${PLANETS[k]}</span></button>`).join('');
  const r=route(loc,dest),w=wants(dest,runs);
  if(!r){ // no direct route: name the first stop on the way
    const q=[[loc]],seen=new Set([loc]);let way=null;while(q.length&&!way){const t=q.shift();for(const x of ROUTES){const n=x[0]===t[t.length-1]?x[1]:x[1]===t[t.length-1]?x[0]:null;if(!n||seen.has(n))continue;seen.add(n);if(n===dest){way=[...t,n];break;}q.push([...t,n]);}}
    $('gInfo').innerHTML=`<h2>${PLANETS[dest]}</h2><p>${WORLD[dest].text}</p><p>There is no direct route from ${PLANETS[loc]}. Fly by way of ${way.slice(1,-1).map(k=>PLANETS[k]).join(' and ')}.</p><button class="go" data-planet="${way[1]}">Choose ${PLANETS[way[1]]}</button>`;return;}
  $('gInfo').innerHTML=`<h2>${PLANETS[dest]}</h2><p>${WORLD[dest].text}<br>${r[3]} km, ${MAPS[r[2]].name}</p>`+Object.entries(LOADS).map(([k,l])=>{const c=contract(loc,dest,k,st,runs);return `<button class="ld${k===load?' on':''}" data-load="${k}">${icon(l.icon)}<div><b>${l.name} ×${c.units}</b><small>${k===w?'In demand: +50%':l.text}</small></div><em>${c.pay}</em></button>`;}).join('')+`<button class="go" data-ship-out>${icon('play')}Launch</button>`;}
function renderMenus(){
  renderUpg();renderShip();renderGalaxy();document.querySelectorAll('.starsN').forEach(e=>e.textContent=total()+' / '+MISSIONS.length*3);
  const cleared=MISSIONS.filter(m=>mstars(m.id)).length;$('mProg').textContent=cleared+' of '+MISSIONS.length+' complete';
  const ids=Object.keys(MAPS),pages=Math.ceil(ids.length/3);mPage=clamp(mPage,0,pages-1);$('mPg').textContent=`${mPage+1} / ${pages}`;$('mPrev').disabled=!mPage;$('mNext').disabled=mPage===pages-1;
  $('mGrid').innerHTML=ids.slice(mPage*3,mPage*3+3).map(k=>`<div class="col"><h3 style="background-image:url(assets/th/sky_${k}.jpg)">${MAPS[k].name}</h3>${MISSIONS.map((m,i)=>m.map!==k?'':open(i)?`<button class="mc${mstars(m.id)?'':' new'}" data-m="${i}">${icon(m.type)}<b>${m.name}</b>${starRow(mstars(m.id))}</button>`:`<button class="mc lock" disabled>${icon('lock')}<b>${m.name}</b>${starRow(0)}</button>`).join('')}</div>`).join('');
  $('secT').textContent=pick==='race'?'Race':'Endless';
  $('sGrid').innerHTML=Object.entries(MAPS).map(([k,m])=>{const b=pick==='race'?raceBest[k]&&'Best place '+raceBest[k]:best[shipType+'/'+k]&&'Best '+best[shipType+'/'+k].toLocaleString();return `<button class="sc" data-map="${k}" style="--im:url(${new URL(`assets/th/sky_${k}.jpg`,document.baseURI).href})"><b>${m.name}</b>${b?`<em>${b}</em>`:''}</button>`;}).join('');
  renderDaily();
  $('qual').innerHTML=['low','medium','high'].map(q=>`<button data-q="${q}" class="${q===qName?'on':''}">${q[0].toUpperCase()+q.slice(1)}</button>`).join('');
  $('snd').innerHTML=icon(snd.on?'sound':'mute');$('amb').innerHTML=icon(snd.amb?'sound':'mute');$('fps').innerHTML=mt.on?icon('check'):'';showMeter();}
function showBrief(m){briefM=m;const n=mstars(m.id);$('briefBox').innerHTML=`<div class="bh">${icon(m.type)}<div><h2>${m.name}</h2><span>${GOAL[m.type](m)}${m.time?' in '+mmss(m.time):''}</span></div></div>${m.from?`<div class="route"><i class="pl ${m.from}"></i>${PLANETS[m.from]}<u></u>${PLANETS[m.to]}<i class="pl ${m.to}"></i></div>`:''}<p>${m.text}</p>
  <div class="crit">${['Complete the mission',STAR2,STAR3[m.type]].map((t,i)=>`<div class="${n>i?'on':''}">${icon('star')}${t}</div>`).join('')}</div><div class="btns"><button class="go" data-fly>${icon('play')}Launch · ${m.pay} credits</button><button class="ghost" data-go="missions">${icon('back')}Back</button></div>`;setScreen('brief');}
function swapShip(d){tryPaint=null;const k=Object.keys(SHIPS);shipType=k[(k.indexOf(shipType)+d+k.length)%k.length];store.set('ship',shipType);mountShip(shipType);renderMenus();}
$('menus').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.play)hear(b);
  else if(d.go){if(d.go==='galaxy')renderGalaxy();if(d.go==='garage'){tryPaint=null;renderUpg();}if(d.go==='shot')shot.open();if(d.go==='sounds')openSounds();setScreen(d.go);}
  else if(d.ask){const now=d.ask==='ships'?shipType:d.ask==='planets'?dest||loc:mapKey;openCodex(d.ask,now);}
  else if(d.cx){cxTab=d.cx;cxId=d.cx==='ships'?shipType:d.cx==='planets'?loc:mapKey;renderCodex();}
  else if(d.cid){cxId=d.cid;renderCodex();}
  else if('cxOut' in d)setScreen(cxBack);
  else if(d.tab){gTab=d.tab;tryPaint=null;renderUpg();if(mounted!==shipType+paintNow())mountShip(shipType);}
  else if('part' in d){usePart=!usePart;renderUpg();}
  else if(d.paint){tryPaint=d.paint;mountShip(shipType,tryPaint);renderPaint();}
  else if(d.wear){const k=d.wear;if(!hasPaint(k)){if(gems<PAINTS[k].gem)return;gems-=PAINTS[k].gem;owned.push(k);store.set('gems',gems);store.set('owned',owned);}paintOf[shipType]=k;store.set('paint',paintOf);tryPaint=null;mountShip(shipType);flashAt(shipRoot.position,6,PAINTS[k].sw[0]);snd.play('buy');renderMenus();}
  else if(d.pg){mPage+=+d.pg;renderMenus();}
  else if(d.mode==='galaxy'){renderGalaxy();setScreen('galaxy');}
  else if(d.planet){if(d.planet!==loc){dest=d.planet;renderGalaxy();}}
  else if(d.load){load=d.load;renderGalaxy();}
  else if('shipOut' in d)go({mode:'mission',m:contract(loc,dest,load,stats(shipType),runs)});
  else if(d.mode==='mission'){const nx=MISSIONS.find(m=>!mstars(m.id));if(nx){mPage=Object.keys(MAPS).indexOf(nx.map)/3|0;renderMenus();}setScreen('missions');}
  else if(d.mode){pick=d.mode;renderMenus();setScreen('sectors');}
  else if(d.map)go({mode:pick,map:d.map});
  else if(d.m)showBrief(MISSIONS[d.m]);
  else if('fly' in d)go({mode:'mission',m:briefM});
  else if(d.buy){buy(d.buy);mountShip(shipType);flashAt(shipRoot.position,5,0x9fe0ff);renderMenus();}
  else if(d.q){qName=d.q;store.set('quality',qName);dyn=1;applyQuality();buildGeos();buildBatches();buildRocks();renderMenus();}});
// on press, not on click: some browsers drop the click that comes right after a drag
$('btnEd').addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.lay)lay={name:d.lay,size:lay.size};else if(d.size)lay.size=clamp(lay.size+d.size*.1,.7,1.5);else return;saveLay();});
$('prev').onclick=()=>swapShip(-1);$('nextS').onclick=()=>swapShip(1);
$('claim').onclick=()=>{if(!canClaim())return;const q=daily(),g=GIFTS[q.n%7];store.set('daily',{n:q.n+1,day:today()});give(g);snd.init();snd.play('gift');renderMenus();};
$('fps').onclick=()=>{mt.on=!mt.on;mt.stops=mt.all=0;store.set('meter',mt.on);showMeter();renderMenus();};
$('snd').onclick=()=>{snd.set(!snd.on,snd.amb);store.set('sound',snd.on);renderMenus();};
$('amb').onclick=()=>{snd.set(snd.on,!snd.amb);store.set('amb',snd.amb);renderMenus();};
// every button of the menus answers with a small sound of its own kind; the ones that already ring for a purchase stay out of it
$('menus').addEventListener('pointerup',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(b.disabled)return no();if(d.buy||d.wear||d.play||b.id==='claim')return;
  snd.play(b.id==='prev'||b.id==='nextS'?'ship':b.id==='back'||b.id==='quit'||'cxOut' in d||d.go==='home'?'back':d.pg?'slide':d.tab||d.cx||d.cid||d.q||d.paint||d.planet||d.load||'part' in d||d.lay||d.size?'tab':'click');});
if(document.fullscreenEnabled)$('fs').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape');}}catch(e){}setTimeout(layout,300);};else $('fsRow').style.display='none';
$('pause').onclick=pauseGame;$('resume').onclick=resumeGame;$('restart').onclick=start;$('again').onclick=start;
$('quit').onclick=()=>toMenu();$('back').onclick=()=>toMenu(cfg.m?cfg.m.free?'galaxy':'missions':'home');
$('nextM').onclick=()=>{const m=MISSIONS[MISSIONS.indexOf(cfg.m)+1];toMenu('missions');showBrief(m);};

// the ship in the menu turns under the finger or the mouse
const spin={y:2.6,x:0,vy:.4,idle:9,id:null,px:0,py:0,t:0};
$('menus').addEventListener('pointerdown',e=>{if(!['home','garage','codex'].includes(e.target.id)&&e.target.id!=='cxPic')return;Object.assign(spin,{id:e.pointerId,px:cx(e),py:cy(e),vy:0,t:performance.now()});});
addEventListener('pointermove',e=>{if(spin.id!==e.pointerId)return;const dx=cx(e)-spin.px,dy=cy(e)-spin.py,k=5.2/Math.max(300,VH),n=performance.now(),dt=Math.max(4,n-spin.t)/1000;spin.px+=dx;spin.py+=dy;spin.t=n;spin.y+=dx*k;spin.x=clamp(spin.x+dy*k*.7,-.75,1.05);spin.vy+=(clamp(dx*k/dt,-9,9)-spin.vy)*.5;});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(spin.id!==e.pointerId)return;spin.id=null;spin.idle=0;if(performance.now()-spin.t>90)spin.vy=0;});

// ================= LOOP =================
const tmp=new THREE.Vector3(),tmp2=new THREE.Vector3();
function updateCd(id,frac,ready){const b=$(id),v=frac.toFixed(2);if(b.pv!==v){b.pv=v;b.style.setProperty('--p',v);}b.classList.toggle('ready',ready);}
// camera rig: a slightly underdamped spring. With stiffness W and damping Z it trails a moving ship by 2Z/W seconds.
const LAG=.25,CZ=.72,CW=2*CZ/LAG,rig={x:0,y:0,vx:0,vy:0,roll:0,vr:0,pitch:0,yaw:0,px:0,py:0,pr:0};
function camReset(){Object.assign(rig,{x:0,y:0,vx:0,vy:0,roll:0,vr:0});}
function spring(o,k,v,to,dt,w=CW,z=CZ){const n=Math.ceil(dt/.009),h=dt/n;for(let i=0;i<n;i++){o[v]+=((to-o[k])*w*w-2*z*w*o[v])*h;o[k]+=o[v]*h;}}
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
// phones can take the graphics context away (memory, app switching): pause, then rebuild what lived only on the GPU
let lost=false;
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;pauseGame();});
renderer.domElement.addEventListener('webglcontextrestored',()=>{lost=false;initShipEnv(renderer);applyQuality();});
const cq=new THREE.Quaternion(),tmpQ=new THREE.Quaternion(),tmpC=new THREE.Color(),tmpC2=new THREE.Color();let T=0,slowF=0,menuX=0;
let loading=false;
// The time between two frames is measured from the screen's own clock and evened out: small errors in it were visible as a tremble
let last=0,even=1/60;
function tick(now){requestAnimationFrame(tick);const raw=last&&now?Math.max(0,(now-last)/1000):1/60;last=now||0;if(loading){even=1/60;return;}
  even=Math.abs(raw-even)<even*.45?even+(raw-even)*.15:raw;watchFps(raw);meter(raw);
  if(state.mode!=='pause'){if(state.slowmo>0)state.slowmo-=raw;step(Math.min(even,.05)*(state.slowmo>0?.32:1));beds();}else snd.beds({});
  if(!lost)composer.render();}
// Frame meter (Settings): frames a second, the longest frame of the last seconds, and how often the picture stopped for more than 50 ms
const mt={on:store.get('meter',false),t:0,n:0,worst:0,stops:0,all:0};
function meter(raw){if(!mt.on)return;if(state.mode==='play'&&raw<1){mt.all+=raw;if(raw>.05)mt.stops++;}mt.t+=raw;mt.n++;mt.worst=Math.max(mt.worst,raw);if(mt.t<1)return;$('meter').textContent=`${Math.round(mt.n/mt.t)} FPS · longest ${Math.round(mt.worst*1000)} ms · stops ${mt.stops} in ${Math.round(mt.all)} s · ${Math.round(dyn*100)}%`;mt.t=mt.n=mt.worst=0;}
const showMeter=()=>{$('meter').classList.toggle('hide',!mt.on);};
// If the device misses its frames for a while, lower the resolution a notch. If that does not help (a phone in low power mode draws 30 frames
// whatever we do), put the sharpness back and leave it alone.
let adapt=true,trial=null,cap=1;
function watchFps(raw){if(state.mode!=='play'||state.hold>0||raw>.25||document.hidden||!adapt){slowF=0;trial=null;return;}
  if(trial){trial.n++;trial.t+=raw;if(trial.t>2.5){if(trial.t/trial.n>trial.was*.92){dyn=trial.dyn;adapt=false;applyQuality();}else cap=dyn;trial=null;slowF=0;}return;}
  avg+=(raw-avg)*.03;slowF=Math.max(0,slowF+(raw>1/50?raw:-raw*1.2));if(slowF>1.8&&dyn>.62){trial={dyn,was:avg,n:0,t:0};dyn=Math.max(.6,dyn-.15);slowF=0;applyQuality();}}
let avg=1/60;
// Large rocks melt to 10% as they come level with the ship and the camera. One that is still on a collision course stays readable.
function fadeRock(k,dt,playing,sr){let want=1;
  if(k.r>1.2){const p=k.m.position,near=p.z+k.r*.8,run=Math.max(12,state.speed*.36);want=1-.9*smooth(-run*1.35,-4,near);
    if(playing&&p.z<0&&Math.hypot(p.x-state.x,p.y-state.y)<k.r+sr+1)want=Math.max(want,.55);}
  k.op+=(want-k.op)*(1-Math.exp(-dt*11));
  const g=k.op<.985;if(g){const m=ghost(k);m.opacity=k.op*mats[k.mat].opacity;k.m.material=m;}else if(k.m.material!==mats[k.mat])k.m.material=mats[k.mat];}
// rocks near the player bounce off each other
const near=[];function bump(dt){near.length=0;for(const k of rocks)if(k.active&&k.r>.5&&k.m.position.z>-150&&k.m.position.z<6)near.push(k);
  for(let i=0;i<near.length;i++)for(let j=i+1;j<near.length;j++){const a=near[i],b=near[j],p=a.m.position,q=b.m.position,R=(a.r+b.r)*.92,dx=q.x-p.x;if(Math.abs(dx)>R)continue;const dy=q.y-p.y,dz=q.z-p.z,d2=dx*dx+dy*dy+dz*dz;if(d2>R*R||d2<1e-6)continue;
    const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,nz=dz/d,ma=a.r**3,mb=b.r**3,sum=ma+mb,v=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny+(b.vz-a.vz)*nz,o=Math.min(R-d,8*dt);p.x-=nx*o*mb/sum;p.y-=ny*o*mb/sum;q.x+=nx*o*ma/sum;q.y+=ny*o*ma/sum;
    if(v>=0)continue;const J=-1.55*v/sum,A=J*mb,B=J*ma;a.vx-=nx*A;a.vy-=ny*A;a.vz-=nz*A;b.vx+=nx*B;b.vy+=ny*B;b.vz+=nz*B;const s=a.r<b.r?a:b;s.spin.x+=rand(-1,1)*Math.min(3,-v*.3);s.spin.y+=rand(-1,1)*Math.min(3,-v*.3);
    if(v<-6){tmp.copy(p).addScaledVector(tmp2.set(nx,ny,nz),a.r);fx.chips(tmp,.5,chipCol(s.mat),4,null,.8);fx.puff(tmp,1.6,.6,0x9a94a0,0x6a6670,0,.4,1);}}}
// 0..1: how close the ship has come to what is painted on the sky
function nearness(){const r=state.run,m=r.m;if(r.mode==='race')return clamp(state.dist*10/LENGTH,0,1);if(m&&m.type==='deliver')return clamp(r.n/m.n,0,1);return 1-Math.exp(-state.dist/500);}
// chips, sparks, flashes, wreck
function sparks(dt,flow){
  fx.update(dt,flow);for(const b of booms)if((b.t-=dt)<=0){if(b.hit&&state.mode==='play')for(const k of targets()){const d=k.m.position.distanceTo(b.p)-k.r;if(d<7)k.sh!==undefined?shipHit(k,6):damageRock(k,24,b.p);}fx.boom(b.p,b.s,'fire');flashAt(b.p,b.s*1.8);snd.play('boom',{...at3(b.p),v:.8});}if(booms.length)booms=booms.filter(b=>b.t>0);
  for(let i=0;i<SP;i++){if(spLife[i]<=0)continue;spLife[i]-=dt;if(spLife[i]<=0){spPos[i*3+1]=-9999;continue;}spPos[i*3]+=spVel[i*3]*dt;spPos[i*3+1]+=spVel[i*3+1]*dt;spPos[i*3+2]+=spVel[i*3+2]*dt+flow*.6;spVel[i*3]*=.97;spVel[i*3+1]*=.97;spVel[i*3+2]*=.97;
    const f=Math.min(1,spLife[i]*1.6);spCol[i*3]*=.995;spCol[i*3+1]*=.985;spCol[i*3+2]*=.97;}
  spGeo.attributes.position.needsUpdate=true;spGeo.attributes.color.needsUpdate=true;
  for(const s of flashes){if(s.material.opacity<=0)continue;s.material.opacity=Math.max(0,s.material.opacity-dt*3.6);const g=s.scale.x+dt*s.userData.grow;s.scale.set(g,g,1);}
  for(const w of wreck){if((w.life-=dt)<=0){w.m.scale.multiplyScalar(.9);}w.m.position.addScaledVector(w.v,dt);w.m.rotation.x+=w.spin.x*dt;w.m.rotation.y+=w.spin.y*dt;w.v.multiplyScalar(Math.pow(.6,dt));w.m.position.z+=flow*.5;if((w.puff-=dt)<0&&w.life>.3){w.puff=.07;fx.puff(w.m.position,1.2,.7,0xff9a50,0x3a3236,0,.6,.6);}}}
function hudTick(dt){if((hudT-=dt)<=0){hudT=.1;goalHud();$('spdv').textContent=land.s.down?'0.0 km/s':'0.3 km/s';}if(popT>0){popT-=dt;if(popT<=0)$('pop').style.opacity=0;}}
// both axes: keys and stick feed the same numbers
function steer(){let ix=clamp((keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+state.ix,-1,1),iy=clamp((keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+state.iy,-1,1);const l=Math.hypot(ix,iy);return l>1?[ix/l,iy/l]:[ix,iy];}
// Shift held down, or the sprint button switched on: free and without a limit
const sprinting=()=>!!(keys.ShiftLeft||keys.ShiftRight||state.sprint);
const tx=(id,v)=>{const e=$(id);if(e._v!==v){e._v=v;e.textContent=v;}},wd=(id,v)=>{const e=$(id);v=Math.round(v*200)/200;if(e._w!==v){e._w=v;e.style.transform=`scaleX(${v})`;}};
function step(dt){
  if(state.run.phase==='land'&&state.mode!=='menu'){T+=dt;landStep(dt);return;}
  T+=dt;const playing=state.mode==='play';const world=playing?(state.pw.slow>0?.5:1)*(act('bend')?.75:1):1,others=world*(playing&&act('bend')?.3:1); // others: rocks, pirates and rivals as they move by themselves
  if(playing&&state.hold>0){const a=Math.ceil(state.hold);state.hold-=dt;const b=Math.max(0,Math.ceil(state.hold));if(a!==b){tickCount(b);if(!b){const r=state.run;setTimeout(()=>{if(state.run===r)tickCount(-1);},750);}}state.speed=0;if(state.run.mode==='race'&&state.hold<3)state.shake=Math.max(state.shake,.12+(3-state.hold)*.05);}
  if(playing&&state.hold<=0){
    state.time+=dt;runTick(dt);if(state.mode!=='play')return;
    if(state.stun>0)state.stun-=dt;
    const free=state.respawn>0?0:state.stun>0?.15:1;
    const [ix,iy]=steer();
    if(state.brake){const push=Math.hypot(ix,iy);if(push<.12)state.brakeFree=true;else if(state.brakeFree&&push>.3)unbrake();} // a stick that was already held does not count
    if(state.brake){const e=Math.exp(-9*dt);state.vx*=e;state.vy*=e;}else{state.vx+=ix*free*165*def.handle*dt;state.vy+=iy*free*125*def.handle*dt;}const drg=Math.exp(-4.8*dt);state.vx*=drg;state.vy*=drg;
    state.x+=state.vx*dt;state.y+=state.vy*dt;
    if(Math.abs(state.x)>LX){state.x=Math.sign(state.x)*LX;state.vx*=-.2;}if(Math.abs(state.y)>LY){state.y=Math.sign(state.y)*LY;state.vy*=-.2;}
    for(const k in state.pw)if(state.pw[k]>0)state.pw[k]-=dt;
    if(state.comboT>0&&(state.comboT-=dt)<=0)state.combo=0;
    if(!state.run.phase&&planet.front<SP0-20)events(dt);
    if(state.boostT>0)state.boostT-=dt;else state.boost=Math.min(1,state.boost+dt/6);
    if(state.spikeT>0){state.spikeT-=dt;}else state.spike=Math.min(1,state.spike+dt/def.spikeCd);
    state.warp=Math.min(1,state.warp+dt/def.warpTime);
    if(state.invuln>0)state.invuln-=dt;if(state.shHit>0)state.shHit-=dt;
    const want=(state.target+Math.min(state.time*.42,60)*def.speed)*(state.respawn>0||state.brake?0:state.boostT>0?2.15:act('phase')?1.7:sprinting()?1.35:1);
    if(state.respawn>0&&(state.respawn-=dt)<=0)respawn();
    state.speed+=(want-state.speed)*Math.min(1,dt*(state.brake?4.5:2.2));if(state.brake&&state.speed<.4)state.speed=0;
    state.dist+=state.speed*world*dt*.1;state.score+=state.speed*world*dt*.1;
    // fire
    state.fireCd-=dt;if(state.overheat>0)state.overheat-=dt;else state.heat=Math.max(0,state.heat-32*dt);
    const wantFire=keys.KeyF||state.btnFire||state.mouseFire;
    if(wantFire&&!(state.respawn>0)&&!state.run.phase&&state.overheat<=0&&state.fireCd<=0){fire();state.fireCd=(act('overdrive')?.45:1)/def.fireRate;}
  } else if(!playing){state.speed+=((state.mode==='menu'?14:state.mode==='won'?150:6)-state.speed)*Math.min(1,dt*1.5);}

  const flow=state.speed*world*dt,menu=state.mode==='menu';pad.visible=menu; // how far the world moves this frame
  // ship pose: rolls into turns, nose follows the climb
  if(!playing){state.vx*=Math.exp(-3*dt);state.vy*=Math.exp(-3*dt);if(state.mode==='menu'){state.x*=Math.exp(-3*dt);state.y*=Math.exp(-3*dt);}}
  const ez=1-Math.exp(-11*dt);rig.pr+=(clamp(-state.vx*.026,-.8,.8)-rig.pr)*ez;rig.px+=(clamp(state.vy*.02,-.42,.42)-rig.px)*ez;rig.py+=(clamp(-state.vx*.009,-.28,.28)-rig.py)*ez;const bank=rig.pr;
  shipRoot.position.set(state.x,state.y+Math.sin(T*1.6)*.12,(state.kick=Math.max(0,(state.kick||0)-dt*2))*.9);muzzle.material.opacity=Math.max(0,muzzle.material.opacity-dt*16);
  if(menu){const k=spin.id==null;if(k){spin.idle+=dt;spin.y+=spin.vy*dt;spin.vy+=((spin.idle>2?.4:0)-spin.vy)*(1-Math.exp(-dt*(spin.idle>2?1:2.6)));if(spin.idle>2)spin.x*=Math.exp(-dt*1.2);}}
  shipRoot.rotation.set((menu?spin.x:rig.px)+Math.sin(T*1.1)*.025,menu?spin.y:rig.py,bank+Math.sin(T*.9)*.03);
  const boosting=playing&&state.boostT>0,sprint=playing&&!boosting&&state.hold<=0&&sprinting();jetUniforms.time.value=T;jetUniforms.power.value+=((state.hold>0&&playing?1.9-state.hold*.14:state.brake&&playing?.12:boosting?2.1:sprint?1.35:.75+state.speed/200)-jetUniforms.power.value)*Math.min(1,dt*6);
  {const k=playing&&state.spikeT>0?SKILLS[shipType]:null,show=k&&k.id!=='drones'&&k.id!=='drill'&&k.id!=='flare';bubble.visible=!!(playing&&state.shHit>0||show);if(bubble.visible){bubble.material.uniforms.col.value.set(state.shHit>0?0x4fb8ff:k.color);bubble.material.uniforms.o.value=Math.max(state.shHit*3.2,show?.4+.25*Math.sin(T*9)*(state.spikeT<1.2?1.6:.5):0);}}
  flames.forEach(f=>{const s=f.userData.s*(boosting?1.9:sprint?1.35:1)*(1+Math.sin(T*40+f.id)*.08);f.scale.set(s,s,1);});
  shipLight.intensity=boosting?16:6;
  if(ship){ship.userData.spike.visible=act('drill')&&!ship.userData.drill;
    if(ship.userData.spike.visible){ship.userData.spike.material.opacity=.45+Math.sin(T*30)*.15;}
    if(ship.userData.drill)ship.userData.drill.rotation.z-=dt*(act('drill')?30:3);
  }
  // invuln blink
  if(ship)ship.visible=!(playing&&!state.run.phase&&state.invuln>0&&state.respawn<=0&&!act('phase')&&Math.sin(T*34)>.35&&state.time>1.5);

  // spawning
  if(playing){state.spawnAcc+=(state.ev==='rush'?.45:state.ev?.55:1)*(foes.busy()&&!(state.run.m&&state.run.m.type==='pirates')?.7:1)*dt*world*(3+Math.min(state.time*.05,state.run.mode==='endless'?4.5:8))*thin()*MAPS[mapKey].density*state.run.density*(state.speed/60);
    if(state.hold>0||state.run.phase||planet.front>SP0-20)state.spawnAcc=0;while(state.spawnAcc>1){state.spawnAcc-=1;spawnRock(rand(SP0,SP0+50));if(Math.random()<.16)spawnRock(rand(SP0,SP0+50),{decor:true,cls:'large'});}}
  else if(state.mode==='menu'){state.spawnAcc+=dt*.5;while(state.spawnAcc>1){state.spawnAcc-=1;spawnRock(SP0,{decor:true});}}

  // rocks
  const sr=def.radius*(shipType==='hauler'?1.1:1);
  noFar();const lim=planet.front;
  for(const k of rocks){if(!k.active)continue;const p=k.m.position;
    p.z+=flow+k.vz*dt*others;if(k.vz&&!k.free)k.vz*=Math.pow(.5,dt);p.x+=k.vx*dt*others;p.y+=k.vy*dt*others;if(!k.free){k.vx*=Math.pow(.6,dt);k.vy*=Math.pow(.6,dt);}
    k.m.rotation.x+=k.spin.x*dt;k.m.rotation.y+=k.spin.y*dt;k.m.rotation.z+=k.spin.z*dt;
    if(k.hitCd>0)k.hitCd-=dt;
    if(k.flash>0){k.flash-=dt;k.m.scale.setScalar(k.r*(1+k.flash*.6));}else k.m.scale.setScalar(k.r);
    if(playing&&state.respawn<=0&&k.hitCd<=0){const dx=p.x-shipRoot.position.x,dy=p.y-shipRoot.position.y,dz=p.z;
      const d=Math.sqrt(dx*dx+dy*dy+dz*dz),hit=k.r*.85+sr;
      if(d<hit){collide(k,dx,dy);if(state.mode!=='play')break;}
      else if(d<hit+3&&Math.abs(dz)<k.r+2&&!k.near){k.near=true;}
      if(k.active&&!k.passed&&p.z>2){k.passed=true;if(k.cls==='huge'&&!k.near&&state.speed>30)snd.play('pass',{p:{x:p.x,z:0},x:state.x,v:.7});if(k.near&&k.cls!=='small'){addScore(50,2);state.sh=Math.min(state.maxSh,state.sh+4);pop('Near miss +50');snd.play('near',{p:{x:p.x,z:0},x:state.x});}}}
    if(p.z<-LOD){const b=k.geo.batch[k.mat];k.m.visible=false;if(p.z>lim+k.r){k.m.updateMatrix();b.setMatrixAt(b.count++,k.m.matrix);}else{k.active=false;continue;}}
    else{k.m.visible=true;if(k.m.geometry!==k.geo)k.m.geometry=k.geo;fadeRock(k,dt,playing,sr);}
    if(p.z-k.r>16){k.active=false;k.m.visible=false;}}
  for(const b of batches)if(b.count)b.instanceMatrix.needsUpdate=true;
  bump(dt);
  race.update(dt,state.time,state.dist*10,rocks,state.hold<=0&&playing,others,k=>{if(foes.rocket(k.m.position.x,k.m.position.y,k.m.position.z+3))foeOn.warn();});
  foes.update(dt*others,flow,T,playing&&!state.run.phase&&state.respawn<=0?{x:state.x,y:state.y,r:sr,vx:state.vx,vy:state.vy}:null,rocks,foeOn);
  if(race.on&&playing&&state.respawn<=0)for(const k of race.list){if(!k.m.visible)continue;const p=k.m.position,dx=p.x-state.x,dy=p.y-state.y;if(Math.abs(p.z)<2.6&&Math.hypot(dx,dy)<2.6&&state.hold<=0){const l=Math.hypot(dx,dy)||1;k.vx+=dx/l*16;k.vy+=dy/l*12;state.vx-=dx/l*14;state.vy-=dy/l*10;state.shake=Math.max(state.shake,.4);burst(shipRoot.position,0xffe0b0,6,.4);}}
  if(planet.mesh.visible)planet.update(dt,T,state.run.m?Math.max(0,state.run.m.n*1000-state.dist*10):0,state.x,state.y,state.run.phase?Math.min(1,state.run.at/ORBIT):0);
  if(state.run.phase&&playing){const a=state.run.at/ORBIT,q=smooth(.42,.8,a);state.shake=Math.max(state.shake,q*.6);if(Math.random()<dt*110*q){const s=rand(-1,1);tmp.set(state.x+s*2.2,state.y+rand(-1.1,.7),-3.2);fx.puff(tmp,rand(1,2.1),.35,0xffb060,state.run.haze,1,.5*q,2);}$('flash').style.transition='none';$('flash').style.opacity=smooth(.86,.99,a);decor.lift(smooth(.12,.62,a));scene.fog.color.copy(tmpC.set(MAPS[mapKey].fog).lerp(tmpC2.set(state.run.haze),q));scene.fog.density=FOG+q*.007;sky.fly(1,smooth(.38,.95,a),state.run.haze);}
  else sky.fly(playing||state.mode==='over'||state.mode==='won'?nearness():0);
  decor.limit(planet.mesh.visible?planet.front:-1e9);if(planet.front>-900)for(const k of foes.list)if(k.active)k.t=Math.max(k.t,k.stay);
  decor.update(dt,flow,camera.position,menu);
  picks.update(dt,flow,T,playing?shipRoot.position:null,sr,act('claws')?2.4:state.pw.magnet>0?1:0,pickOn);
  if(playing)skillTick(dt);else drones.forEach(d=>d.g.visible=false);

  // bolts
  for(const b of bolts){if(!b.m.visible)continue;b.life-=dt;const step=-b.v.z*dt;b.m.position.addScaledVector(b.v,dt);
    if(b.life<=0){b.m.visible=false;continue;}
    for(const k of rocks){if(!k.active)continue;const p=k.m.position;const dz=p.z-b.m.position.z;if(dz<-k.r-1||dz>step+flow+k.r)continue;
      const dx=p.x-b.m.position.x,dy=p.y-b.m.position.y;if(dx*dx+dy*dy<(k.r+.25)*(k.r+.25)){damageRock(k,def.dmg*(hunting()?2:1),b.m.position,b.v);b.m.visible=false;break;}}
    if(b.m.visible)for(const k of race.on?race.list:foes.list){const p=k.m.position;if(k.active&&k.m.visible&&Math.abs(p.z-b.m.position.z)<step+2&&Math.hypot(p.x-b.m.position.x,p.y-b.m.position.y)<k.r+.9){burst(b.m.position,k.sh>0?0x8fd8ff:0xffc080,9,.6);flashAt(b.m.position,2,k.sh>0?0x7fd0ff:0xffb060);k.vx+=b.v.x*.02;b.m.visible=false;shipHit(k,def.dmg);break;}}}
  // rockets: drop from the wing, light up, then go for the target
  for(const mi of missiles){if(!mi.m.visible)continue;mi.life-=dt;mi.t+=dt;const p=mi.m.position,lit=mi.t>.16;mi.f.visible=lit;
    if(!mi.target||!mi.target.active)mi.target=pickTarget(p.z,p.x,p.y);
    if(lit){const sp=Math.min(250,90+mi.t*420)*(mi.q.speed||1);if(mi.target)tmp.subVectors(mi.target.m.position,p).normalize().multiplyScalar(sp);else tmp.set(0,0,-sp);mi.vel.lerp(tmp,1-Math.exp(-9*dt));
      if((mi.puff-=dt)<0){mi.puff=.02;fx.puff(tmp2.copy(p).addScaledVector(mi.vel,-.012),1.5,.75,0xffc080,0x5a5660,0,.6,.7);}}
    p.addScaledVector(mi.vel,dt);mi.m.lookAt(tmp2.copy(p).sub(mi.vel));
    let hit=null;const reach=mi.vel.length()*dt*.7+.7;for(const k of targets())if(k.active&&k.r>.5&&p.distanceTo(k.m.position)<k.r+reach){hit=k;break;}
    if(hit&&hit.sh===undefined&&mi.left>0&&hit.cls!=='huge'){mi.left--;destroyRock(hit,true,tmpA.set(0,0,-30),true);mi.target=null;continue;}
    if(hit||mi.life<=0||p.z<-380){mi.m.visible=false;explode(p.clone(),hit,mi);if(state.mode!=='play')break;}}
  {const k=playing&&state.missiles>0&&!state.run.phase&&state.respawn<=0?pickTarget(0,state.x,state.y):null;if(k&&k!==lockOn&&k.sh!==undefined)snd.play('lock');lockOn=k;lock.visible=!!k;if(k){lock.position.copy(k.m.position);const z=Math.max(5.5,k.r*2.7,-k.m.position.z*.05);lock.scale.set(z,z,1);lock.material.rotation=T*1.4;}}

  holeTick(dt*others,flow);
  sparks(dt,flow);

  // speed streaks
  dustU.off.value=(dustU.off.value+flow*1.1)%420;dustU.len.value=Math.min(13,state.speed*world*.035*(boosting?2.2:sprint?1.4:1));dustU.c.value.set(state.x,state.y);

  // camera
  state.shake=Math.max(0,state.shake-dt*1.6);const sh=state.shake*state.shake*.9+(boosting?.07:0);
  const fovT=state.mode==='menu'?48:62+(boosting?13:sprint?5:0)+clamp((state.speed-60)*.05,0,6)+(state.warpT>0?25:0);if(state.warpT>0)state.warpT-=dt;
  camera.fov+=(fovT-camera.fov)*Math.min(1,dt*3);camera.updateProjectionMatrix();
  if(state.mode==='menu'){menuX+=((screenId==='garage'?5:screenId==='codex'?1.1:-.25)-menuX)*Math.min(1,dt*4);camera.position.set(menuX+Math.sin(T*.4)*.25,2.3+Math.sin(T*.31)*.12,11.6);camera.lookAt(menuX,.1,0);}
  else{spring(rig,'x','vx',state.x,dt);spring(rig,'y','vy',state.y,dt);spring(rig,'roll','vr',bank*.2,dt,5,.55);
    // the lag is the rig, the sway is a slow drift on top; shake is smooth noise, not a new random spot each frame
    const swx=Math.sin(T*.83)*.32+Math.sin(T*1.37+1)*.14,swy=Math.sin(T*1.03+2)*.22+Math.sin(T*.61)*.12,jx=(Math.sin(T*47)+Math.sin(T*71+1))*.5*sh,jy=(Math.sin(T*53+2)+Math.sin(T*83))*.5*sh;
    camera.position.set(rig.x+swx+jx,rig.y+3.7+swy+jy,12.5);camera.lookAt(rig.x+swx*.3+(state.x-rig.x)*.25,rig.y+.9+(state.y-rig.y)*.25,-40);camera.rotateZ(rig.roll+Math.sin(T*.7)*.012+jx*.02);
    if(state.run.mode==='race'&&playing&&state.hold>2.6){ // a look along the grid, then the camera settles behind the ship
      const k=smooth(2.6,4.6,state.hold),a=(10-state.hold)*.42+.5;cq.copy(camera.quaternion);tmp.copy(camera.position);camera.position.set(state.x+Math.sin(a)*15,state.y+2.6+Math.sin(a*.8)*1.4,Math.cos(a)*15-5);camera.lookAt(state.x*.5,state.y*.5+.4,-7);camera.position.lerpVectors(tmp,camera.position,k);camera.quaternion.slerpQuaternions(cq,tmpQ.copy(camera.quaternion),k);}}
  sky.update(dt,T,camera.position,renderer.getPixelRatio());
  // HUD
  if(playing&&(hudT-=dt)<=0){hudT=.1;
    tx('score',Math.floor(state.score).toLocaleString());tx('best','Best '+(best[bestKey()]||0).toLocaleString());
    tx('dist',(state.dist/100).toFixed(1)+' km');tx('spdv',(state.speed/20).toFixed(1)+' km/s');
    const hpf=state.hp/state.maxHp;wd('hpf',hpf);$('hpf').style.background=hpf>.5?'#7fd1a0':hpf>.25?'#e3c77a':'#ff6a55';tx('hpl','Hull '+Math.ceil(state.hp));tx('shl','Shield '+Math.ceil(state.sh));wd('shf',state.sh/state.maxSh);$('bBrake').classList.toggle('ready',state.brake);$('bSprint').classList.toggle('ready',sprinting());
    updateCd('bBoost',state.boostT>0?1:state.boost,state.boost>=1);updateCd('bSpike',state.spikeT>0?state.spikeT/def.spikeDur:state.spike,state.spike>=1);updateCd('bWarp',state.warp,state.warp>=1);
    updateCd('bMissile',state.missiles>0?1:0,state.missiles>0);tx('mCount',state.missiles);goalHud();
    const m=mult();tx('combo',m>1?'×'+m:'');tx('gems',state.gems);powHud();
    $('heat').firstChild.style.width=state.heat+'%';$('heat').firstChild.style.background=state.overheat>0?'#ff5a4a':'#ff9a5a';
  }
  if(popT>0){popT-=dt;if(popT<=0)$('pop').style.opacity=0;}
  if(playing)cues(dt);

}
let powKey='',hudT=0;function powHud(){const l=Object.keys(state.pw).filter(k=>state.pw[k]>0),key=l.join();if(key!==powKey){powKey=key;$('pows').innerHTML=l.map(k=>`<div class="pw"><img src="${POWER[k].icon}" alt=""><i style="background:${POWER[k].color}"></i></div>`).join('');}
  l.forEach((k,i)=>{$('pows').children[i].lastChild.style.transform=`scaleX(${state.pw[k]/POWER[k].dur})`;});}
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,200));
// boot
applyLay();layout();
mountShip(shipType);
loadMaps().then(()=>{if(!MAPS[mapKey])mapKey=Object.keys(MAPS)[0];renderMenus();return enterMap();}).then(()=>{$('loading').style.opacity=0;setTimeout(()=>$('loading').remove(),400);});
window.__sg={snd,beds,doSpike,doWarp,doBoost,doBrake,fire,collide,foeOn,conclude,warmAll,act,holes,works,stats,batches,spin,get dyn(){return dyn;},fx,foes,shot,ORBIT,explode,shipHit,hurt,doMissile,setScreen,openCodex,give,missiles,PAINTS,go,land,decor,race,planet,MISSIONS,state,start,step,rocks,picks,camera,rig,scene,composer,renderer,onPower,shipRoot,setMap:async k=>{mapKey=k;await enterMap();},setShip:k=>{shipType=k;mountShip(k);},SHIPS,MAPS,set:(s,m)=>{shipType=s;mapKey=m;}};
requestAnimationFrame(tick);
