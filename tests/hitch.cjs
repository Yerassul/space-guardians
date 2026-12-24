// what a flight still uploads or compiles after the loading screen: each of these is a small freeze on a phone
const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:480,height:270}});p.on('pageerror',e=>console.log('ERR',e.message));
const [mode,arg,ship]=process.argv.slice(2);
const r=await p.evaluate(async([mode,arg,ship])=>{const g=__sg,s=g.state,gl=g.renderer.getContext();const log=[];let on=false,cur=null;
 for(const f of ['compileShader','linkProgram','bufferData','texImage2D','texStorage2D','renderbufferStorageMultisample']){const o=gl[f].bind(gl);gl[f]=(...a)=>{if(on&&cur){cur[f]=(cur[f]||0)+1;if(f==='bufferData')cur.kb=(cur.kb||0)+((a[1]&&a[1].byteLength||0)/1024|0);}return o(...a);};}
 g.setShip(ship);const m=mode==='race'?{mode:'race',map:arg}:mode==='endless'?{mode:'endless',map:arg}:{mode:'mission',m:g.MISSIONS[+arg]};await g.go(m);on=true;const steps=[];let n=0;
 const press=id=>document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3}));
 while(n<2600&&['play','land'].includes(s.mode)){cur={};const t=performance.now();s.hp=s.maxHp;if(n%2)s.invuln=.5;s.firing=true;s.btnFire=n%200<120;s.ix=Math.sin(n/50);s.iy=Math.cos(n/70);if(n%240===0){s.missiles=3;press('bMissile');}if(n%400===50)press('bBoost');if(n%500===99){s.spike=1;press('bSpike');}if(n%900===300){s.warp=1;press('bWarp');}if(n===900)g.hurt&&g.shipHit&&g.foes.list[0]&&g.shipHit(g.foes.list[0],0,true);
  if(s.mode==='land'){const q=g.land.s;s.ix=Math.max(-1,Math.min(1,-q.x*.3-q.vx*.25));s.iy=Math.max(-1,Math.min(1,q.z*.3+q.vz*.25));}
  g.step(1/30);const st=performance.now()-t;g.renderer.setRenderTarget(null);if(n%2===0)g.composer.render();const all=performance.now()-t;steps.push(st);if(Object.keys(cur).length)log.push([n,(s.time).toFixed(1),s.mode+(s.run.phase||''),JSON.stringify(cur),st.toFixed(1),all.toFixed(0)].join(' '));n++;}
 steps.sort((a,b)=>b-a);return{n,mode:s.mode,log:log.slice(0,45),total:log.length,worst:steps.slice(0,6).map(x=>x.toFixed(1)),med:steps[n>>1].toFixed(2)};},[mode,arg,ship]);
console.log(mode,arg,ship,r.n,r.mode,'uploads',r.total,'worst step ms',r.worst.join(' '),'median',r.med);r.log.forEach(l=>console.log('  ',l));await p.done();})();
