// Destination planets. Each wears a painted surface map from assets/ (2:1, seamless left to right).
import * as THREE from 'three';
const MAPS={glacia:['assets/planet_glacia.jpg',0xbfe6ff,-1.2],dune:['assets/planet_dune.jpg',0xffc48a,-2.7],aqua:['assets/planet_aqua.jpg',0x8fe0ff,-1.4],amber:['assets/planet_amber.jpg',0xffe09a,0],magma:['assets/planet_magma.jpg',0xff7a3a,-1.2],pelagia:['assets/planet_pelagia.jpg',0x9fe8ff,-2.2],verdia:['assets/planet_verdia.jpg',0x9fe0a8,-1.6],neonix:['assets/planet_neonix.jpg',0x8f9cff,-.8],crystara:['assets/planet_crystara.jpg',0xe0a8ff,-1.4]};
const VERT=`varying vec3 p,n,v;varying vec2 t;void main(){p=position;t=uv;vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=-w.xyz;gl_Position=projectionMatrix*w;}`;
// shared light: soft day side, dim night side, glowing rim of air
const HEAD=`varying vec3 p,n,v;varying vec2 t;uniform vec3 rim,sun;
vec4 lit(vec3 c){vec3 N=normalize(n),V=normalize(v);float l=clamp(dot(N,sun),0.,1.),r=pow(clamp(1.-dot(N,V),0.,1.),2.6);return vec4(c*(.16+l*1.05)+rim*r*(.35+l)*1.1,1.);}`;
export function makePlanet(scene){
  const sun={value:new THREE.Vector3(.5,.5,.7).normalize()},mat=(u,f)=>new THREE.ShaderMaterial({uniforms:{sun,...u},vertexShader:VERT,fragmentShader:HEAD+f});
  const painted=mat({map:{value:null},air:{value:0},time:{value:0},night:{value:0},haze:{value:new THREE.Color()},rim:{value:new THREE.Color()}},`uniform sampler2D map;uniform float air,time,night;uniform vec3 haze;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 k=texture2D(map,t).rgb,c=k*mix(vec3(dot(k,vec3(.33))),k,1.3)*.95;vec4 o=lit(c);o.rgb+=k*k*night;
      // close by: a layer of cloud slides over the land, then the air swallows the colours, first at the horizon
      vec2 q=t*vec2(46.,23.)+vec2(time*.25,0.);float cl=ns(q)*.55+ns(q*2.3)*.3+ns(q*5.1)*.15;cl=clamp((cl-.5)*4.,0.,1.);
      o.rgb=mix(o.rgb,mix(haze,vec3(1.),.45),cl*clamp(air*1.6,0.,.75));
      float e=pow(clamp(1.-dot(normalize(n),normalize(v)),0.,1.),1.5);o.rgb=mix(o.rgb,haze,clamp(air*air*1.05+e*air*1.6,0.,1.));gl_FragColor=o;}`);
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),painted),loader=new THREE.TextureLoader(),tex={};
  const V=new THREE.Vector3();let face=0; // which side is turned to the player on arrival
  m.rotation.z=.25;m.visible=false;scene.add(m);
  const api={mesh:m,front:-1e9,
    // a picture is fetched only when a mission flies to that planet
    tex,load(k){return tex[k]?Promise.resolve():new Promise(r=>loader.load(MAPS[k][0],t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;tex[k]=t;r();},undefined,()=>r()));},
    show(k){face=MAPS[k][2];if(tex[k]){painted.uniforms.map.value=tex[k];painted.uniforms.rim.value.set(MAPS[k][1]);painted.uniforms.night.value={magma:.9,neonix:.8,crystara:.25}[k]||0;}m.visible=true;},hide(){m.visible=false;api.front=-1e9;},
    // left: world units to go
    // a: 0..1 while the ship dives into the air
    // first it fills the view ahead, then it turns into a horizon below the ship
    update(dt,T,left,x,y,a=0){if(!m.visible)return;const u=painted.uniforms,S=(p,q)=>{const t=Math.min(1,Math.max(0,(a-p)/(q-p)));return t*t*(3-2*t);};u.time.value=T;u.air.value=S(.3,1);m.rotation.y=face-left*.0005;m.rotation.x=S(.35,1)*.5+a*a*.12;const z=-200-Math.min(left,4400)*.8;api.front=a>0?-60:z+100;m.position.set(70+x*.4,34+y*.4,z);m.scale.setScalar(105);
      if(a>0){m.position.lerp(V.set(x*.8,y*.8-12,-172),S(0,.55));m.position.lerp(V.set(x,y-97,-76),S(.4,1));}},haze(c){painted.uniforms.haze.value.set(c);}};return api;}
