// The battle on a planet. The ship flies freely over the land (everywhere else the world comes to the ship).
//   defend: five waves come for the citadel; kills give scrap, scrap buys turrets and repairs
//   attack: four generators feed the shield of the fort, four turrets guard its gate, then the fort itself
// Every target is one record: {kind, p, r, hp, sh, active, m}. The rules and numbers are in the tables below.
import * as THREE from 'three';
import {cloneShip} from './ships.js';
import {rocketMesh} from './fx.js';
import {shieldMesh} from './enemies.js';
import {FLOOR} from './landing.js';
import {getSite,copySite,SOLID} from './sites.js';
const rand=(a,b)=>a+Math.random()*(b-a),clamp=THREE.MathUtils.clamp,PI=Math.PI,V3=THREE.Vector3;
export const EDGE=335,LOW=8,HIGH=118; // the ship turns back at EDGE; heights above the ground
// model, size, hull, shield, radius, speed, turning, scrap for a kill, points
const FOES={
  raider:{name:'Raider',ship:'interceptor',size:1.9,hp:16,sh:0,r:3.2,speed:41,turn:1.9,scrap:25,score:100},
  bomber:{name:'Bomber',ship:'hauler',size:2.7,hp:54,sh:0,r:5,speed:17,turn:.7,scrap:45,score:200},
  guard:{name:'Shield ship',ship:'sentinel',size:2.5,hp:24,sh:27,r:4,speed:26,turn:1.1,scrap:40,score:200},
  boss:{name:'Flagship',ship:'breaker',size:7.5,hp:310,sh:130,r:11,speed:12,turn:.4,scrap:0,score:1500}};
