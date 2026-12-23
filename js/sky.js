// Living backdrop: the painted panorama is moved in the shader, so it never shows a loop point.
// Flow is the two-phase trick: the picture is sampled twice, half a cycle apart, each pushed along the flow and cross-faded.
import * as THREE from 'three';
export const SKYREP=2.5;
// c: centre of the main body in the picture (u, v up). kind: 1 black hole, 2 ringed planet, 3 red star, 4 broken world, 5 whirl, 6 fog with glowing wrecks, 7 nebula, 8 two suns, 9 lightning
const FEAT={abyss:{c:[.7363,.5215],kind:1},frozen:{c:[.6074,.6055],kind:2},crimson:{c:[.61,.594],kind:3},shattered:{c:[.503,.502],kind:4},wormhole:{c:[.5,.505],kind:5},graveyard:{c:[.5,.7],kind:6},emerald:{c:[.5,.5],kind:7},twinsuns:{c:[.5,.54],kind:8},storm:{c:[.5,.5],kind:9}};
const FLOW={abyss:1,frozen:1.25,crimson:1.5,shattered:.8,wormhole:.7,graveyard:1.6,emerald:1.5,twinsuns:1.1,storm:1.7};
function noiseTex(){const d=new Uint8Array(256*256*4);for(let i=0;i<d.length;i++)d[i]=Math.random()*256;const t=new THREE.DataTexture(d,256,256);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
export const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{map:{value:null},nz:{value:noiseTex()},time:{value:0},foc:{value:new THREE.Vector2()},zoom:{value:1},air:{value:0},haze:{value:new THREE.Color()},rep:{value:SKYREP},c:{value:new THREE.Vector2()},kind:{value:0},flow:{value:1},tint:{value:new THREE.Color(0xd8dcea)}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
varying vec2 vUv;uniform sampler2D map;uniform float time,rep,kind,flow,zoom,air;uniform vec2 foc,c;uniform vec3 tint,haze;
float S(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);} // like smoothstep, but also defined for a>b on every GPU
uniform sampler2D nz; // smooth random numbers from a small picture: one read instead of a page of arithmetic
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(nz,(i+f+.5)/256.).r;}
mat2 rot(float a){float s=sin(a),k=cos(a);return mat2(k,s,-s,k);} // rotates by a
// flow along an ellipse of the given tilt and flatness
vec2 ell(vec2 d,float tilt,float q){vec2 e=rot(-tilt)*d;return rot(tilt)*vec2(-e.y/q,e.x*q);}
void main(){
  vec2 raw=foc+(vUv-vec2(.75,.5))*rep/zoom;vec2 m=abs(mod(raw+1.,2.)-1.); // mirrored repeat
  vec2 d=(m-c)*vec2(2.,1.);float r=length(d);
  // slow drift of clouds and nebulae
  vec2 f=vec2(sin(m.y*7.+time*.05)+.6*sin(m.x*11.-time*.037),cos(m.x*9.-time*.043)+.5*sin(m.y*13.+time*.03))*.0045*flow;
  float calm=1.;
  if(kind<1.5){ // disk wings follow the tilted ellipse, the lensed halo goes round
    float wing=S(.42,.3,r)*S(.15,.22,r),halo=S(.26,.19,r)*S(.095,.115,r);
    vec2 e=rot(-.363)*d;wing*=S(.13,.06,abs(e.y));
    vec2 g=ell(d,.363,.3)*wing*.17+vec2(-d.y,d.x)*halo*(1.-wing)*.3;
    calm=S(.2,.5,r);f=f*calm+g*vec2(.5,1.);
  }else if(kind<2.5){ // planet bands turn, rings run round
    float ball=S(.078,.06,length(d*vec2(1.08,1.)));vec2 e=rot(-.46)*d;float el=length(vec2(e.x,e.y/.27));
    float ring=S(.165,.15,el)*S(.085,.1,el)*(1.-ball);
    calm=S(.1,.25,r);f=f*calm+(vec2(1.,-.22)*ball*.028*sqrt(max(0.,1.-r*r/.0062))+ell(d,.46,.27)*ring*.16)*vec2(.5,1.);
  }else if(kind<3.5){calm=S(.05,.2,r);f=f*calm;
  }else if(kind>4.5){
    if(kind<5.5){float a=S(1.1,.15,r);vec2 e=ell(d,-.3,.52);f+=e*(.05+.05*a)*vec2(.5,1.);calm=.4;} // the whole whirl turns, faster inside
    else if(kind>7.5&&kind<8.5){vec2 q=vec2(m.x<.5?.143:.857,.52),g=(m-q)*vec2(2.,1.);float R=length(g),b=S(.31,.24,R);f=mix(f*1.3,vec2(sin(g.y*26.+time*.5)+sin(g.x*21.-time*.4),cos(g.x*24.+time*.45)+sin(g.y*17.-time*.36))*.0045,b);f.x+=(1.-b)*S(.2,.05,abs(m.y-.55))*S(.25,.35,m.x)*S(.75,.65,m.x)*.012;calm=1.-b;}
  }else{ // chunks breathe outward, the debris belt runs along its orbit
    vec2 e=rot(-.3)*d;float el=length(vec2(e.x,e.y/.3)),belt=S(.3,.42,el)*S(1.05,.8,el)*S(.2,.32,r);
    calm=S(.35,.7,r);f=f*calm+ell(d,.3,.3)*belt*.022*vec2(.5,1.);
    m-=d*vec2(.5,1.)*S(.5,.05,r)*.03*sin(time*.35+r*5.);
  }
  float P=time*.11,p0=fract(P),p1=fract(P+.5),w=abs(p0*2.-1.);
  vec3 a=texture2D(map,m-f*(p0-.5)*2.).rgb,b=texture2D(map,m-f*(p1-.5)*2.).rgb;vec3 col=mix(a,b,w);
  float lum=dot(col,vec3(.3,.55,.15)),warm=S(.02,.25,col.r-col.b);
  // painted stars twinkle
  col*=1.+S(.25,.8,lum)*calm*(n(m*vec2(180.,90.)+time*.9)-.5)*.9;
  if(kind>4.5){
    if(kind<5.5){col*=1.+S(.5,.0,r)*.16*sin(time*.9-r*18.);col+=vec3(.25,.55,1.)*exp(-r*r*70.)*(.35+.25*sin(time*1.4));}
    else if(kind<6.5){float g=n(m*vec2(7.,4.)+time*.22);col+=vec3(1.,.42,.12)*S(.04,.2,col.r-col.b+.02)*g*.5;col*=1.+.1*(n(m*vec2(5.,3.)-vec2(time*.05,0.))-.5);}
    else if(kind<7.5){col*=1.+.22*(n(m*vec2(6.,3.5)+vec2(time*.07,-time*.04))-.45);}
    else if(kind<8.5){float g=n(m*vec2(52.,26.)+time*.7)*.6+n(m*vec2(110.,55.)-time*.9)*.4;col*=1.+S(.45,.9,lum)*(g-.45)*.7;}
    else{ // flashes: each part of the sky has its own clock
      float cell=floor(m.x*3.)+floor(m.y*2.)*3.,k=floor(time*.45+cell*.37),on=step(.55,h(vec2(cell+.5,k+.5))),q=fract(time*.45+cell*.37);
      float fl=on*(exp(-q*9.)+.7*exp(-abs(q-.16)*40.)),bolt=S(.55,.95,lum)*S(-.02,.12,col.b-col.r);
      vec2 w=(vec2(mod(cell,3.),floor(cell/3.))+.5)/vec2(3.,2.);float ar=exp(-dot((m-w)*vec2(2.2,2.),(m-w)*vec2(2.2,2.))*4.);
      col*=1.-bolt*.55+bolt*fl*2.2;col+=vec3(.42,.38,.8)*fl*ar*(.12+lum*.9);}
  }else if(kind<1.5){vec2 e=rot(-.363)*d;float ang=atan(e.y/.45,e.x),rr=length(vec2(e.x,e.y/.45));
    float st=n(vec2(cos(ang-time*.35)*4.+rr*46.,sin(ang-time*.35)*4.+rr*12.));col*=1.+warm*(st-.42)*1.1*S(.45,.2,r);
    col+=vec3(1.,.45,.16)*.05*exp(-r*7.)*S(.1,.16,r)*(.6+.4*sin(time*.6));
  }else if(kind>3.5){float g=n(d*14.-vec2(0.,time*.35))*.7+n(d*31.+time*.25)*.3;col*=1.+warm*S(.5,.1,r)*((g-.45)*1.5+.18*sin(time*.9));
    col+=vec3(1.,.4,.08)*.16*exp(-r*r*70.)*(.6+.4*sin(time*1.3));
  }else if(kind>2.5){float ang=atan(d.y,d.x);float ray=n(vec2(cos(ang)*5.+time*.12,sin(ang)*5.-time*.09)+r*3.);
    col+=vec3(1.,.28,.2)*(ray*.55*exp(-r*11.)+.12*exp(-r*r*160.)*(1.+.6*sin(time*.8)));}
  gl_FragColor=vec4(mix(max(col,0.)*tint,haze,clamp(air,0.,1.)),1.);
}`});
const rand=(a,b)=>a+Math.random()*(b-a);
export function makeSky(scene,skyScene){
  const g=new THREE.Group();scene.add(g);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1600,64,32),skyMat);dome.scale.x=-1;dome.frustumCulled=false;skyScene.add(dome);
  // twinkling stars that turn slowly
  const N=1400,p=new Float32Array(N*3),a=new Float32Array(N*2);for(let i=0;i<N;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(1200);p.set([v.x,v.y,v.z],i*3);a.set([rand(0,6.28),rand(1,3.2)],i*2);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(p,3));sg.setAttribute('a',new THREE.BufferAttribute(a,2));
  const su={time:skyMat.uniforms.time,pr:{value:1}};
  const stars=new THREE.Points(sg,new THREE.ShaderMaterial({uniforms:su,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec2 a;varying float v;uniform float time,pr;void main(){v=.35+.65*pow(.5+.5*sin(time*(.5+a.y*.6)+a.x),2.);gl_PointSize=a.y*pr*(.8+.4*v);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float v;void main(){float d=length(gl_PointCoord-.5);float k=(1.-smoothstep(.1,.5,d))*clamp(v,0.,1.)*.75;gl_FragColor=vec4(vec3(.85,.9,1.)*k,k);}`}));stars.renderOrder=-1;g.add(stars);
  // shooting star
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:{o:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 u;uniform float o;void main(){float k=pow(clamp(u.x,0.,1.),3.)*(1.-smoothstep(0.,.5,abs(u.y-.5)))*o;gl_FragColor=vec4(vec3(1.,1.1,1.4)*k,k);}`}));sh.renderOrder=-1;g.add(sh);let sT=4;const sv=new THREE.Vector2();
  // far rocks circling the broken world
  const orbit=new THREE.Group(),far=[];orbit.position.set(0,0,-1000);orbit.rotation.set(.35,0,.3);g.add(orbit);const fm=new THREE.MeshStandardMaterial({color:0x8d6a58,roughness:1,fog:false,emissive:0x2a1008});
  for(let i=0;i<46;i++){const m=new THREE.Mesh(new THREE.DodecahedronGeometry(rand(4,15),1),fm);const q=m.geometry.attributes.position;for(let j=0;j<q.count;j++){const k=1+.22*Math.sin(q.getX(j)*1.3+i)*Math.cos(q.getY(j)*1.1);q.setXYZ(j,q.getX(j)*k,q.getY(j)*k*.85,q.getZ(j)*k);}m.geometry.computeVertexNormals();far.push({m,a:rand(0,6.28),r:rand(430,760),y:rand(-35,35),s:rand(.012,.03)});orbit.add(m);}
  let kind=0;
  return{ // near: 0..1, how far along the flight is; the picture comes up to 1.3 times closer. air: 0..1, haze of an atmosphere
    fly(near,air=0,haze){const u=skyMat.uniforms;u.zoom.value=1+.3*near;u.air.value=air;if(haze!=null)u.haze.value.set(haze);stars.material.opacity=1;stars.visible=sh.visible=air<.35;orbit.visible=kind===4&&air<.1;},show(v){g.visible=dome.visible=v;},setMap(id,map,tex){const f=FEAT[id]||{c:[map.skyU,map.skyV],kind:3},u=skyMat.uniforms;kind=f.kind;tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;tex.repeat.set(1,1);tex.offset.set(0,0);u.map.value=tex;u.foc.value.set(map.skyU,map.skyV);u.zoom.value=1;u.c.value.set(...f.c);u.kind.value=f.kind;u.flow.value=FLOW[id]||1;orbit.visible=kind===4;},
    update(dt,T,cam,pr){skyMat.uniforms.time.value=T;su.pr.value=pr;g.position.copy(cam);dome.position.copy(cam);stars.rotation.set(T*.0016,T*.0022,T*.004);dome.rotation.set(Math.sin(T*.05)*.012,Math.sin(T*.037)*.02,Math.sin(T*.043)*.014);
      if(kind===4)for(const o of far){o.a+=o.s*dt;o.m.position.set(Math.cos(o.a)*o.r,o.y,Math.sin(o.a)*o.r*.55);o.m.rotation.x+=o.s*dt*6;o.m.rotation.y+=o.s*dt*4;}
      sT-=dt;if(sT<0){sT=rand(5,12);const a=rand(-.6,.6)+(Math.random()<.5?Math.PI:0);sh.userData.t=0;sv.set(Math.cos(a),Math.sin(a)-.35).normalize();sh.position.set(rand(-600,600),rand(120,480),-1000);sh.rotation.z=Math.atan2(sv.y,sv.x);sh.scale.set(170,5,1);}
      if(sh.userData.t!=null){const t=sh.userData.t+=dt/.9;sh.position.x+=sv.x*520*dt;sh.position.y+=sv.y*520*dt;sh.material.uniforms.o.value=t<1?Math.sin(t*Math.PI)*1.3:0;}}};}
