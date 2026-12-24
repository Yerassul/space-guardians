// node gfx.cjs tag w h dpr shots... ; shots: planet:<m index>:<left>  land:<m index>:<alt>  menu:<ship>  fly:<map>:<frames>
const {open}=require('./shot.cjs');(async()=>{const [tag,w,h,d,...S]=process.argv.slice(2);const p=await open({viewport:{width:+w,height:+h},deviceScaleFactor:+d});
await p.addStyleTag({content:'#load{display:none!important}#hud{opacity:0!important}'+(process.env.UI?'':'#menus{opacity:0!important}')});for(const s of S){const [k,a,b,c]=s.split(':');
 if(k==='menu')await p.evaluate(async([a,b])=>{__sg.setShip(a);if(b)__sg.setMap&&await __sg.setMap(b);},[a,b]);
 else await p.evaluate(async([k,a,b,c])=>{const g=__sg,s=g.state;if(k==='fly'){if(c)g.setShip(c);await g.go({mode:'endless',map:a});}else{const M=g.MISSIONS.filter(m=>m.to);await g.go({mode:'mission',m:M.find(m=>m.to===a)||{...M[0],to:a}});}
  s.invuln=0;if(k==='planet'){for(let i=0;i<20;i++)g.step(1/60);s.dist=s.run.m.n*100-(+b);}
  if(k==='land'){g.step(1/60);s.run.n=s.run.m.n;s.dist=s.run.m.n*100+50;let i=0;while(s.run.phase!=='land'&&i++<900){s.invuln=9;g.step(1/60);}i=0;while(g.land.s.alt>+b&&i++<3000)g.step(1/60);if(b==='0')for(let i=0;i<70;i++)g.step(1/60);}},[k,a,b,c]);
 await p.evaluate(()=>{__sg.state.invuln=0;document.getElementById('flash').style.display='none'});await p.run(k==='fly'?+(b||300):k==='planet'?6:2);await p.screenshot({path:`g_${tag}_${s.replace(/:/g,'_')}.png`});
 await p.evaluate(()=>{if(__sg.state.mode==='play'){const q=document.getElementById('pause');q.click();document.getElementById('quit').click();}});}
await p.done();})();
