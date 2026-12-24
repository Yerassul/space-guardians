// The sky is built from layers, far to near:
//  1. deep space all round: a dark, softly clouded colour, worked out once per map into a small cube picture
//  2. real stars and small galaxies, everywhere, never the same place twice
//  3. the painted picture with the map's one main body, straight ahead only; its edges dissolve into the deep sky
//  4. thin wisps that slide a little when the ship moves sideways, so that the layers read as depth
// Everything holds still except the main body, and that moves slowly: a sky that swims tires the eyes.
import * as THREE from 'three';
// c: centre of the main body in the picture (u, v up). r: its radius, picture height = 1. rep: how small the picture is (2 = half way round)
// deep: colours of the space around. kind: 1 black hole, 2 ringed planet, 3 red star, 4 broken world, 5 whirl, 6 dead sun behind wrecks, 7 star nursery, 8 two suns, 9 lightning
const FEAT={
  abyss:{c:[.7363,.5215],foc:[.7363,.5215],r:.25,kind:1,rep:2.35,deep:[0x02040d,0x101a44,0x2a1a3c]},
  frozen:{c:[.6074,.6055],foc:[.58,.52],r:.17,kind:2,rep:2.3,deep:[0x030a16,0x0f3450,0x1b4a5c]},
  crimson:{c:[.61,.594],foc:[.6,.55],r:.09,kind:3,rep:2.3,deep:[0x07030d,0x32102e,0x4a1626]},
  shattered:{c:[.503,.502],foc:[.503,.49],r:.33,kind:4,rep:2.3,deep:[0x05040f,0x251646,0x3c1c34]},
  wormhole:{c:[.5,.505],foc:[.5,.5],r:.3,kind:5,rep:2.25,deep:[0x02040f,0x141c58,0x36206a]},
  graveyard:{c:[.5,.62],foc:[.5,.56],r:.12,kind:6,rep:2.25,deep:[0x04080c,0x16272f,0x38261e]},
  emerald:{c:[.49,.53],foc:[.5,.5],r:.1,kind:7,rep:2.35,deep:[0x020a0c,0x0b3a30,0x2c3c1a]},
  twinsuns:{c:[.5,.52],foc:[.5,.52],r:.2,kind:8,rep:3.9,deep:[0x05040c,0x142052,0x40200e]},
  storm:{c:[.5,.5],foc:[.5,.5],r:.15,kind:9,rep:2.35,deep:[0x05030f,0x261450,0x1a2262]}};
