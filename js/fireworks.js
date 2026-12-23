// Fireworks over the pad, after the ship has landed. Every spark is a few points whose path is worked out on the graphics card, so a full show costs one draw call.
import * as THREE from 'three';
const rand=(a,b)=>a+Math.random()*(b-a),N=7200,TAIL=5;
export function makeFireworks(scene){
  const P=new Float32Array(N*3),V=new Float32Array(N*3),A=new Float32Array(N*4),C=new Float32Array(N*3); // A: birth, life, delay of the tail point, size
  A.fill(-99);const geo=new THREE.BufferGeometry(),at={position:[P,3],vel:[V,3],a:[A,4],col:[C,3]};for(const k in at)geo.setAttribute(k,new THREE.BufferAttribute(at[k][0],at[k][1]).setUsage(THREE.DynamicDrawUsage));
  const u={time:{value:0},px:{value:400}};
  const m=new THREE.Points(geo,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec3 vel,col;attribute vec4 a;uniform float time,px;varying vec3 c;void main(){float age=time-a.x-a.z,k=clamp(age/max(a.y,.01),0.,1.);float D=1.7;vec3 p=position+vel*(1.-exp(-D*max(age,0.)))/D;p.y-=3.2*age*age;
      float on=step(0.,age)*step(age,a.y),tail=1.-a.z*7.;float f=(1.-k*k)*(.65+.35*sin(age*38.+a.w*50.+position.x)*step(.45,k)+.0);c=mix(vec3(1.6,1.5,1.3),col,clamp(k*6.,0.,1.))*f*tail*tail*2.4;
      vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;gl_PointSize=on*a.w*(1.-.45*k)*tail*px/max(1.,-e.z);if(on<.5)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:`varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float g=clamp(1.-d,0.,1.);gl_FragColor=vec4(c*g*g*1.6,1.);}`}));m.frustumCulled=false;m.visible=false;m.onAfterRender=()=>{lo=N;hi=0;}; // new sparks wait until they have been sent
  scene.add(m);
  let i=0,lo=N,hi=0,shells=[],show=0,next=0,big=0,on={};
  const spark=(x,y,z,vx,vy,vz,c,life,size,tail=TAIL)=>{for(let t=0;t<tail;t++){P.set([x,y,z],i*3);V.set([vx,vy,vz],i*3);A.set([u.time.value,life,t*.028,size],i*4);C.set([c.r,c.g,c.b],i*3);lo=Math.min(lo,i);hi=Math.max(hi,i+1);i=(i+1)%N;}};
  const COL=[0xff5a4a,0xffc23a,0x4fd0ff,0x7dff8a,0xd58bff,0xff7ac0,0xffffff].map(c=>new THREE.Color(c)),pick=()=>COL[(Math.random()*COL.length)|0],v=new THREE.Vector3(),q=new THREE.Quaternion(),gold=new THREE.Color(0xffb84a);
  function burst(x,y,z,kind){const c=pick(),d=pick();
    if(kind===0){for(let n=0;n<120;n++){v.randomDirection().multiplyScalar(rand(26,30));spark(x,y,z,v.x,v.y,v.z,n%3?c:d,rand(1.3,1.8),1.5);}for(let n=0;n<36;n++){v.randomDirection().multiplyScalar(rand(8,13));spark(x,y,z,v.x,v.y,v.z,d,rand(1,1.4),1.3,3);}}
    else if(kind===1){for(let n=0;n<110;n++){v.randomDirection().multiplyScalar(rand(16,27));spark(x,y,z,v.x,v.y+5,v.z,gold,rand(2,2.7),1.35,TAIL);}} // golden willow
    else if(kind===2){q.random();for(let r=0;r<2;r++)for(let n=0;n<52;n++){const a=n/52*6.283;v.set(Math.cos(a),r?0:Math.sin(a),r?Math.sin(a):0).applyQuaternion(q).multiplyScalar(27);spark(x,y,z,v.x,v.y,v.z,r?d:c,1.6,1.6);}} // two rings
    else{for(let n=0;n<11;n++){v.randomDirection();for(let j=0;j<9;j++){const s=9+j*2.7;spark(x,y,z,v.x*s,v.y*s,v.z*s,j>5?d:c,1.7,1.7,3);}}} // star
    on.boom&&on.boom(kind);}
  return{mesh:m,
    // y: height of the pad; cb: {rise(), boom(kind)}
    start(x,y,z,cb){on=cb||{};show=5.6;next=0;big=0;shells=[];m.visible=true;this.at=[x,y,z];},
    stop(){show=0;shells=[];m.visible=false;A.fill(-99);geo.attributes.a.needsUpdate=true;},
    warm(){m.visible=true;},
    update(dt,px){if(!m.visible)return;u.time.value+=dt;u.px.value=px;
      if(show>0){show-=dt;next-=dt;if(next<=0){next=show<1.2?.16:rand(.3,.55);const [x,y,z]=this.at,s=Math.random()<.5?-1:1;shells.push({x:x+s*rand(9,44),y,z:z-rand(24,58),vx:rand(-3,3),vy:rand(30,39),t:0,T:rand(.75,1),k:big++%4});on.rise&&on.rise();}}
      for(const s of shells){s.t+=dt;const x=s.x+s.vx*s.t,y=s.y+s.vy*s.t*(1-s.t*.28);spark(x,y,s.z,rand(-1,1),rand(-6,-2),0,gold,.4,.9,1);if(s.t>s.T){s.done=true;burst(x,y,s.z,s.k);}}shells=shells.filter(s=>!s.done);
      if(hi>lo){for(const [k,n] of [['position',3],['vel',3],['a',4],['col',3]]){const b=geo.attributes[k];b.clearUpdateRanges();b.addUpdateRange(lo*n,(hi-lo)*n);b.needsUpdate=true;}}
      }};}
