// Destination planets. Each wears a painted surface map from assets/ (2:1, seamless left to right).
import * as THREE from 'three';
import {SURF} from './surface.js';
const MAPS={glacia:['assets/planet_glacia.jpg',0xbfe6ff,-1.2],dune:['assets/planet_dune.jpg',0xffc48a,-2.7],aqua:['assets/planet_aqua.jpg',0x8fe0ff,-1.4],amber:['assets/planet_amber.jpg',0xffe09a,0],magma:['assets/planet_magma.jpg',0xff7a3a,-1.2],pelagia:['assets/planet_pelagia.jpg',0x9fe8ff,-2.2],verdia:['assets/planet_verdia.jpg',0x9fe0a8,-1.6],neonix:['assets/planet_neonix.jpg',0x8f9cff,-.8],crystara:['assets/planet_crystara.jpg',0xe0a8ff,-1.4]};
const VERT=`varying vec3 p,n,v,e,s;varying vec2 t;void main(){p=position;t=uv;vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);
  float k=max(length(position.xz),.02);e=normalMatrix*vec3(position.z/k,0.,-position.x/k);s=normalMatrix*cross(normal,vec3(position.z/k,0.,-position.x/k));v=-w.xyz;gl_Position=projectionMatrix*w;}`;
// relief: how much the painted land rises; cloud: how much of the sky is covered, and its colour; sea: shine of the water; city: lights on the night side
const LAND={glacia:{relief:2.2,cloud:.55,sea:.5,city:.5},dune:{relief:2.4,cloud:.22,tint:0xffe2bc,city:.7},aqua:{relief:2,cloud:.6,sea:1,city:1},amber:{relief:2.4,cloud:.3,tint:0xfff0c8,city:.7},magma:{relief:2.8,gain:2.6,cloud:.25,tint:0x4a3a3c,city:0},pelagia:{relief:1.4,gain:1.7,cloud:.6,sea:1,city:.8},verdia:{relief:2.2,cloud:.55,sea:.6,city:.35},neonix:{relief:1.2,cloud:.25,tint:0x7f86c8,city:0},crystara:{relief:2.4,cloud:.35,tint:0xf4d8ff,sea:.3,city:.4}};
export function makePlanet(scene){
  const sun={value:new THREE.Vector3(.74,.46,.5).normalize()},C=()=>({value:new THREE.Color()}),F=v=>({value:v});
  const painted=new THREE.ShaderMaterial({uniforms:{sun,grain:SURF.grain,map:F(null),air:F(0),time:F(0),night:F(0),relief:F(2),cloud:F(.5),sea:F(0),city:F(0),gain:F(1),haze:C(),rim:C(),tint:C()},vertexShader:VERT,fragmentShader:`varying vec3 p,n,v,e,s;varying vec2 t;
    uniform sampler2D map,grain;uniform float air,time,night,relief,cloud,sea,city,gain;uniform vec3 haze,rim,sun,tint;
    float H(vec2 q){return dot(texture2D(map,q).rgb,vec3(.3,.5,.2));}
    float cover(vec2 q){float a=texture2D(grain,q*vec2(3.,2.)+vec2(time*.0016,0.)).a,b=texture2D(grain,q*vec2(9.,5.)-vec2(time*.0011,.3)).a;return smoothstep(.74-cloud*.22,.96-cloud*.22,a*.6+b*.5);}
    void main(){vec3 k=texture2D(map,t).rgb,N0=normalize(n),V=normalize(v),E=normalize(e),S=normalize(s);
      // the painted land becomes relief: light parts stand higher than dark ones
      vec2 d=vec2(1./2048.,1./1024.)*1.5;float h=H(t);vec2 g=vec2(H(t+vec2(d.x,0.))-h,H(t+vec2(0.,d.y))-h),fine=texture2D(grain,t*vec2(22.,11.)).gb-.5;
      vec3 N=normalize(N0-(E*g.x+S*g.y)*relief+(E*fine.x+S*fine.y)*.55);
      float day=dot(N0,sun),l=clamp(dot(N,sun),0.,1.)*smoothstep(-.12,.12,day),dusk=smoothstep(-.25,.1,day)*smoothstep(.42,.08,day);
      vec3 c=k*mix(vec3(dot(k,vec3(.33))),k,1.3)*.95;c*=mix(gain,1.,smoothstep(.12,.45,h));c*=.88+.24*texture2D(grain,t*vec2(16.,8.)).r;
      // clouds throw their shadow a little away from the sun
      vec2 off=vec2(dot(sun,E),dot(sun,S))*.006;float cl=cover(t),sh=cover(t+off);
      vec3 light=vec3(1.18)*l*(1.-sh*.45)+vec3(.95,.38,.16)*dusk*.3+vec3(.15,.17,.23);vec3 o=c*light;
      float wet=sea*clamp((min(k.g,k.b)-k.r)*3.2,0.,1.);vec3 R=normalize(sun+V);float sp=clamp(dot(normalize(N0+(E*fine.x+S*fine.y)*.35),R),0.,1.);o+=vec3(1.,.95,.85)*wet*(pow(sp,70.)*1.6+pow(sp,14.)*.22)*(1.-sh)*smoothstep(0.,.2,day);
      o+=k*k*night;
      // towns: warm points in clusters where it is night
      float dark=smoothstep(.12,-.12,day);if(city>0.){float town=texture2D(grain,t*vec2(8.,4.)+.37).a,pt=texture2D(grain,t*vec2(40.,20.)).r;o+=vec3(1.9,1.15,.45)*city*dark*smoothstep(.56,.72,town)*smoothstep(.58,.8,pt)*(1.-wet)*(1.-cl);}
      o=mix(o,tint*(vec3(1.12)*clamp(day*1.15+.1,0.,1.)+vec3(.95,.4,.2)*dusk*.35+vec3(.05,.07,.12)),cl*.8);
      float r=1.-clamp(dot(N0,V),0.,1.),lit=smoothstep(-.3,.6,day);o=mix(o,rim*1.05,clamp(r*r*.75*lit,0.,1.));o+=rim*r*r*r*r*(.1+lit*.9);
      // close by: a layer of cloud slides over the land, then the air swallows the colours, first at the horizon
      vec2 q=t*vec2(12.,6.)+vec2(time*.03,0.);float w=texture2D(grain,q).a*.65+texture2D(grain,q*3.1).a*.35;w=clamp((w-.45)*4.,0.,1.);
      o=mix(o,mix(haze,vec3(1.),.45),w*clamp(air*1.6,0.,.75));
      o=mix(o,haze,clamp(air*air*1.05+pow(r,1.5)*air*1.6,0.,1.));gl_FragColor=vec4(o,1.);}`});
  // the air around it, seen from space
  const shell=new THREE.Mesh(new THREE.SphereGeometry(1.075,72,48),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{sun,rim:painted.uniforms.rim,o:F(1)},
    vertexShader:'varying vec3 n,v;void main(){vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-w.xyz;gl_Position=projectionMatrix*w;}',
    fragmentShader:'varying vec3 n,v;uniform vec3 sun,rim;uniform float o;void main(){vec3 N=normalize(n);float a=clamp(-dot(N,normalize(v))*2.7,0.,1.),l=smoothstep(-.55,.55,dot(N,sun));gl_FragColor=vec4(rim*a*a*a*(.1+l*.95)*o,1.);}'}));
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),painted),loader=new THREE.TextureLoader(),tex={};
  const V=new THREE.Vector3();let face=0; // which side is turned to the player on arrival
  m.rotation.z=.25;m.visible=false;m.add(shell);scene.add(m);
  const api={mesh:m,front:-1e9,
    // a picture is fetched only when a mission flies to that planet
    tex,load(k){return tex[k]?Promise.resolve():new Promise(r=>loader.load(MAPS[k][0],t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;tex[k]=t;r();},undefined,()=>r()));},
    show(k){face=MAPS[k][2];{const L=LAND[k],u=painted.uniforms;for(const q of['relief','cloud','sea','city'])u[q].value=L[q]||0;u.gain.value=L.gain||1;u.tint.value.set(L.tint||0xffffff);}if(tex[k]){painted.uniforms.map.value=tex[k];painted.uniforms.rim.value.set(MAPS[k][1]);painted.uniforms.night.value={magma:.9,neonix:.8,crystara:.25}[k]||0;}m.visible=true;},hide(){m.visible=false;api.front=-1e9;},
    // left: world units to go
    // a: 0..1 while the ship dives into the air
    // first it fills the view ahead, then it turns into a horizon below the ship
    update(dt,T,left,x,y,a=0){if(!m.visible)return;const u=painted.uniforms,S=(p,q)=>{const t=Math.min(1,Math.max(0,(a-p)/(q-p)));return t*t*(3-2*t);};u.time.value=T;u.air.value=S(.3,1);shell.material.uniforms.o.value=1-S(.1,.5);shell.visible=a<.5;m.rotation.y=face-left*.0005;m.rotation.x=S(.35,1)*.5+a*a*.12;const z=-200-Math.min(left,4400)*.8;api.front=a>0?-60:z+100;m.position.set(70+x*.4,34+y*.4,z);m.scale.setScalar(105);
      if(a>0){m.position.lerp(V.set(x*.8,y*.8-12,-172),S(0,.55));m.position.lerp(V.set(x,y-97,-76),S(.4,1));}},haze(c){painted.uniforms.haze.value.set(c);}};return api;}
