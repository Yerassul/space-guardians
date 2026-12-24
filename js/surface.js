// What surfaces are made of: fine texture, bumps, worn paint, rim light and shadows, added to the ordinary materials.
// Everything shares two small pictures that are computed at start, so nothing extra is downloaded.
import * as THREE from 'three';
const N=512;let seed=4177;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
// noise that repeats without a seam: f cells across the picture
function layer(f){const L=Float32Array.from({length:f*f},rnd),o=new Float32Array(N*N),s=f/N;for(let y=0;y<N;y++){const Y=y*s,j=Y|0,v=Y-j,q=v*v*(3-2*v),a=j*f,b=((j+1)%f)*f;for(let x=0;x<N;x++){const X=x*s,i=X|0,u=X-i,p=u*u*(3-2*u),k=(i+1)%f;o[y*N+x]=(L[a+i]*(1-p)+L[a+k]*p)*(1-q)+(L[b+i]*(1-p)+L[b+k]*p)*q;}}return o;}
function fbm(f,n,g=.5){const o=new Float32Array(N*N);let w=1,t=0;for(let i=0;i<n;i++){const l=layer(f<<i);for(let k=0;k<o.length;k++)o[k]+=l[k]*w;t+=w;w*=g;}for(let k=0;k<o.length;k++)o[k]/=t;return o;}
// r: light and dark, g and b: which way the surface leans, a: a fourth value
function pack(tone,height,extra,k){const d=new Uint8Array(N*N*4),c=v=>Math.max(0,Math.min(255,Math.round(v*255)));for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,l=height[y*N+(x+N-1)%N],r=height[y*N+(x+1)%N],b=height[((y+N-1)%N)*N+x],t=height[((y+1)%N)*N+x];d.set([c(tone[i]),c(.5+(l-r)*k),c(.5+(b-t)*k),c(extra[i])],i*4);}
  const T=new THREE.DataTexture(d,N,N);T.wrapS=T.wrapT=THREE.RepeatWrapping;T.magFilter=THREE.LinearFilter;T.minFilter=THREE.LinearMipmapLinearFilter;T.generateMipmaps=true;T.needsUpdate=true;return T;}
// grain: stone, sand and dust; its fourth value is a field of clouds
function grainTex(){const a=fbm(8,6,.62),b=fbm(6,5,.55),tone=new Float32Array(N*N),h=new Float32Array(N*N),cl=fbm(4,6,.55);for(let i=0;i<h.length;i++){const r=1-Math.abs(b[i]*2-1);h[i]=a[i]*.75+r*r*.35;tone[i]=.5+(a[i]-.5)*1.5+(r-.75)*.25;cl[i]=.5+(cl[i]-.5)*1.7;}return pack(tone,h,cl,4.5);}
// plates: hull sheets of different sizes with seams and rivets; the fourth value is how worn the paint is
function plateTex(){const tone=new Float32Array(N*N).fill(.5),h=new Float32Array(N*N).fill(1),wear=fbm(10,5,.6);
  const box=(x0,y0,x1,y1)=>{const w=x1-x0,H=y1-y0;if((w>150||H>150||rnd()<.45)&&Math.max(w,H)>70){const f=.32+rnd()*.36;if(w>H){const m=Math.round(x0+w*f);box(x0,y0,m,y1);box(m,y0,x1,y1);}else{const m=Math.round(y0+H*f);box(x0,y0,x1,m);box(x0,m,x1,y1);}return;}
    const t=.5+(rnd()-.5)*.13;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const d=Math.min(x-x0,x1-1-x,y-y0,y1-1-y),i=y*N+x;tone[i]=d<1?.2:d<3?t+.07:t;h[i]=d<1?.1:d<2?.7:1;}
    if(w>44&&H>44)for(const [X,Y]of[[x0+8,y0+8],[x1-9,y0+8],[x0+8,y1-9],[x1-9,y1-9]])for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){const r=Math.hypot(x,y);if(r<2.4){const i=(Y+y)*N+X+x;tone[i]=r<1.5?t+.05:t-.16;h[i]=r<1.5?1.25:.75;}}
    if(rnd()<.12&&w>50&&H>50){const v=rnd()<.5,cx=(x0+x1)>>1,cy=(y0+y1)>>1;for(let k=-2;k<=2;k++)for(let a=-14;a<=14;a++)for(let q=0;q<3;q++){const x=v?cx+a:cx+k*7+q,y=v?cy+k*7+q:cy+a,i=y*N+x;tone[i]=q<2?.2:.58;h[i]=q<2?.3:1.1;}}}; // vents
  box(0,0,N,N);return pack(tone,h,wear,.5);}