const POOL={raider:7,bomber:5,guard:3,boss:1};
// what comes in each wave: kind and how many
export const WAVES=[[['raider',4]],[['raider',4],['bomber',2]],[['guard',2],['raider',5],['bomber',2]],[['bomber',5],['raider',5],['guard',1]],[['boss',1],['raider',6],['guard',2],['bomber',3]]];
export const PRICE={gun:100,rocket:150,repair:100};
const BASE=1000,PADS=8,PAUSE=16;
const TURRET={gun:{hp:60,range:118,cd:.36,dmg:2.1},rocket:{hp:60,range:150,cd:4.4,dmg:22}};
export function makeSiege(c){
  const {scene,glow,fx,state,snd,land,picks}=c,root=new THREE.Group();root.visible=false;scene.add(root);
  const S={view:{shake:1,away:1,aim:true},on:false,kind:'defend',root,yaw:0,pitch:0,cam:{yaw:0,vyaw:0,pitch:0,vp:0},stage:0,wave:0,build:false,t:0,scrap:0,base:null,foes:[],posts:[],guns:[],free:[],queue:[],fall:null,end:0,lock:null,edge:false};
  const P=c.ship.position,A=new V3(),B=new V3(),C=new V3(),D=new V3(),F=new V3(),up=new V3(0,1,0),q=new THREE.Quaternion(),m4=new THREE.Matrix4(),one=new V3(1,1,1),col=new THREE.Color();
  // ---------- pieces ----------
  const field=getSite('battle'),keep=getSite('citadel'),fort=getSite('fort');root.add(field,keep,fort);
  for(const o of[field,keep,fort])o.children.forEach(m=>m.renderOrder=1);
  const dome=shieldMesh(56,0xff5a2a);dome.scale.y=1.35;dome.renderOrder=6;root.add(dome);
  // the light that runs from a generator to the shield
  const wireG=new THREE.CylinderGeometry(.5,.5,1,8,1,true).translate(0,.5,0).rotateX(PI/2),wireM=new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,.7,.3),transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false});
  const helix=new THREE.Mesh(new THREE.RingGeometry(9,10.4,48).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(.3,1.9,1.1),transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})),beam=new THREE.Mesh(new THREE.CylinderGeometry(9,9,44,40,1,true).translate(0,22,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float a=clamp(1.-u.y,0.,1.);gl_FragColor=vec4(vec3(.12,.8,.45)*a*a*.24,1.);}'}));
  const helipad=new THREE.Group();helipad.add(helix,beam);root.add(helipad);
  // bolts of both sides: one draw call
  const BN=150,bg=new THREE.CapsuleGeometry(.2,2.6,2,6).rotateX(PI/2),bm=new THREE.InstancedMesh(bg,new THREE.MeshBasicMaterial({color:0xffffff,fog:false}),BN);bm.frustumCulled=false;root.add(bm);
  const bolts=Array.from({length:BN},(_,i)=>{bm.setColorAt(i,col.set(0xffffff));return{p:new V3(),v:new V3(),t:0,side:0,dmg:0};});let bi=0;
  const COL={me:new THREE.Color(4.2,3.2,1.5),ally:new THREE.Color(.8,3.2,3.8),foe:new THREE.Color(4.4,.75,.4)};
  // rockets of both sides, and bombs
  const rockets=Array.from({length:14},()=>{const m=new THREE.Group();m.add(rocketMesh());const f=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xffa050,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));f.scale.set(4.4,4.4,1);f.position.z=1.2;m.add(f);m.scale.setScalar(1.5);m.visible=false;root.add(m);return{m,p:m.position,v:new V3(),t:0,puff:0,side:'',to:null,q:{},left:0};});
  const bombG=new THREE.IcosahedronGeometry(1.15,1),bombM=new THREE.MeshBasicMaterial({color:new THREE.Color(2.8,.6,.2)}),bombs=Array.from({length:10},()=>{const m=new THREE.Mesh(bombG,bombM);m.visible=false;root.add(m);return{m,p:m.position,v:new V3(),puff:0};});
  // floor under a player who looks for where to go: small signs at the edge of the screen (in the page, see hud)
  function make(kind){const f=FOES[kind],m=new THREE.Group(),b=cloneShip(f.ship,'pirate');b.scale.multiplyScalar(f.size);m.add(b);m.rotation.order='YXZ';const k={kind,f,m,p:m.position,d:new V3(0,0,-1),bank:0,r:f.r,active:false,air:true,goal:new V3()};if(f.sh){k.bub=shieldMesh(f.r*1.45,0xff5a3a);m.add(k.bub);}m.visible=false;root.add(m);S.foes.push(k);return k;}
  function post(kind){const k={kind,p:new V3(),active:false,m:new THREE.Group()};
    if(kind==='generator'){k.m.add(copySite('generator'));k.wire=new THREE.Mesh(wireG,wireM);k.wire.position.y=13.4;k.m.add(k.wire);}else{k.m.add(copySite('foeFoot'));k.head=copySite('foeHead');k.head.position.y=6.2;k.head.rotation.order='YXZ';k.m.add(k.head);}
    k.m.visible=false;root.add(k.m);S.posts.push(k);return k;}
  function pad(i){const a=(i+.5)*PI/4,g={i,x:Math.sin(a)*66,z:Math.cos(a)*66,type:'',active:false,p:new V3(),m:new THREE.Group(),kind:'gun',ally:true};g.empty=copySite('padFoot');g.stand=copySite('foot');g.heads={gun:copySite('gunHead'),rocket:copySite('rocketHead')};g.m.add(g.empty,g.stand);for(const h of Object.values(g.heads)){h.position.y=6;h.rotation.order='YXZ';g.m.add(h);}g.m.position.set(g.x,FLOOR,g.z);g.p.set(g.x,FLOOR+5,g.z);root.add(g.m);S.guns.push(g);}
  function showPad(g){g.empty.visible=!g.active;g.stand.visible=g.active;for(const k in g.heads)g.heads[k].visible=g.active&&g.type===k;}
  // everything is built behind the loading screen
  function build(){if(S.ready)return;S.ready=true;for(const k in POOL)for(let i=0;i<POOL[k];i++)make(k);for(let i=0;i<4;i++)post('generator');for(let i=0;i<12;i++)post('turret');for(let i=0;i<PADS;i++)pad(i);}
  // ---------- sound: where something is, seen from the ship ----------
  const say=(n,p,o={})=>{if(!p)return snd.play(n,o);A.subVectors(p,P);const s=Math.sin(S.yaw),k=Math.cos(S.yaw);snd.play(n,{...o,p:{x:A.x*k-A.z*s,z:-A.length()*.55},x:0});};
  // ---------- start ----------
  S.begin=(kind,tex)=>{build();S.on=root.visible=true;fx.free=true;S.kind=kind;land.arena('aqua',tex);root.position.set(0,0,0);
    for(const o of[field,keep,fort]){o.position.set(0,FLOOR,0);o.rotation.set(0,0,0);}field.visible=true;
    const def=kind==='defend';keep.visible=def;fort.visible=dome.visible=!def;dome.position.y=FLOOR;S.solid=[...SOLID.battle,...SOLID[def?'citadel':'fort']];
    for(const k of S.foes)off(k);for(const k of S.posts)off(k);for(const b of bolts)b.t=0;for(const r of rockets)r.m.visible=false;for(const b of bombs)b.m.visible=false;
    for(const g of S.guns){g.active=false;g.m.visible=def;showPad(g);}
    helipad.visible=true;helipad.position.set(def?0:18,FLOOR+.7,def?98:268);
    S.base={kind:'base',name:def?'Citadel':'Fortress',p:new V3(0,FLOOR+(def?28:30),0),r:def?15:25,h:def?62:52,hp:def?BASE:300,hp0:def?BASE:300,sh:0,active:true,hit:0,ally:def};
    Object.assign(S,{stage:1,wave:0,build:def,t:def?9:0,scrap:def?200:0,queue:[],fall:null,end:0,lock:null,edge:false,alarm:0,late:false,told:false,over:0,warned:false,jump:18,lives:3,hint:0,drops:[],kills:0});
    if(!def){for(let i=0;i<4;i++){const a=.45+i*PI/2,r=[170,195,165,205][i],k=S.posts[i],x=Math.sin(a)*r,z=Math.cos(a)*r;stand(k,x,z,60,13.4,7);A.set(0,FLOOR+26,0).sub(k.m.position);k.wire.scale.z=1;k.wire.position.set(0,13.4,0);B.set(-x,14,-z);k.wire.scale.set(1,1,B.length()-40);k.wire.lookAt(C.set(0,FLOOR+27,0));
        for(const s of[-1,1])stand(S.posts[4+i*2+(s>0?1:0)],x+Math.cos(a)*s*26,z-Math.sin(a)*s*26,26,6,4.6);}
      for(let i=0;i<4;i++){const a=PI/4+i*PI/2,k=S.posts[12+i];stand(k,Math.sin(a)*46,Math.cos(a)*46,36,6,4.8);k.inner=true;}}
    place(true);S.cam.yaw=S.yaw;S.cam.pitch=S.cam.vyaw=S.cam.vp=0;S.hudKey='';};
  function stand(k,x,z,hp,h,r){k.m.position.set(x,FLOOR,z);k.p.set(x,FLOOR+h,z);Object.assign(k,{hp,hp0:hp,sh:0,sh0:0,r,active:true,cd:rand(1,3),hit:0,jam:0,inner:false,name:k.kind==='generator'?'Generator':'Turret'});k.m.visible=true;}
  function off(k){k.active=false;k.m.visible=false;}
  // where the ship starts, and where it comes back after a loss
  function place(first){const def=S.kind==='defend',o=helipad.position;P.set(def?o.x+(first?0:0):o.x,FLOOR+(def?34:46),o.z+(def?30:20));S.yaw=0;S.pitch=0;S.bank=0;state.speed=0;}
  S.respawn=()=>{place();S.cam.yaw=0;S.cam.vyaw=0;fx.ring(P,16,0x9fe0ff);};
  S.stop=()=>{if(!S.on)return;S.on=root.visible=false;fx.free=false;land.group.visible=false;c.lock.visible=false;c.ship.rotation.order='XYZ';for(const i of picks.items){i.on=false;i.m.visible=false;}hudOff();};
  // ---------- fire ----------
  function bolt(side,from,dir,speed,dmg){const i=bi++%BN,b=bolts[i];b.p.copy(from);b.v.copy(dir).multiplyScalar(speed);b.t=side==='foe'?3.2:1.5;b.side=side;b.dmg=dmg;bm.setColorAt(i,COL[side]);bm.instanceColor.needsUpdate=true;}
  function launch(side,from,dir,to,dmg,q={}){const r=rockets.find(o=>!o.m.visible);if(!r)return;r.p.copy(from);r.v.copy(dir).multiplyScalar(side==='foe'?30:70);Object.assign(r,{side,to,dmg,q,t:0,puff:0,left:q.pierce||0});r.m.scale.setScalar(1.5*(q.size||1));r.m.visible=true;return r;}
  const fwd=(o=F)=>o.set(-Math.sin(S.yaw)*Math.cos(S.pitch),Math.sin(S.pitch),-Math.cos(S.yaw)*Math.cos(S.pitch));
  S.open=k=>k.active&&!(S.kind==='attack'&&(k.inner&&S.stage<2||k===S.base&&S.stage<3));
  const hostile=[];function targets(){hostile.length=0;for(const k of S.foes)if(k.active)hostile.push(k);if(S.kind==='attack'){for(const k of S.posts)if(S.open(k))hostile.push(k);if(S.open(S.base))hostile.push(S.base);}return hostile;}
  // the target the nose points at: a cone, wider close by, so that a thumb on a phone can hit
  function aim(cone,far){fwd();let best=null,bs=1;for(const k of targets()){A.subVectors(k.p,P);const d=A.length();if(d>far)continue;const a=Math.acos(clamp(A.dot(F)/d,-1,1)),w=cone+Math.atan(k.r/d),s=a/w+d/far*.35+(k===S.lock?-.15:0);if(a<w&&s<bs){bs=s;best=k;}}return best;}
  const lead=(k,from,speed,o)=>{o.copy(k.p);if(k.air)o.addScaledVector(k.d,k.f.speed*(k.slow||1)*from.distanceTo(k.p)/speed);return o.sub(from).normalize();};
  S.fire=()=>{const k=S.view.aim&&S.lock&&S.lock.active?S.lock:null,side=S.gun=-(S.gun||1);fwd();if(k){lead(k,P,300,B);if(k===S.base)B.set(k.p.x-P.x,clamp(k.p.y,FLOOR+10,FLOOR+44)-P.y,k.p.z-P.z).normalize();}else B.copy(F);
    C.set(Math.cos(S.yaw),0,-Math.sin(S.yaw));for(const a of state.pw.triple>0?[-.07,0,.07]:[0]){D.copy(B).addScaledVector(C,a+rand(-.004,.004));D.y+=rand(-.004,.004);A.copy(P).addScaledVector(C,side*c.gunX()).addScaledVector(F,2.4);bolt('me',A,D.normalize(),300,c.def().dmg*2.9);}};
  S.rocket=()=>{if(state.missiles<=0){c.pop('No rockets. Shoot down bombers or land on the green pad');snd.play('denied');return;}const q=c.rocketOf(),n=q.n||1,first=aim(.45,330);let got=0;const used=[];
    C.set(Math.cos(S.yaw),0,-Math.sin(S.yaw));for(let i=0;i<n;i++){let t=i?null:first;if(i){let bd=1e9;for(const k of targets()){if(used.includes(k))continue;const d=k.p.distanceTo(P);if(d<240&&d<bd&&A.subVectors(k.p,P).dot(fwd())>0){bd=d;t=k;}}t=t||first;}used.push(t);const s=n>1?i-(n-1)/2:(S.gun=-(S.gun||1))*.7;A.copy(P).addScaledVector(C,s*1.6);A.y-=.8;B.copy(fwd()).addScaledVector(C,s*.16).normalize();if(launch('me',A,B,t,(n>2?20:n>1?32:44),q))got++;}
    if(got){state.missiles--;snd.play('rocket');}};
  // ---------- damage ----------
  function hit(k,dmg,p,rocket){if(!k||!k.active||!S.open(k))return;k.hit=.25;
    if(k.sh>0){k.sh-=dmg*(rocket?1.6:1);if(k.sh<=0){k.sh=0;fx.ring(k.p,k.r*5,0x7fd0ff);c.burst(k.p,0x7fd0ff,50,1.8);say('shield_break',k.p);c.pop(k.kind==='boss'?'The flagship has lost its shield':'Shield broken');}return;}
    k.hp-=dmg;if(k===S.base){S.hurtBase(0,p);}if(k.hp<=0)kill(k);}
  function kill(k){k.hp=0;if(k===S.base)return collapse();const big=k.kind==='boss',r=k.r;k.active=false;k.m.visible=false;
    fx.boom(k.p,big?16:Math.min(9,r*1.8),'fire');c.flash(k.p,big?46:r*5);c.burst(k.p,0xffb060,big?150:70,2.6);fx.chips(k.p,r*.35,k.air?0xa33428:0x4a4250,big?60:24,k.air?A.copy(k.d).multiplyScalar(14):null,1.4);say('bigboom',k.p,{v:big?1.4:1});
    const n=big?7:k.kind==='generator'?4:2;for(let i=1;i<=n;i++)c.later({t:i*.16+rand(0,.1),s:rand(3,6)*(big?1.7:1),p:k.p.clone().add(new V3(rand(-r,r),rand(-r,r)*.6,rand(-r,r)))});
    state.shake=Math.max(state.shake,clamp(1.2-k.p.distanceTo(P)/160,0,1));state.run.kills=(state.run.kills||0)+1;S.kills++;c.score(k.f?k.f.score:k.kind==='generator'?600:250,3);
    if(k.air){S.scrap+=S.kind==='defend'?k.f.scrap:0;if(!big&&S.kind==='defend')c.pop(k.f.name+' down +'+k.f.scrap,.8);const w=Math.random();if(k.kind!=='raider'||w<.34)drop(k.kind==='bomber'?'ammo':['repair','shield','triple','ammo','double'][Math.random()*5|0],k.p);state.sh=Math.min(state.maxSh,state.sh+state.maxSh*.12);}
    else{drop(k.kind==='generator'?'repair':w01()<.6?'ammo':'shield',k.p);
      if(k.kind==='generator'){const left=S.posts.filter(o=>o.kind==='generator'&&o.active).length;if(left)c.pop(`Generator destroyed. ${left} left`,2);else{S.stage=2;dome.visible=false;fx.ring(S.base.p,150,0xff8a5a);say('shield_break',null,{v:1.4});snd.play('wave');c.pop('The shield is down! Clear the gate turrets',2.6);S.jump=8;spawn('guard',null);mend();}}
      if(k.inner&&!S.posts.some(o=>o.inner&&o.active)){S.stage=3;c.pop('The fortress is open. Bring it down!',2.6);snd.play('pirates');spawn('boss',null);mend();}}}
  // a breath between the stages: the shield is full again and the hull half mended
  const mend=()=>{state.sh=state.maxSh;state.hp=Math.min(state.maxHp,state.hp+state.maxHp*.5);if(state.missiles<c.def().missiles)state.missiles++;};
  const w01=Math.random;
  function drop(kind,p){const y=clamp(p.y,FLOOR+12,FLOOR+90),i=picks.spawn(kind,p.x,y,p.z);if(i)i.life=26;}
  // the big building, ours or theirs
  S.hurtBase=(dmg,p)=>{const b=S.base;if(!b.active||S.end)return;b.hit=.3;if(dmg)b.hp-=dmg*(b.ally&&state.run.D?state.run.D.dmg:1);if(b.ally){S.alarm=5;if(b.hp<b.hp0*.35&&!S.warned){S.warned=true;c.pop('The citadel is badly damaged. Repair it',2);}}if(b.hp<=0){b.hp=0;collapse();}};
  function collapse(){const b=S.base;if(S.fall)return;b.active=false;b.hp=0;S.over=4.8;S.fall={t:0,next:0,m:b.ally?keep:fort};S.end=b.ally?-1:1;state.invuln=99;snd.play('base_down',{exact:true});state.shake=1.2;for(const k of S.foes)if(k.active&&!b.ally)kill(k);if(!b.ally)for(const k of S.posts)if(k.active)kill(k);c.pop(b.ally?'The citadel is falling':'The fortress is falling!',3);}
  function boomAt(p,dmg,R,side,q={}){fx.boom(p,R*.62,'fire');c.flash(p,R*1.6);c.flash(p,R*.8,0xffffff);c.burst(p,q.color||0xffa050,50,2.2);state.shake=Math.max(state.shake,clamp(1-p.distanceTo(P)/110,0,1));
    if(side==='foe'){if(p.distanceTo(P)<P_R()+R*.45)c.hurt(26,'Hit by a rocket');for(const g of S.guns)if(g.active&&g.p.distanceTo(p)<R)hitGun(g,dmg*.6);return;}
    for(const k of [...targets()]){const d=k.p.distanceTo(p)-k.r;if(d<R)hit(k,dmg*(d<2?1:.55),p,true);if(q.jam&&d<80)k.jam=q.jam;}}
  const P_R=()=>c.def().radius+.6;
  function hitGun(g,dmg){if(!g.active)return;g.hp-=dmg;g.hit=.3;if(g.hp<=0){g.active=false;showPad(g);fx.boom(g.p,7,'fire');c.flash(g.p,18);fx.chips(g.p,1.4,0xf3f1ea,24,null,1.2);say('bigboom',g.p);c.pop('A turret is lost',1.2);}}
  // ---------- enemies ----------
  function spawn(kind,a){const k=S.foes.find(o=>o.kind===kind&&!o.active);if(!k)return null;const def=S.kind==='defend',f=k.f,x=(def?1+.14*(S.wave-1):kind==='boss'?.36:.75)*(state.run.D?state.run.D.foe:1);
    if(def)k.p.set(Math.sin(a)*rand(350,390)+rand(-24,24),FLOOR+(kind==='bomber'?62:rand(34,72)),Math.cos(a)*rand(350,390)+rand(-24,24));else{a=rand(0,6.28);k.p.set(Math.sin(a)*30,FLOOR+66,Math.cos(a)*30);}
    Object.assign(k,{active:true,hp:f.hp*x,hp0:f.hp*x,sh:f.sh*x,sh0:f.sh*x,name:f.name,t:0,phase:'in',cd:rand(1,2),rk:rand(5,9),shots:0,to:null,think:0,hit:0,jam:0,bank:0,slow:1,drop:0,ang:Math.atan2(k.p.x,k.p.z),side:Math.random()<.5?-1:1});
    k.d.copy(def?A.set(0,FLOOR+40,0).sub(k.p).normalize():A.set(Math.sin(a),.1,Math.cos(a)));k.m.visible=true;return k;}
  S.spawn=spawn;
  function pickGoal(k){const def=S.kind==='defend',guns=S.guns.filter(g=>g.active),r=Math.random();k.to=S.late&&def?'base':!def||r<.45||!guns.length&&r<.6?'player':r<.75&&guns.length?guns[Math.random()*guns.length|0]:'base';}
  function drive(k,dt){const def=S.kind==='defend',alive=c.alive();k.t+=dt;let sp=k.f.speed;
    if(k.kind==='raider'){k.think-=dt;if(!k.to||k.to.kind&&!k.to.active)pickGoal(k);const T=k.to==='player'?P:k.to==='base'?S.base.p:k.to.p;
      if(k.phase==='in'){k.goal.copy(T);if(k.to==='base')k.goal.y=FLOOR+34;const d=k.p.distanceTo(k.goal);if(d<(k.to==='base'?46:20)||k.t>9){k.phase='out';k.t=0;const a=Math.atan2(k.d.x,k.d.z)+rand(-1.1,1.1);k.goal.set(k.p.x+Math.sin(a)*120,FLOOR+rand(26,80),k.p.z+Math.cos(a)*120);}
        else{A.subVectors(k.goal,k.p);const l=A.length(),ok=A.dot(k.d)/l;k.cd-=dt;if(ok>.93&&l<150&&k.cd<0&&(k.to!=='player'||alive)){k.shots++;k.cd=k.shots%4?.16:1.3;foeShot(k,T,k.to==='player'?P:null,k.to==='player'?5:9);}}}
      else if(k.t>3.4||k.p.distanceTo(k.goal)<18){k.phase='in';k.t=0;pickGoal(k);}
      if(k.phase==='out')sp*=1.15;}
    if(k.kind==='bomber'){const h=Math.hypot(k.p.x,k.p.z);if(def){if(k.phase==='in'){k.goal.set(0,FLOOR+70,0);if(h<26){k.drop-=dt;if(k.drop<0){k.drop=.62;bomb(k);}}if(h<9){k.phase='out';k.goal.set(k.p.x+k.d.x*170,FLOOR+66,k.p.z+k.d.z*170);}}else{if(h<26){k.drop-=dt;if(k.drop<0){k.drop=.62;bomb(k);}}if(k.p.distanceTo(k.goal)<22||h>165)k.phase='in';}}
      else{k.ang+=dt*.12*k.side;k.goal.set(Math.sin(k.ang)*120,FLOOR+60,Math.cos(k.ang)*120);}}
    if(k.kind==='guard'||k.kind==='boss'){const big=k.kind==='boss',R=big?105:78;k.ang=Math.atan2(k.p.x,k.p.z)+k.side*.55;k.goal.set(Math.sin(k.ang)*R,FLOOR+(big?52:36+10*Math.sin(k.t*.4)),Math.cos(k.ang)*R);k.cd-=dt;const dp=k.p.distanceTo(P);
      if(k.cd<0&&Math.hypot(k.p.x,k.p.z)<170){k.shots++;k.cd=k.shots%(big?6:2)?.2:big?2.6:2.2;const me=(!def||k.shots%(big?12:6)>=(big?6:4))&&alive&&dp<170;if(me)foeShot(k,P,P,big?9:7);else if(def){A.set(rand(-8,8),FLOOR+rand(16,44),rand(-8,8));foeShot(k,A,null,big?20:14);}}
      k.rk-=dt;if(k.rk<0&&alive&&dp<190){k.rk=big?5.5:9;if(launch('foe',k.p,k.d,'player',30)){c.pop('Rocket incoming');snd.play('missile');}}}
    // turn towards the goal, keep off the ground, the buildings and each other
    A.subVectors(k.goal,k.p).normalize();for(const o of S.foes)if(o!==k&&o.active){B.subVectors(k.p,o.p);const l=B.length(),R=k.r+o.r+5;if(l<R&&l>.01)A.addScaledVector(B,(R-l)/R/l*1.4);}
    const h=Math.hypot(k.p.x,k.p.z),need=h<S.base.r+k.r+22?FLOOR+S.base.h+k.r+4:FLOOR+13;if(k.p.y<need)A.y+=clamp((need-k.p.y)*.08,0,1.6);A.normalize();
    const was=Math.atan2(k.d.x,k.d.z);k.d.lerp(A,1-Math.exp(-k.f.turn*dt)).normalize();let turn=Math.atan2(k.d.x,k.d.z)-was;if(turn>PI)turn-=2*PI;if(turn<-PI)turn+=2*PI;k.slow+=((k.jam>0?.35:1)-k.slow)*Math.min(1,dt*4);k.p.addScaledVector(k.d,sp*k.slow*dt);k.p.y=Math.max(k.p.y,FLOOR+k.r+2);
    k.bank+=(clamp(turn/Math.max(dt,.001)*.7,-1.1,1.1)-k.bank)*Math.min(1,dt*4);k.m.rotation.set(Math.asin(clamp(k.d.y,-1,1)),Math.atan2(-k.d.x,-k.d.z),k.bank);}
  function foeShot(k,T,vel,dmg){if(k.jam>0)return;A.copy(T).sub(k.p);const d=A.length()/105;B.copy(T);if(vel)B.addScaledVector(fwd(),state.speed*d*.6);B.x+=rand(-2.6,2.6);B.y+=rand(-2,2);B.z+=rand(-2.6,2.6);B.sub(k.p).normalize();C.copy(k.p).addScaledVector(B,k.r+1);bolt('foe',C,B,105,dmg);say(k.kind==='turret'?'turret':'enemy_shot',k.p,{v:k.kind==='turret'?.8:1});}
  function bomb(k){const b=bombs.find(o=>!o.m.visible);if(!b)return;b.p.copy(k.p);b.p.y-=k.r;b.v.copy(k.d).multiplyScalar(k.f.speed*.6);b.v.y=-6;b.m.visible=true;}
  // ---------- turrets, ours and theirs: the head turns, then fires ----------
  function turnHead(h,from,to,dt){A.subVectors(to,from);const y=Math.atan2(-A.x,-A.z),x=clamp(Math.atan2(A.y,Math.hypot(A.x,A.z)),-.15,1.35);let d=(y-h.rotation.y)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;const s=dt*3.2;h.rotation.y+=clamp(d,-s,s);h.rotation.x+=clamp(x-h.rotation.x,-s,s);return Math.abs(d)<.25;}
  function ourGun(g,dt){const t=TURRET[g.type],h=g.heads[g.type];g.cd-=dt;if(g.hit>0)g.hit-=dt;g.look=(g.look||0)-dt;if(g.look<0||g.to&&!g.to.active){g.look=.4;g.to=null;let bd=t.range;for(const k of S.foes)if(k.active){const d=k.p.distanceTo(g.p)*(g.type==='rocket'&&k.kind!=='raider'?.7:1);if(d<bd){bd=d;g.to=k;}}}
    if(!g.to){h.rotation.y+=dt*.3;h.rotation.x*=Math.exp(-dt);return;}lead(g.to,g.p,g.type==='gun'?230:120,D);B.copy(g.p).addScaledVector(D,50);if(turnHead(h,g.p,B,dt)&&g.cd<0){g.cd=t.cd*rand(.9,1.2);C.copy(g.p).addScaledVector(D,6);C.y+=1.5;if(g.type==='gun'){bolt('ally',C,D,230,t.dmg);g.n=(g.n||0)+1;if(g.n%3===0)say('turret',g.p,{v:.8});}else{launch('ally',C,D,g.to,t.dmg,{color:0x7fe8ff});say('rocket',g.p,{v:.6});}c.flash(C,3,0x9fe8ff);}}
  function foeGun(k,dt){if(k.kind!=='turret')return;const d=k.p.distanceTo(P),T=c.alive()&&d<165&&S.open(k);if(!T){k.head.rotation.y+=dt*.25;return;}B.copy(P).addScaledVector(fwd(),state.speed*d/105*.5);const ok=turnHead(k.head,k.p,B,dt);k.cd-=dt;if(ok&&k.cd<0){k.n=(k.n||0)+1;k.cd=k.n%3?.28:rand(2,3);foeShot(k,P,P,5);}}
  // ---------- scrap ----------
  S.buy=what=>{if(!S.on||S.kind!=='defend'||S.end||state.mode!=='play')return;const cost=PRICE[what],no=t=>{c.pop(t);snd.play('denied');};if(what==='next'){if(S.build&&S.t>1.2)S.t=1.2;return;}
    if(S.scrap<cost)return no(`You need ${cost} scrap`);
    if(what==='repair'){if(S.base.hp>=S.base.hp0)return no('The citadel is whole');S.base.hp=Math.min(S.base.hp0,S.base.hp+220);S.warned=S.base.hp<S.base.hp0*.35;fx.ring(S.base.p,70,0x6fe39a);for(let i=0;i<30;i++)c.burst(A.set(rand(-16,16),FLOOR+rand(6,50),rand(-16,16)),0x6fe39a,2,.4);snd.play('power');c.pop('Citadel repaired');}
    else{const g=S.guns.filter(g=>!g.active).sort((a,b)=>Math.hypot(a.x-P.x,a.z-P.z)-Math.hypot(b.x-P.x,b.z-P.z))[0];if(!g)return no('All eight places are taken');g.type=what;g.active=true;g.hp=TURRET[what].hp;g.cd=1.2;g.rise=1;g.to=null;showPad(g);say('turret_up',g.p,{v:1.2});fx.ring(g.p,22,0x7fe8ff);c.pop(what==='gun'?'Gun turret ready':'Rocket turret ready');}
    S.scrap-=cost;};
  // ---------- abilities: the same nine, made for this place ----------
  S.skill=id=>{const R=[...targets()];if(id==='pulse'){fx.ring(P,130,0x5f9dff);fx.ring(P,70,0xbfe0ff);for(const b of bolts)if(b.side==='foe')b.t=0;for(const r of rockets)if(r.m.visible&&r.side==='foe'){r.m.visible=false;fx.boom(r.p,3,'fire');}for(const k of R)if(k.p.distanceTo(P)<150){k.jam=5;if(k.sh>0)hit(k,k.kind==='boss'?45:999,k.p);}}if(id==='flare')S.wave_=0;};
  function skills(dt){const act=c.act;
    if(act('flare')){const a=S.wave_||0,b=S.wave_=a+dt*150;fwd();for(const k of [...targets()]){A.subVectors(k.p,P);const d=A.length();if(d>a-4&&d<b+k.r+4&&A.dot(F)/d>.72)hit(k,26,k.p);}for(let i=0;i<4;i++){A.copy(F).addScaledVector(B.randomDirection(),.35).normalize();fx.puff(C.copy(P).addScaledVector(A,b),5+b*.04,.4,0xffd060,0xff5a10,1,.8,5);}}
    c.drones.forEach((d,i)=>{const on=act('drones');d.g.visible=on;if(!on)return;const a=c.time()*2.4+i*PI;d.g.position.set(P.x+Math.cos(a)*5,P.y+Math.sin(a*1.3)*1.6+.8,P.z+Math.sin(a)*5);d.g.userData.r.rotation.set(a*2,a,0);d.cd-=dt;if(d.cd>0)return;let best=null,bd=150;for(const k of targets()){const l=k.p.distanceTo(d.g.position);if(l<bd){bd=l;best=k;}}d.cd=best?.24:.1;if(best){bolt('ally',d.g.position,lead(best,d.g.position,230,D),230,c.def().dmg*1.2);snd.play('shot_light',{v:.45,rate:1.25});}});}
  S.warp=()=>{fwd();for(let i=0;i<6;i++)c.burst(A.copy(P).addScaledVector(F,i*16),0xb79bff,8,1);P.addScaledVector(F,95);P.y=clamp(P.y,FLOOR+LOW,FLOOR+HIGH);const h=Math.hypot(P.x,P.z);if(h>EDGE){P.x*=EDGE/h;P.z*=EDGE/h;}walls(0,true);};
  // ---------- the player ----------
  function walls(dt,quiet){for(const [x,z,r,h]of S.solid){const dx=P.x-x,dz=P.z-z,d=Math.hypot(dx,dz)||1,R=r+P_R()+.6;if(d>R||P.y>FLOOR+h+2)continue;P.x=x+dx/d*R;P.z=z+dz/d*R;if(quiet)continue;bump(dx/d,dz/d,14,'Crashed into a building');}
    if(S.kind==='attack'&&S.stage===1){const y=(P.y-FLOOR)/1.35,d=Math.hypot(P.x,y,P.z),R=56+2;if(d<R){const k=R/Math.max(d,1);P.x*=k;P.z*=k;if(!quiet){bump(P.x/R,P.z/R,8,'Burned by the shield');if(S.hint<=0){S.hint=4;c.pop('The shield holds. Destroy the generators',2);}}}}}
  function bump(nx,nz,dmg,why){if(state.invuln<=0){c.hurt(c.act('drill')?0:dmg,why);state.invuln=Math.max(state.invuln,.7);state.shake=.7;c.burst(P,0xffe0b0,16,.8);snd.play('hull');}
    // the nose slides along the wall
    const f=fwd(),dot=f.x*nx+f.z*nz;if(dot<0){const x=f.x-nx*dot*1.5,z=f.z-nz*dot*1.5;let d=Math.atan2(-x,-z)-S.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));S.yaw+=clamp(d,-.6,.6);}}
  S.fly=(dt,ix,iy)=>{const def=c.def(),b=state.brake,h=Math.hypot(P.x,P.z);
    let turn=-ix;if(h>EDGE){A.set(-P.x,0,-P.z).normalize();let d=Math.atan2(-A.x,-A.z)-S.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)>.5)turn=Math.sign(d)*1.25;if(!S.edge){S.edge=true;c.pop('Turning back to the battle',1.6);}}else if(h<EDGE-20)S.edge=false;
    const hand=.75+def.handle*.5,e=1-Math.exp(-6*dt);S.vy_=(S.vy_||0)+(turn*1.18*hand-(S.vy_||0))*e;S.yaw+=S.vy_*dt;
    let pt=iy*.72;const alt=P.y-FLOOR;if(alt<LOW+10&&pt<0)pt*=clamp((alt-LOW)/10,0,1);if(alt<LOW+1)pt=Math.max(pt,.12);if(alt>HIGH-12&&pt>0)pt*=clamp((HIGH-alt)/12,0,1);
    // a light hand on the stick: with the stick near the middle the nose drifts to the target in the ring
    const k=S.lock;if(k&&k.active&&!b&&Math.abs(ix)<.3){A.subVectors(k.p,P);let d=Math.atan2(-A.x,-A.z)-S.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));S.yaw+=clamp(d*1.5,-.5,.5)*dt;if(Math.abs(iy)<.2&&alt>LOW+6)pt=clamp(Math.atan2(A.y,Math.hypot(A.x,A.z))*.6,-.3,.4);}
    S.pitch+=(pt-S.pitch)*(1-Math.exp(-3.4*hand*dt));S.bank=(S.bank||0)+(S.vy_*.62-(S.bank||0))*(1-Math.exp(-7*dt));
    const want=40*def.speed*(b||!c.alive()?0:state.boostT>0?2.1:c.act('phase')?1.7:c.sprinting()?1.45:1);state.speed+=(want-state.speed)*Math.min(1,dt*(b?4.5:2.6));if(b&&state.speed<.4)state.speed=0;
    P.addScaledVector(fwd(),state.speed*dt);P.y=clamp(P.y,FLOOR+LOW-1,FLOOR+HIGH);walls(dt);
    // the green pad heals, and gives rockets
    const on=helipad.position;if(Math.hypot(P.x-on.x,P.z-on.z)<12&&P.y<FLOOR+62){S.fix=(S.fix||0)+dt;state.hp=Math.min(state.maxHp,state.hp+state.maxHp*.3*dt);state.sh=Math.min(state.maxSh,state.sh+state.maxSh*.3*dt);if(Math.random()<dt*20)c.burst(A.copy(P).add(B.set(rand(-2,2),rand(-2,1),rand(-2,2))),0x6fe39a,2,.3);if(S.fix>1.4){S.fix=0;if(state.missiles<def.missiles){state.missiles++;snd.play('ammo');}}}
    if(S.hint>0)S.hint-=dt;
    // ramming
    if(c.alive())for(const k of [...targets()]){if(k===S.base||k.p.distanceTo(P)>k.r+P_R())continue;if(c.act('drill')||c.act('bulwark')){hit(k,60*dt+(k.ram>0?0:30),k.p);k.ram=.4;state.shake=.6;}else if(state.invuln<=0){hit(k,14,k.p);c.hurt(22,k.air?'Collided with a pirate':'Crashed into a building');state.invuln=Math.max(state.invuln,.9);}}};
  // ---------- each frame. play: the battle goes on; dt is slowed by the abilities for everybody but the player ----------
  S.update=(dt,play,own)=>{const def=S.kind==='defend';
    if(play&&!S.end)rules(dt);
    for(const k of S.foes){if(!k.active)continue;if(k.hit>0)k.hit-=dt;if(k.jam>0){k.jam-=dt;if(Math.random()<dt*9)fx.puff(A.copy(k.p).add(B.randomDirection().multiplyScalar(k.r)),1.4,.3,0x9fd0ff,0x3a6cff,1,.8,2);}if(k.ram>0)k.ram-=dt;drive(k,dt);
      if(k.bub){k.bub.visible=k.sh>0;k.bub.material.uniforms.o.value=.2+.35*k.sh/(k.sh0||1)+Math.max(0,k.hit)*5;}if(k.sh<=0&&k.hp<k.hp0*.6&&Math.random()<dt*10)fx.puff(k.p,k.r*.9,.9,0x55504e,0x18181e,0,.5,1.5);}
    for(const k of S.posts)if(k.active){if(k.hit>0)k.hit-=dt;if(k.jam>0)k.jam-=dt;if(k.ram>0)k.ram-=dt;foeGun(k,dt);if(k.hp<k.hp0*.5&&Math.random()<dt*5)fx.puff(k.p,3,1.1,0x55504e,0x18181e,0,.5,3);}
    for(const g of S.guns)if(g.active){if(g.rise>0){g.rise=Math.max(0,g.rise-dt*1.1);}g.stand.position.y=-g.rise*6;g.heads[g.type].position.y=6-g.rise*8;if(!g.rise)ourGun(g,dt);}
    bodies(dt,own);things(dt,own);
    if(S.lock&&!S.lock.active)S.lock=null;const k=play&&c.alive()&&!S.end?aim(.23,260):null;if(k!==S.lock){S.lock=k;if(k)snd.play('lock');}
    c.lock.visible=!!k;if(k){c.lock.position.copy(k.p);const z=Math.max(k.r*2.6,k.p.distanceTo(P)*.05);c.lock.scale.set(z,z,1);c.lock.material.rotation=c.time()*1.4;}
    if(play)skills(own);else c.drones.forEach(d=>d.g.visible=false);
    // the shield of the fort, the pad, the wounds of the building
    if(dome.visible){const n=S.posts.filter(o=>o.kind==='generator'&&o.active).length;dome.material.uniforms.o.value=.2+n*.09+.05*Math.sin(c.time()*3)+(S.flick=Math.max(0,(S.flick||0)-dt*2));wireM.opacity=.45+.3*Math.sin(c.time()*9);}
    beam.visible=!S.eye||Math.hypot(S.eye.position.x-helipad.position.x,S.eye.position.z-helipad.position.z)>11; // from inside, the light would be a curtain over half the screen
    helix.scale.setScalar(1+.05*Math.sin(c.time()*3));const b=S.base;if(b.hit>0)b.hit-=dt;if(S.alarm>0)S.alarm-=dt;
    if(b.active&&b.hp<b.hp0*.75&&Math.random()<dt*(b.hp<b.hp0*.4?7:3)){const a=rand(0,6.28);A.set(Math.sin(a)*b.r*.8,FLOOR+rand(18,b.h*.8),Math.cos(a)*b.r*.8);fx.puff(A,rand(4,7),2,b.hp<b.hp0*.4&&Math.random()<.4?0xff8a3a:0x57525a,0x1c1a20,0,.55,3).v.y=rand(5,9);}
    if(S.fall)falling(dt);land.drift(own,P);hud(own);};
  function rules(dt){if(S.kind==='attack'){if((S.jump-=dt)<0){const n=S.foes.filter(k=>k.active&&k.kind==='raider').length;S.jump=S.stage===3?18:22;for(let i=n;i<(S.kills?2:1);i++)spawn('raider',null);if(n<2)c.pop('Raiders take off',1.2);}return;}
    if(S.build){const a=Math.ceil(S.t);S.t-=dt;if(!S.wave&&!S.told&&S.t<6.5){S.told=true;if(S.scrap>=PRICE.gun)c.pop('You have scrap. Build turrets below',2.4);}if(S.t<=3&&Math.ceil(S.t)!==a&&S.t>0)snd.play('tick',{exact:true});if(S.t<=0){S.build=false;S.wave++;const w=WAVES[S.wave-1],a0=S.from=rand(0,6.28);let t=.3;S.queue=[];w.forEach(([k,n],j)=>{for(let i=0;i<n;i++){S.queue.push({k,t,a:a0+(S.wave>2&&j%2?2.4:0)+rand(-.2,.2)});t+=k==='raider'?.8:2.2;}t+=S.wave>2?6:2;});S.queue.sort((a,b)=>a.t-b.t);S.wt=0;snd.play('wave');c.pop(S.wave===WAVES.length?'Last wave: the flagship!':`Wave ${S.wave} of ${WAVES.length}`,2.2);}return;}
    S.wt+=dt;S.late=S.wt>55;while(S.queue.length&&S.queue[0].t<S.wt){const e=S.queue[0];if(!spawn(e.k,e.a))break;S.queue.shift();}
    if(!S.queue.length&&!S.foes.some(k=>k.active)){for(const b of bombs)b.m.visible=false;if(S.wave>=WAVES.length){S.end=1;S.over=3.2;state.invuln=99;snd.play('saved',{exact:true});c.pop('The citadel is safe!',3);c.party();}else{S.build=true;S.t=PAUSE;S.scrap+=100;snd.play('upgrade');c.pop('Wave beaten +100 scrap',2);for(const g of S.guns)if(g.active)g.hp=TURRET[g.type].hp;}}}
  function falling(dt){const f=S.fall;f.t+=dt;f.m.position.y=FLOOR-Math.max(0,f.t-.7)**2*3.4;f.m.rotation.z=Math.min(.16,f.t*.03);f.m.rotation.x=Math.min(.08,f.t*.015);f.m.position.x=Math.sin(f.t*40)*.25;state.shake=Math.max(state.shake,.5);
    if((f.next-=dt)<0&&f.t<4){f.next=.13;const a=rand(0,6.28),r=S.base.r;A.set(Math.sin(a)*r,FLOOR+rand(3,40),Math.cos(a)*r);fx.boom(A,rand(6,11),Math.random()<.65?'fire':0xb0a498);c.flash(A,rand(14,30));fx.chips(A,3,S.base.ally?0xe8e4da:0x3b3644,14,null,1.8);}
    if(f.t>4.4&&f.m.visible){f.m.visible=false;S.solid=SOLID.battle;}}
  S.bodies=0;
  // bolts fly on straight; each meets only the other side
  function bodies(dt,own){const T=targets(),def=S.kind==='defend',R=P_R();for(let i=0;i<BN;i++){const b=bolts[i];if(b.t<=0){if(b.on){b.on=false;bm.setMatrixAt(i,m4.compose(A.set(0,-9999,0),q.identity(),one));}continue;}const d=b.side==='me'?own:dt,l=b.v.length()*d;b.t-=d;b.on=true;A.copy(b.p);b.p.addScaledVector(b.v,d);B.copy(b.v).normalize();let gone=b.p.y<FLOOR+.4;if(gone){fx.puff(b.p,1.6,.5,0xb8a888,0x7a705c,0,.4,2);b.t=0;}
      const near=(p,r)=>{C.subVectors(p,A);const t=clamp(C.dot(B),0,l);return C.addScaledVector(B,-t).lengthSq()<r*r;};
      if(b.t>0&&b.side!=='foe'){for(const k of T){if(!k.active)continue;const base=k===S.base;if(base?Math.hypot(b.p.x,b.p.z)<k.r*(b.p.y>FLOOR+30?.6:1.05)&&b.p.y<FLOOR+k.h:near(k.p,k.r+.5)){b.t=0;c.burst(b.p,k.sh>0?0x8fd8ff:0xffc080,7,.6);c.flash(b.p,2.4,k.sh>0?0x7fd0ff:0xffb060);say('crack',b.p);hit(k,b.dmg,b.p);break;}}
        if(b.t>0&&!def&&S.stage===1){const y=(b.p.y-FLOOR)/1.35;if(Math.hypot(b.p.x,y,b.p.z)<56){b.t=0;S.flick=Math.min(.5,(S.flick||0)+.12);c.flash(b.p,5,0xff7a4a);}}
        if(b.t>0&&!def&&S.stage===2&&Math.hypot(b.p.x,b.p.z)<24&&b.p.y<FLOOR+44){b.t=0;c.burst(b.p,0xffc080,3,.4);}}
      else if(b.t>0){if(c.alive()&&near(P,R)){b.t=0;c.burst(b.p,0xff7a5a,9,.5);c.flash(b.p,2.5,0xff6a4a);c.hurt(b.dmg,'Shot down');}
        else if(def){if(S.base.active&&Math.hypot(b.p.x,b.p.z)<S.base.r&&b.p.y<FLOOR+S.base.h){b.t=0;c.burst(b.p,0xffb070,6,.7);c.flash(b.p,4);say('crack',b.p,{v:1.2});S.hurtBase(b.dmg,b.p);}else for(const g of S.guns)if(g.active&&near(g.p,4)){b.t=0;c.burst(b.p,0xffb070,6,.6);hitGun(g,b.dmg);break;}}}
      if(b.t>0)bm.setMatrixAt(i,m4.compose(b.p,q.setFromUnitVectors(C.set(0,0,1),B),one));}bm.instanceMatrix.needsUpdate=true;}
  function things(dt,own){
    for(const r of rockets){if(!r.m.visible)continue;const d=r.side==='foe'?dt:own;r.t+=d;const p=r.p,foe=r.side==='foe';if(!foe&&(!r.to||!r.to.active)){r.to=null;let bd=170;for(const k of targets()){const l=k.p.distanceTo(p);if(l<bd&&A.subVectors(k.p,p).dot(r.v)>0){bd=l;r.to=k;}}}
      const T=foe?(c.alive()?P:null):r.to&&r.to.p,sp=foe?Math.min(74,34+r.t*22):Math.min(170,70+r.t*200)*(r.q.speed||1);if(T&&r.t>.12){A.subVectors(T,p).normalize().multiplyScalar(sp);r.v.lerp(A,1-Math.exp(-(foe?1.5:7)*d));}r.v.setLength(sp);p.addScaledVector(r.v,d);r.m.lookAt(A.copy(p).sub(r.v));
      if((r.puff-=d)<0){r.puff=.035;fx.puff(A.copy(p).addScaledVector(r.v,-.014),1.7,.7,foe?0xffa060:0xffc080,0x4a4650,0,.6,.7);}
      let boom=p.y<FLOOR+1||r.t>(foe?7:4.5),direct=null;if(foe){if(c.alive()&&p.distanceTo(P)<P_R()+2)boom=true;if(S.kind==='defend'&&Math.hypot(p.x,p.z)<S.base.r&&p.y<FLOOR+S.base.h)boom=true;}
      else{for(const k of targets())if(k===S.base?Math.hypot(p.x,p.z)<k.r&&p.y<FLOOR+k.h:p.distanceTo(k.p)<k.r+1.6+sp*d*.5){boom=true;direct=k;break;}
        if(!boom&&S.kind==='attack'&&S.stage<3){const y=(p.y-FLOOR)/1.35;if(S.stage===1?Math.hypot(p.x,y,p.z)<56:Math.hypot(p.x,p.z)<24&&p.y<FLOOR+46){boom=true;S.flick=.5;}}}
      if(!boom)continue;if(direct&&r.left>0&&direct!==S.base){r.left--;hit(direct,r.dmg,p,true);fx.boom(p,5,'fire');say('boom',p);r.to=null;p.addScaledVector(r.v,.06);continue;}
      r.m.visible=false;const Q=r.q,R=(foe?9:11)*(Q.blast||1)*(Q.n>2?.7:1);say(Q.cluster?'cluster':(Q.blast||1)>1.2?'bigboom':'boom',p,{v:1.2});C.copy(p);boomAt(C.clone(),r.dmg*(Q.blast>1?1.5:1),R,r.side,Q);
      if(Q.jam){fx.ring(C,60,0x5f9dff);say('jammer',C);}if(Q.loot){S.scrap+=S.kind==='defend'?20:0;drop('repair',C);}
      if(Q.cluster)for(let i=0;i<Q.cluster;i++){const a=i/Q.cluster*6.283,o=new V3(p.x+Math.cos(a)*rand(8,13),Math.max(FLOOR+2,p.y+rand(-4,6)),p.z+Math.sin(a)*rand(8,13));S.free.push({t:.14+i*.08,p:o});}
      if(Q.hole){const h=c.holes.find(h=>h.t<=0);if(h){h.t=Q.hole;h.g.position.copy(p);h.g.visible=true;say('hole',p);}}}
    if(S.free.length){for(const f of S.free)if((f.t-=own)<=0){boomAt(f.p,12,8,'me');say('boom',f.p);}S.free=S.free.filter(f=>f.t>0);}
    for(const h of c.holes){if(h.t<=0)continue;h.t-=own;h.r.rotation.z+=own*9;h.g.scale.setScalar(Math.min(1,h.t*2.5)*1.6);if(h.t<=0){h.t=0;h.g.visible=false;fx.ring(h.g.position,20,0xc08bff);continue;}for(const k of [...S.foes])if(k.active&&k.kind!=='boss'){A.subVectors(h.g.position,k.p);const l=A.length();if(l<75){k.p.addScaledVector(A.normalize(),Math.min(l,own*46));if(l<12)hit(k,40*own,k.p);}}}
    for(const b of bombs){if(!b.m.visible)continue;b.v.y-=26*dt;b.p.addScaledVector(b.v,dt);b.m.rotation.x+=dt*4;if((b.puff-=dt)<0){b.puff=.06;fx.puff(b.p,1.4,.5,0xff8a4a,0x3a3436,0,.5,.6);}const on=S.base.active&&Math.hypot(b.p.x,b.p.z)<S.base.r+2&&b.p.y<FLOOR+44;if(on||b.p.y<FLOOR+1){b.m.visible=false;A.copy(b.p);fx.boom(b.p,9,'fire');c.flash(b.p,26);fx.chips(b.p,2.4,0xd8d4ca,18,null,1.4);say('base_hit',b.p,{v:1.3});if(on||Math.hypot(b.p.x,b.p.z)<34)S.hurtBase(on?55:25,b.p);for(const g of S.guns)if(g.active&&g.p.distanceTo(b.p)<12)hitGun(g,30);state.shake=Math.max(state.shake,clamp(.9-b.p.distanceTo(P)/130,0,.8));}}
    // what the enemies leave behind hangs in the air for a while
    const pull=c.act('claws')?300:state.pw.magnet>0?70:16;for(const i of picks.items){if(!i.on)continue;const p=i.m.position,l=p.distanceTo(P);i.life-=own;i.h.rotation.set(c.time()*1.3,c.time()*1.9,0);if(i.k.visible)i.k.rotation.set(-.6,c.time()*1.6,0);const z=5.4+Math.sin(c.time()*4)*.3;i.s.scale.setScalar(z);if(l<pull&&c.alive())p.addScaledVector(A.subVectors(P,p).normalize(),Math.min(l,own*(60+60*(1-l/pull))));if(l<P_R()+4&&c.alive()){i.on=i.m.visible=false;c.power(i.kind,p);}else if(i.life<0)i.on=i.m.visible=false;}}
  // ---------- camera ----------
  S.look=(cam,dt,T,hold)=>{const o=S.cam,n=Math.ceil(dt/.009),h=dt/n,w=6.2;let d=Math.atan2(Math.sin(S.yaw-o.yaw),Math.cos(S.yaw-o.yaw));o.yaw=S.yaw-d;for(let i=0;i<n;i++){o.vyaw+=((S.yaw-o.yaw)*w*w-1.7*w*o.vyaw)*h;o.yaw+=o.vyaw*h;o.vp+=((S.pitch-o.pitch)*25-8.5*o.vp)*h;o.pitch+=o.vp*h;}
    const far=S.end?26:15*S.view.away,p=o.pitch*.72,cx=-Math.sin(o.yaw)*Math.cos(p),cz=-Math.cos(o.yaw)*Math.cos(p),sh=state.shake*state.shake*.7*S.view.shake;
    cam.position.set(P.x-cx*far,P.y-Math.sin(p)*far+(S.end?9:4.3)+Math.sin(T*1.03)*.12+(Math.sin(T*53)+Math.sin(T*83))*.4*sh,P.z-cz*far);cam.position.x+=(Math.sin(T*47)+Math.sin(T*71+1))*.4*sh;
    for(const [x,z,r,hh]of S.solid){const dx=cam.position.x-x,dz=cam.position.z-z,l=Math.hypot(dx,dz)||1;if(l<r+1.5&&cam.position.y<FLOOR+hh){cam.position.x=x+dx/l*(r+1.5);cam.position.z=z+dz/l*(r+1.5);}}
    cam.position.y=Math.max(cam.position.y,FLOOR+3);if(S.end){A.copy(S.base.p);A.y=FLOOR+26;}else A.set(P.x+cx*34,P.y+Math.sin(p)*34+1.4,P.z+cz*34);
    S.gaze=S.gaze||new V3();if(S.end)S.gaze.lerp(A,1-Math.exp(-2.2*dt));else S.gaze.copy(A);cam.lookAt(S.gaze);if(!S.end)cam.rotateZ(S.bank*.16);
    c.ship.rotation.order='YXZ';c.ship.rotation.set(S.pitch*1.05+Math.sin(T*1.1)*.02,S.yaw+S.vy_*.08||S.yaw,S.bank+Math.sin(T*.9)*.02);S.eye=cam;};
  // ---------- signs: scrap buttons, radar, arrows at the edge of the screen, health of the target ----------
  const $=c.$;let rt=0,marks=null;const V=new V3();
  function hudOff(){$('hud').classList.remove('siege','defend');$('marks').innerHTML='';marks=null;}
  S.hudOn=()=>{$('hud').classList.add('siege');$('hud').classList.toggle('defend',S.kind==='defend');$('marks').innerHTML='<i></i>'.repeat(6);marks=[...$('marks').children];S.hudKey='';};
  function hud(dt){if(!marks)return;const [W,H]=c.view(),cam=S.eye;if(cam){cam.updateMatrixWorld();
      const L=[];if(S.kind==='attack'){for(const k of S.posts)if(k.active&&(S.stage===1?k.kind==='generator':k.inner))L.push([k,'goal']);if(S.stage===3)L.push([S.base,'goal']);}
      const f=S.foes.filter(k=>k.active).sort((a,b)=>rank(a)-rank(b));for(const k of f)if(L.length<6)L.push([k,'foe']);if(state.hp<state.maxHp*.4&&L.length<6)L.push([{p:helipad.position},'pad']);
      marks.forEach((e,i)=>{const it=L[i];if(!it||S.end){e.className='';return;}V.copy(it[0].p);if(it[1]!=='pad')V.y+=(it[0].r||4)+2;V.applyMatrix4(cam.matrixWorldInverse);const back=V.z>0;V.applyMatrix4(cam.projectionMatrix);let x=V.x,y=V.y;if(back){x=-x;y=-y;}const out=back||Math.abs(x)>.94||Math.abs(y)>.86;
        if(!out){e.className=it[1]==='foe'?'':it[1]+' in';if(it[1]!=='foe')e.style.transform=`translate(${(x*.5+.5)*W}px,${(.5-y*.5)*H}px)`;return;}
        const k=1/Math.max(Math.abs(x)/.86,Math.abs(y)/.62,.001);x*=k;y*=k;e.className=it[1];e.style.transform=`translate(${(x*.5+.5)*W}px,${(.5-y*.5)*H}px) rotate(${Math.atan2(-y*H,x*W)}rad)`;});}
    const k=S.lock,bar=$('tbar');bar.classList.toggle('on',!!k&&!S.end);if(k&&cam){V.copy(k.p).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix);const px=clamp(k.r/k.p.distanceTo(P)*H*.95,16,90);bar.style.transform=`translate(${(V.x*.5+.5)*W}px,${clamp((.5-V.y*.5)*H-px-18,70,H-60)}px)`;const a=k.sh0?k.sh/k.sh0:0;bar.children[1].firstChild.style.transform=`scaleX(${Math.max(0,k.hp/k.hp0)})`;bar.children[2].firstChild.style.transform=`scaleX(${Math.max(0,a)})`;bar.children[2].style.display=k.sh0?'':'none';if(bar.k!==k){bar.k=k;bar.firstChild.textContent=k.name;}}
    if((rt-=dt)>0)return;rt=.1;radar();
    const key=[S.scrap,S.build,S.base.hp>=S.base.hp0].join();if(key!==S.hudKey){S.hudKey=key;$('scrap').textContent=S.scrap;for(const b of document.querySelectorAll('#shop [data-buy2]')){const w=b.dataset.buy2;b.classList.toggle('can',w==='next'||S.scrap>=PRICE[w]&&(w!=='repair'||S.base.hp<S.base.hp0));if(w==='next')b.style.display=S.build?'':'none';}}}
  const rank=k=>k.kind==='boss'?0:k.kind==='bomber'?1:k.p.distanceTo(P)*.01+2;
  const rc=$('radar'),g=rc.getContext('2d');
  function radar(){const N=184,R=N/2,k=R/EDGE*.98,s=Math.sin(S.yaw),n=Math.cos(S.yaw);g.clearRect(0,0,N,N);g.fillStyle='rgba(5,14,32,.72)';g.beginPath();g.arc(R,R,R-2,0,7);g.fill();g.strokeStyle='rgba(120,205,255,.55)';g.lineWidth=3;g.stroke();g.lineWidth=1.5;g.strokeStyle='rgba(120,205,255,.22)';g.beginPath();g.arc(R,R,R*.5,0,7);g.stroke();
    const at=p=>{const x=p.x-P.x,z=p.z-P.z;let a=(x*n-z*s)*k,b=(x*s+z*n)*k;const l=Math.hypot(a,b),m=R-9;if(l>m){a*=m/l;b*=m/l;}return[R+a,R+b];},dot=(p,r,cl)=>{const [x,y]=at(p);g.fillStyle=cl;g.beginPath();g.arc(x,y,r,0,7);g.fill();};
    dot(helipad.position,5,'#5fe3a6');if(S.base.active){const [x,y]=at(S.base.p);g.fillStyle=S.base.ally?'#7fe8ff':'#ff6a4a';g.fillRect(x-8,y-8,16,16);}for(const o of S.guns)if(o.active)dot(o.p,4,'#7fe8ff');if(S.kind==='attack')for(const o of S.posts)if(o.active)dot(o.p,o.kind==='generator'?8:4,o.kind==='generator'?'#ffc23a':'#d8502e');
    for(const o of S.foes)if(o.active)dot(o.p,o.kind==='boss'?10:o.kind==='bomber'?7:5,o.kind==='bomber'?'#ff9a3a':'#ff4a3a');for(const i of picks.items)if(i.on)dot(i.m.position,3.500,'#b9f58a');
    g.fillStyle='#fff';g.beginPath();g.moveTo(R,R-10);g.lineTo(R+7,R+8);g.lineTo(R,R+4);g.lineTo(R-7,R+8);g.fill();}
  // the line at the top: [text, 0..1, note on the right, alarm]
  S.goal=()=>{const b=S.base,pc=Math.ceil(b.hp/b.hp0*100);if(S.kind==='defend'){const n=S.foes.filter(k=>k.active).length+S.queue.length;return[S.end>0?'The citadel is safe':S.build?S.wave?`Next wave in ${Math.ceil(S.t)}`:`First wave in ${Math.ceil(S.t)}`:`Wave ${S.wave} of ${WAVES.length} · ${n} left`,b.hp/b.hp0,pc+'%',pc<36];}
    const left=k=>S.posts.filter(o=>o.active&&(k==='g'?o.kind==='generator':o.inner)).length;return[S.end>0?'The fortress is falling':S.stage===1?`Generators ${4-left('g')} / 4`:S.stage===2?`Gate turrets ${4-left('i')} / 4`:`Fortress ${pc}%`,S.stage===1?1-left('g')/4:S.stage===2?1-left('i')/4:b.hp/b.hp0];};
  S.siren=()=>S.kind==='defend'&&S.alarm>0&&!S.end;S.kill=kill;S.hit=hit;S.targets=targets;S.collapse=collapse;S.pad=helipad;S.prep=build;S.c=c;
  return S;}
