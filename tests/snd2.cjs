const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:1000,height:600},hold:true});await p.addStyleTag({content:'#load{display:none!important}'});await p.mouse.click(5,5);await p.waitForTimeout(1000);
await p.evaluate(()=>{const s=__sg.snd,o=s.play;window.H={};s.play=(n,a)=>{H[n]=(H[n]||0)+1;return o(n,a);};const l=s.loop;s.loop=(n,v,r)=>{if(v>0)H['~'+n]=1;return l(n,v,r);};__sg.give({credits:9000,gems:300});});
const c=async s=>{const l=p.locator(s).first();await l.click({timeout:4000,force:true}).catch(e=>console.log('click?',s,e.message.slice(0,80)));await p.waitForTimeout(120);};
await c('#nextS');await c('#home [data-go=garage]');await c('[data-buy]');await c('[data-tab=paint]');await c('[data-paint=ruby]');await c('[data-wear]');await c('#garage [data-go=home]');await c('[data-go=daily]');await c('#claim');await c('#daily [data-go=home]');
await c('[data-mode=mission]');await c('#mNext');console.log(await p.evaluate(()=>JSON.stringify(H)));await p.evaluate(()=>{__sg.setScreen('home');H={};});
const run=(n,f)=>p.evaluate(([n,f])=>{for(let i=0;i<n;i++){__sg.step(1/60);if(i%15===0)__sg.beds();}if(f)eval(f);},[n,f]);
await p.evaluate(()=>__sg.go({mode:'race',map:'storm'}));for(let i=0;i<22;i++){await run(30);await p.waitForTimeout(10);}
await run(60,'__sg.doBrake()');await run(60,'__sg.doBoost()');await run(30,'__sg.state.sprint=true;__sg.state.invuln=9');await run(60,'__sg.state.hp=5');await run(20);
await run(1,'const s=__sg.state;s.invuln=0;s.hp=1;s.sh=0;__sg.hurt(50)');for(let i=0;i<5;i++)await run(40);
await run(5,'const s=__sg.state;s.hp=s.maxHp;s.pw={};__sg.set("scout","storm");s.overheat=0;s.heat=99;__sg.fire()');
console.log(await p.evaluate(()=>JSON.stringify(H)));
for(const to of['dune','aqua','magma','verdia','neonix','crystara']){const ok=await p.evaluate(async to=>{const m=__sg.MISSIONS.find(m=>m.to===to);if(!m)return'no mission';await __sg.go({mode:'mission',m});return 1;},to);if(ok!==1){console.log(to,ok);continue;}await p.evaluate(()=>{__sg.state.hold=0;__sg.state.dist=1e5;});for(let i=0;i<14;i++)await run(40);}
await p.evaluate(()=>__sg.go({mode:'mission',m:__sg.MISSIONS.find(m=>m.type==='pirates')}));await p.evaluate(()=>__sg.state.hold=0);for(let i=0;i<12;i++)await run(40,'__sg.state.hp=__sg.state.maxHp;__sg.picks.gate(__sg.state.x,__sg.state.y,-20)');
for(let i=0;i<14;i++)await run(60,'__sg.state.hp=__sg.state.maxHp;__sg.state.invuln=2');
console.log(await p.evaluate(()=>JSON.stringify(H)));await p.done();})();
