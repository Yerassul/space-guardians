const {open}=require('./shot.cjs');(async()=>{
let p=await open();await p.run(200);await p.screenshot({path:'h1.png'});
await p.evaluate(()=>__sg.go({mode:'endless'}));await p.waitForFunction(()=>__sg.state.mode==='play');
await p.keyboard.down('KeyW');await p.keyboard.down('KeyD');await p.run(30);console.log('keys',await p.evaluate(()=>[__sg.state.x,__sg.state.y]));await p.keyboard.up('KeyW');await p.keyboard.up('KeyD');
await p.keyboard.press('Escape');await p.waitForTimeout(500);console.log(await p.evaluate(()=>__sg.state.mode));await p.screenshot({path:'h3.png'});await p.click('#resume');console.log(await p.evaluate(()=>__sg.state.mode));
// idle player survival
console.log('idle',await p.evaluate(()=>{const o=[];for(let j=0;j<12;j++){__sg.start();let n=0;while(__sg.state.mode==='play'&&n<60*120){__sg.step(1/60);n++;}o.push((n/60).toFixed(0));}return o.join();}));
await p.waitForTimeout(1900);await p.screenshot({path:'h4.png'});await p.done();
for(const [n,w,h] of[['land',844,390],['port',390,844]]){p=await open({viewport:{width:w,height:h},hasTouch:true,isMobile:true,deviceScaleFactor:2});
 await p.screenshot({path:`m_${n}_t.png`});await p.tap('[data-mode=mission]');await p.waitForTimeout(500);await p.screenshot({path:`m_${n}_h.png`});await p.evaluate(()=>document.querySelector('#missions [data-go=home]').click());await p.evaluate(()=>__sg.go({mode:'endless'}));await p.waitForFunction(()=>__sg.state.mode==='play');await p.waitForTimeout(500);
 const c=await p.context().newCDPSession(p);const R=n==='port';const P=(ax,ay)=>R?{x:w-ay,y:ax}:{x:ax,y:ay};const T=(t,pts)=>c.send('Input.dispatchTouchEvent',{type:t,touchPoints:pts});
 const a={...P(150,250),id:1};await T('touchStart',[a]);const b={...P(200,205),id:1};await T('touchMove',[b]);
 const f=await p.evaluate(()=>{const r=document.getElementById('bFire').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});await T('touchStart',[b,{...f,id:2}]);
 await p.run(45);console.log(n,await p.evaluate(()=>JSON.stringify([__sg.state.ix,__sg.state.iy,__sg.state.x,__sg.state.y,__sg.state.btnFire,__sg.state.mode])));await p.screenshot({path:`m_${n}_g.png`});await T('touchEnd',[]);console.log(await p.evaluate(()=>[__sg.state.ix,__sg.state.btnFire].join()));await p.done();}
})();
