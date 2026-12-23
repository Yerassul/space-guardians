const {open}=require('./shot.cjs');(async()=>{const [n,w,h]=process.argv.slice(2);const p=await open({viewport:{width:+w,height:+h},hasTouch:n!=='pc',isMobile:n!=='pc',deviceScaleFactor:1});
await p.waitForTimeout(500);await p.screenshot({path:`ph_${n}_0.png`});
const c=q=>p.evaluate(q=>document.querySelector(q).click(),q);
if(n==='pc'){await c('[data-mode=galaxy]');await p.waitForTimeout(450);await p.screenshot({path:`ph_${n}_1.png`});await c('[data-planet=magma]');await p.waitForTimeout(100);await p.screenshot({path:`ph_${n}_2.png`});}
else{await c('#giftB');await p.waitForTimeout(450);await p.screenshot({path:`ph_${n}_1.png`});await p.tap('#shotGo');await p.waitForTimeout(600);
 // throw a probe with a real drag
 const cd=await p.context().newCDPSession(p),R=n==='port',W=R?+h:+w,H=R?+w:+h,P=(x,y)=>R?{x:+w-y,y:x}:{x,y};const a=P(W*.13,H*.66),b=P(W*.13-80,H*.66+52);await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,id:1}]});await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...b,id:1}]});await p.waitForTimeout(150);await p.screenshot({path:`ph_${n}_2.png`});await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(300);console.log(n,await p.evaluate(()=>document.getElementById('shotN').textContent+' flying '+!!__sg.shot._.p));}
await p.evaluate(()=>{__sg.setScreen('home');__sg.setShip('xeno');return __sg.go({mode:'endless',map:'twinsuns'})});await p.run(90,1/30);
if(n!=='pc'){await p.tap('#bSprint');}await p.evaluate(()=>{for(let i=0;i<2;i++){const k=__sg.foes.spawn();k.z=-60;k.x=i*14-7;k.y=3+i*3;k.t=2;k.fire=.1}__sg.state.btnFire=true;});await p.run(35,1/60);await p.waitForTimeout(200);await p.screenshot({path:`ph_${n}_3.png`});console.log(n,await p.evaluate(()=>[__sg.state.sprint,__sg.state.speed|0].join()));
await p.done();})();
