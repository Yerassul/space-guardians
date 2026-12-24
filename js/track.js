// The race track: a line through space that bends and climbs, the same every time for the same map (and for everyone in an online race).
// The game itself runs on a straight road: x and y are measured from the middle of the track, z is the distance ahead. `bend` gives the
// sideways shift at which something that far ahead has to be drawn, so that the road is seen to turn. Near the ship the shift is zero.
import * as THREE from 'three';
export const LENGTH=6000,LANE=17; // LANE: half the width of the clean road
const STEP=10,N=Math.ceil((LENGTH+900)/STEP),SEG=70,clamp=THREE.MathUtils.clamp;
export function seeded(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
// what the drawing code asks for: how far to the side (x) and up (y) something at depth z is shown
export const bend={on:false,p:0,x:z=>0,y:z=>0};
export function makeTrack(scene,glow){
  const kx=new Float32Array(N+1),hx=new Float32Array(N+1),cx=new Float32Array(N+1),ky=new Float32Array(N+1),hy=new Float32Array(N+1),cy=new Float32Array(N+1);
  const get=(a,p)=>{const q=clamp(p/STEP,0,N-.001),i=q|0;return a[i]+(a[i+1]-a[i])*(q-i);};
  const root=new THREE.Group();root.visible=false;scene.add(root);
  // two lines of light along the edges of the road
  const mkEdge=c=>{const g=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(SEG*6),3),d=new THREE.BufferAttribute(new Float32Array(SEG*2),1);pos.setUsage(THREE.DynamicDrawUsage);d.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',pos);g.setAttribute('d',d);const ix=[];for(let i=0;i<SEG-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3);}g.setIndex(ix);
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)}},vertexShader:'attribute float d;varying float p,f;void main(){p=d;vec4 m=modelViewMatrix*vec4(position,1.);f=clamp(1.+m.z/560.,0.,1.);gl_Position=projectionMatrix*m;}',
      fragmentShader:'varying float p,f;uniform vec3 c;void main(){float k=.35+.65*step(.45,fract(p/24.));gl_FragColor=vec4(c*k*f*f,1.);}'}));m.frustumCulled=false;root.add(m);return{pos,d};};
  const edges=[mkEdge(0x35c8ff),mkEdge(0xffa23a)];
  const inst=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n);o.frustumCulled=false;o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(o);return o;},glowM=(r,g,b)=>new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b)});
  // arrows on the outside of a bend, rings through a shortcut, item boxes, mines
  const arrow=new THREE.Shape([[-1.6,-2],[.2,-2],[1.8,0],[.2,2],[-1.6,2],[0,0]].map(([x,y])=>new THREE.Vector2(x,y)));
  const arrows=inst(new THREE.ShapeGeometry(arrow),new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,1.2,.3),side:THREE.DoubleSide}),40);
  const rings=inst(new THREE.TorusGeometry(5.2,.22,8,36),glowM(.4,2.2,1),14);
  const boxG=new THREE.OctahedronGeometry(1.7,0),boxes=inst(boxG,new THREE.MeshStandardMaterial({color:0xffc93a,emissive:0xffa61e,emissiveIntensity:.62,roughness:.25,metalness:.2,flatShading:true}),18);
  const mineG=new THREE.IcosahedronGeometry(1.15,1);{const p=mineG.attributes.position;for(let i=0;i<p.count;i++){const v=new THREE.Vector3().fromBufferAttribute(p,i),spike=Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>1.13?1.55:1;p.setXYZ(i,v.x*spike,v.y*spike,v.z*spike);}mineG.computeVertexNormals();}
  const mineM=inst(mineG,new THREE.MeshStandardMaterial({color:0x35303c,emissive:0xff2a1a,emissiveIntensity:.55,roughness:.5,metalness:.5,flatShading:true}),16);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1);
  const api={root,mines:[],items:[],cuts:[],signs:[],
    // key: name of the map. The bends lean left and right in turn, so the road never runs in a circle
    build(key){const r=seeded('track-'+key),R=(a,b)=>a+r()*(b-a);kx.fill(0);ky.fill(0);api.signs=[];api.cuts=[];api.items=[];api.mines=[];
      let p=420,side=r()<.5?-1:1;const turns=[];while(p<LENGTH-500){const len=R(420,720),k=R(.00055,.00095)*side;turns.push([p,len,k]);for(let i=Math.ceil(p/STEP);i<=(p+len)/STEP&&i<=N;i++){const u=(i*STEP-p)/len;kx[i]=k*Math.sin(u*Math.PI)**.7;}
        for(let s=p-60;s<p+len*.75;s+=58)api.signs.push({p:s,s:side});p+=len+R(60,300);side=-side;}
      for(let w=300;w<LENGTH-300;){const len=R(500,900),k=R(-.0004,.0004);for(let i=Math.ceil(w/STEP);i<=(w+len)/STEP&&i<=N;i++)ky[i]=k*Math.sin((i*STEP-w)/len*Math.PI);w+=len+R(0,200);}
      const sum=(k,h,c)=>{let a=0;for(let i=0;i<=N;i++)a+=k[i];a=0;h[0]=c[0]=0;for(let i=1;i<=N;i++){h[i]=h[i-1]+(k[i]+k[i-1])*.5*STEP;c[i]=c[i-1]+(h[i]+h[i-1])*.5*STEP;}};sum(kx,hx,cx);sum(ky,hy,cy);
      // a shortcut lies on the inside of a bend: narrow, fast, and with rocks in it
      const mid=turns.filter(t=>t[0]>900&&t[0]<LENGTH-1300);for(const t of [mid[(mid.length*.25)|0],mid[(mid.length*.8)|0]])if(t&&!api.cuts.some(c=>c.p===t[0]))api.cuts.push({p:t[0]+40,len:Math.min(520,t[1]),x:Math.sign(t[2])*23.5,y:R(-3,3),rocks:false});
      for(let s=650;s<LENGTH-250;s+=R(620,820))for(const x of[-9,0,9])api.items.push({p:s,x,y:R(-4,4),t:0});},
    heading:p=>[get(hx,p),get(hy,p)],curve:p=>get(kx,p),
    show(v){root.visible=bend.on=v;if(!v){bend.x=bend.y=()=>0;}},
    // place in a shortcut at p: the shortcut itself, or nothing
    cut:p=>api.cuts.find(c=>p>=c.p&&p<c.p+c.len),
    inCut(p,x,y){const c=api.cut(p);return!!c&&Math.hypot(x-c.x,y-c.y)<6;},
    mine(p,x,y,owner){const m={p,x,y,owner,age:0,a:Math.random()*6,id:owner+':'+(api.count=(api.count||0)+1)};api.mines.push(m);if(api.mines.length>16)api.mines.shift();return m;},
    drop(m){const i=api.mines.indexOf(m);if(i>=0)api.mines.splice(i,1);},
    update(dt,T,P){if(!root.visible)return;bend.p=P;const X0=get(cx,P),Y0=get(cy,P),HX=get(hx,P),HY=get(hy,P);
      bend.x=z=>z>-1?0:get(cx,P-z)-X0+HX*z;bend.y=z=>z>-1?0:get(cy,P-z)-Y0+HY*z;
      edges.forEach(({pos,d},j)=>{const s=j?1:-1,a=pos.array,w=d.array;for(let i=0;i<SEG;i++){const z=12-Math.pow(i/(SEG-1),1.5)*590,x=s*(LANE+1.5)+bend.x(z),y=-9.5+bend.y(z);a[i*6]=x-.28;a[i*6+3]=x+.28;a[i*6+1]=a[i*6+4]=y;a[i*6+2]=a[i*6+5]=z;w[i*2]=w[i*2+1]=P-z;}pos.needsUpdate=d.needsUpdate=true;});
      let n=0;const put=(o,x,y,z,s=one)=>{o.setMatrixAt(n++,m4.compose(v.set(x+bend.x(z),y+bend.y(z),z),q,s));},end=o=>{o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=true;n=0;};
      for(const g of api.signs){const z=P-g.p;if(z<-560||z>10||n>39)continue;q.setFromEuler(e.set(0,0,g.s>0?0:Math.PI));put(arrows,-g.s*(LANE+5),1.5,z);}end(arrows);
      q.identity();for(const c of api.cuts)for(let s=0;s<=c.len;s+=44){const z=P-c.p-s;if(z<-560||z>10||n>13)continue;put(rings,c.x,c.y,z);}end(rings);
      for(const b of api.items){if(b.t>0){b.t-=dt;continue;}const z=P-b.p;if(z<-560||z>8||n>17)continue;q.setFromEuler(e.set(T*.8,T*1.7,0));put(boxes,b.x,b.y,z);}end(boxes);
      for(const m of api.mines){m.age+=dt;const z=P-m.p;if(z<-560||z>12||n>15)continue;q.setFromEuler(e.set(T+m.a,T*1.3,0));v.setScalar(1);put(mineM,m.x,m.y+Math.sin(T*2+m.a)*.3,z);}end(mineM);
      for(let i=api.mines.length;i--;)if(P-api.mines[i].p>300&&api.mines[i].age>20)api.mines.splice(i,1);}};
  return api;}
