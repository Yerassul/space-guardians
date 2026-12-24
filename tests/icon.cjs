// app icon: the scout over the Abyss sky, drawn by the game itself
const {open}=require('./shot.cjs');const fs=require('fs');(async()=>{const p=await open({viewport:{width:640,height:640}});
const url=await p.evaluate(async()=>{const T=await import('three');const {buildShip,initShipEnv,jetUniforms}=await import('/js/ships.js');const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(1024,1024);initShipEnv(r);const s=new T.Scene(),c=new T.PerspectiveCamera(30,1,.1,100);
 const g=buildShip('scout');s.add(g);const b=new T.Box3().setFromObject(g),z=b.getCenter(new T.Vector3()),R=b.getSize(new T.Vector3()).length()/2;s.add(new T.HemisphereLight(0xdfeaff,0x3a4a80,2.2));const l=new T.DirectionalLight(0xfff0d8,3.2);l.position.set(-4,7,6);s.add(l);const m=new T.DirectionalLight(0x59c8ff,2.5);m.position.set(6,1,-5);s.add(m);
 g.rotation.set(0,0,0);c.position.set(z.x+R*1.9,z.y+R*2.1,z.z+R*2.6);c.up.set(-.35,1,0);c.lookAt(z);r.toneMapping=T.ACESFilmicToneMapping;r.render(s,c);return r.domElement.toDataURL();});
fs.writeFileSync('icon_ship.png',Buffer.from(url.split(',')[1],'base64'));await p.done();})();
