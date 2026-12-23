// approach with nothing coming out of the planet, then touchdown, then fireworks
const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:844,height:390}});p.on('pageerror',e=>console.log('ERR',e.message));await p.addStyleTag({content:'#load{display:none!important}'});
const pl=process.argv[2]||'glacia';
await p.evaluate(async pl=>{const g=__sg,m=g.MISSIONS.find(m=>m.to===pl&&m.type==='deliver');await g.go({mode:'mission',m});},pl).catch(e=>console.log(e.message.slice(0,300)));
const shot=async n=>{await p.evaluate(()=>__sg.composer.render());await p.screenshot({path:`ld_${pl}_${n}.png`});};
const run=(cond)=>p.evaluate(cond=>{const g=__sg,s=g.state,f=eval(cond);let bad=0,n=0;const log=[];while(!f(s,g)&&n++<9000){if(s.mode==='land')g.land.s.down=g.land.s.down||0;s.hp=s.maxHp;s.invuln=1;g.step(1/30);const front=g.planet.front;if(front>-1000)for(const r of g.rocks)if(r.active&&r.m.position.z<front)bad++;if(n%60==0&&!s.run.phase)log.push(((s.run.m.n-s.run.n)*1000|0)+':'+g.rocks.filter(r=>r.active).length);}return{bad,n,left:(s.run.m.n-s.run.n)*1000|0,log:log.slice(-14).join(' '),mode:s.mode,phase:s.run.phase};},cond);
console.log(JSON.stringify(await run('(s)=>(s.run.m.n-s.run.n)*1000<1500')));await shot(0);console.log(JSON.stringify(await run('(s)=>(s.run.m.n-s.run.n)*1000<500')));await shot(1);
console.log(JSON.stringify(await run('(s,g)=>g.land.s.down>.2&&s.mode==="land"||s.mode==="over"')));await shot(2);
for(let i=3;i<9;i++){await p.run(24,1/30);await shot(i);}console.log(await p.evaluate(()=>__sg.state.mode));await p.done();})();
