// screens in one language; reports texts that were left in English
const {open}=require('./shot.cjs');const L=process.argv[2];(async()=>{const p=await open({viewport:{width:844,height:390},isMobile:true,hasTouch:true});
await p.evaluate(l=>{__sg.options.set('lang',l);localStorage.setItem('sg-opt',JSON.stringify(__sg.opt));},L);
const shots=[];const S=async n=>{await p.waitForTimeout(450);await p.run(1);await p.screenshot({path:`la_${L}_${n}.png`});shots.push(n);};const ck=s=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)throw new Error(s);e.click();},s);
await S('home');await ck('[data-mode=galaxy]');await S('map');await ck('#galaxy [data-go=home]');await ck('[data-mode=mission]');await S('miss');await ck('.mc:not(.lock)');await S('brief');await ck('[data-go=missions]');
await p.evaluate(()=>__sg.setScreen('battles'));await S('batt');await ck('[data-b="0"]');await S('bbrief');await p.evaluate(()=>__sg.setScreen('home'));await ck('[data-go=garage]');await S('gar');await ck('[data-tab=paint]');await S('paint');
await p.evaluate(()=>__sg.openCodex('ships','hauler'));await S('cx1');await p.evaluate(()=>__sg.openCodex('planets','aqua'));await S('cx2');await p.evaluate(()=>__sg.openCodex('maps','abyss'));await S('cx3');
await p.evaluate(()=>__sg.setScreen('home'));await ck('[data-go=settings]');for(const t of['graphics','screen','controls','sound','game']){await ck(`#settings [data-t=${t}]`);await S('set_'+t);}
await p.evaluate(()=>__sg.setScreen('daily'));await S('daily');await p.evaluate(()=>__sg.setScreen('inbox'));await S('inbox');await p.evaluate(()=>__sg.setScreen('hello'));await S('hello');
console.log(L,JSON.stringify(await p.evaluate(()=>[...__sg.LANG.missing])));
// everything visible that still holds English words
console.log(await p.evaluate(()=>{const o=new Set(),w=document.createTreeWalker(document.body,4);while(w.nextNode()){const n=w.currentNode;if(/[a-z]{3}/.test(n.data)&&!n.parentElement.closest('script,style,kbd,#meter'))o.add(n.data.trim().slice(0,60));}return[...o].join(' | ');}));
await p.done();})();
