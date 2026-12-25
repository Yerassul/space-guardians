const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
await p.evaluate(()=>{__sg.options.set('lang','kk');return __sg.go({mode:'mission',m:__sg.MISSIONS[0]});});await p.run(90);
const o=(k,v)=>p.evaluate(([k,v])=>__sg.options.set(k,v),[k,v]);const S=async n=>{await p.run(2);await p.waitForTimeout(100);await p.screenshot({path:`of_${n}.png`});};
console.log(await p.evaluate(()=>{const g=__sg,s=g.state,o=g.options,r={};s.ix=0;s.iy=1;r.up=g.steer();o.set('invert',true);r.inv=g.steer();o.set('invert',false);s.ix=1;s.iy=0;o.set('sens',150);r.sens=g.steer();o.set('sens',100);s.ix=s.iy=0;
 g.gp.x=.5;r.pad=g.steer();g.gp.x=0;
 // keys
 o.set('binds',{KeyF:'KeyJ',KeyJ:undefined});const k=(t,c)=>dispatchEvent(new KeyboardEvent(t,{code:c}));const heat=()=>{s.heat=0;s.overheat=0;s.fireCd=0;g.step(1/60);return s.heat;};k('keydown','KeyF');r.oldKey=heat();k('keyup','KeyF');k('keydown','KeyJ');r.newKey=heat();k('keyup','KeyJ');o.set('binds',{});
 // fire by itself
 r.autoOff=heat();o.set('autofire',true);for(let i=0;i<g.rocks.length;i++)if(g.rocks[i].active&&g.rocks[i].cls!=='huge'){g.rocks[i].m.position.set(s.x,s.y,-90);break;}for(let i=0;i<8;i++)g.step(1/60);r.autoOn=heat();o.set('autofire',false);
 o.set('limit',30);o.set('fxs','less');o.set('bright',120);r.exp=g.renderer.toneMappingExposure;o.set('bright',100);return JSON.stringify(r);}));
await S('base');await o('dist','far');await o('hud',130);await o('btnA',50);await o('stickAt','fixed');await o('meter','fps');await p.run(60);await S('far');
await o('bloom',0);await o('dist','near');await o('hud',80);await p.run(60);await S('near');
const box=await p.evaluate(()=>{const b=document.getElementById('stick').getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2,b.width];});console.log('stick',box);
await p.evaluate(()=>document.getElementById('pause').click());await p.waitForTimeout(500);await S('pause');await p.evaluate(()=>document.getElementById('pSet').click());await p.evaluate(()=>document.querySelector('#settings [data-t=graphics]').click());await p.waitForTimeout(500);await S('pset');
// a real finger on a slider
const r=await p.evaluate(()=>{const e=document.querySelector('[data-r=bright]').getBoundingClientRect();return[e.x,e.y+e.height/2,e.width];});await p.touchscreen.tap(r[0]+r[2]*.25,r[1]);console.log('slider',await p.evaluate(()=>[__sg.opt.bright,__sg.renderer.toneMappingExposure]));
await p.evaluate(()=>document.getElementById('setBack').click());console.log('back to',await p.evaluate(()=>!document.getElementById('paused').classList.contains('hide')));await p.evaluate(()=>document.getElementById('resume').click());console.log(await p.evaluate(()=>[__sg.state.mode,JSON.stringify([...__sg.LANG.missing])]));await p.done();})();
