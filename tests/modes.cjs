// every mission, race and endless map, played by someone who presses everything at random. Part k of n: node modes.cjs k n
// Watches for: errors, numbers that are not numbers, words like "undefined" on the screen, and things left over after the end.
const {open}=require('./shot.cjs');(async()=>{const [k,n]=process.argv.slice(2).map(Number);const p=await open({viewport:{width:480,height:270}});await p.addStyleTag({content:'#load{display:none!important}'});await p.mouse.click(3,3);
await p.evaluate(()=>{const w=window.setTimeout;window.setTimeout=(f,t,...a)=>w(f,Math.min(t||0,30),...a);});
if(process.env.L)await p.evaluate(l=>__sg.options.set('lang',l),process.env.L);
const list=await p.evaluate(()=>{const P=__sg.cloud.P;P.items.push(...Object.keys(__sg.SHIPS).map(k=>'ship:'+k));for(const m of __sg.MISSIONS)P.missions[m.id]=1;const l=[...__sg.MISSIONS.map((m,i)=>'m'+i),'war:0','war:1'],M=Object.keys(__sg.MAPS);return [...l,...M.map(m=>'race:'+m),...M.map(m=>'endless:'+m)];});const ships=await p.evaluate(()=>Object.keys(__sg.SHIPS));let bad=0,cnt=0;const t0=Date.now();
for(let i=k;i<list.length;i+=n){const a=list[i],ship=ships[i%9];const r=await p.evaluate(async([a,ship])=>{const g=__sg,s=g.state,out=[],R=Math.random;g.setShip(ship);
 const c=a[0]==='w'?{mode:'siege',m:g.BATTLES[+a[4]]}:a[0]==='m'?{mode:'mission',m:g.MISSIONS[+a.slice(1)]}:{mode:a.split(':')[0],map:a.split(':')[1]};await g.go(c);
 const check=w=>{for(const q of['x','y','vx','vy','speed','hp','sh','heat','score','dist','boost','spike','warp','target','shake'])if(!Number.isFinite(s[q]))out.push(w+' '+q+'='+s[q]);const t=document.getElementById('hud').innerText+document.getElementById('over').innerText;if(/undefined|NaN|Infinity|null/.test(t))out.push(w+' text '+t.match(/.{0,20}(undefined|NaN|Infinity|null).{0,20}/)[0]);
   for(const o of g.rocks)if(o.active&&!Number.isFinite(o.m.position.x+o.m.position.y+o.m.position.z)){out.push(w+' rock lost');break;}if(!Number.isFinite(g.camera.position.length()))out.push('camera');};
 const press=id=>document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:3}));
 const B=['bBoost','bBrake','bSprint','bMissile','bSpike','bWarp'];let f=0,phases=new Set();const nogod=a[0]==='m'?s.run.m.type==='survive':false;
 while(['play','land'].includes(s.mode)&&f<9000&&out.length<4){phases.add(s.run.phase||'fly');if(f%40===0){s.ix=R()*2-1;s.iy=R()*2-1;s.btnFire=R()<.7;if(R()<.5)press(B[R()*6|0]);if(s.brake&&R()<.8)press('bBoost');s.missiles=Math.max(1,s.missiles);
    if(R()<.04){document.getElementById('pause').click();g.step(1/60);document.getElementById('resume').click();}}
  if(s.hp<s.maxHp*.5&&R()<.97&&a.slice(0,4)!=='endl')s.hp=s.maxHp;if(f>2400&&c.mode==='endless')s.hp=0,s.sh=0,s.invuln=0,g.hurt(9e3);
  if(f>1500&&c.m&&c.m.type!=='deliver'&&f%60===0)s.run.n++;if(c.m)s.run.cargo=Math.max(s.run.cargo,20);
  g.step(1/30);f++;if(f%50===0)check(f);}
 const end=s.mode;await new Promise(r=>setTimeout(r,60));if(s.run.mode==='endless'){await new Promise(r=>setTimeout(r,1500));if(!document.getElementById('revive').classList.contains('hide'))document.getElementById('revN').click();await new Promise(r=>setTimeout(r,60));}for(let i=0;i<30;i++)g.step(1/30);check('end');const ov=!document.getElementById('over').classList.contains('hide'),tt=document.getElementById('final').textContent+' | '+document.getElementById('overBest').textContent;if(!ov)out.push('no end screen, mode '+end);
 // again: everything starts clean
 const ag=document.getElementById('again');if(getComputedStyle(ag).display!=='none'){ag.click();for(let i=0;i<40&&s.mode!=='play';i++)await new Promise(r=>setTimeout(r,25));const q=[s.brake,s.sprint,s.run.phase,s.score,s.dist,s.respawn,s.mode,s.hp===s.maxHp,s.pw&&Object.keys(s.pw).length].join();if(q!=='false,false,,0,0,0,play,true,0')out.push('again: '+q);for(let i=0;i<60;i++)g.step(1/30);check('again');document.getElementById('pause').click();document.getElementById('quit').click();}else document.getElementById('back').click();
 for(let i=0;i<10;i++)g.step(1/30);if(s.mode!=='menu')out.push('menu? '+s.mode);if(!g.shipRoot.visible)out.push('ship hidden in the menu');
 return{f,end,ph:[...phases].join('>'),tt,out};},[a,ship]).catch(e=>({out:['CRASH '+e.message.slice(0,400)]}));cnt++;if(r.out.length)bad++;console.log(r.out.length?'FAIL':'ok  ',a,ship,r.f,r.end,r.ph,'|',r.tt,r.out.join(' ; '));}
console.log('missing',JSON.stringify(await p.evaluate(()=>[...__sg.LANG.missing])));console.log('part',k,cnt,'bad',bad,(Date.now()-t0)/1000|0,'s');await p.done();})();