// A crowd: many small claps and a few voices going "woo". Made once, then played.
let crowd=null;
export function cheer(ac,vol=.5){
  if(!crowd){const sr=ac.sampleRate,L=sr*4.6|0,b=ac.createBuffer(2,L,sr);
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);
      for(let i=0;i<620;i++){const t=.05+Math.pow(Math.random(),1.25)*4.2,s=t*sr|0,n=rand(.006,.014)*sr|0,g=rand(.05,.2)*(t<.4?t/.4:t>3?Math.max(0,(4.5-t)/1.5):1),f=rand(.28,.62);let y=0,z=0;for(let j=0;j<n*3&&s+j<L;j++){const w=Math.random()*2-1;y+=(w-y)*f;z+=(y-z)*.09;d[s+j]+=(y-z)*g*Math.exp(-j/n);}}
      for(let k=0;k<7;k++){const t0=rand(.1,.9),dur=rand(1,1.7),f0=rand(210,330)*(k%2?1.5:1),g=.028;let ph=0,l1=0,l2=0,b1=0;for(let j=0;j<dur*sr;j++){const q=j/(dur*sr),f=f0*(1+.75*Math.sin(Math.min(1,q*1.5)*Math.PI*.62)-.25*q)*(1+.012*Math.sin(j/sr*34));ph+=f/sr;const w=((ph%1)*2-1)*.8+(Math.random()-.5)*.25,c=2*Math.sin(Math.PI*(420+380*Math.sin(q*3.1))/sr);l1+=c*b1;const hp=w-l1-.35*b1;b1+=c*hp;l2+=(l1-l2)*.5;const s=(t0*sr|0)+j;if(s<L)d[s]+=l2*g*Math.sin(Math.min(1,q*7)*1.57)*Math.min(1,(1-q)*3);}}}
    crowd=b;}
  const s=ac.createBufferSource(),g=ac.createGain();s.buffer=crowd;g.gain.value=vol;s.connect(g).connect(ac.destination);s.start();return s;}
