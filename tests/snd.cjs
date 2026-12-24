// every sound: is it unpacked, is it asked for by the game, and how loud is the whole mix
const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:844,height:390},hasTouch:true});
await p.addStyleTag({content:'#load{display:none!important}'});await p.mouse.click(5,5);await p.waitForTimeout(1200);
await p.evaluate(()=>{const s=__sg.snd,o=s.play;window.H={};s.play=(n,a)=>{H[n]=(H[n]||0)+1;if(!s.has(n))console.warn('missing sound',n);return o(n,a);};const l=s.loop;window.L={};s.loop=(n,v,r)=>{if(v>0)L[n]=1;return l(n,v,r);};
 const a=s.ac(),an=a.createAnalyser();an.fftSize=32768;s.tap(an);window.lev=()=>{const d=new Float32Array(an.fftSize);an.getFloatTimeDomainData(d);let q=0,m=0;for(const x of d){q+=x*x;m=Math.max(m,Math.abs(x));}return (10*Math.log10(q/d.length+1e-9)).toFixed(1)+' dB peak '+m.toFixed(2);};});
const act=(f,a)=>p.evaluate(f,a);
await act(()=>__sg.beds());await p.waitForTimeout(1500);console.log('menu',await act(()=>lev()),await act(()=>__sg.snd.ac().state));
for(const id of['garage','settings','sounds']){await act(id=>document.querySelector(`[data-go=${id}]`).click(),id);await p.waitForTimeout(id==='sounds'?2500:300);await p.screenshot({path:'snd_'+id+'.png'});if(id==='garage')await act(()=>{document.querySelector('#garage [data-go=home]').click();});}
const miss=await act(()=>[...document.querySelectorAll('[data-play]')].filter(b=>!__sg.snd.has(b.dataset.play)).map(b=>b.dataset.play));console.log('not unpacked',miss);
await act(()=>document.querySelector('[data-play=rock]').click());await p.waitForTimeout(300);console.log('rock test',await act(()=>[lev(),document.querySelector('[data-play=rock]').innerText]));
const play=async(ms)=>{const out=[];for(let i=0;i<ms/250;i++){await act(()=>{for(let k=0;k<15;k++){const s=__sg.state;s.hp=Math.max(s.hp,s.maxHp*.6);__sg.step(1/60);}__sg.beds();});await p.waitForTimeout(200);}return act(()=>lev());};
for(const ship of['scout','interceptor','hauler','breaker','voyager','sentinel','helios','crab','xeno']){await act(k=>__sg.setShip(k),ship);await p.evaluate(m=>__sg.go(m),ship==='sentinel'?{mode:'race',map:'storm'}:{mode:'endless',map:'abyss'});
 if(ship==='scout')console.log('cruise',await play(3000));
 await act(()=>{const g=__sg,s=g.state;s.hold=0;s.btnFire=true;s.missiles=3;g.doMissile();g.doSpike();g.doBoost();});console.log(ship,'fight',await play(1500));
 await act(()=>{const g=__sg,s=g.state,V=g.shipRoot.position.clone().setZ(-40);s.warp=1;g.doWarp();s.invuln=0;s.spikeT=0;g.hurt(10);g.hurt(200);s.hp=s.maxHp*.2;g.foeOn.warn();g.foeOn.shot(V);g.doBrake();});await play(300);await act(()=>{const g=__sg;g.doBoost();g.onPower('repair',g.shipRoot.position);g.onPower('ammo',g.shipRoot.position);g.explode(g.shipRoot.position.clone().setZ(-30),null,{q:{jam:5}});g.explode(g.shipRoot.position.clone().setZ(-30),null,{q:{blast:2}});});await play(300);}
await p.evaluate(()=>__sg.go({mode:'mission',m:__sg.MISSIONS.find(m=>m.type==='deliver')}));await act(()=>{const s=__sg.state;s.dist=1e5;});
for(let i=0;i<14;i++)await act(()=>{for(let k=0;k<40;k++)__sg.step(1/60);__sg.beds();});console.log('entry',await play(500));
for(let i=0;i<80&&await act(()=>__sg.state.mode==='play'||__sg.state.mode==='land');i++){await act(()=>{for(let k=0;k<20;k++)__sg.step(1/60);__sg.beds();});await p.waitForTimeout(120);if(i%8===0)console.log(await act(()=>__sg.state.run.phase+' '+__sg.land.s.alt?.toFixed(0)+' '+lev()+' '+Object.keys(__sg.snd.loops)));}
await p.waitForTimeout(2600);console.log('over',await act(()=>lev()));
const all=await act(()=>[...document.querySelectorAll('[data-play]')].map(b=>b.dataset.play).filter(n=>!H[n]&&!L[n]));console.log('never asked for:',all.join());console.log(JSON.stringify(await act(()=>H)));await p.done();})();
