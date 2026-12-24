// how hard is it? An ordinary pilot: keeps away from rocks, steers for targets, shoots, uses boost and rockets now and then. node bal.cjs race|endless|deliver diff ship
const {open}=require('./shot.cjs');const [w,diff='normal',ship='scout',load]=process.argv.slice(2);(async()=>{const p=await open({viewport:{width:320,height:180}});await p.addStyleTag({content:'#load{display:none!important}'});
const r=await p.evaluate(async([w,diff,ship,load])=>{const g=__sg,s=g.state;g.diff=diff;g.setShip(ship);const M=load&&{...g.MISSIONS.find(m=>m.type==='deliver'&&m.n===6),load};await g.go(w==='deliver'?{mode:'mission',m:M}:{mode:w,map:'abyss'});const log=[];let boss=null,cut=0,t0=performance.now();
 for(let i=0;i<60*260&&s.mode==='play'&&performance.now()-t0<52000;i++){
  if(i%3===0){let tx=s.x*.98,ty=0;const T=g.track,P=s.dist*10;const foes=(g.boss.on?[g.boss.k]:[]).concat(g.foes.list.filter(k=>k.active&&k.z<-15),w==='race'?g.race.list.filter(k=>k.active&&k.m.position.z<-15&&k.m.position.z>-160):[]);
   if(w==='race'){tx=Math.max(-12,Math.min(12,s.x));const b=T.items.find(b=>!(b.t>0)&&b.p>P+10&&b.p<P+200);if(b){tx=b.x;ty=b.y;}}
   if(foes[0]&&(w!=='race')){tx=foes[0].m.position.x;ty=foes[0].m.position.y*.8;}
   else{const c=g.picks.crystals.filter(c=>c.on&&c.p.z<-10&&c.p.z>-90).sort((a,b)=>b.p.z-a.p.z)[0];if(c&&s.sh<s.maxSh){tx=c.p.x;ty=c.p.y;}}
   let ax=(tx-s.x)*.12,ay=(ty-s.y)*.12;
   const dodge=(x,y,z,R,k)=>{if(z<-55||z>2)return;const dx=s.x-x,dy=s.y-y,d=Math.hypot(dx,dy);if(d<R){ax+=dx/(d+.3)*k*(1-d/R)*2;ay+=dy/(d+.3)*k*(1-d/R)*2;}};
   for(const k of g.rocks)if(k.active)dodge(k.m.position.x+k.vx*.3,k.m.position.y+k.vy*.3,k.m.position.z,k.r+4,1.2);for(const m of T.mines)dodge(m.x,m.y,P-m.p,5,1.2);
   if(load==='people'){ax=Math.max(-.45,Math.min(.45,ax));ay=Math.max(-.45,Math.min(.45,ay));}s.ix=Math.max(-1,Math.min(1,ax));s.iy=Math.max(-1,Math.min(1,ay));s.btnFire=s.heat<85;}
  s.sprint=(i%600)<420&&load!=='people';if(i%200===0&&load!=='people')g.doBoost();if(i%240===120&&(g.boss.on||w==='race'))g.doMissile();if(i%500===50&&w==='race')g.doMine();if(i%300===0)g.doSpike();
  const was=g.boss.on;while(g.busy&&performance.now()-t0<52000)await new Promise(r=>setTimeout(r,20));g.step(1/60);if(!was&&g.boss.on)boss=[s.time|0,s.hp|0];if(was&&!g.boss.on&&boss){log.push('boss '+s.run.zone+' from '+boss[0]+'s for '+(s.time-boss[0]|0)+'s hp '+boss[1]+'>'+(s.hp|0));boss=null;}}
 return[w,diff,ship,load||'','end',s.mode,s.time.toFixed(0)+'s',(s.dist/100).toFixed(1)+'km','place',w==='race'?g.race.place(s.dist*10):'','downs',s.run.downs,'zone',s.run.zone,'cargo',s.run.cargo|0,'kills',s.run.kills||0,boss?'died at boss after '+(s.time-boss[0]|0)+' left '+((g.boss.k.sh+g.boss.k.hp)|0):'',document.getElementById('overWhy').textContent+document.getElementById('overBest').textContent,...log].join(' ');},[w,diff,ship,load]);console.log(r);await p.done();})().catch(e=>{console.log('ERR',e.message.slice(0,500));process.exit(1);});
