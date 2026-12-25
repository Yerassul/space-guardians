// the remaining screens in one language: pause, result, online, race, battle, training, inbox; node scr2.cjs <lang>
const {open}=require('./shot.cjs');const L=process.argv[2],W=process.argv[3]==='pc';(async()=>{const p=await open(W?{viewport:{width:1366,height:768}}:{viewport:{width:844,height:390},isMobile:true,hasTouch:true});
await p.evaluate(l=>__sg.options.set('lang',l),L);const S=async n=>{await p.waitForTimeout(450);await p.run(1);await p.screenshot({path:`s2_${L}_${n}.png`});};
await p.evaluate(()=>__sg.setScreen('paused'));await S('pause');await p.evaluate(()=>{__sg.setScreen('home');document.querySelector('[data-mode=race]').click();});await S('maps');await p.evaluate(()=>document.querySelector('#onB').click());await S('online');
await p.evaluate(()=>{__sg.setScreen('home');});if(W){await S('home');await p.evaluate(()=>document.querySelector('[data-go=settings]').click());await S('set');await p.evaluate(()=>{document.querySelector('[data-t=controls]').click();document.querySelector('[data-act=binds]').click();});await S('binds');}
await p.evaluate(()=>__sg.go({mode:'race',map:'storm'}));await p.run(60);await S('race');await p.evaluate(()=>__sg.go({mode:'train',map:'abyss'}));await p.run(100);await S('train');
await p.evaluate(()=>__sg.go({mode:'siege',m:__sg.BATTLES[0]}));await p.run(100);await S('war');
await p.evaluate(()=>__sg.go({mode:'mission',m:__sg.MISSIONS[1]}));await p.run(200);await p.evaluate(()=>{__sg.state.run.n=99;});await p.run(4);await p.waitForTimeout(1900);await S('reveal');await p.waitForTimeout(3300);await S('over');await p.evaluate(()=>__sg.setScreen('inbox'));await p.evaluate(()=>{});await S('inbox');
console.log(L,JSON.stringify(await p.evaluate(()=>[...__sg.LANG.missing])));await p.done();})();
