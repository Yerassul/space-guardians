const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:844,height:390},isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
const S=async n=>{await p.waitForTimeout(250);await p.run(1);await p.screenshot({path:`op_${n}.png`});};
await p.evaluate(()=>document.querySelector('[data-go=settings]').click());
for(const t of['game','graphics','screen','controls','sound']){await p.evaluate(t=>document.querySelector(`#settings [data-t=${t}]`).click(),t);await S(t);}
await p.evaluate(()=>document.querySelector('#settings [data-t=controls]').click());await p.evaluate(()=>__sg.options.show('binds'));await S('binds');
// turn every option through its values
console.log(await p.evaluate(async()=>{const g=__sg,out=[];for(const t of['game','graphics','screen','controls','sound']){g.options.show(t);const n=document.querySelectorAll('#settings .sets button').length;for(let i=0;i<n;i++){const b=document.querySelectorAll('#settings .sets button')[i];if(!b||b.dataset.act||b.disabled)continue;try{b.click();}catch(e){out.push(t+i+e.message);}}}
 document.querySelector('#settings [data-t=game]').click();document.querySelector('[data-act=reset]').click();return [out,JSON.stringify(g.opt)];}));
console.log('errors',errs);await p.done();})();
