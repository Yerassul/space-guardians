const {open}=require('./shot.cjs');const fails=[];const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);};
const q0=process.argv[2];(async()=>{const p=await open({viewport:{width:640,height:360}});
// dark blocks: share of 32px tiles that are pure black in the finished picture
const dark=()=>p.evaluate(()=>{__sg.composer.render();const c=document.createElement('canvas');c.width=40;c.height=22;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(__sg.renderer.domElement,0,0,40,22);const d=g.getImageData(0,0,40,22).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]<2)n++;return n/880;});
await p.evaluate(()=>__sg.renderer.domElement.addEventListener('webglcontextlost',e=>console.error('CONTEXT LOST',e.statusMessage)));
for(const q of[process.argv[2]]){await p.evaluate(q=>document.querySelector(`[data-q=${q}]`).click(),q);
 for(const m of(process.argv[3]||'abyss,frozen,crimson,shattered').split(','))for(const s of(process.argv[4]||'scout,interceptor,hauler,breaker').split(',')){
  await p.evaluate(([m,s])=>{__sg.setShip(s);return __sg.go({mode:'endless',map:m});},[m,s]);await p.waitForFunction(()=>__sg.state.mode==='play'&&!document.getElementById('load').classList.contains('on')&&!(__sg.state.hold=0));
  let w=0;for(let i=0;i<10;i++){await p.evaluate(i=>{const g=__sg;g.state.invuln=9;if(i===3)g.onPower('shield',g.shipRoot.position);for(let k=0;k<(i<4?4:20);k++)g.step(1/60);},i);w=Math.max(w,await dark());}
  if(w>.02||m==='abyss'&&s==='scout')ok(w<(m==='abyss'?.35:.02),`${q} ${m} ${s} black tiles ${(w*100).toFixed(1)}%`);
  await p.evaluate(()=>{document.getElementById('pause').click();document.getElementById('quit').click();});}
 console.log('done',q);}
if(q0!=='low'){await p.done();return;}
// abilities and flow by keyboard
await p.evaluate(()=>__sg.go({mode:'endless'}));await p.waitForFunction(()=>__sg.state.mode==='play'&&!document.getElementById('load').classList.contains('on')&&!(__sg.state.hold=0));
await p.evaluate(()=>{__sg.state.warp=1;__sg.state.invuln=99;});
for(const k of['Space','KeyQ','KeyE','KeyR','KeyF']){await p.keyboard.down(k);await p.evaluate(()=>{for(let i=0;i<10;i++)__sg.step(1/60)});await p.keyboard.up(k);}
const st=await p.evaluate(()=>{const s=__sg.state;return{boost:s.boost,mis:s.missiles,spike:s.spikeT,warp:s.warp,heat:s.heat,mode:s.mode}});ok(st.boost<1&&st.spike>0&&st.warp<.2&&st.heat>0&&st.mode==='play',JSON.stringify(st));
// every power-up has its effect
const pw=await p.evaluate(()=>{const g=__sg,s=g.state;s.maxHp=100;s.hp=30;s.hullMul=1;const o={};const h0=s.hp;g.onPower('repair',g.shipRoot.position);o.repair=s.hp>h0;const m0=s.maxHp;g.onPower('hullx',g.shipRoot.position);o.hullx=s.maxHp>0&&s.hp>0;const a=s.missiles;g.onPower('ammo',g.shipRoot.position);o.ammo=s.missiles===a+1;s.sh=0;g.onPower('shield',g.shipRoot.position);o.shield=s.sh===s.maxSh;for(const k of['triple','magnet','slow','double']){g.onPower(k,g.shipRoot.position);o[k]=s.pw[k]>0;}return o;});ok(Object.values(pw).every(Boolean),JSON.stringify(pw));
// real contact with pickup, crystal, gate
const c=await p.evaluate(()=>{const g=__sg,s=g.state;g.start();s.hold=0;g.rocks.forEach(k=>{k.active=false;k.m.visible=false});g.picks.clear();s.spawnAcc=-99;g.picks.spawn('ammo',0,0,-30);g.picks.trail(-30,1,0,0);g.picks.crystals.find(c=>c.on).p.set(0,0,-30);g.picks.gate(0,0,-40);s.missiles=0;const m=0;for(let i=0;i<70;i++)g.step(1/60);return[s.missiles-m,s.gems,s.boostT>0||s.boost<1,s.score|0];});ok(c[0]===1&&c[1]===1&&c[3]>=100,'pickups '+c);
// many restarts: no growing memory
const mem=()=>p.evaluate(()=>{const i=__sg.renderer.info;return[i.memory.geometries,i.memory.textures,i.programs.length,__sg.scene.children.length]});
const cyc=()=>p.evaluate(()=>{const g=__sg;for(let j=0;j<10;j++){g.start();for(let i=0;i<90;i++)g.step(1/60);g.state.invuln=0;g.state.sh=0;g.state.hp=1;const k=g.rocks.find(k=>k.active&&k.r<2);k.hitCd=0;k.m.position.copy(g.shipRoot.position);g.step(1/60);for(let i=0;i<260;i++)g.step(1/60);g.composer.render();}return g.state.mode;});
const e1=await cyc(),m1=await mem();await cyc();await cyc();const m2=await mem();console.log(e1,m1.join(),m2.join());ok(e1==='over'&&m2[3]-m1[3]<5&&m2[0]-m1[0]<30,'restart leak check');
// upgrades
await p.waitForTimeout(1600);const b=await p.evaluate(()=>{document.getElementById('back').click();const b=document.querySelector('[data-buy=hull]');const t=document.querySelector('.credits').textContent;b.click();return[t,document.querySelector('.credits').textContent,__sg.state.mode];});console.log('buy',b.join(' -> '));
// blur pauses, resize works
await p.evaluate(()=>__sg.go({mode:'endless'}));await p.waitForFunction(()=>__sg.state.mode==='play'&&!document.getElementById('load').classList.contains('on')&&!(__sg.state.hold=0));await p.evaluate(()=>dispatchEvent(new Event('blur')));ok(await p.evaluate(()=>__sg.state.mode==='pause'),'blur pauses');await p.setViewportSize({width:900,height:420});await p.waitForTimeout(300);ok(await p.evaluate(()=>__sg.renderer.domElement.clientWidth===900),'resize');
// context loss and recovery
const L=await p.evaluate(async()=>{const x=__sg.renderer.getContext().getExtension('WEBGL_lose_context');document.getElementById('resume').click();const w=t=>new Promise(r=>setTimeout(r,t));x.loseContext();await w(300);const a=__sg.state.mode;x.restoreContext();await w(600);document.getElementById('resume').click();for(let i=0;i<30;i++)__sg.step(1/60);__sg.composer.render();return[a,__sg.state.mode,__sg.renderer.getContext().getError()].join();});ok(L.startsWith('pause,play'),'context loss '+L);ok(await dark()<.35,'picture back');await p.screenshot({path:'ctx.png'});
await p.done();})();