function noiseTex(){const d=new Uint8Array(256*256*4);for(let i=0;i<d.length;i++)d[i]=Math.random()*256;const t=new THREE.DataTexture(d,256,256);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
const nz={value:noiseTex()};
const deepRT=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:false,minFilter:THREE.LinearFilter});
const deepMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color()},b:{value:new THREE.Color()},e:{value:new THREE.Color()},seed:{value:0}},
  vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;uniform vec3 a,b,e;uniform float seed;
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+seed*.013);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=n(p)*k;p=p*2.03+7.1;k*=.5;}return s;}
float S(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
void main(){vec3 d=normalize(v),q=d*2.2+20.;float w=fb(q+2.*vec3(fb(q+3.),fb(q+9.),fb(q+15.)));
  float band=exp(-pow(abs(dot(d,normalize(vec3(.35,.86,.36))))*3.2,2.)); // a faint milky way
  float dust=S(.42,.7,fb(d*6.+40.));
  vec3 c=a+b*(S(.36,.8,w)*.95+band*(1.-dust*.75)*.8)+e*(S(.5,.8,fb(d*3.1+60.))*.8+band*S(.45,.7,fb(d*9.))*.5);gl_FragColor=vec4(c,1.);}`});
export const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{map:{value:null},deep:{value:deepRT.texture},nz,yaw:{value:new THREE.Vector2(1,0)},time:{value:0},foc:{value:new THREE.Vector2()},zoom:{value:1},air:{value:0},haze:{value:new THREE.Color()},rep:{value:2},c:{value:new THREE.Vector2()},kind:{value:0},R:{value:.2},cam:{value:new THREE.Vector2()},wisp:{value:new THREE.Color()},tint:{value:new THREE.Color(0xd8dcea)}},
  vertexShader:`varying vec2 vUv;varying vec3 v;void main(){vUv=uv;v=(modelMatrix*vec4(position,0.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
varying vec2 vUv;varying vec3 v;uniform sampler2D map;uniform samplerCube deep;uniform vec2 yaw;uniform float time,rep,kind,zoom,air,R;uniform vec2 foc,c,cam;uniform vec3 tint,haze,wisp;
float S(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);} // like smoothstep, but also defined for a>b on every GPU
uniform sampler2D nz; // smooth random numbers from a small picture: one read instead of a page of arithmetic
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(nz,(i+f+.5)/256.).r;}
mat2 rot(float a){float s=sin(a),k=cos(a);return mat2(k,s,-s,k);} // rotates by a
vec2 ell(vec2 d,float tilt,float q){vec2 e=rot(-tilt)*d;return rot(tilt)*vec2(-e.y/q,e.x*q);} // along an ellipse of that tilt and flatness
void main(){
  vec3 dir=normalize(v);dir.xz=vec2(yaw.x*dir.x+yaw.y*dir.z,yaw.x*dir.z-yaw.y*dir.x);
  vec3 space=textureCube(deep,vec3(-dir.x,dir.yz)).rgb;
  vec2 m=foc+(vUv-vec2(.75,.5))*rep+cam*.00034;
  // the main body comes closer faster than the clouds behind it
  vec2 d=(m-c)*vec2(2.,1.);float r=length(d);float z=mix(1.+(zoom-1.)*.35,zoom,S(R*2.4,R*1.1,r));d/=z;r/=z;m=c+d*vec2(.5,1.);
  if(kind>7.5&&kind<8.5){float x0=m.x<.5?.143:.857,D=m.x-x0;m.x=x0+D*(1.26-.26*min(1.,abs(D)/.357));} // the wide view stretches what stands at its sides: draw the suns narrower
  // the edge of the picture is torn by noise, so that no frame shows
  vec2 q=(m-.5)*2.;float edge=pow(pow(abs(q.x),2.6)+pow(abs(q.y),2.6),1./2.6)+(n(m*vec2(9.,5.)+3.)-.5)*.3+(n(m*vec2(21.,12.)+9.)-.5)*.12;
  float seen=S(.95,.52,edge)*S(1.,.86,max(abs(q.x),abs(q.y)));
  vec3 col=space;
  if(seen>.002||kind>7.5&&kind<8.5){
    vec2 k=1.-abs(1.-abs(m)),f=vec2(0.);
    if(kind<1.5){ // the disk runs round its tilted ellipse
      float wing=S(.42,.3,r)*S(.15,.22,r),halo=S(.26,.19,r)*S(.095,.115,r);vec2 e=rot(-.363)*d;wing*=S(.13,.06,abs(e.y));
      f=(ell(d,.363,.3)*wing*.12+vec2(-d.y,d.x)*halo*(1.-wing)*.2)*vec2(.5,1.);
    }else if(kind>4.5&&kind<5.5)f=ell(d,-.3,.52)*.075*S(.75,.1,r)*vec2(.5,1.); // the whirl turns, faster inside
    vec3 p;
    if(kind<1.5||kind>4.5&&kind<5.5){float P=time*.055,p0=fract(P),p1=fract(P+.5),w=abs(p0*2.-1.);p=mix(texture2D(map,k-f*(p0-.5)*2.).rgb,texture2D(map,k-f*(p1-.5)*2.).rgb,w);}
    else p=texture2D(map,k).rgb;
    float lum=dot(p,vec3(.3,.55,.15));
    if(kind<1.5)p+=vec3(1.,.45,.16)*.04*exp(-r*7.)*S(.1,.16,r);
    else if(kind<2.5)p+=vec3(.35,.75,1.)*.1*exp(-r*r*22.);
    else if(kind<3.5){float an=atan(d.y,d.x),ray=n(vec2(cos(an)*5.+time*.04,sin(an)*5.-time*.03)+r*3.);p+=vec3(1.,.28,.2)*(ray*.42*exp(-r*11.)+.16*exp(-r*r*120.)*(1.+.25*sin(time*.35)));}
    else if(kind<4.5)p+=vec3(1.,.4,.08)*(.12*exp(-r*r*60.)*(1.+.3*sin(time*.4)));
    else if(kind<5.5)p+=vec3(.3,.55,1.)*exp(-r*r*70.)*(.4+.08*sin(time*.4));
    else if(kind<6.5){p*=.62+.5*S(.5,.05,r);p+=vec3(1.,.62,.34)*(.34*exp(-r*r*260.)+.16*exp(-r*7.)); } // a dead sun low in the fog, wrecks stand against it
    else if(kind<7.5){float a4=max(exp(-abs(d.x)*90.)*exp(-abs(d.y)*9.),exp(-abs(d.y)*90.)*exp(-abs(d.x)*9.));p+=vec3(1.,.82,.45)*(.9*exp(-r*r*2600.)+.2*exp(-r*r*60.)+a4*.5)+vec3(.2,.6,.4)*.12*exp(-r*4.);} // a young star in the gap of the cloud
    else if(kind<8.5){vec2 g=(m-vec2(m.x<.5?.143:.857,.52))*vec2(2.,1.);float Q=length(g);p*=1.+.1*(n(m*vec2(40.,20.)+time*.16)-.5)*S(.3,.24,Q);
      float in_=S(-.12,.1,m.x<.5?g.x:-g.x),corona=S(mix(.295,.36,in_),mix(.225,.27,in_),Q);seen=max(S(.95,.6,abs(q.y)+(n(m*vec2(9.,5.))-.5)*.25)*S(.3,.4,min(abs(m.x-.143),abs(m.x-.857))*2.+.12)*step(abs(q.x),.72),corona*step(abs(q.x),1.3));}
    else{ // lightning: one bolt at a time glows up and dies away
      float cell=floor(k.x*3.)+floor(k.y*2.)*3.,t=time*.09+cell*.381966,fl=exp(-fract(t)*16.)*S(0.,.012,fract(t));
      float bolt=S(.5,.9,lum)*S(-.02,.12,p.b-p.r);vec2 w=(vec2(mod(cell,3.),floor(cell/3.))+.5)/vec2(3.,2.),u=(k-w)*vec2(2.2,2.);
      p*=1.-bolt*.62+bolt*fl*1.6;p+=vec3(.42,.38,.8)*fl*exp(-dot(u,u)*4.)*(.05+lum*.6);p+=vec3(.5,.45,1.)*.05*exp(-r*r*18.);}
    col=mix(space,p,seen);}
  vec2 s=vUv*vec2(16.,8.)+cam*.011;float ws=S(.52,.95,n(s)*.62+n(s*2.7+5.)*.42);
  col+=wisp*ws*.5*(1.-S(R*1.6,R*.8,r)*step(abs(q.x),1.4));
  gl_FragColor=vec4(mix(max(col,0.)*tint,haze,clamp(air,0.,1.)),1.);
}`});
// where the picture is, for a direction: [u, v] in the picture
function inPicture(v,f){const u=Math.atan2(v.x,-v.z)/(2*Math.PI),w=Math.asin(v.y/v.length())/Math.PI;return[f.foc[0]+u*f.rep,f.foc[1]+w*f.rep];}
// six galaxies drawn once on one sheet: spirals and lenses
function galaxySheet(){const c=document.createElement('canvas');c.width=768;c.height=512;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,768,512);g.globalCompositeOperation='lighter'; // on solid black: see-through edges would come out too bright
  const T=[['#ffe3b8','#8fb4ff',2,1],['#ffd9c8','#c79bff',2,1],['#fff0d0','#7fe0ff',3,1],['#ffe8c4','#ff9f8a',0,.3],['#e8f0ff','#6f8cff',4,1],['#fff2dc','#ffc98a',0,.6]];
  T.forEach(([core,arm,n,q],i)=>{g.save();g.translate(128+i%3*256,128+(i/3|0)*256);
    const dot=(x,y,r,col,a)=>{const k=g.createRadialGradient(x,y,0,x,y,r);k.addColorStop(0,col);k.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=a;g.fillStyle=k;g.fillRect(x-r,y-r,r*2,r*2);};
    g.scale(1,q);dot(0,0,122,arm,.55);dot(0,0,64,core,.4);
    if(n)for(let a=0;a<n;a++)for(let j=0;j<420;j++){const t=j/420,ang=a/n*6.283+t*(n>3?3.4:5.2),r=9+t*94,sp=3+t*13,x=Math.cos(ang)*r+(Math.random()-.5)*sp*2,y=Math.sin(ang)*r+(Math.random()-.5)*sp*2;if(j%11)dot(x,y,7+t*12,arm,.3*(1-t)**.9);else dot(x,y,1.7,'#ffffff',.55*(1-t));}
    dot(0,0,24,core,.95);dot(0,0,9,'#ffffff',.9);g.restore();});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
const rand=(a,b)=>a+Math.random()*(b-a);
export function makeSky(scene,skyScene,renderer){
  const g=new THREE.Group();scene.add(g);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1600,64,32),skyMat);dome.scale.x=-1;dome.frustumCulled=false;skyScene.add(dome);
  const bakeScene=new THREE.Scene(),bakeCam=new THREE.CubeCamera(1,100,deepRT);bakeScene.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),deepMat),bakeCam);
  const V=new THREE.Vector3(),X=new THREE.Vector3(),Y=new THREE.Vector3();
  // stars: most hold still, about one in fifteen is bright and breathes slowly. None stands in front of the main body
  const N=2200,p=new Float32Array(N*3),a=new Float32Array(N*3),col=new Float32Array(N*3);
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(p,3));sg.setAttribute('a',new THREE.BufferAttribute(a,3));sg.setAttribute('col',new THREE.BufferAttribute(col,3));
  const su={time:skyMat.uniforms.time,pr:{value:1}};
  const stars=new THREE.Points(sg,new THREE.ShaderMaterial({uniforms:su,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec3 a,col;varying vec3 k;uniform float time,pr;void main(){float b=a.z*(a.y>2.6?.8+.2*sin(time*.5+a.x):1.);float s=a.y*pr;k=col*b*min(1.,s*s*.5);gl_PointSize=max(1.4,s);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 k;void main(){float d=length(gl_PointCoord-.5);float w=1.-smoothstep(.08,.5,d);gl_FragColor=vec4(k*w,w);}`}));stars.renderOrder=-1;stars.frustumCulled=false;g.add(stars);
  // small galaxies, tilted every way, spread round the whole sky
  const G=26,gp=new Float32Array(G*12),gu=new Float32Array(G*8),gk=new Float32Array(G*4),gi=[];for(let i=0;i<G;i++)gi.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);
  const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(gp,3));gg.setAttribute('uv',new THREE.BufferAttribute(gu,2));gg.setAttribute('k',new THREE.BufferAttribute(gk,1));gg.setIndex(gi);
  const gal=new THREE.Mesh(gg,new THREE.ShaderMaterial({uniforms:{map:{value:galaxySheet()}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:`attribute float k;varying vec2 u;varying float b;void main(){u=uv;b=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D map;varying vec2 u;varying float b;void main(){vec3 c=texture2D(map,u).rgb;gl_FragColor=vec4(c*b,1.);}`}));gal.renderOrder=-2;gal.frustumCulled=false;g.add(gal);
  // how much of the picture lies in a direction: 0 none, 1 the main body itself
  const cover=(v,f)=>{const [u,w]=inPicture(v,f),dx=(u-f.c[0])*2,dy=w-f.c[1];if(Math.hypot(dx,dy)<f.r*1.45)return 1;if(f.kind===8&&Math.min(Math.hypot((u-.143)*2,w-.52),Math.hypot((u-.857)*2,w-.52))<.34)return 1;const e=Math.max(Math.abs(u-.5),Math.abs(w-.5))*2;return e>1?0:e>.75?.35:.7;};
  function scatter(f){
    for(let i=0;i<N;i++){let q;do{V.randomDirection();q=cover(V,f);}while(q===1||Math.random()<q);const big=i%15===0,s=big?rand(2.7,3.8):rand(1,2);p.set([V.x*1200,V.y*1200,V.z*1200],i*3);a.set([rand(0,6.28),s,big?rand(.8,1.2):rand(.3,.9)],i*3);const h=Math.random();col.set(h<.6?[.86,.92,1]:h<.85?[1,.95,.85]:h<.95?[1,.8,.62]:[.66,.78,1],i*3);}
    for(const k in sg.attributes)sg.attributes[k].needsUpdate=true;
    const put=[];for(let i=0;i<G;i++){let t=0;do{if(i<8){const an=rand(0,6.28),e=rand(.5,1.35);V.set(Math.cos(an)*Math.sin(e)*1.25,Math.sin(an)*Math.sin(e),-Math.cos(e)).normalize();}else V.randomDirection();t++;}while((cover(V,f)>.2||put.some(o=>o.dot(V)>.93))&&t<400);put.push(V.clone()); // the first eight stand where the pilot can see them
      const s=(i<8?rand(55,95):rand(45,115)),r=rand(0,6.28),flat=rand(.35,1);X.set(0,1,0).cross(V).normalize();Y.copy(V).cross(X);const cs=Math.cos(r),sn=Math.sin(r),tx=X.clone().multiplyScalar(cs).addScaledVector(Y,sn).multiplyScalar(s),ty=Y.clone().multiplyScalar(cs).addScaledVector(X,-sn).multiplyScalar(s*flat);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([x,y],j)=>{gp.set([V.x*1200+tx.x*x+ty.x*y,V.y*1200+tx.y*x+ty.y*y,V.z*1200+tx.z*x+ty.z*y],i*12+j*3);gu.set([(i%3+(x+1)/2)/3,((i/3|0)%2+(y+1)/2)/2],i*8+j*2);gk[i*4+j]=i<8?rand(.34,.55):rand(.35,.7);});}
    for(const k in gg.attributes)gg.attributes[k].needsUpdate=true;}
  let cur=null,kind=0;
  function bake(){if(!cur)return;const u=deepMat.uniforms;u.a.value.set(cur.deep[0]);u.b.value.set(cur.deep[1]);u.e.value.set(cur.deep[2]);u.seed.value=cur.kind*3.7;const t=renderer.toneMapping;renderer.toneMapping=THREE.NoToneMapping;bakeCam.update(renderer,bakeScene);renderer.toneMapping=t;}
  // shooting star
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:{o:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 u;uniform float o;void main(){float k=pow(clamp(u.x,0.,1.),3.)*(1.-smoothstep(0.,.5,abs(u.y-.5)))*o;gl_FragColor=vec4(vec3(1.,1.1,1.4)*k,k);}`}));sh.renderOrder=-1;g.add(sh);let sT=9;const sv=new THREE.Vector2();
  // far rocks circling the broken world
  const orbit=new THREE.Group(),far=[];orbit.position.set(0,0,-1000);orbit.rotation.set(.35,0,.3);g.add(orbit);const fm=new THREE.MeshStandardMaterial({color:0x8d6a58,roughness:1,fog:false,emissive:0x2a1008});
  for(let i=0;i<46;i++){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(4,15),1),fm);const q=m.geometry.attributes.position;for(let j=0;j<q.count;j++){const k=1+.22*Math.sin(q.getX(j)*1.3+i)*Math.cos(q.getY(j)*1.1);q.setXYZ(j,q.getX(j)*k,q.getY(j)*k*.85,q.getZ(j)*k);}m.geometry.computeVertexNormals();far.push({m,a:rand(0,6.28),r:rand(430,760),y:rand(-35,35),s:rand(.012,.03)});orbit.add(m);}
  return{bake, // call again when the graphics context comes back
    // near: 0..1, how far along the flight is; the main body comes up to 1.3 times closer. air: 0..1, haze of an atmosphere
    turn(a,b){dome.rotation.set(b,a,0);g.rotation.set(b,a,0);skyMat.uniforms.yaw.value.set(Math.cos(a),-Math.sin(a));}, // the ship changes its heading: the sky moves the other way
    fly(near,air=0,haze){const u=skyMat.uniforms;u.zoom.value=1+.3*near;u.air.value=air;if(haze!=null)u.haze.value.set(haze);stars.visible=gal.visible=sh.visible=air<.35;orbit.visible=kind===4&&air<.1;},show(v){g.visible=dome.visible=v;},
    setMap(id,map,tex){const f=FEAT[id]||{c:[map.skyU,map.skyV],foc:[map.skyU,map.skyV],r:.15,kind:2.6,rep:2.05,deep:[0x04050d,0x18204a,0x301c40]},u=skyMat.uniforms;kind=f.kind;tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;tex.repeat.set(1,1);tex.offset.set(0,0);u.map.value=tex;u.foc.value.set(...f.foc);u.zoom.value=1;u.c.value.set(...f.c);u.kind.value=f.kind;u.rep.value=f.rep;u.R.value=f.r;u.wisp.value.set(f.deep[1]);orbit.visible=kind===4;if(cur!==f){cur=f;scatter(f);}bake();},
    update(dt,T,cam,pr){const u=skyMat.uniforms;u.time.value=T;u.cam.value.set(cam.x,cam.y);su.pr.value=pr;g.position.copy(cam);dome.position.copy(cam);
      if(kind===4)for(const o of far){o.a+=o.s*dt;o.m.position.set(Math.cos(o.a)*o.r,o.y,Math.sin(o.a)*o.r*.55);o.m.rotation.x+=o.s*dt*6;o.m.rotation.y+=o.s*dt*4;}
      sT-=dt;if(sT<0){sT=rand(14,28);const a=rand(-.6,.6)+(Math.random()<.5?Math.PI:0);sh.userData.t=0;sv.set(Math.cos(a),Math.sin(a)-.35).normalize();sh.position.set(rand(-600,600),rand(120,480),-1000);sh.rotation.z=Math.atan2(sv.y,sv.x);sh.scale.set(170,5,1);}
      if(sh.userData.t!=null){const t=sh.userData.t+=dt/.9;sh.position.x+=sv.x*520*dt;sh.position.y+=sv.y*520*dt;sh.material.uniforms.o.value=t<1?Math.sin(t*Math.PI)*.9:0;}}};}
