const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:720,height:405}});let n=0;for(const k of ['pelagia','neonix']){
 await p.evaluate(async k=>{await __sg.go({mode:'mission',m:{free:true,map:'storm',type:'deliver',name:'x',from:'dune',to:k,n:3,time:99,density:.6,load:'food',frag:1,units:4,pay:100}});__sg.state.dist=300;},k);
 await p.run(150,1/30);await p.evaluate(()=>__sg.composer.render());await p.screenshot({path:`cl_${n++}.png`});
 for(const a of[240,130,60]){await p.evaluate(a=>{let i=0;while(!(__sg.state.mode==='land'&&__sg.land.s.alt<a)&&i++<900)__sg.step(1/30);const f=document.getElementById('flash');f.style.transition='none';f.style.opacity=0;f.id='flash';__sg.composer.render();},a);await p.waitForTimeout(100);await p.evaluate(()=>{const f=document.getElementById('flash');f.style.transition='none';f.style.opacity=0;});await p.screenshot({path:`cl_${n++}.png`});}}
await p.done();})();
