// Pirates, and everything that is fired at the player. A pirate has a shield and a hull; a rocket takes one of them at a time.
import * as THREE from 'three';
import {cloneShip} from './ships.js';
import {rocketMesh} from './fx.js';
const rand=(a,b)=>a+Math.random()*(b-a),clamp=THREE.MathUtils.clamp;
const TYPES=[['interceptor',6,9,2.5],['sentinel',8,10,2.4],['breaker',10,15,2.8]]; // model, shield, hull, radius
export function shieldMesh(r,color=0x4fb8ff){const c=new THREE.Color(color);return new THREE.Mesh(new THREE.SphereGeometry(r,28,18),new THREE.ShaderMaterial({uniforms:{o:{value:.3},col:{value:c}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec3 n,v,p;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec3 n,v,p;uniform float o;uniform vec3 col;void main(){float f=pow(clamp(1.-abs(dot(normalize(n),normalize(v))),0.,1.),2.4);vec2 h=vec2(atan(p.x,p.z)*6.,p.y*3.4);h.x+=mod(floor(h.y),2.)*.5;vec2 g=abs(fract(h)-.5);float e=smoothstep(.4,.5,max(g.x,g.y));gl_FragColor=vec4(col*(f*1.5+e*.3*o+.02)*o,1.);}`}));}
export function makeEnemies(scene,glow,fx){
  const list=[],bolts=[],rockets=[],V=new THREE.Vector3(),W=new THREE.Vector3(),V2=new THREE.Vector3();let wheel=0,nextDive=7,turn=0,turnT=0;
  const bg=new THREE.CapsuleGeometry(.11,1.5,2,6);bg.rotateX(Math.PI/2);const bm=new THREE.MeshBasicMaterial({color:new THREE.Color(4,.7,.45)});
  for(let i=0;i<72;i++){const m=new THREE.Mesh(bg,bm);m.visible=false;scene.add(m);bolts.push({m,v:new THREE.Vector3(),t:0});}let bi=0;
  for(let i=0;i<4;i++){const m=new THREE.Group();m.add(rocketMesh(0x3a3540,0xff5a2a));const f=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xff7a3a,blending:THREE.AdditiveBlending,depthWrite:false}));f.scale.set(2.6,2.6,1);f.position.z=.9;m.add(f);m.visible=false;scene.add(m);rockets.push({m,v:new THREE.Vector3(),t:0,puff:0});}
  function make(){const k={r:1.7,cls:'pirate',active:false,vx:0,vy:0,m:new THREE.Group(),models:[]};TYPES.forEach(([t],i)=>{k.models[i]=null;});k.bub=shieldMesh(4.4,0xff5a3a);k.m.add(k.bub);k.m.visible=false;scene.add(k.m);list.push(k);return k;}
  const model=(k,i)=>{const g=cloneShip(TYPES[i][0],'pirate');g.rotation.y=Math.PI;g.scale.multiplyScalar(1.6);k.models[i]=new THREE.Group();k.models[i].add(g);k.m.add(k.models[i]);};
  const api={list,rockets,
    // builds the pirates ahead of time, behind the loading screen
    prep(){while(list.length<4)make();for(const k of list)TYPES.forEach((t,i)=>{if(!k.models[i])model(k,i);});},
    // place in the group: how many come together and which of them this one is
    spawn(level=1,slot=0,of=1){const k=list.find(o=>!o.active)||(list.length<4?make():null);if(!k)return null;const i=(Math.random()*TYPES.length)|0,[t,sh,hp,r]=TYPES[i];
      if(!k.models[i])model(k,i);k.models.forEach((g,j)=>g&&(g.visible=j===i));k.body=k.models[i];
      Object.assign(k,{active:true,r,sh:sh*level,sh0:sh*level,hp:hp*level,hp0:hp*level,t:0,stay:rand(17,23),x:rand(-20,20),y:rand(-8,9),z:-430,vx:0,vy:0,hold:-rand(44,68),tx:0,ty:0,think:0,fire:rand(1.4,2.6),shots:0,rk:rand(6,11),hit:0,ph:rand(0,6),spin:0,jam:0,slot,of,act:'fly',dive:0,side:1});if(of>1){k.x=(slot-(of-1)/2)*9;k.y=4-Math.abs(slot-(of-1)/2)*3;k.z=-430-Math.abs(slot-(of-1)/2)*16;}k.m.visible=true;return k;},
    shoot(from,vel){const b=bolts[bi++%bolts.length];b.m.position.copy(from);b.v.copy(vel);b.m.lookAt(V2.copy(from).add(vel));b.t=0;b.m.visible=true;},
    rocket(x,y,z){const r=rockets.find(o=>!o.m.visible);if(!r)return false;r.m.position.set(x,y,z);r.v.set(0,0,34);r.t=0;r.m.visible=true;return true;},
    // returns 'shield' when the shield has just gone, 'dead' when the ship has
    hurt(k,dmg){k.hit=.25;if(k.sh>0){k.sh-=dmg;if(k.sh<=0){k.sh=0;return'shield';}return'';}k.hp-=dmg;return k.hp<=0?'dead':'';},
    strike(k){if(k.sh>0){k.sh=0;k.hit=.4;return'shield';}k.hp=0;return'dead';},
    hush(){for(const b of bolts)b.m.visible=false;for(const r of rockets)if(r.m.visible){r.m.visible=false;fx.boom(r.m.position,3,'fire');}},
    clear(){for(const k of list){k.active=false;k.m.visible=false;}for(const b of bolts)b.m.visible=false;for(const r of rockets)r.m.visible=false;},
    busy:()=>list.some(k=>k.active),
    // on: {bolt(p), rocket(p), warn(), shot(p), dive(k)}; P: the player {x, y, r, vx, vy} or null
    update(dt,flow,T,P,rocks,on){
      // A group works together: it arrives as a wedge, then turns as a wheel round the line of fire, and only one of them shoots at a time.
      // Every few seconds one leaves the wheel, dives past the player and climbs back over the top.
      const crew=list.filter(k=>k.active),n=crew.length;wheel+=dt*.85;if((turnT-=dt)<0){turnT=1.15;turn++;}
      if(P&&n>1&&(nextDive-=dt)<0){const c=crew.filter(k=>k.act==='wheel'&&k.t<k.stay-3);nextDive=rand(5,8);if(c.length>1){const k=c[(Math.random()*c.length)|0];k.act='dive';k.dive=0;k.side=k.x>P.x?1:-1;on.dive&&on.dive(k);}}
      for(const k of list){if(!k.active)continue;k.t+=dt;const leave=k.t>k.stay||!P,idx=crew.indexOf(k);
        k.act=n<2?(k.act==='dive'?'dive':'fly'):k.act==='dive'?'dive':k.t<2.6?'wedge':'wheel';let zt=k.hold+Math.sin(T*.5+k.ph)*9,zs=1.5;
        if(k.act==='dive'&&P&&!leave){k.dive+=dt;if(k.dive<2.1){zt=26;zs=1.7;k.tx=P.x+k.side*7;k.ty=P.y+1.5;if(k.z>7)k.dive=2.1;}else{zt=-66;zs=1.1;k.tx=P.x+k.side*13;k.ty=13;if(k.z<-48||k.dive>6)k.act='wheel';}}
        else if(k.act==='wedge'){zt=-62-Math.abs(k.slot-(k.of-1)/2)*14;k.tx=(k.slot-(k.of-1)/2)*9;k.ty=5-Math.abs(k.slot-(k.of-1)/2)*3;}
        else if(k.act==='wheel'&&P){const a=wheel+idx/n*6.283;zt=-60+Math.sin(a)*8;k.tx=clamp(P.x*.65+Math.cos(a)*14,-25,25);k.ty=clamp(P.y*.4+1+Math.sin(a)*8,-10,12);}
        else{k.think-=dt;if(k.think<=0&&P){k.think=rand(.9,2);k.tx=clamp(P.x+rand(-13,13),-24,24);k.ty=clamp(P.y+rand(-7,7),-10,11);}}
        k.z+=((leave?-460:zt)-k.z)*(1-Math.exp(-(leave?.55:zs)*dt));if(leave&&k.z<-400&&k.t>k.stay+1){k.active=k.m.visible=false;continue;}
        let ax=(k.tx-k.x)*2.2,ay=(k.ty-k.y)*2.2;for(const o of rocks){if(!o.active)continue;const q=o.m.position,dz=k.z-q.z;if(dz<-6||dz>40)continue;const dx=k.x-q.x,dy=k.y-q.y,d=Math.hypot(dx,dy),R=o.r+3.4;if(d<R){const w=(R-d)*26/(d+.3);ax+=dx*w;ay+=dy*w;}}
        for(const o of list)if(o!==k&&o.active){const dx=k.x-o.x,dy=k.y-o.y,d=Math.hypot(dx,dy);if(d<8){ax+=dx/(d+.2)*40;ay+=dy/(d+.2)*26;}}
        k.vx+=clamp(ax,-80,80)*dt;k.vy+=clamp(ay,-60,60)*dt;const e=Math.exp(-2.4*dt);k.vx*=e;k.vy*=e;k.x+=k.vx*dt;k.y+=k.vy*dt;
        k.m.position.set(k.x,k.y,k.z);k.spin=Math.max(0,k.spin-dt);k.turn=(k.turn||0)+((k.act==='dive'&&k.dive>=2.1?Math.PI:0)-(k.turn||0))*(1-Math.exp(-5*dt));k.body.rotation.set(clamp(-k.vy*.02,-.35,.35),k.turn+clamp(k.vx*.012,-.3,.3),clamp(-k.vx*.045,-.9,.9)+k.spin*9);
        if(k.hit>0)k.hit-=dt;k.bub.visible=k.sh>0;if(k.sh>0)k.bub.material.uniforms.o.value=.22+.35*k.sh/k.sh0+Math.max(0,k.hit)*5;
        if(k.sh<=0&&k.hp<k.hp0*.6&&Math.random()<dt*14){V.set(k.x,k.y,k.z);fx.puff(V,2.2,.9,0x55504e,0x18181e,0,.5,1.5);}
        if(k.jam>0){k.jam-=dt;if(Math.random()<dt*9){V.set(k.x+rand(-2,2),k.y+rand(-1,1),k.z);fx.puff(V,1,.25,0x9fd0ff,0x3a6cff,1,.8,2);}}else if(P&&!leave&&k.t>2&&k.z>-140&&k.z<-14){if(n<2||k.act==='dive'||turn%n===idx||k.shots%3)k.fire-=dt*(n>1?1.7:1);if(k.fire<=0){k.shots++;k.fire=k.shots%3?.18:rand(1.8,3);const b=bolts[bi++%bolts.length],d=-k.z/112;V.set(k.x+(k.shots%2?1:-1)*1.1,k.y,k.z+3);W.set(P.x+P.vx*d*.45+rand(-2.4,2.4),P.y+P.vy*d*.45+rand(-2,2),0).sub(V).normalize().multiplyScalar(112);b.m.position.copy(V);b.v.copy(W);b.m.lookAt(V.add(W));b.t=0;b.m.visible=true;on.shot(k.m.position);}
          if(k.z<-34)k.rk-=dt;if(k.rk<=0){k.rk=rand(11,17);if(api.rocket(k.x,k.y-.6,k.z+3))on.warn();}}}
      for(const b of bolts){if(!b.m.visible)continue;b.t+=dt;b.m.position.addScaledVector(b.v,dt);const p=b.m.position;if(p.z>8||b.t>3){b.m.visible=false;continue;}
        if(P&&Math.abs(p.z)<b.v.z*dt*.6+1&&Math.hypot(p.x-P.x,p.y-P.y)<P.r+.35){b.m.visible=false;on.bolt(p);}
        else for(const o of rocks)if(o.active&&o.r>1&&o.m.position.distanceTo(p)<o.r){b.m.visible=false;break;}}
      // a rocket follows, but turns slowly: a quick sidestep near the end shakes it off
      for(const r of rockets){if(!r.m.visible)continue;r.t+=dt;const p=r.m.position;if(P&&p.z<-6){W.set(P.x-p.x,P.y-p.y,0);const d=Math.max(1,W.length()),t=Math.max(.3,-p.z/58),k=1-Math.exp(-2.1*dt);r.v.x+=(clamp(W.x/t,-19,19)-r.v.x)*k;r.v.y+=(clamp(W.y/t,-15,15)-r.v.y)*k;void d;}r.v.z=Math.min(66,r.v.z+30*dt);p.addScaledVector(r.v,dt);r.m.lookAt(V.copy(p).sub(r.v));
        if((r.puff-=dt)<0){r.puff=.045;V.copy(p).addScaledVector(r.v,-.02);fx.puff(V,1.1,.6,0xffa060,0x3a3438,0,.55,.8);}
        if(P&&p.z>-3&&p.z<3&&Math.hypot(p.x-P.x,p.y-P.y)<P.r+.9){r.m.visible=false;on.rocket(p);}else if(p.z>12||r.t>9)r.m.visible=false;}}};
  return api;}
