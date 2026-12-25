// Frame pipeline built for phones. Three things used to cost most of a frame: the moving sky (44%), bloom (32%), antialiasing (29%).
//  1. The sky is painted at reduced size into its own buffer: it is soft artwork, so nothing is lost.
//  2. The scene is drawn once into an antialiased buffer and resolved once.
//  3. Bloom is a short chain of shrinking buffers starting at a quarter of the size, added in the same final pass that does tone mapping.
import * as THREE from 'three';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk=(fs,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 vUv;'+fs,depthTest:false,depthWrite:false});
export class Pipe{
  constructor(renderer,scene,camera,skyScene){
    Object.assign(this,{renderer,scene,camera,skyScene});
    const o={type:THREE.HalfFloatType,depthBuffer:false};
    this.sky=new THREE.WebGLRenderTarget(4,4,o);this.main=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});
    this.down=Array.from({length:5},()=>new THREE.WebGLRenderTarget(4,4,o));this.up=Array.from({length:4},()=>new THREE.WebGLRenderTarget(4,4,o));
    const t=()=>({value:null}),px=()=>({value:new THREE.Vector2()});
    // Broken or endlessly bright pixels are kept out here: blurred, one of them would become a big black square.
    this.mBright=mk(`uniform sampler2D t;uniform vec2 px;float ok(float v){return v>=0.&&v<30.?v:(v>=30.?30.:0.);}
      vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;c=vec3(ok(c.r),ok(c.g),ok(c.b));float l=dot(c,vec3(.3,.59,.11));return c*smoothstep(.78,.98,l)/(1.+l*.12);}
      void main(){gl_FragColor=vec4((s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25,1.);}`,{t:t(),px:px()});
    this.mDown=mk(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vUv).rgb*4.;c+=texture2D(t,vUv+px*vec2(1.,1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,-1.)).rgb;gl_FragColor=vec4(c/8.,1.);}`,{t:t(),px:px()});
    this.mUp=mk(`uniform sampler2D t,b;uniform vec2 px;vec3 s(float x,float y){return texture2D(t,vUv+px*vec2(x,y)).rgb;}
      void main(){vec3 c=s(-2.,0.)+s(2.,0.)+s(0.,2.)+s(0.,-2.)+2.*(s(-1.,1.)+s(1.,1.)+s(1.,-1.)+s(-1.,-1.));gl_FragColor=vec4(texture2D(b,vUv).rgb+c/12.*.85,1.);}`,{t:t(),b:t(),px:px()});
    this.mOut=mk(`uniform sampler2D t,b;uniform float k;void main(){vec3 c=texture2D(t,vUv).rgb;c=vec3(c.r>=0.?c.r:0.,c.g>=0.?c.g:0.,c.b>=0.?c.b:0.);vec2 q=vUv-.5;gl_FragColor=vec4((min(c,60.)+texture2D(b,vUv).rgb*k)*(1.-dot(q,q)*.42),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,{t:t(),b:t(),k:{value:.3}});
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.mOut);this.quad.frustumCulled=false;this.qs=new THREE.Scene();this.qs.add(this.quad);this.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    scene.background=this.sky.texture;this.bloom(1);}
  bloom(v){this.glow=v>0;this.mOut.uniforms.k.value=.3*v;}
  setSize(w,h,{aa,sky}){
    w=Math.max(8,Math.round(w));h=Math.max(8,Math.round(h));this.sky.setSize(Math.ceil(w*sky),Math.ceil(h*sky));
    if(this.main.samples!==aa){this.main.samples=aa;this.main.dispose();}this.main.setSize(w,h);
    let x=w>>2,y=h>>2;this.down.forEach((d,i)=>{d.setSize(Math.max(2,x),Math.max(2,y));if(i<4)this.up[i].setSize(Math.max(2,x),Math.max(2,y));x>>=1;y>>=1;});}
  pass(mat,to,src,b){const u=mat.uniforms;u.t.value=src.texture;if(u.px)u.px.value.set(1/src.width,1/src.height);if(b)u.b.value=b.texture;this.quad.material=mat;this.renderer.setRenderTarget(to);this.renderer.render(this.qs,this.qc);}
  // covered: something else fills the whole view (the sky of a planet), so space behind it is not drawn
  render(){const r=this.renderer,c=this.covered;this.scene.background=c?null:this.sky.texture;
    if(!c){r.setRenderTarget(this.sky);r.render(this.skyScene,this.camera);}
    r.setRenderTarget(this.main);r.render(this.scene,this.camera);
    if(!this.glow){this.pass(this.mOut,null,this.main,this.main);return;}
    this.pass(this.mBright,this.down[0],this.main);for(let i=1;i<5;i++)this.pass(this.mDown,this.down[i],this.down[i-1]);
    let s=this.down[4];for(let i=3;i>=0;i--){this.pass(this.mUp,this.up[i],s,this.down[i]);s=this.up[i];}
    this.pass(this.mOut,null,this.main,s);}
}
