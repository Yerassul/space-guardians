// Models made in Blender. A model is a list of pieces, one for each part and material, and a picture with its baked shade:
// soft shadows in the corners and bright worn edges. The picture is grey, so any paint can go under it.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import scout from './models/scout.js';
import interceptor from './models/interceptor.js';
import hauler from './models/hauler.js';
import breaker from './models/breaker.js';
import voyager from './models/voyager.js';
import sentinel from './models/sentinel.js';
import helios from './models/helios.js';
import crab from './models/crab.js';
import xeno from './models/xeno.js';
import citadel from './models/citadel.js';
import fort from './models/fort.js';
import guns from './models/guns.js';
import aqua from './models/aqua.js';
import dune from './models/dune.js';
import glacia from './models/glacia.js';
import amber from './models/amber.js';
import magma from './models/magma.js';
import pelagia from './models/pelagia.js';
import verdia from './models/verdia.js';
import neonix from './models/neonix.js';
import crystara from './models/crystara.js';
const FILES={scout:[scout,'assets/models/scout.jpg'],interceptor:[interceptor,'assets/models/interceptor.jpg'],hauler:[hauler,'assets/models/hauler.jpg'],breaker:[breaker,'assets/models/breaker.jpg'],voyager:[voyager,'assets/models/voyager.jpg'],
  sentinel:[sentinel,'assets/models/sentinel.jpg'],helios:[helios,'assets/models/helios.jpg'],crab:[crab,'assets/models/crab.jpg'],xeno:[xeno,'assets/models/xeno.jpg'],
  citadel:[citadel,'assets/models/citadel.jpg'],fort:[fort,'assets/models/fort.jpg'],guns:[guns,'assets/models/guns.jpg'],
  aqua:[aqua,'assets/models/aqua.jpg'],dune:[dune,'assets/models/dune.jpg'],glacia:[glacia,'assets/models/glacia.jpg'],crystara:[crystara,'assets/models/crystara.jpg'],neonix:[neonix,'assets/models/neonix.jpg'],verdia:[verdia,'assets/models/verdia.jpg'],pelagia:[pelagia,'assets/models/pelagia.jpg'],magma:[magma,'assets/models/magma.jpg'],amber:[amber,'assets/models/amber.jpg']};
const SHIP={scout:1,interceptor:1,hauler:1,breaker:1,voyager:1,sentinel:1,helios:1,crab:1,xeno:1};
const loader=new THREE.TextureLoader(),shades={},waits=[],cache={};
for(const k in FILES)waits.push(new Promise(ok=>{shades[k]=loader.load(FILES[k][1],ok,undefined,ok);const t=shades[k];t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.flipY=true;}));
export const modelsReady=Promise.all(waits),shadeOf=k=>shades[k],shadeTextures=Object.keys(FILES).filter(k=>k in SHIP).map(k=>shades[k]);
export const hasModel=k=>!!FILES[k];
function geometry(pos,nor,uv,idx,left){const n=pos.length/3,g=new THREE.BufferGeometry();if(left){pos=pos.slice();nor=nor.slice();idx=idx.slice();for(let i=0;i<n;i++){pos[i*3]*=-1;nor[i*3]*=-1;}for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t;}}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(idx,1));return g;}
// [{part, mat, line, side: 1 right, -1 left, 0 middle or all round, geo}]
export function pieces(name){if(cache[name])return cache[name];const {scale,groups,geo:packed}=FILES[name][0],s=atob(packed),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);
  const D=new DataView(b.buffer),out=[];let o=0;
  for(const [part,mat,twin,line,n,m]of groups){const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),idx=new Uint16Array(m);
    for(let i=0;i<n*3;i++,o+=2)pos[i]=D.getInt16(o,true)/32767*scale;for(let i=0;i<n*3;i++,o++)nor[i]=D.getInt8(o)/127;for(let i=0;i<n*2;i++,o+=2)uv[i]=D.getUint16(o,true)/65535;for(let i=0;i<m;i++,o+=2)idx[i]=D.getUint16(o,true);
    const geo=geometry(pos,nor,uv,idx),add=(geo,side)=>out.push({part,mat,line:!!line,side,geo});
    if(twin===4)add(mergeGeometries([0,1,2,3].map(i=>geo.clone().rotateY(i*Math.PI/2))),0); // one quarter of something round
    else{add(geo,twin?1:0);if(twin)add(geometry(pos,nor,uv,idx,true),-1);}}
  return cache[name]=out;}
