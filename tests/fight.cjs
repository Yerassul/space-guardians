const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:720,height:405}});let n=0;
const S=async()=>{await p.evaluate(()=>__sg.composer.render());await p.screenshot({path:`fi_${n++}.png`});};
await p.evaluate(async()=>{localStorage.setItem('sg-ship','"sentinel"');__sg.setShip('sentinel');await __sg.go({mode:'endless',map:'emerald'});__sg.state.invuln=99;});
await p.run(100,1/30);
await p.evaluate(()=>{const s=__sg.state;s.btnFire=true;for(const [x,y,z,c]of[[0,1,-60,'medium'],[-8,3,-75,'large']]){const k=__sg.rocks.find(o=>o.active&&o.cls===c);if(k){k.m.position.set(x,y,z);k.vx=k.vy=0;}}});
await p.run(8,1/60);await S();await p.run(20,1/60);await S();
await p.evaluate(()=>{__sg.state.btnFire=false;const k=__sg.rocks.find(o=>o.active&&o.cls==='huge')||__sg.rocks.find(o=>o.active&&o.cls==='large');k.m.position.set(3,2,-130);k.vx=k.vy=0;__sg.state.missiles=9;window.K=k;__sg.doMissile();});
await p.run(18,1/60);await S();
for(let i=0;i<60;i++){const d=await p.evaluate(()=>{__sg.step(1/60);return __sg.missiles.every(m=>!m.m.visible)});if(d)break;}
await p.run(5,1/60);await S();await p.run(14,1/60);await S();await p.run(25,1/60);await S();
await p.evaluate(()=>{for(let i=0;i<3;i++){const k=__sg.foes.spawn();k.z=-90;k.x=[-9,2,12][i];k.y=[2,5,0][i];k.hold=-62;k.t=2;k.fire=.1;}});await p.run(50,1/60);await S();
await p.evaluate(()=>{const s=__sg.state;s.invuln=0;s.sh=s.maxSh;__sg.hurt(6);__sg.foes.rocket(5,3,-50)});await p.run(12,1/60);await S();
await p.evaluate(()=>{const k=__sg.foes.list.find(k=>k.active);__sg.state.invuln=9;__sg.shipHit(k,0,true);});await p.run(6,1/60);await S();
await p.evaluate(()=>{const k=__sg.foes.list.find(k=>k.active);__sg.shipHit(k,0,true);if(k.active)__sg.shipHit(k,0,true)});await p.run(7,1/60);await S();await p.run(14,1/60);await S();
await p.evaluate(()=>{__sg.state.invuln=0;__sg.state.sh=0;__sg.hurt(9999,'x');});await p.run(9,1/60);await S();
await p.done();})();
