// The end of a delivery: out of the clouds and down to a pad. The player steers over the ring, the ship comes down by itself.
// The places themselves are in sites.js.
import * as THREE from 'three';
import {soil,SURF} from './surface.js';
import {LOOK,getSite} from './sites.js';
export {LOOK};
const rand=(a,b)=>a+Math.random()*(b-a),clamp=THREE.MathUtils.clamp;
export const FLOOR=-34,CLEAR=1.75,TOP=340,NEAR=46; // TOP: where the ship comes out of the haze, NEAR: where the last approach starts FLOOR, CLEAR: height of the ground, and of the ship above it once landed
export function makeLanding(scene,glow){
  const g=new THREE.Group();g.visible=false;scene.add(g);let cloud=null,ready=null;
  const su={map:{value:null},tint:{value:new THREE.Color()},haze:{value:new THREE.Color()},time:{value:0},dusk:{value:1}};
  const dome=new THREE.Mesh(new THREE.SphereGeometry(900,40,24),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:su,vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;uniform sampler2D map;uniform vec3 tint,haze;uniform float time,dusk;void main(){vec3 d=normalize(p);float u=atan(d.x,-d.z)/6.28318*2.+.58+time*.0012;u=abs(mod(u,2.)-1.);vec3 c=texture2D(map,vec2(u,clamp(.5+d.y*.95,.02,.98))).rgb*tint;float h=clamp(1.-d.y*7.,0.,1.);gl_FragColor=vec4(mix(c,haze,h*h)*dusk,1.);}`}));g.add(dome);
  // land: the planet's own picture, close up; or a sea
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(1900,1900),soil(new THREE.MeshLambertMaterial()));ground.receiveShadow=true;ground.rotation.x=-Math.PI/2;g.add(ground);
  const land=ground.material,seaMat=new THREE.ShaderMaterial({uniforms:{time:su.time,haze:su.haze,dusk:su.dusk},vertexShader:`varying vec3 w,e;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 m=viewMatrix*q;e=m.xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader:`varying vec3 w,e;uniform float time,dusk;uniform vec3 haze;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float d=length(e);float a=n(w.xz*.09+time*.22)+.5*n(w.xz*.23-time*.31),b=n(w.xz*.55+vec2(time*.7,-time*.5));vec3 c=mix(vec3(.02,.17,.32),vec3(.05,.42,.52),clamp(a*.75,0.,1.));float near=clamp(1.-d/170.,0.,1.);c+=vec3(.5,.7,.75)*smoothstep(.72,.95,b*.6+a*.35)*(.12+.4*near);float f=1.-exp(-d*d*.0026*.0026);gl_FragColor=vec4(mix(c,haze,clamp(f,0.,1.))*dusk,1.);}`});
  // clouds the ship falls through
  const ct=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');for(let i=0;i<34;i++){const a=rand(0,6.28),r=rand(0,62),R=rand(26,58),X=128+Math.cos(a)*r*1.1,Y=134+Math.sin(a)*r*.6,q=x.createRadialGradient(X,Y,0,X,Y,R);q.addColorStop(0,'rgba(255,255,255,.3)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,256,256);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
  const clouds=Array.from({length:22},()=>{const c=new THREE.Sprite(new THREE.SpriteMaterial({map:ct,transparent:true,depthWrite:false,fog:false}));g.add(c);return c;});
  // snow, embers, sand, fireflies
  const MN=260,mp=new Float32Array(MN*3);for(let i=0;i<MN;i++)mp.set([rand(-60,60),rand(0,60),rand(-70,30)],i*3);const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));
  const motes=new THREE.Points(mg,new THREE.PointsMaterial({map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));motes.frustumCulled=false;g.add(motes);let mv=null,site=null;
  const glass=new THREE.MeshPhongMaterial({color:0x3f86b8,shininess:120,specular:0x2c4a5c,emissive:0x0c2a44}),flat=-Math.PI/2;
  // guide beam, target ring, shadow
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(5.4,1.8,44,40,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{o:{value:1},time:su.time},vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 u;uniform float o,time;void main(){float b=.5+.5*sin(u.y*40.+time*6.);gl_FragColor=vec4(vec3(.35,.8,1.2)*clamp(1.-u.y,0.,1.)*(.18+.2*b)*o,1.);}`}));beam.position.y=22.5;g.add(beam);
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({color:0x050a18,transparent:true,opacity:.4,depthWrite:false}));shadow.rotation.x=flat;shadow.position.y=.56;g.add(shadow);
  // what comes out of the ship
  const crateG=new THREE.BoxGeometry(1.1,1.1,1.1),crateM=new THREE.MeshLambertMaterial({color:0xdba233}),band=new THREE.MeshLambertMaterial({color:0x8a5a18}),bandG=new THREE.BoxGeometry(1.16,.2,1.16);
  const crates=Array.from({length:9},()=>{const c=new THREE.Group();c.add(new THREE.Mesh(crateG,crateM),new THREE.Mesh(bandG,band));g.add(c);return c;});
  const suit=[0xff8a4a,0x4fb0ea,0x8bd36a,0xf2c94c,0xd58bff],bodyG=new THREE.CapsuleGeometry(.34,.7,4,12),headG=new THREE.SphereGeometry(.36,16,12),visG=new THREE.SphereGeometry(.28,14,10),white=new THREE.MeshLambertMaterial({color:0xf4f6fa});
  const folk=Array.from({length:8},(_,i)=>{const c=new THREE.Group(),b=new THREE.Mesh(bodyG,new THREE.MeshLambertMaterial({color:suit[i%5]})),h=new THREE.Mesh(headG,white),v=new THREE.Mesh(visG,glass);b.position.y=.7;h.position.y=1.6;v.position.set(0,1.62,.17);c.add(b,h,v);g.add(c);return c;});
  g.traverse(o=>{if(o.isMesh&&o.material.isMeshLambertMaterial&&o!==ground)o.castShadow=o.receiveShadow=true;});
  const s={light:1.7,t:0,x:0,z:0,vx:0,vz:0,alt:0,down:0,units:0,kind:''};
  return{group:g,s,
    // the sky picture is fetched together with the planet, when a delivery starts
    load(){return ready||(ready=new Promise(r=>new THREE.TextureLoader().load('assets/sky_clouds.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;cloud=t;r();},undefined,()=>{ready=null;r();})));},
    dusk(v){su.dusk.value=v;},
    // builds the place ahead of time, behind the loading screen
    prep(k,tex){const v=g.visible;this.begin(k,tex,{units:1});g.visible=v;},
    begin(k,tex,m){su.dusk.value=1;const L=LOOK[k]||LOOK.dune;su.map.value=cloud;su.tint.value.set(L.sky);su.haze.value.set(L.haze);
      let t=ground.userData[k];if(!t&&tex){ // the detailed middle of the map, its two halves one above the other
        const i=tex.image,c=document.createElement('canvas'),w=i.width/2,h=i.height*.56;c.width=1024;c.height=1024;const x=c.getContext('2d');x.drawImage(i,0,i.height*.22,w,h,0,0,1024,512);x.translate(1024,0);x.scale(-1,1);x.drawImage(i,w,i.height*.22,w,h,0,512,1024,512);
        t=ground.userData[k]=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.repeat.set(8.6,8);t.offset.set(.2,.27);}
      ground.material=L.sea?seaMat:land;land.map=t||null;land.emissiveMap=L.glow?t:null;land.emissive.setScalar(L.glow||0);land.needsUpdate=true;ground.position.y=L.drop||0;
      if(site)site.visible=false;site=getSite(k);site.visible=true;g.add(site);site.children.forEach(m=>m.renderOrder=1);ground.renderOrder=2;dome.renderOrder=3; /* near things first, so that what they hide costs nothing */ g.position.set(0,FLOOR,0);g.visible=true;const side=Math.random()<.5?-1:1;
      mv=L.mote;motes.material.color.set(mv[0]);motes.material.size=mv[1];
      clouds.forEach((c,i)=>{const near=i<6,r=near?rand(4,20):rand(40,170),a=rand(0,6.28),q=near?rand(50,80):rand(70,150);c.scale.set(q*1.5,q,1);c.position.set(Math.cos(a)*r,near?125+i*30:rand(95,300),Math.sin(a)*r-(near?4:50));c.userData.o=near?.8:.7;c.material.color.set(L.haze).lerp(new THREE.Color(0xffffff),.55);});
      Object.assign(s,{t:0,x:side*rand(9,15),z:rand(-4,8),vx:0,vz:0,alt:TOP,down:0,units:m.units||4,kind:m.load||'food',haze:L.haze,light:L.light});crates.forEach(c=>c.visible=false);folk.forEach(c=>c.visible=false);beam.material.uniforms.o.value=1;beam.visible=shadow.visible=true;},
    // the open land around a base, for js/siege.js: the ground, clouds and what floats in the air, without the pad
    arena(k,tex){this.begin(k,tex,{units:1});site.visible=beam.visible=shadow.visible=false;motes.visible=true;clouds.forEach((c,i)=>{const a=i*2.4,r=rand(230,680),q=rand(110,210);c.scale.set(q*1.7,q*.8,1);c.position.set(Math.cos(a)*r,rand(150,270),Math.sin(a)*r);c.material.opacity=.42;c.visible=true;});},
    drift(dt,p){s.t+=dt;su.time.value+=dt;SURF.drift.value.set(su.time.value*.0022,su.time.value*.0011);const w=(v,c,h)=>v-c>h?v-2*h:c-v>h?v+2*h:v; // the air moves past the ship, so its speed can be seen
      for(let i=0;i<MN;i++){const j=i*3;mp[j]=w(mp[j]+mv[2]*dt,p.x,60);mp[j+1]=w(mp[j+1]+mv[3]*dt,p.y-FLOOR,36);mp[j+2]=w(mp[j+2]+mv[4]*dt,p.z,60);}mg.attributes.position.needsUpdate=true;},
    end(){g.visible=false;},
    // returns 'touch' once, at the moment of landing
    update(dt,ix,iy,handle){s.t+=dt;su.time.value+=dt;SURF.drift.value.set(su.time.value*.0022,su.time.value*.0011);let ev=null;
      if(!s.down){const k=30*handle,e=Math.exp(-2.3*dt);s.vx=(s.vx+(ix*k+Math.sin(s.t*.9)*2.2)*dt)*e;s.vz=(s.vz+(-iy*k+Math.cos(s.t*.7)*1.6)*dt)*e;s.x=clamp(s.x+s.vx*dt,-26,26);s.z=clamp(s.z+s.vz*dt,-16,18);
        s.alt-=dt*(s.alt>NEAR?6.2+Math.min(78,(s.alt-NEAR)*.62):s.alt>14?6.2:Math.max(1.5,s.alt*.42));
        // over the last metres the pad's pull brings a ship that is off the pad back onto it
        const d=Math.hypot(s.x,s.z);if(s.alt<7&&d>6.5){const q=(d-6.5)*Math.min(1,dt*3)/d;s.x-=s.x*q;s.z-=s.z*q;}
        if(s.alt<=0){s.alt=0;s.down=.0001;s.off=Math.hypot(s.x,s.z);ev='touch';}
      }else{s.down+=dt;beam.material.uniforms.o.value=Math.max(0,1-s.down*2);
        const list=s.kind==='people'?folk:crates,n=Math.min(list.length,s.units);
        for(let i=0;i<n;i++){const c=list[i],t=clamp((s.down-.5-i*.13)/.7,0,1);c.visible=t>0;if(!t)continue;const sd=i%2?1:-1,R=3.2+(i>>1)*1.35,X=s.x+sd*R,Z=s.z+2.6-(i%3)*.5;c.position.set(s.x+(X-s.x)*t,.5+Math.sin(t*Math.PI)*2.2+(s.kind==='people'?(t>=1?Math.abs(Math.sin(s.down*6+i))*.35:0):.55),s.z+1+(Z-s.z-1)*t);c.scale.setScalar(.3+.7*t);c.rotation.y=s.kind==='people'?.1*Math.sin(s.down*4+i):t*3.1+i;}}
      const k=1.2+s.alt*.06;shadow.position.set(s.x,.56,s.z);shadow.scale.set(2.6*k,1.9*k,1);shadow.material.opacity=.45/(1+s.alt*.06);
      for(const c of clouds){const d=c.position.y-s.alt;c.visible=s.alt>NEAR-10;c.material.opacity=c.userData.o*clamp((c.position.y-60)/60,0,1)*clamp(1-Math.abs(d)/160,0,1);}
      for(let i=0;i<MN;i++){const j=i*3;mp[j]+=(mv[2]+Math.sin(s.t+i)*1.2)*dt;mp[j+1]+=mv[3]*dt;mp[j+2]+=mv[4]*dt;if(mp[j]>60)mp[j]-=120;if(mp[j+1]>60)mp[j+1]-=60;if(mp[j+1]<0)mp[j+1]+=60;if(mp[j+2]>30)mp[j+2]-=100;}mg.attributes.position.needsUpdate=true;motes.visible=s.alt<70;
      return ev;}};}