const grain=grainTex(),plate=plateTex();
// shared by all materials: colour and strength of the light that catches the edges
export const SURF={grain:{value:grain},plate:{value:plate},rimC:{value:new THREE.Color(0x9fc4ff)},drift:{value:new THREE.Vector2()}};
export const surfTextures=[grain,plate];
const PARS=`uniform sampler2D grain;uniform vec3 rimC;uniform mat3 normalMatrix;varying vec3 oP,oN;
vec3 blend3(float k){vec3 w=pow(abs(oN)+.001,vec3(k));return w/(w.x+w.y+w.z);}
// one sample instead of three: only the side the surface faces most. For hard-edged patterns and big areas.
vec4 one(sampler2D t,float k,vec3 o,out vec3 b){vec3 q=oP*k+o,X=dFdx(oP)*k,Y=dFdy(oP)*k,a=abs(oN);vec4 c;
  if(a.y>a.x&&a.y>a.z){c=textureGrad(t,q.xz,X.xz,Y.xz);b=vec3(c.g-.5,0.,c.b-.5);}else if(a.x>a.z){c=textureGrad(t,q.zy,X.zy,Y.zy);b=vec3(0.,c.b-.5,c.g-.5);}else{c=textureGrad(t,q.xy,X.xy,Y.xy);b=vec3(c.g-.5,c.b-.5,0.);}return c;}
vec4 tri(sampler2D t,vec3 q,vec3 w){return texture2D(t,q.zy)*w.x+texture2D(t,q.xz)*w.y+texture2D(t,q.xy)*w.z;}
// the same, and also how the bumps turn the surface
vec4 triN(sampler2D t,vec3 q,vec3 w,out vec3 b){vec4 x=texture2D(t,q.zy),y=texture2D(t,q.xz),z=texture2D(t,q.xy);vec2 X=(x.gb-.5)*w.x,Y=(y.gb-.5)*w.y,Z=(z.gb-.5)*w.z;b=vec3(Y.x+Z.x,X.y+Z.y,X.x+Y.y);return x*w.x+y*w.y+z*w.z;}
`;
// code: {head, color, normal, glow} pieces of GLSL put after the matching step of the standard shader
function patch(m,id,uniforms,{head='',vert='oP=position;oN=normal;',color='',normal='',rough='',glow=''}){
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{grain:SURF.grain,plate:SURF.plate,rimC:SURF.rimC,drift:SURF.drift},uniforms);
    s.vertexShader='varying vec3 oP,oN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vert);
    const f=(at,c)=>{if(c)s.fragmentShader=s.fragmentShader.replace(`#include <${at}>`,`#include <${at}>\n${c}`);};
    s.fragmentShader=PARS+head+'\n'+s.fragmentShader;f('color_fragment',color);f('normal_fragment_maps',normal);f('roughnessmap_fragment',rough);f('emissivemap_fragment',glow);};
  m.customProgramCacheKey=()=>'surf-'+id;m.userData.surf=id;return m;}
const RIM=k=>`{float e=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);e*=e;totalEmissiveRadiance+=rimC*e*e*${k};}`;
// asteroids: stone grain that keeps its size on small and big rocks
export const stone=(m,{bump=1.1,tone=.9,rim=.3,id='stone'}={})=>patch(m,id,{},{vert:'float sz=length(modelMatrix[0].xyz);oP=position*(.42+sz*.085);oN=normal;',
  color:`vec3 bw=blend3(4.),bn;vec4 gr=triN(grain,oP,bw,bn);diffuseColor.rgb*=1.+(gr.r-.5)*${tone.toFixed(2)};`,normal:`normal=normalize(normal+normalMatrix*bn*${bump.toFixed(2)});`,glow:RIM(rim.toFixed(2))});
