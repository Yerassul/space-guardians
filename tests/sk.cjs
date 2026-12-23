// every ability and every rocket: does it do what the card says
const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:844,height:390}});await p.addStyleTag({content:'#load{display:none!important}'});p.on('pageerror',e=>console.log('ERR',e.message));
for(const t of (process.env.S||'scout interceptor hauler breaker voyager sentinel helios crab xeno').split(' ')){
 const r=await p.evaluate(async t=>{const g=__sg,s=g.state;g.setShip(t);await g.go({mode:'endless',map:'shattered'});const n=k=>{for(let i=0;i<k;i++){s.hp=Math.max(s.hp,20);g.step(1/60);}};n(500);const act=()=>g.rocks.filter(r=>r.active);const o={rocks:act().length};
 const near=act().filter(r=>r.m.position.z>-160).length,x0=s.score;s.spike=1;s.inv=0;const hp=s.hp;document.getElementById('bSpike').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:5}));o.on=s.spikeT.toFixed(1);n(60);g.composer.render();o.near=near+'>'+act().filter(r=>r.m.position.z>-160).length;o.score=s.score-x0;o.mid=s.spikeT.toFixed(1);window._p=1;return o;},t);
 await p.screenshot({path:`sk_${t}.png`});
 const q=await p.evaluate(()=>{const g=__sg,s=g.state;s.missiles=3;s.spikeT=0;const n=k=>{for(let i=0;i<k;i++){s.hp=Math.max(s.hp,20);s.invuln=1;g.step(1/60);}};const a=s.score;document.getElementById('bMissile').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:6}));const m=s.missiles;n(14);g.composer.render();return{m,a};});
 await p.screenshot({path:`rk_${t}.png`});
 const w=await p.evaluate(()=>{const g=__sg,s=g.state;let h=0;for(let i=0;i<110;i++){s.hp=Math.max(s.hp,20);s.invuln=1;g.step(1/60);if(g.holes.some(o=>o.t>0))h++;}return{score:s.score,h,mode:s.mode};});
 console.log(t,JSON.stringify(r),'rocket',q.m,w.score-q.a,w.h,w.mode);}
await p.done();})();
