// The boss at the end of every zone of the endless mode: a pirate ship many times larger than the others, with a shield, a hull and its own way to fight.
import * as THREE from 'three';
import {cloneShip} from './ships.js';
import {shieldMesh} from './enemies.js';
const rand=(a,b)=>a+Math.random()*(b-a),clamp=THREE.MathUtils.clamp;
// moves: what it does in turn. fan: a wide row of shots with a gap; whirl: a turning stream; rain: throws rocks; brood: sends pirates; hunt: rockets; ram: flies at the player
export const BOSSES=[
  {name:'Iron Warden',ship:'breaker',size:8.6,sh:45,hp:95,moves:['fan','rain','fan'],color:0xff9a4a},
  {name:'Hive Queen',ship:'hauler',size:7.6,sh:55,hp:105,moves:['brood','fan','whirl'],color:0x9ae06a},
  {name:'Storm Lord',ship:'sentinel',size:9,sh:70,hp:110,moves:['whirl','hunt','fan'],color:0x7fb0ff},
  {name:'Red Phantom',ship:'interceptor',size:9.6,sh:50,hp:130,moves:['ram','whirl','hunt'],color:0xff5a6a}];
export function makeBoss(scene,glow,fx,foes){
  const k={boss:true,cls:'pirate',active:false,r:12.5,vx:0,vy:0,m:new THREE.Group(),sh:0,hp:0},models={},V=new THREE.Vector3(),W=new THREE.Vector3();
  k.bub=shieldMesh(18.5,0xff6a3a);k.m.add(k.bub);const core=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xff7a3a,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));core.position.z=9;k.m.add(core);k.m.visible=false;scene.add(k.m);
  const api={k,get on(){return k.active;},def:BOSSES[0],
    prep(n){const d=BOSSES[n%BOSSES.length];if(!models[d.ship]){const g=new THREE.Group(),s=cloneShip(d.ship,'pirate');s.rotation.y=Math.PI;s.scale.multiplyScalar(d.size);g.add(s);g.visible=false;k.m.add(g);models[d.ship]=g;}return k.m;},
    spawn(n,power){api.prep(n);const d=api.def=BOSSES[n%BOSSES.length];for(const s in models)models[s].visible=s===d.ship;k.body=models[d.ship];core.material.color.set(d.color);
      Object.assign(k,{active:true,x:0,y:3,z:-460,vx:0,vy:0,t:0,sh:d.sh*power,sh0:d.sh*power,hp:d.hp*power,hp0:d.hp*power,hit:0,jam:0,move:-1,left:0,next:2.5,tick:0,a:0,gap:0,ram:0,power,hold:-92});k.m.visible=true;},
    hide(){k.active=k.m.visible=false;},
    hurt(o,dmg){k.hit=.2;if(k.sh>0){k.sh-=dmg;if(k.sh<=0){k.sh=0;return'shield';}return'';}k.hp-=dmg;return k.hp<=0?'dead':'';},
    strike(){return k.sh>0?api.hurt(k,Math.max(30,k.sh0*.5)):api.hurt(k,30);}, // a rocket hurts, but does not end the fight
    // on: {shot(p), rock(x, y, vx, vy), brood(), warn(), touch()}
    update(dt,T,P,on){if(!k.active)return;k.t+=dt;if(k.hit>0)k.hit-=dt;const d=api.def,rage=k.hp<k.hp0*.45?1.35:1;
      if(k.jam>0)k.jam-=dt*1.6;else if(k.t>3&&P){
        if(k.left<=0&&(k.next-=dt)<=0){k.move=(k.move+1)%d.moves.length;k.left={fan:4.2,whirl:5,rain:5,brood:1,hunt:3.2,ram:3.4}[d.moves[k.move]];k.tick=.3;k.gap=rand(-14,14);k.aimX=P.x;k.aimY=P.y;}
        if(k.left>0){k.left-=dt;k.tick-=dt*rage;const mv=d.moves[k.move];if(k.left<=0)k.next=rand(1.2,2)/rage;
          if(mv==='ram')k.ram=Math.sin(clamp(1-k.left/3.4,0,1)*Math.PI);
          if(k.tick<=0&&k.left>0){
            if(mv==='fan'){k.tick=.95;k.gap=clamp(k.gap+rand(-9,9),-20,20);for(let i=-6;i<=6;i++){const x=i*4.6+k.x*.3;if(Math.abs(x-k.gap)<5.2)continue;shoot(x,P.y*.7+Math.sin(i+k.t)*2.2,78);}on.shot(k.m.position);}
            if(mv==='whirl'){k.tick=.13;k.a+=.52;const r=4+9*Math.abs(Math.sin(k.t*.7));shoot(P.x+Math.cos(k.a)*r,P.y+Math.sin(k.a)*r*.75,86);if(((k.a/.52)|0)%3===0)on.shot(k.m.position);}
            if(mv==='rain'){k.tick=.34;on.rock(k.x+rand(-9,9),k.y+rand(-5,5),k.z+12,P.x+rand(-9,9),P.y+rand(-6,6));}
            if(mv==='brood'){k.tick=9;on.brood();}
            if(mv==='hunt'){k.tick=1.05;k.a=-(k.a>0?1:-1);if(foes.rocket(k.x+k.a*7,k.y-2,k.z+6))on.warn();}}}}
      if(k.ram>0&&d.moves[k.move]!=='ram')k.ram=Math.max(0,k.ram-dt);
      // hangs in front of the player and drifts from side to side; a ram brings it close by, to one side
      const side=k.aimX>0?-1:1,tx=P?clamp(Math.sin(T*.55)*15,-17,17)*(1-k.ram)+k.ram*side*22:0,ty=(3+Math.sin(T*.8)*5)*(1-k.ram)+k.ram*2,tz=(k.t<.1?-460:k.hold)+k.ram*74;
      k.vx=(tx-k.x)*1.5;k.vy=(ty-k.y)*1.5;k.x+=k.vx*dt;k.y+=k.vy*dt;k.z+=(tz-k.z)*(1-Math.exp(-(k.ram>0?2.4:1.1)*dt));k.m.position.set(k.x,k.y,k.z);
      if(P&&k.z>-9&&Math.hypot(k.x-P.x,k.y-P.y)<k.r+P.r)on.touch();
      k.body.rotation.set(clamp(-k.vy*.012,-.2,.2)+Math.sin(T*.9)*.04,clamp(k.vx*.012,-.25,.25),clamp(-k.vx*.02,-.4,.4)+(k.jam>0?Math.sin(T*22)*.03:0));
      const s=17+Math.sin(T*(rage>1?9:4))*2+(k.left>0?5:0);core.scale.set(s,s,1);core.material.opacity=.5;
      k.bub.visible=k.sh>0;k.bub.material.uniforms.o.value=.16+.25*Math.max(0,k.sh)/k.sh0+Math.max(0,k.hit)*2.5;
      if(k.sh<=0&&Math.random()<dt*(rage>1?26:9)){V.set(k.x+rand(-9,9),k.y+rand(-3,4),k.z+rand(-2,5));fx.puff(V,rand(2,4.5),1,rage>1?0xff8a3a:0x55504e,0x18181e,rage>1?1:0,.6,2);}}};
  function shoot(x,y,v){V.set(k.x+clamp(x-k.x,-10,10)*.6,k.y,k.z+9);foes.shoot(V,W.set(x,y,0).sub(V).normalize().multiplyScalar(v));}
  return api;}