// ship hulls: sheets, rivets, worn paint and an edge of light. k: 1 painted hull, 0 smooth (glass)
export function hullSkin(m,k=1,organic=false,edge='.3'){if(!k)return patch(m,'glass',{},{glow:RIM('.55')});
  if(organic)return patch(m,'skin',{},{color:`vec3 bw=blend3(4.),bn;vec4 gr=triN(grain,oP*.55,bw,bn);diffuseColor.rgb*=1.+(gr.r-.5)*.75;`,rough:'roughnessFactor=clamp(roughnessFactor+(gr.r-.5)*.5,.05,1.);',normal:'normal=normalize(normal+normalMatrix*bn*.85);',glow:RIM('.42')});
  return patch(m,'hull'+edge,{},{head:'uniform sampler2D plate;',color:`vec3 bn,b0;vec4 pl=one(plate,.42,vec3(.13,.21,.07),bn);float gr=one(grain,.5,vec3(0.),b0).r,worn=smoothstep(.6,.72,pl.a+(gr-.5)*.35);
    diffuseColor.rgb*=1.+(pl.r-.5)*1.05+(gr-.5)*.22;diffuseColor.rgb*=1.-worn*.2;diffuseColor.rgb=max(mix(vec3(dot(diffuseColor.rgb,vec3(.33))),diffuseColor.rgb,1.18),0.);`,
    rough:'roughnessFactor=clamp(roughnessFactor+(gr-.5)*.55+worn*.22,.05,1.);',normal:'normal=normalize(normal+normalMatrix*bn*.8);',glow:RIM(edge)});}
// stations, wrecks and other things made of metal that drift past
export const metalwork=m=>patch(m,'works',{},{head:'uniform sampler2D plate;',color:`vec3 bn;vec4 pl=one(plate,.3,vec3(0.),bn);diffuseColor.rgb*=1.+(pl.r-.5)*1.7;diffuseColor.rgb*=1.-smoothstep(.5,.75,pl.a)*.3;`,normal:'normal=normalize(normal+normalMatrix*bn*1.1);',glow:RIM('.32')});
// buildings, hills and rocks on a planet; they darken towards the ground
export const place=m=>patch(m,'place',{},{color:`vec4 gr=texture2D(grain,vec2(oP.x+oP.z*.7,oP.y+(oP.x-oP.z)*.35)*.11);vec3 bn=gr.gbg-.5;diffuseColor.rgb*=(1.02+(gr.r-.5)*.4)*mix(.66,1.,smoothstep(-.5,5.,oP.y));`,normal:'normal=normalize(normal+normalMatrix*bn*.4);'});
// the land itself: grain at two sizes, cloud shadows that slide over it, and a dark foot around the pad
export const soil=m=>patch(m,'soil',{},{head:'uniform vec2 drift;',vert:'oP=(modelMatrix*vec4(position,1.)).xyz;oN=normal;',
  color:`vec4 g1=texture2D(grain,oP.xz*.028),g2=texture2D(grain,oP.xz*.19);float far=1./(1.+length(vViewPosition)*.012),cs=smoothstep(.5,.66,texture2D(grain,oP.xz*.0016+drift).a);diffuseColor.rgb=max(mix(vec3(dot(diffuseColor.rgb,vec3(.33))),diffuseColor.rgb,1.2),0.);diffuseColor.rgb*=(1.1+(g1.r-.5)*.7+(g2.r-.5)*.7*far)*(1.-cs*.28)*mix(.55,1.,smoothstep(9.,17.,length(oP.xz)));`,
  normal:'{vec2 b=(g1.gb-.5)*1.1+(g2.gb-.5)*1.3*far;normal=normalize(normal+(viewMatrix*vec4(b.x,0.,b.y,0.)).xyz);}'});
// Soft shadow edge for the price of 4 samples (Medium) or 9 (High) instead of 17.
{const k='shadowmap_pars_fragment',a='#if defined( SHADOWMAP_TYPE_PCF )',b='#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',s=THREE.ShaderChunk[k],i=s.indexOf(a),j=s.indexOf(b);
  if(i>0&&j>i)THREE.ShaderChunk[k]=s.slice(0,i)+a+`
    {vec2 px=1./shadowMapSize,q=shadowCoord.xy*shadowMapSize-.5,f=fract(q),c=(floor(q)+.5)*px;if(shadowRadius<1.5){float z=shadowCoord.z;shadow=mix(mix(texture2DCompare(shadowMap,c,z),texture2DCompare(shadowMap,c+vec2(px.x,0.),z),f.x),mix(texture2DCompare(shadowMap,c+vec2(0.,px.y),z),texture2DCompare(shadowMap,c+px,z),f.x),f.y);}else{vec3 wx=vec3(1.-f.x,1.,f.x),wy=vec3(1.-f.y,1.,f.y);shadow=0.;
    for(int y=0;y<3;y++)for(int x=0;x<3;x++)shadow+=wx[x]*wy[y]*texture2DCompare(shadowMap,c+vec2(float(x)-.5,float(y)-.5)*px,shadowCoord.z);shadow*=.25;}}
`+s.slice(j);}
