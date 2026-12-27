// Computer rivals. Each has its own position p along the track (world units) and shares the asteroid field with the player.
import * as THREE from 'three';
import {cloneShip} from './ships.js';
import {shieldMesh} from './enemies.js';
import {LENGTH,LANE,bend} from './track.js';
export const PRIZE=[500,320,200,120,70,40];
const CREW=[['Vega','interceptor','#ff7a4d',1.07],['Orion','scout','#5fd0ff',1.04],['Lyra','breaker','#ffd257',1],['Draco','hauler','#8fe38a',.97],['Nova','scout','#d59bff',.94]];
const rand=(a,b)=>a+Math.random()*(b-a),clamp=THREE.MathUtils.clamp;
function tag(name,col){const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.font='700 40px "Chakra Petch",sans-serif';g.textAlign='center';g.fillStyle=col;g.shadowColor='#000';g.shadowBlur=8;g.fillText(name,128,44);g.beginPath();g.moveTo(112,60);g.lineTo(144,60);g.lineTo(128,84);g.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,sizeAttenuation:false,depthTest:false,transparent:true,fog:false}));s.scale.set(.18,.068,1);s.center.set(.5,0);return s;}
// track: the road with its shortcuts, item boxes and mines
export function makeRace(scene,track){
  let list=[],bots=[],folk=[],built=false;
  function make(name,type,col,f,paint,flame){const m=new THREE.Group(),s=cloneShip(type,paint,flame),t=tag(name,col);t.position.y=1.7;const bub=shieldMesh(2.8);m.add(s,t);scene.add(m);
    // own copies of the materials, so that one rival can fade when it comes past the camera
    const own=new Map(),fx=[];s.traverse(o=>{if(!o.isMesh)return;if(o.material.isShaderMaterial||o.material.blending!==THREE.NormalBlending){fx.push(o);return;}if(!own.has(o.material))own.set(o.material,o.material.clone());o.material=own.get(o.material);});
    m.add(bub);return{bub,own:[...own.values()],fx,tag:t,fade:1,name,type,col,f,m,ship:s,r:1.5};}
  const api={get list(){return list;},on:false,order:0,
    // people: rivals of an online race [{id, name, ship, paint, col}]; without it the five of the computer
    start(pace,people){for(const k of list){k.active=false;k.m.visible=false;}
      if(people){for(const k of folk){scene.remove(k.m);for(const m of k.own)m.dispose();k.tag.material.map.dispose();k.tag.material.dispose();}folk=people.map(p=>Object.assign(make(p.name,p.ship,p.col,1,p.paint,p.flame),{id:p.id}));list=folk;}
      else{if(!built){built=true;bots=CREW.map(c=>make(...c));}list=bots;}
      api.on=true;list.forEach((k,i)=>Object.assign(k,{active:true,x:(i<2?-1:1)*(6+(i%3)*6),y:(i%2)*4-2,vx:0,vy:0,p:[-9,14,20,-16,26][i],v:45,slow:0,spin:0,sh:12,hp:16,dead:0,hit:0,rk:rand(12,24),jam:0,burst:rand(4,9),bt:0,tx:0,ty:0,think:0,done:0,pace,net:null,cut:null,saw:null,mines:1,drop:rand(6,14)}));},
    stop(){api.on=false;for(const k of list){k.active=false;k.m.visible=false;}},
    // a rocket takes the shield first and the ship second; bullets wear both down
    hurt(k,dmg){if(k.dead>0)return'';k.hit=.25;k.slow=Math.max(k.slow,.25);if(k.sh>0){k.sh-=dmg;if(k.sh<=0){k.sh=0;return'shield';}return'';}k.hp-=dmg;return k.hp<=0?api.kill(k):'';},
    strike(k){if(k.dead>0)return'';if(k.sh>0){k.sh=0;k.hit=.4;k.slow=Math.max(k.slow,1);k.spin=.8;return'shield';}return api.kill(k);},
    kill(k){k.dead=2.2;k.active=false;return'dead';},
    hit(k,t){k.slow=Math.max(k.slow,t);k.spin=t;},
    place(myP){let n=1;for(const k of list)if(k.done||k.p>myP)n++;return n;},
    update(dt,time,myP,rocks,go,world,on){ // on: {rocket(k), drop(k), mine(k, mine)} // go: false while the countdown runs
      if(!api.on)return;
      for(const k of list){
        // out of the race for two seconds, then back a little way behind
        if(k.net){k.net(k,dt);if(!k.active){k.m.visible=false;continue;}}
        else if(k.dead>0){k.m.visible=false;if((k.dead-=dt)<=0){k.active=true;k.p=Math.max(0,k.p-70);k.v=30;k.sh=12;k.hp=16;}else continue;}
        if(go&&!k.net){ // a person in an online race moves by the numbers from their own device
          if(k.jam>0)k.jam-=dt;else if((k.rk-=dt)<0){k.rk=rand(18,30);const d=k.p-myP;if(d>45&&d<150)on.rocket(k);}
          k.think-=dt;if(k.think<=0){k.think=rand(.8,1.8);k.tx=rand(-LANE+2,LANE-2);k.ty=rand(-8,8);}
          // some of them know the shortcuts
          const c=track.cuts.find(c=>k.p>c.p-90&&k.p<c.p+c.len-20);if(c&&k.saw!==c){k.saw=c;k.cut=Math.random()<.4?c:null;}else if(!c)k.cut=null;if(k.cut){k.tx=c.x;k.ty=c.y;}
          for(const b of track.items)if(!(b.t>0)&&Math.abs(b.p-k.p)<4&&Math.hypot(b.x-k.x,b.y-k.y)<3.4){b.t=6;if(Math.random()<.6)k.mines++;else k.bt=2;}
          if((k.drop-=dt)<0){k.drop=rand(9,18);const d=k.p-myP;if(k.mines>0&&(d>25&&d<260||Math.random()<.25)){k.mines--;on.drop(k);}}
          // steer for the target point, away from the nearest rock ahead
          const z=-(k.p-myP);let ax=(k.tx-k.x)*1.3,ay=(k.ty-k.y)*1.3;
          for(const r of rocks){if(!r.active)continue;const q=r.m.position,dz=z-q.z;if(dz<-2||dz>45)continue;const dx=k.x-q.x,dy=k.y-q.y,d=Math.hypot(dx,dy),R=r.r+3;if(d<R){const w=(R-d)*26/(d+.3);ax+=dx*w;ay+=dy*w;}}
          for(const m of track.mines){const dz=m.p-k.p;if(dz<-2||dz>38)continue;const dx=k.x-m.x,dy=k.y-m.y,d=Math.hypot(dx,dy);if(d<5&&k.think<.9){ax+=dx/(d+.3)*30;ay+=dy/(d+.3)*30;}if(Math.abs(dz)<2.4&&d<2.6&&(m.owner!==k.name||m.age>1.5)){on.mine(k,m);break;}}
          k.vx+=clamp(ax,-90,90)*dt;k.vy+=clamp(ay,-70,70)*dt;const e=Math.exp(-2.6*dt);k.vx*=e;k.vy*=e;k.x=clamp(k.x+(k.vx-track.curve(k.p)*k.v*k.v*.8)*dt,-26,26);k.y=clamp(k.y+k.vy*dt,-11,11);
          k.burst-=dt;if(k.burst<0){k.burst=rand(7,12);k.bt=1.6;}if(k.bt>0)k.bt-=dt;if(k.slow>0)k.slow-=dt;
          let want=(62+Math.min(time*.42,60))*k.f*k.pace*1.39*(k.bt>0?1.4:1)+clamp((myP-k.p)*.07,-20,18);if(k.slow>0)want*=.45;if(track.inCut(k.p,k.x,k.y))want*=1.18;
          k.v+=(want-k.v)*Math.min(1,dt*1.6);k.p+=k.v*dt*world;if(!k.done&&k.p>=LENGTH)k.done=++api.order;}
        const z=-(k.p-myP);k.m.visible=z<13&&z>-420;if(!k.m.visible)continue;
        k.m.position.set(k.x,k.y,z);k.m.rotation.y=bend.on&&z<-1?(bend.x(z+2)-bend.x(z-2))/4:0;
        const a=1-.9*clamp((z-1)/5,0,1);if(a!==k.fade){k.fade=a;for(const o of k.own){if(o.transparent!==a<1){o.transparent=a<1;o.needsUpdate=true;}o.opacity=a;o.depthWrite=a>.6;}for(const o of k.fx)o.visible=a>.6;k.tag.visible=a===1;}
        if(k.hit>0)k.hit-=dt;k.bub.visible=k.sh>0&&a===1;k.bub.material.uniforms.o.value=.16+Math.max(0,k.hit)*5;
        if(k.spin>0)k.spin-=dt;k.ship.rotation.set(clamp(k.vy*.02,-.4,.4),clamp(-k.vx*.01,-.3,.3),clamp(-k.vx*.035,-.8,.8)+(k.spin>0?k.spin*7:0));}}};
  return api;}
