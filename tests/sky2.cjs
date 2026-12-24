// every sky at the start and at the end of a flight, and what stands behind the ship: node sky2.cjs <w> <h> <tag> maps...
const {open}=require('./shot.cjs');(async()=>{const [w,h,tag,...maps]=process.argv.slice(2);const p=await open({viewport:{width:+w,height:+h}});p.on('pageerror',e=>console.log('ERR',e.message));await p.addStyleTag({content:'#hud,#menus,#load,#pop{display:none!important}'});
for(const m of maps){await p.evaluate(async m=>{await __sg.go({mode:'endless',map:m});for(let i=0;i<100;i++)__sg.step(1/60);__sg.composer.render();},m);await p.screenshot({path:`y_${tag}_${m}_0.jpg`,type:'jpeg'});
await p.evaluate(()=>{const g=__sg;g.state.dist=2500;g.state.invuln=9;g.step(1/60);g.composer.render();});await p.screenshot({path:`y_${tag}_${m}_1.jpg`,type:'jpeg'});
await p.evaluate(()=>{const g=__sg,c=g.camera;c.rotation.set(.1,Math.PI*.9,0);c.updateMatrixWorld();g.composer.render();});await p.screenshot({path:`y_${tag}_${m}_2.jpg`,type:'jpeg'});}await p.done();})();
