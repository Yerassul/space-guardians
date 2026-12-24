// menu, side view at full lean, and the sky after the graphics context was lost and came back
const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:1280,height:720}});p.on('pageerror',e=>console.log('ERR',e.message));await p.waitForTimeout(500);await p.run(30);await p.screenshot({path:'z0.jpg',type:'jpeg'});await p.addStyleTag({content:'#hud,#menus,#load,#pop{display:none!important}'});
await p.evaluate(async()=>{await __sg.go({mode:'endless',map:'twinsuns'});for(let i=0;i<60;i++)__sg.step(1/60);__sg.composer.render();});await p.screenshot({path:'z1.jpg',type:'jpeg'});
await p.evaluate(async()=>{await __sg.go({mode:'endless',map:'abyss'});});
for(const [i,x] of [[2,-1],[3,1]]){await p.evaluate(x=>{const s=__sg.state;for(let i=0;i<110;i++){s.ix=x;s.iy=x*.6;s.invuln=9;__sg.step(1/60);}__sg.composer.render();},x);await p.screenshot({path:`z${i}.jpg`,type:'jpeg'});}
await p.evaluate(async()=>{const e=__sg.renderer.getContext().getExtension('WEBGL_lose_context');e.loseContext();await new Promise(r=>setTimeout(r,300));e.restoreContext();await new Promise(r=>setTimeout(r,500));document.getElementById('resume').click();__sg.state.ix=0;for(let i=0;i<9;i++)__sg.step(1/60);const c=__sg.camera;c.rotation.set(0,2.6,0);c.updateMatrixWorld();__sg.composer.render();});await p.screenshot({path:'z4.jpg',type:'jpeg'});
await p.done();})();
